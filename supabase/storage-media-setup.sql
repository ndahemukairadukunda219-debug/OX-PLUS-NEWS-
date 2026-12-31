-- OX+ NEWS media storage setup.
-- Safe to run more than once. Creates/updates only the media bucket and its access policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'news-media',
  'news-media',
  true,
  104857600,
  array['image/*', 'video/mp4', 'video/webm', 'video/ogg']::text[]
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins upload news media" on storage.objects;
create policy "admins upload news media"
on storage.objects for insert to authenticated
with check (bucket_id = 'news-media' and public.is_admin());

drop policy if exists "admins update news media" on storage.objects;
create policy "admins update news media"
on storage.objects for update to authenticated
using (bucket_id = 'news-media' and public.is_admin())
with check (bucket_id = 'news-media' and public.is_admin());

drop policy if exists "admins delete news media" on storage.objects;
create policy "admins delete news media"
on storage.objects for delete to authenticated
using (bucket_id = 'news-media' and public.is_admin());

drop policy if exists "public view news media" on storage.objects;
create policy "public view news media"
on storage.objects for select to anon, authenticated
using (bucket_id = 'news-media');
