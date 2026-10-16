insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars', 'avatars', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('circle-resources', 'circle-resources', false, 20971520, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain'])
on conflict(id) do nothing;

-- Avatar path: user_id/filename. Shared avatar visibility is deferred to public-profile work.
create policy avatar_read on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy avatar_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy avatar_update on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text);
create policy avatar_delete on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and split_part(name, '/', 1) = (select auth.uid())::text);

-- Resource path: circle_id/user_id/filename. Buckets remain private; use signed URLs.
create policy resource_file_read on storage.objects for select to authenticated
  using (bucket_id = 'circle-resources' and split_part(name, '/', 1) in
    (select circle_id::text from public.circle_members where user_id = (select auth.uid())));
create policy resource_file_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'circle-resources' and split_part(name, '/', 2) = (select auth.uid())::text
    and split_part(name, '/', 1) in (select circle_id::text from public.circle_members where user_id = (select auth.uid())));
create policy resource_file_update on storage.objects for update to authenticated
  using (bucket_id = 'circle-resources' and split_part(name, '/', 2) = (select auth.uid())::text
    and split_part(name, '/', 1) in (select circle_id::text from public.circle_members where user_id = (select auth.uid())))
  with check (bucket_id = 'circle-resources' and split_part(name, '/', 2) = (select auth.uid())::text
    and split_part(name, '/', 1) in (select circle_id::text from public.circle_members where user_id = (select auth.uid())));
create policy resource_file_delete on storage.objects for delete to authenticated
  using (bucket_id = 'circle-resources' and split_part(name, '/', 2) = (select auth.uid())::text);
