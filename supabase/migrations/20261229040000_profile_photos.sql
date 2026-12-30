-- Profile photos live in a private bucket, in a folder named after the person. People who share a kitchen can open them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 2097152, array['image/jpeg']);

alter table public.people add photo_path text check (char_length(photo_path) <= 200 and starts_with(photo_path, id::text || '/'));
grant update (photo_path) on public.people to authenticated;

-- The person a photo belongs to, or null when the folder isn't one.
create function private.photo_person(file text) returns uuid
language sql immutable set search_path = '' as $$
  select case when file ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[^/]+$' then split_part(file, '/', 1)::uuid end;
$$;
revoke all on function private.photo_person(text) from public;
grant execute on function private.photo_person(text) to authenticated;

create policy "see photos of people in your kitchens" on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and (private.photo_person(name) = (select auth.uid()) or private.shares_kitchen_with(private.photo_person(name))));
create policy "add your own photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and private.photo_person(name) = (select auth.uid()));
create policy "remove your own photo" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and private.photo_person(name) = (select auth.uid()));
