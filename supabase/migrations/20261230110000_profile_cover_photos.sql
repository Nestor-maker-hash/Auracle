alter table public.person_public_profiles
  add column if not exists avatar_url text not null default '',
  add column if not exists cover_image_url text not null default '',
  add column if not exists cover_palette text not null default 'emerald-glass'
    check (cover_palette in ('emerald-glass','forest-glass','midnight-glass','rose-glass','sand-glass'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('auracle-presence-media', 'auracle-presence-media', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "Auracle presence images are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'auracle-presence-media');

create policy "Members upload their own Auracle presence images"
on storage.objects for insert to authenticated
with check (bucket_id = 'auracle-presence-media' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Members update their own Auracle presence images"
on storage.objects for update to authenticated
using (bucket_id = 'auracle-presence-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'auracle-presence-media' and (storage.foldername(name))[1] = auth.uid()::text);
