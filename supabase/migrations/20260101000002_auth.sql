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
