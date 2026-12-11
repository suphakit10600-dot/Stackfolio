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
  ('Backend',          'แบ็กเอนด์',        10),
  ('Frontend',         'ฟรอนต์เอนด์',      20),
  ('Database',         'ฐานข้อมูล',         30),
  ('Tools & Others',   'เครื่องมือและอื่นๆ', 40)
on conflict ((lower(name))) do nothing;
