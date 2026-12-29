-- Recipes and the sections they sit in. Cooks change them, and everyone in the kitchen can read them.

-- Ingredients are a list of {name, amount, measure}. Amounts stay as text, so "½" and "2-3" are kept as typed.
create function private.good_ingredients(list jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select jsonb_typeof(list) = 'array' and jsonb_array_length(list) <= 100 and not exists (
    select 1 from jsonb_array_elements(case when jsonb_typeof(list) = 'array' then list else '[]' end) i
    where (jsonb_typeof(i -> 'name') = 'string' and char_length(i ->> 'name') between 1 and 80
      and jsonb_typeof(i -> 'amount') = 'string' and char_length(i ->> 'amount') <= 12
      and i ->> 'measure' in ('cup', 'g', 'tbsp', 'tsp', 'whole', 'handful', 'lb', 'oz', 'ml', 'taste')) is not true
  );
$$;

-- Only web links are allowed, because the app opens them when someone taps the credit.
create function private.good_credit(credit jsonb) returns boolean
language sql immutable set search_path = '' as $$
  select (credit ->> 'from' in ('tiktok', 'website') and char_length(credit ->> 'name') between 1 and 120
    and char_length(credit ->> 'url') <= 2000 and credit ->> 'url' ~ '^https?://') is true;
$$;

create function private.good_steps(steps text[]) returns boolean
language sql immutable set search_path = '' as $$
  select cardinality(steps) <= 100 and not exists (select 1 from unnest(steps) s where (char_length(s) between 1 and 1000) is not true);
$$;

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references public.kitchens (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  -- A detail nobody gave is null. It is never 0.
  total_minutes int check (total_minutes between 1 and 99999),
  prep_minutes int check (prep_minutes between 1 and 99999),
  serves int check (serves between 1 and 999),
  stove boolean not null default false,
  oven boolean not null default false,
  pots text not null default '' check (char_length(pots) <= 60),
  oven_f int check (oven_f between 1 and 999),
  ingredients jsonb not null default '[]' check (private.good_ingredients(ingredients)),
  steps text[] not null default '{}' check (private.good_steps(steps)),
  credit jsonb check (credit is null or private.good_credit(credit)),
  created_at timestamptz not null default now(),
  unique (id, kitchen_id)
);
create index recipes_by_kitchen on public.recipes (kitchen_id, created_at desc);

-- Carrying the kitchen on both sides keeps a recipe out of another kitchen's section.
alter table public.sections add unique (id, kitchen_id);
create table public.recipe_sections (
  recipe_id uuid not null,
  section_id uuid not null,
  kitchen_id uuid not null,
  primary key (recipe_id, section_id),
  foreign key (recipe_id, kitchen_id) references public.recipes (id, kitchen_id) on delete cascade,
  foreign key (section_id, kitchen_id) references public.sections (id, kitchen_id) on delete cascade
);
create index recipe_sections_by_section on public.recipe_sections (section_id);

grant execute on function private.good_ingredients(jsonb), private.good_credit(jsonb), private.good_steps(text[]) to authenticated;

alter table public.recipes enable row level security;
alter table public.recipe_sections enable row level security;
revoke all on public.recipes, public.recipe_sections from anon, authenticated;
grant select, delete on public.recipes to authenticated;
grant insert (kitchen_id, name, total_minutes, prep_minutes, serves, stove, oven, pots, oven_f, ingredients, steps, credit) on public.recipes to authenticated;
-- No update on credit or kitchen_id: where a recipe came from always stays.
grant update (name, total_minutes, prep_minutes, serves, stove, oven, pots, oven_f, ingredients, steps) on public.recipes to authenticated;
grant select on public.recipe_sections to authenticated;

create policy "see recipes" on public.recipes for select to authenticated using (private.in_kitchen(kitchen_id));
create policy "cooks add recipes" on public.recipes for insert to authenticated with check (private.cooks_in(kitchen_id));
create policy "cooks change recipes" on public.recipes for update to authenticated
  using (private.cooks_in(kitchen_id)) with check (private.cooks_in(kitchen_id));
create policy "cooks remove recipes" on public.recipes for delete to authenticated using (private.cooks_in(kitchen_id));
create policy "see which sections a recipe is in" on public.recipe_sections for select to authenticated using (private.in_kitchen(kitchen_id));

-- Replaces all of a recipe's sections in one go, so a dropped connection can't leave half of them.
create function public.set_recipe_sections(recipe uuid, section_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  home uuid;
begin
  select kitchen_id into home from public.recipes where id = recipe for update;
  if home is null or not private.cooks_in(home) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.recipe_sections where recipe_id = recipe;
  insert into public.recipe_sections (recipe_id, section_id, kitchen_id)
  select distinct recipe, s, home from unnest(section_ids) s;
end $$;
revoke all on function public.set_recipe_sections(uuid, uuid[]) from public, anon;
grant execute on function public.set_recipe_sections(uuid, uuid[]) to authenticated;
