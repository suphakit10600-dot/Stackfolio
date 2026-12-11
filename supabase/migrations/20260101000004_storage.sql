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
