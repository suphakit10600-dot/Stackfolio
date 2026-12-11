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
