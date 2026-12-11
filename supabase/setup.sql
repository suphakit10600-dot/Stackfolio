-- DevFolio: ไฟล์รวม migrations 0001-0008 (ใช้กับฐานข้อมูลใหม่ที่ยังว่างเท่านั้น)
-- ถ้าเคยรันบางไฟล์แล้ว ให้รันเฉพาะไฟล์ใน supabase/migrations/ ที่ยังไม่ได้รัน

-- >>>>>>>>>> 20260101000001_schema.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0001 schema
-- Tables: profiles, projects, technologies, project_technologies
-- Run order: 0001 schema -> 0002 auth -> 0003 rls -> 0004 storage
-- =====================================================================

-- Shared trigger function: keep updated_at current on every UPDATE.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles (1:1 with auth.users, single admin)
-- ---------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  full_name     text        not null default '' check (char_length(full_name) <= 120),
  job_title     text        not null default '' check (char_length(job_title) <= 120),
  -- Authorization role. Only 'admin' exists: this is a single-admin system.
  role          text        not null default 'admin' check (role in ('admin')),
  bio           text        not null default '' check (char_length(bio) <= 4000),
  avatar_url    text,
  email         text,
  github_url    text,
  linkedin_url  text,
  -- [{ "label": "X", "url": "https://..." }]
  social_links  jsonb       not null default '[]'::jsonb
                check (jsonb_typeof(social_links) = 'array'),
  -- [{ "period": "2024 - Now", "title": "...", "description": "..." }]
  journey       jsonb       not null default '[]'::jsonb
                check (jsonb_typeof(journey) = 'array'),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- At most one admin row can ever exist.
create unique index profiles_single_admin_idx
  on public.profiles (role)
  where role = 'admin';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------
create table public.projects (
  id             uuid primary key default gen_random_uuid(),
  title          text        not null check (char_length(title) between 1 and 120),
  slug           text        not null unique
                 check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description    text        not null default '' check (char_length(description) <= 500),
  -- Sanitized HTML produced by the rich text editor.
  content        text        not null default '',
  thumbnail_url  text,
  gallery        text[]      not null default '{}',
  github_url     text,
  demo_url       text,
  status         text        not null default 'draft'
                 check (status in ('draft', 'published')),
  featured       boolean     not null default false,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Listing pages filter by status and sort by newest.
create index projects_status_created_at_idx
  on public.projects (status, created_at desc);

-- Featured section on the home page.
create index projects_featured_idx
  on public.projects (created_at desc)
  where featured and status = 'published';

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- technologies
-- ---------------------------------------------------------------------
create table public.technologies (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null check (char_length(name) between 1 and 50),
  -- Key of an icon from the app's icon registry (see src/lib/tech-icons.ts).
  icon        text,
  created_at  timestamptz not null default now()
);

-- Names are unique regardless of letter case ("React" == "react").
create unique index technologies_name_lower_idx
  on public.technologies (lower(name));

-- ---------------------------------------------------------------------
-- project_technologies (many-to-many)
-- ---------------------------------------------------------------------
create table public.project_technologies (
  project_id     uuid not null references public.projects (id) on delete cascade,
  technology_id  uuid not null references public.technologies (id) on delete cascade,
  primary key (project_id, technology_id)
);

-- The PK already covers lookups by project_id; this covers "projects using X".
create index project_technologies_technology_id_idx
  on public.project_technologies (technology_id);


-- >>>>>>>>>> 20260101000002_auth.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0002 auth
-- Single-admin enforcement and automatic profile creation.
--
-- Workflow: disable "Allow new users to sign up" in the Supabase dashboard,
-- then create ONE user manually (Authentication -> Users -> Add user).
-- That user automatically becomes the admin. Any further sign-up attempt is
-- rejected by the trigger below, even if signups are re-enabled by mistake.
-- =====================================================================

-- Guard: runs BEFORE the auth user is inserted and blocks a second user.
create or replace function public.prevent_second_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Registration is closed: this site has a single admin.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_before_insert on auth.users;
create trigger on_auth_user_before_insert
  before insert on auth.users
  for each row execute function public.prevent_second_user();

-- Creates the admin profile AFTER the auth user exists (FK target must exist).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'admin'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger functions must not be callable through the API.
revoke all on function public.prevent_second_user() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;


-- >>>>>>>>>> 20260101000003_rls.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0003 row level security
--
-- anon / authenticated visitors : read published content only
-- admin (public.is_admin())     : full access
-- =====================================================================

-- Helper used by every policy. SECURITY DEFINER so it can read profiles
-- without recursing into profiles' own RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Explicit grants (RLS still applies on top of these).
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.projects, public.technologies,
  public.project_technologies to anon, authenticated;
grant insert, update, delete on public.projects, public.technologies,
  public.project_technologies to authenticated;
grant update on public.profiles to authenticated;

alter table public.profiles             enable row level security;
alter table public.projects             enable row level security;
alter table public.technologies         enable row level security;
alter table public.project_technologies enable row level security;

-- ---------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------
-- The owner's public profile is shown on the portfolio.
create policy "profiles: public read"
  on public.profiles for select
  to anon, authenticated
  using (role = 'admin');

-- Only the admin may edit their own profile; the role cannot change.
create policy "profiles: admin update own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and (select public.is_admin()))
  with check (id = (select auth.uid()) and role = 'admin');

-- No INSERT / DELETE policies: rows are created by the auth trigger only
-- and removed through ON DELETE CASCADE.

-- ---------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------
create policy "projects: public read published"
  on public.projects for select
  to anon, authenticated
  using (status = 'published');

create policy "projects: admin read all"
  on public.projects for select
  to authenticated
  using ((select public.is_admin()));

create policy "projects: admin insert"
  on public.projects for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "projects: admin update"
  on public.projects for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "projects: admin delete"
  on public.projects for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- technologies
-- ---------------------------------------------------------------------
create policy "technologies: public read"
  on public.technologies for select
  to anon, authenticated
  using (true);

create policy "technologies: admin insert"
  on public.technologies for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "technologies: admin update"
  on public.technologies for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "technologies: admin delete"
  on public.technologies for delete
  to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- project_technologies
-- ---------------------------------------------------------------------
-- Visitors only see links that belong to published projects. The subquery
-- is evaluated under projects' RLS, so drafts stay hidden.
create policy "project_technologies: public read published"
  on public.project_technologies for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.projects p
      where p.id = project_technologies.project_id
        and p.status = 'published'
    )
  );

create policy "project_technologies: admin read all"
  on public.project_technologies for select
  to authenticated
  using ((select public.is_admin()));

create policy "project_technologies: admin insert"
  on public.project_technologies for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "project_technologies: admin update"
  on public.project_technologies for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "project_technologies: admin delete"
  on public.project_technologies for delete
  to authenticated
  using ((select public.is_admin()));


-- >>>>>>>>>> 20260101000004_storage.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0004 storage
-- Public-read bucket for project images and the profile avatar.
-- Size and MIME type limits are enforced by Supabase itself, in addition
-- to the checks in the app's upload route.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Objects in a public bucket are readable through the public URL without a
-- SELECT policy. Listing is intentionally limited to the admin.
create policy "project-images: admin read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()));

create policy "project-images: admin upload"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-images' and (select public.is_admin()));

create policy "project-images: admin update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()))
  with check (bucket_id = 'project-images' and (select public.is_admin()));

create policy "project-images: admin delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()));


-- >>>>>>>>>> 20260101000005_functions.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0005 functions
-- =====================================================================

-- Replaces a project's technology links in ONE transaction, so an editor
-- save can never leave a project with a half-applied set of technologies.
-- SECURITY INVOKER: it runs with the caller's rights, so RLS still limits
-- it to the admin.
create or replace function public.set_project_technologies(
  p_project_id uuid,
  p_technology_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.project_technologies
  where project_id = p_project_id
    and not (technology_id = any (p_technology_ids));

  insert into public.project_technologies (project_id, technology_id)
  select p_project_id, tech_id
  from unnest(p_technology_ids) as tech_id
  on conflict do nothing;
end;
$$;

revoke all on function public.set_project_technologies(uuid, uuid[]) from public, anon;
grant execute on function public.set_project_technologies(uuid, uuid[]) to authenticated;


-- >>>>>>>>>> 20260102000006_i18n_skills_experience.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0006 bilingual content, skill categories, experience
--
-- Safe to run on a database that already has migrations 0001-0005.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Skill categories (Backend, Frontend, Database, Tools, ...)
-- ---------------------------------------------------------------------
create table public.skill_categories (
  id          uuid primary key default gen_random_uuid(),
  name        text        not null check (char_length(name) between 1 and 50),
  name_th     text        not null default '' check (char_length(name_th) <= 50),
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now()
);

create unique index skill_categories_name_lower_idx
  on public.skill_categories (lower(name));

alter table public.technologies
  add column category_id uuid references public.skill_categories (id) on delete set null;

create index technologies_category_id_idx
  on public.technologies (category_id);

-- ---------------------------------------------------------------------
-- Thai versions of the profile text
-- ---------------------------------------------------------------------
alter table public.profiles
  add column full_name_th text not null default '' check (char_length(full_name_th) <= 120),
  add column job_title_th text not null default '' check (char_length(job_title_th) <= 120),
  add column bio_th       text not null default '' check (char_length(bio_th) <= 4000);

-- Replaced by the experiences table. Kept (unused) so no data is lost.
comment on column public.profiles.journey is 'Deprecated: superseded by public.experiences.';

-- ---------------------------------------------------------------------
-- Thai versions of project text + development stage
-- ---------------------------------------------------------------------
alter table public.projects
  add column title_th       text not null default '' check (char_length(title_th) <= 120),
  add column description_th text not null default '' check (char_length(description_th) <= 500),
  add column content_th     text not null default '',
  add column stage          text not null default 'completed'
    check (stage in ('planned', 'in_progress', 'completed'));

-- ---------------------------------------------------------------------
-- Experience timeline
-- ---------------------------------------------------------------------
create table public.experiences (
  id              uuid primary key default gen_random_uuid(),
  kind            text        not null default 'work'
                  check (kind in ('work', 'education', 'project', 'other')),
  role            text        not null check (char_length(role) between 1 and 120),
  role_th         text        not null default '' check (char_length(role_th) <= 120),
  organization    text        not null default '' check (char_length(organization) <= 120),
  organization_th text        not null default '' check (char_length(organization_th) <= 120),
  description     text        not null default '' check (char_length(description) <= 2000),
  description_th  text        not null default '' check (char_length(description_th) <= 2000),
  start_year      smallint    not null check (start_year between 1970 and 2100),
  start_month     smallint    check (start_month between 1 and 12),
  -- NULL end_year means "present".
  end_year        smallint    check (end_year between 1970 and 2100),
  end_month       smallint    check (end_month between 1 and 12),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint experiences_period_check check (end_year is null or end_year >= start_year)
);

create index experiences_period_idx
  on public.experiences (end_year desc nulls first, start_year desc);

create trigger experiences_set_updated_at
  before update on public.experiences
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
grant select on public.skill_categories, public.experiences to anon, authenticated;
grant insert, update, delete on public.skill_categories, public.experiences to authenticated;

alter table public.skill_categories enable row level security;
alter table public.experiences      enable row level security;

create policy "skill_categories: public read"
  on public.skill_categories for select to anon, authenticated using (true);
create policy "skill_categories: admin insert"
  on public.skill_categories for insert to authenticated
  with check ((select public.is_admin()));
create policy "skill_categories: admin update"
  on public.skill_categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "skill_categories: admin delete"
  on public.skill_categories for delete to authenticated
  using ((select public.is_admin()));

create policy "experiences: public read"
  on public.experiences for select to anon, authenticated using (true);
create policy "experiences: admin insert"
  on public.experiences for insert to authenticated
  with check ((select public.is_admin()));
create policy "experiences: admin update"
  on public.experiences for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "experiences: admin delete"
  on public.experiences for delete to authenticated
  using ((select public.is_admin()));

-- ---------------------------------------------------------------------
-- Default categories (admins can rename, reorder, add or delete them)
-- ---------------------------------------------------------------------
insert into public.skill_categories (name, name_th, sort_order) values
  ('Backend',          'เนเธเนเธเน€เธญเธเธ”เน',        10),
  ('Frontend',         'เธเธฃเธญเธเธ•เนเน€เธญเธเธ”เน',      20),
  ('Database',         'เธเธฒเธเธเนเธญเธกเธนเธฅ',         30),
  ('Tools & Others',   'เน€เธเธฃเธทเนเธญเธเธกเธทเธญเนเธฅเธฐเธญเธทเนเธเน', 40)
on conflict ((lower(name))) do nothing;


-- >>>>>>>>>> 20260103000007_resume_contact_credentials.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0007 resume, contact messages, certifications, testimonials
--
-- Safe to run on a database that already has migrations 0001-0006.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Resume / CV links (one per language)
-- ---------------------------------------------------------------------
alter table public.profiles
  add column resume_url    text check (resume_url is null or char_length(resume_url) <= 2048),
  add column resume_url_th text check (resume_url_th is null or char_length(resume_url_th) <= 2048);

-- PDF documents bucket (public read, PDF only, 5 MB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents', 'documents', true, 5242880, array['application/pdf'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "documents: admin read"
  on storage.objects for select to authenticated
  using (bucket_id = 'documents' and (select public.is_admin()));
create policy "documents: admin upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and (select public.is_admin()));
create policy "documents: admin update"
  on storage.objects for update to authenticated
  using (bucket_id = 'documents' and (select public.is_admin()))
  with check (bucket_id = 'documents' and (select public.is_admin()));
create policy "documents: admin delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'documents' and (select public.is_admin()));

-- ---------------------------------------------------------------------
-- Certifications
-- ---------------------------------------------------------------------
create table public.certifications (
  id             uuid primary key default gen_random_uuid(),
  name           text        not null check (char_length(name) between 1 and 160),
  name_th        text        not null default '' check (char_length(name_th) <= 160),
  issuer         text        not null default '' check (char_length(issuer) <= 120),
  issuer_th      text        not null default '' check (char_length(issuer_th) <= 120),
  issued_year    smallint    not null check (issued_year between 1970 and 2100),
  issued_month   smallint    check (issued_month between 1 and 12),
  credential_url text        check (credential_url is null or char_length(credential_url) <= 2048),
  created_at     timestamptz not null default now()
);

create index certifications_issued_idx
  on public.certifications (issued_year desc, issued_month desc nulls last);

-- ---------------------------------------------------------------------
-- Testimonials
-- ---------------------------------------------------------------------
create table public.testimonials (
  id          uuid primary key default gen_random_uuid(),
  quote       text        not null check (char_length(quote) between 1 and 800),
  quote_th    text        not null default '' check (char_length(quote_th) <= 800),
  author      text        not null check (char_length(author) between 1 and 100),
  author_th   text        not null default '' check (char_length(author_th) <= 100),
  role        text        not null default '' check (char_length(role) <= 120),
  role_th     text        not null default '' check (char_length(role_th) <= 120),
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now()
);

create index testimonials_sort_idx on public.testimonials (sort_order, created_at desc);

-- ---------------------------------------------------------------------
-- Contact messages
-- Visitors can only insert through submit_contact_message(); nobody but the
-- admin can read them.
-- ---------------------------------------------------------------------
create table public.contact_messages (
  id           uuid primary key default gen_random_uuid(),
  name         text        not null check (char_length(name) between 1 and 100),
  email        text        not null check (char_length(email) between 3 and 254),
  message      text        not null check (char_length(message) between 1 and 4000),
  locale       text        not null default 'en' check (locale in ('en', 'th')),
  is_read      boolean     not null default false,
  -- SHA-256 of the sender's IP, used only to rate limit. Never the raw IP.
  fingerprint  text        not null default '',
  created_at   timestamptz not null default now()
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);
create index contact_messages_fingerprint_idx
  on public.contact_messages (fingerprint, created_at desc);
create index contact_messages_unread_idx
  on public.contact_messages (created_at desc) where not is_read;

create or replace function public.submit_contact_message(
  p_name        text,
  p_email       text,
  p_message     text,
  p_locale      text,
  p_fingerprint text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name    text := btrim(coalesce(p_name, ''));
  v_email   text := btrim(coalesce(p_email, ''));
  v_message text := btrim(coalesce(p_message, ''));
begin
  if char_length(v_name) not between 1 and 100
     or char_length(v_message) not between 1 and 4000
     or char_length(v_email) not between 3 and 254
     or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  -- At most 3 messages per sender per hour, and 30 per hour overall.
  if (select count(*) from public.contact_messages
        where fingerprint = coalesce(p_fingerprint, '')
          and created_at > now() - interval '1 hour') >= 3
     or (select count(*) from public.contact_messages
           where created_at > now() - interval '1 hour') >= 30 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.contact_messages (name, email, message, locale, fingerprint)
  values (
    v_name, v_email, v_message,
    case when p_locale in ('en', 'th') then p_locale else 'en' end,
    coalesce(p_fingerprint, '')
  );
end;
$$;

revoke all on function public.submit_contact_message(text, text, text, text, text) from public;
grant execute on function public.submit_contact_message(text, text, text, text, text)
  to anon, authenticated;

-- ---------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------
grant select on public.certifications, public.testimonials to anon, authenticated;
grant insert, update, delete on public.certifications, public.testimonials to authenticated;
grant select, update, delete on public.contact_messages to authenticated;

alter table public.certifications    enable row level security;
alter table public.testimonials      enable row level security;
alter table public.contact_messages  enable row level security;

create policy "certifications: public read"
  on public.certifications for select to anon, authenticated using (true);
create policy "certifications: admin insert"
  on public.certifications for insert to authenticated
  with check ((select public.is_admin()));
create policy "certifications: admin update"
  on public.certifications for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "certifications: admin delete"
  on public.certifications for delete to authenticated
  using ((select public.is_admin()));

create policy "testimonials: public read"
  on public.testimonials for select to anon, authenticated using (true);
create policy "testimonials: admin insert"
  on public.testimonials for insert to authenticated
  with check ((select public.is_admin()));
create policy "testimonials: admin update"
  on public.testimonials for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "testimonials: admin delete"
  on public.testimonials for delete to authenticated
  using ((select public.is_admin()));

-- No INSERT policy and no anon access: messages arrive only via the function.
create policy "contact_messages: admin read"
  on public.contact_messages for select to authenticated
  using ((select public.is_admin()));
create policy "contact_messages: admin update"
  on public.contact_messages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "contact_messages: admin delete"
  on public.contact_messages for delete to authenticated
  using ((select public.is_admin()));


-- >>>>>>>>>> 20260104000008_languages_category.sql <<<<<<<<<<
-- =====================================================================
-- DevFolio :: 0008 "Languages" skill category
--
-- Projects show their technologies grouped by category (Languages, Backend,
-- Frontend, Database, Tools ...). This adds a "Languages" group. Safe to run
-- more than once, and after migrations 0001-0007.
-- =====================================================================

insert into public.skill_categories (name, name_th, sort_order)
values ('Languages', 'เธ เธฒเธฉเธฒเนเธเธฃเนเธเธฃเธก', 5)
on conflict ((lower(name))) do nothing;

-- Only technologies that have no category yet are moved. Anything you already
-- filed under another category is left exactly as it is.
update public.technologies t
set category_id = c.id
from public.skill_categories c
where lower(c.name) = 'languages'
  and t.category_id is null
  and lower(t.name) in (
    'typescript', 'javascript', 'python', 'java', 'c#', 'c++', 'c', 'go',
    'rust', 'php', 'kotlin', 'swift', 'dart', 'ruby', 'sql', 'html', 'css'
  );


