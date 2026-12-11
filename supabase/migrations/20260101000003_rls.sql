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
