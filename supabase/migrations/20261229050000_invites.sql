-- Invites: a cook makes a code, sends it to one person, and that person joins with it within 7 days.
-- Nobody can read this table directly. Everything goes through the three functions below.
create table public.invites (
  code text primary key,
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  role public.kitchen_role not null,
  made_by uuid not null references public.people (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days'
);
create index invites_by_kitchen on public.invites (kitchen_id);
alter table public.invites enable row level security;
revoke all on public.invites from anon, authenticated;

create function public.make_invite(kitchen uuid, as_role public.kitchen_role) returns text
language plpgsql security definer set search_path = '' as $$
declare
  letters constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  -- The first six bytes and the last six of a random uuid are fully random, and 32 letters use them evenly.
  luck bytea := uuid_send(gen_random_uuid());
  new_code text := '';
  i int;
begin
  if not private.cooks_in(kitchen) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.invites where kitchen_id = kitchen and expires_at <= now();
  foreach i in array array[0, 1, 2, 3, 4, 10, 11, 12, 13, 14] loop
    new_code := new_code || substr(letters, (get_byte(luck, i) & 31) + 1, 1);
  end loop;
  insert into public.invites (code, kitchen_id, role, made_by) values (new_code, kitchen, as_role, auth.uid());
  return new_code;
end $$;

-- What an invite is for, so a person can decide before joining.
create function public.look_at_invite(invite_code text) returns table (kitchen_name text, invited_by text, as_role public.kitchen_role)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return query
    select k.name, p.name, i.role from public.invites i
    join public.kitchens k on k.id = i.kitchen_id join public.people p on p.id = i.made_by
    where i.code = invite_code and i.expires_at > now();
  if not found then raise exception 'invite is over' using errcode = 'IN001'; end if;
end $$;

-- Each invite lets one person in, then it's gone.
create function public.accept_invite(invite_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  invite public.invites;
  now_role public.kitchen_role;
begin
  if me is null then raise exception 'not signed in' using errcode = '42501'; end if;
  delete from public.invites where code = invite_code and expires_at > now() returning * into invite;
  if invite.code is null then raise exception 'invite is over' using errcode = 'IN001'; end if;
  select role into now_role from public.memberships where kitchen_id = invite.kitchen_id and person_id = me;
  -- Raising undoes the delete, so the invite still works for whoever it was meant for.
  if now_role = 'cook' or now_role = invite.role then raise exception 'already here' using errcode = 'IN002'; end if;
  if invite.role = 'cook' and exists (select 1 from public.memberships where person_id = me and role = 'cook') then
    raise exception 'already cooks elsewhere' using errcode = 'IN003';
  end if;
  insert into public.memberships (kitchen_id, person_id, role) values (invite.kitchen_id, me, invite.role)
  on conflict (kitchen_id, person_id) do update set role = excluded.role;
  return invite.kitchen_id;
end $$;

revoke all on function public.make_invite(uuid, public.kitchen_role), public.look_at_invite(text), public.accept_invite(text) from public, anon;
grant execute on function public.make_invite(uuid, public.kitchen_role), public.look_at_invite(text), public.accept_invite(text) to authenticated;

-- A cook can take a guest out, and a guest can leave. Cooks can't remove each other.
grant delete on public.memberships to authenticated;
create policy "guests leave or are taken out" on public.memberships for delete to authenticated
  using (role = 'guest' and (person_id = (select auth.uid()) or private.cooks_in(kitchen_id)));
