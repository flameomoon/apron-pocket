-- Each time a recipe is cooked. Cooks see every one. Guests see only the ones shared with them, plus the last made date.
create table public.cooked (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null,
  kitchen_id uuid not null,
  shared boolean not null default false,
  cooked_at timestamptz not null default now(),
  foreign key (recipe_id, kitchen_id) references public.recipes (id, kitchen_id) on delete cascade
);
create index cooked_by_recipe on public.cooked (recipe_id, cooked_at desc);

-- Kept on the recipe so guests can see the date without seeing the whole history. Nobody can set it directly.
alter table public.recipes add last_made timestamptz;
create function private.keep_last_made() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  dish uuid := case when tg_op = 'DELETE' then old.recipe_id else new.recipe_id end;
begin
  -- Holding the recipe makes two cooks who tap at the same moment take turns.
  perform 1 from public.recipes where id = dish for update;
  update public.recipes set last_made = (select max(cooked_at) from public.cooked where recipe_id = dish) where id = dish;
  return null;
end $$;
revoke all on function private.keep_last_made() from public;
create trigger keep_last_made after insert or delete on public.cooked for each row execute function private.keep_last_made();

alter table public.cooked enable row level security;
revoke all on public.cooked from anon, authenticated;
grant select, delete, update (shared) on public.cooked to authenticated;
create policy "cooks see what was cooked, guests see what was shared" on public.cooked for select to authenticated
  using (private.cooks_in(kitchen_id) or (shared and private.in_kitchen(kitchen_id)));
create policy "cooks share or take it back" on public.cooked for update to authenticated
  using (private.cooks_in(kitchen_id)) with check (private.cooks_in(kitchen_id));
create policy "cooks undo it" on public.cooked for delete to authenticated using (private.cooks_in(kitchen_id));

create function public.cooked_it(recipe uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  home uuid;
  new_id uuid;
begin
  select kitchen_id into home from public.recipes where id = recipe;
  if home is null or not private.cooks_in(home) then raise exception 'not allowed' using errcode = '42501'; end if;
  insert into public.cooked (recipe_id, kitchen_id) values (recipe, home) returning id into new_id;
  return new_id;
end $$;
revoke all on function public.cooked_it(uuid) from public, anon;
grant execute on function public.cooked_it(uuid) to authenticated;
