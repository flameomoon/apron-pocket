-- Dish photos live in a private bucket, in a folder named after the kitchen. Only its people can open them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dish-photos', 'dish-photos', false, 2097152, array['image/jpeg']);

alter table public.recipes add photo_path text check (char_length(photo_path) <= 200 and starts_with(photo_path, kitchen_id::text || '/'));
grant insert (photo_path), update (photo_path) on public.recipes to authenticated;

-- The kitchen a photo belongs to, or null when the folder isn't one, so an odd name is refused instead of causing an error.
create function private.photo_kitchen(file text) returns uuid
language sql immutable set search_path = '' as $$
  select case when file ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/[^/]+$' then split_part(file, '/', 1)::uuid end;
$$;
revoke all on function private.photo_kitchen(text) from public;
grant execute on function private.photo_kitchen(text) to authenticated;

create policy "see your kitchens' dish photos" on storage.objects for select to authenticated
  using (bucket_id = 'dish-photos' and private.in_kitchen(private.photo_kitchen(name)));
create policy "cooks add dish photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'dish-photos' and private.cooks_in(private.photo_kitchen(name)));
create policy "cooks remove dish photos" on storage.objects for delete to authenticated
  using (bucket_id = 'dish-photos' and private.cooks_in(private.photo_kitchen(name)));
