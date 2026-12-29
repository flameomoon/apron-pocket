-- People, kitchens, who belongs to them, and sections.
-- Every table has row level security on, so the database itself refuses anything a person may not see or change.

create type public.kitchen_role as enum ('cook', 'guest');
create type public.section_color as enum ('orange', 'blue', 'peach', 'green', 'deepBlue');

create table public.people (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '' check (char_length(name) <= 80),
  created_at timestamptz not null default now()
);

create table public.kitchens (
  id uuid primary key default gen_random_uuid(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 24),
  created_at timestamptz not null default now()
);

create table public.memberships (
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  person_id uuid not null references public.people (id) on delete cascade,
  role public.kitchen_role not null,
  created_at timestamptz not null default now(),
  primary key (kitchen_id, person_id)
);
-- One kitchen each as a cook, any number as a guest.
create unique index one_kitchen_per_cook on public.memberships (person_id) where role = 'cook';

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 20),
  color public.section_color not null,
  position bigint generated always as identity,
  created_at timestamptz not null default now()
);
create unique index section_names_differ on public.sections (kitchen_id, lower(name));

-- These run with the owner's rights so that the memberships rules can call them without looping.
create schema private;
grant usage on schema private to authenticated;

create function private.in_kitchen(k uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships where kitchen_id = k and person_id = (select auth.uid()));
$$;

create function private.cooks_in(k uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.memberships where kitchen_id = k and person_id = (select auth.uid()) and role = 'cook');
$$;

create function private.shares_kitchen_with(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships mine join public.memberships theirs using (kitchen_id)
    where mine.person_id = (select auth.uid()) and theirs.person_id = p
  );
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

create function private.add_person() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.people (id, name)
  values (new.id, left(btrim(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name', '')), 80));
  return new;
end $$;
revoke all on function private.add_person() from public;

create trigger add_person after insert on auth.users for each row execute function private.add_person();

alter table public.people enable row level security;
alter table public.kitchens enable row level security;
alter table public.memberships enable row level security;
alter table public.sections enable row level security;

revoke all on public.people, public.kitchens, public.memberships, public.sections from anon, authenticated;
grant select on public.people, public.kitchens, public.memberships, public.sections to authenticated;
grant update (name) on public.people, public.kitchens to authenticated;
grant insert (kitchen_id, name, color), update (name, color), delete on public.sections to authenticated;

create policy "see yourself and people in your kitchens" on public.people for select to authenticated
  using (id = (select auth.uid()) or private.shares_kitchen_with(id));
create policy "change your own name" on public.people for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "see your kitchens" on public.kitchens for select to authenticated using (private.in_kitchen(id));
create policy "cooks rename the kitchen" on public.kitchens for update to authenticated
  using (private.cooks_in(id)) with check (private.cooks_in(id));

-- Cooks see everyone. A guest sees only that they themselves belong.
create policy "cooks see who is in the kitchen" on public.memberships for select to authenticated
  using (person_id = (select auth.uid()) or private.cooks_in(kitchen_id));

create policy "see sections" on public.sections for select to authenticated using (private.in_kitchen(kitchen_id));
create policy "cooks add sections" on public.sections for insert to authenticated with check (private.cooks_in(kitchen_id));
create policy "cooks change sections" on public.sections for update to authenticated
  using (private.cooks_in(kitchen_id)) with check (private.cooks_in(kitchen_id));
create policy "cooks remove sections" on public.sections for delete to authenticated using (private.cooks_in(kitchen_id));

-- A kitchen and its first cook are made together, so no kitchen is ever left without one.
create function public.create_kitchen(kitchen_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  new_id uuid;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  insert into public.kitchens (name) values (btrim(kitchen_name)) returning id into new_id;
  insert into public.memberships (kitchen_id, person_id, role) values (new_id, me, 'cook');
  return new_id;
end $$;

-- A shared kitchen stays with the other cook. A kitchen with no cook left goes too.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  mine uuid;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  select kitchen_id into mine from public.memberships where person_id = me and role = 'cook';
  if mine is not null then
    -- Holding the kitchen makes two cooks who leave at the same moment take turns.
    perform 1 from public.kitchens where id = mine for update;
    if not exists (select 1 from public.memberships where kitchen_id = mine and role = 'cook' and person_id <> me) then
      delete from public.kitchens where id = mine;
    end if;
  end if;
  delete from auth.users where id = me;
end $$;

revoke all on function public.create_kitchen(text), public.delete_my_account() from public, anon;
grant execute on function public.create_kitchen(text), public.delete_my_account() to authenticated;
