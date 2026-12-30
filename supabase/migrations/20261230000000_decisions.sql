-- "Can't decide": two cooks each choose between two recipes on their own phones.
-- Nobody can read this table directly, so nobody can see the other choice before both are in.
create table public.decisions (
  id uuid not null unique,
  -- One at a time in each kitchen. Starting again replaces the last one.
  kitchen_id uuid primary key references public.kitchens (id) on delete cascade,
  started_by uuid not null references public.people (id) on delete cascade,
  -- The first other cook to answer.
  joined_by uuid references public.people (id) on delete cascade,
  -- The other cook is happy with whatever the first one chooses.
  either boolean not null default false,
  cards uuid[] not null check (cardinality(cards) = 2),
  -- Two more, for "neither". Empty once they're out, or when there were too few recipes.
  spare uuid[] not null,
  swapped boolean not null default false,
  -- Each is 0 or 1, the card chosen. Kept is dinner.
  first_choice smallint, second_choice smallint, kept smallint,
  started_at timestamptz not null default now()
);
alter table public.decisions enable row level security;
revoke all on public.decisions from anon, authenticated;

create function public.start_deciding(kitchen uuid, recipe_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mixed uuid[];
begin
  if not private.cooks_in(kitchen) then raise exception 'not allowed' using errcode = '42501'; end if;
  -- Recipes made in the last week come out only when there aren't enough others.
  select array_agg(r.id order by coalesce(r.last_made > now() - interval '7 days', false), random()) into mixed
  from public.recipes r where r.kitchen_id = kitchen and r.id = any (recipe_ids);
  if coalesce(cardinality(mixed), 0) < 2 then raise exception 'not enough recipes' using errcode = '22023'; end if;
  delete from public.decisions where kitchen_id = kitchen;
  insert into public.decisions (id, kitchen_id, started_by, cards, spare)
  values (gen_random_uuid(), kitchen, auth.uid(), mixed[1:2], case when cardinality(mixed) >= 4 then mixed[3:4] else '{}' end);
end $$;

-- What the person asking may see. The other choice stays out until both are in.
create function public.decision_now(kitchen uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  d public.decisions;
begin
  if not private.cooks_in(kitchen) then raise exception 'not allowed' using errcode = '42501'; end if;
  select * into d from public.decisions where kitchen_id = kitchen and started_at > now() - interval '6 hours';
  if d.id is null or (me <> d.started_by and me <> d.joined_by) then return null; end if;
  return jsonb_build_object(
    'id', d.id, 'startedBy', d.started_by, 'joinedBy', d.joined_by, 'cards', to_jsonb(d.cards),
    'mine', case when me = d.started_by then d.first_choice else d.second_choice end,
    'theirs', case when d.kept is null then null when me = d.started_by then d.second_choice else d.first_choice end,
    'kept', d.kept, 'either', d.either and me <> d.started_by, 'more', cardinality(d.spare) = 2, 'swapped', d.swapped
  );
end $$;

-- Finds the decision for a cook who may answer it, and holds it so two cooks who tap at the same moment take turns.
create function private.answering(decision uuid) returns public.decisions
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  d public.decisions;
begin
  select * into d from public.decisions where id = decision for update;
  if d.id is null or not private.cooks_in(d.kitchen_id) then raise exception 'not allowed' using errcode = '42501'; end if;
  if me <> d.started_by and me <> coalesce(d.joined_by, me) then raise exception 'not allowed' using errcode = '42501'; end if;
  if me <> d.started_by then d.joined_by := me; end if;
  return d;
end $$;
revoke all on function private.answering(uuid) from public;

-- Names the recipe, not its place, so a tap that crosses with "neither" can't choose the wrong one.
-- Choosing null means "I'm happy with either".
create function public.choose_dinner(decision uuid, recipe uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  d public.decisions := private.answering(decision);
  card smallint := array_position(d.cards, recipe) - 1;
  first boolean := auth.uid() = d.started_by;
begin
  -- A second tap, or one that comes late, changes nothing.
  if d.kept is not null or (recipe is not null and card is null) then return; end if;
  if recipe is null then
    if first then raise exception 'no such choice' using errcode = '22023'; end if;
    d.either := true;
  elsif first then d.first_choice := coalesce(d.first_choice, card);
  else d.second_choice := coalesce(d.second_choice, card);
  end if;
  if d.either then d.second_choice := d.first_choice; end if;
  if d.first_choice = d.second_choice then d.kept := d.first_choice;
  elsif d.first_choice is not null and d.second_choice is not null then d.kept := floor(random() * 2);
  end if;
  update public.decisions set joined_by = d.joined_by, either = d.either, first_choice = d.first_choice, second_choice = d.second_choice, kept = d.kept where id = d.id;
end $$;

-- "Neither": both cards change and any choice is cleared. Once, and only before you've chosen yourself.
create function public.pull_two_more(decision uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  d public.decisions := private.answering(decision);
begin
  if d.kept is not null or cardinality(d.spare) < 2 or (case when auth.uid() = d.started_by then d.first_choice else d.second_choice end) is not null then return; end if;
  update public.decisions set joined_by = d.joined_by, cards = d.spare, spare = '{}', swapped = true, first_choice = null, second_choice = null where id = d.id;
end $$;

create function public.stop_deciding(decision uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.decisions where id = decision and private.cooks_in(kitchen_id);
$$;

revoke all on function public.start_deciding(uuid, uuid[]), public.decision_now(uuid), public.choose_dinner(uuid, uuid), public.pull_two_more(uuid), public.stop_deciding(uuid) from public, anon;
grant execute on function public.start_deciding(uuid, uuid[]), public.decision_now(uuid), public.choose_dinner(uuid, uuid), public.pull_two_more(uuid), public.stop_deciding(uuid) to authenticated;
