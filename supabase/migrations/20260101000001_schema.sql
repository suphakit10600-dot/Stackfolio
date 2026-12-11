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
