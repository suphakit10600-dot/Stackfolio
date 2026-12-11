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
