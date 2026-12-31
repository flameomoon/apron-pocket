-- Checks every "who can do what" rule by acting as each person. Any failure stops the run.
create function pg_temp.be(who uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(who::text, ''), false);
  perform set_config('role', case when who is null then 'anon' else 'authenticated' end, false);
end $$;
create function pg_temp.ok(passed boolean, what text) returns void language plpgsql as $$
begin
  if passed is not true then raise exception 'FAILED: %', what; end if;
  raise notice 'ok: %', what;
end $$;
-- True when the statement is refused outright, or runs but changes nothing.
create function pg_temp.refused(statement text) returns boolean language plpgsql as $$
declare n int;
begin
  execute statement; get diagnostics n = row_count;
  return n = 0;
exception when insufficient_privilege then return true;
end $$;

\set ana   '''00000000-0000-0000-0000-00000000000a'''
\set ben   '''00000000-0000-0000-0000-00000000000b'''
\set gus   '''00000000-0000-0000-0000-00000000000c'''
\set zoe   '''00000000-0000-0000-0000-00000000000d'''

insert into auth.users (id, email, raw_user_meta_data) values
  (:ana, 'ana@example.com', '{"name":" Ana "}'), (:ben, 'ben@example.com', '{"full_name":"Ben"}'),
  (:gus, 'gus@example.com', '{}'), (:zoe, 'zoe@example.com', '{"name":"Zoe"}');
select pg_temp.ok((select array_agg(name order by id) from public.people) = array['Ana','Ben','','Zoe'], 'each new account gets a person');

select pg_temp.be(:ana);
select public.create_kitchen('  Sunday Table ') as k \gset
select pg_temp.ok((select name from public.kitchens) = 'Sunday Table', 'kitchen name is tidied');
do $$ begin perform public.create_kitchen('Second'); raise exception 'FAILED: second kitchen allowed'; exception when unique_violation then raise notice 'ok: one kitchen per cook'; end $$;
insert into public.sections (kitchen_id, name, color) values (:'k', 'Baking', 'orange'), (:'k', 'Soups', 'blue');
do $$ begin insert into public.sections (kitchen_id, name, color) select id, 'BAKING', 'peach' from public.kitchens; raise exception 'FAILED: duplicate section allowed'; exception when unique_violation then raise notice 'ok: section names differ'; end $$;
select pg_temp.ok(pg_temp.refused(format('insert into public.memberships values (%L, %L, ''cook'')', :'k', :zoe)), 'cooks cannot add people without an invite');

insert into public.recipes (kitchen_id, name, ingredients, steps, credit) values
  (:'k', 'Lentil soup', '[{"name":"Lentils","amount":"1½","measure":"cup"}]', array['Simmer.'], '{"from":"website","name":"example.com","url":"https://example.com/soup"}');
select id as r from public.recipes \gset
select id as soups from public.sections where name = 'Soups' \gset
select set_config('test.soups', :'soups', false);
select public.set_recipe_sections(:'r', array[:'soups', :'soups']::uuid[]);
select pg_temp.ok((select count(*) from public.recipe_sections) = 1, 'a cook adds a recipe and puts it in a section');
select pg_temp.ok(pg_temp.refused('update public.recipes set credit = null'), 'nobody can remove where a recipe came from');
create function pg_temp.bad(statement text) returns boolean language plpgsql as $$
begin execute statement; return false; exception when check_violation then return true; end $$;
select pg_temp.ok(pg_temp.bad('update public.recipes set total_minutes = 0'), 'a missing time is never 0');
select pg_temp.ok(pg_temp.bad('update public.recipes set ingredients = ''[{"name":"Salt","amount":"1","measure":"pinch"}]'''), 'an unknown measure is refused');
select pg_temp.ok(pg_temp.bad('update public.recipes set ingredients = ''[{"name":"Salt"}]'''), 'an ingredient with missing parts is refused');
select pg_temp.ok(pg_temp.bad('update public.recipes set ingredients = ''{}'''), 'ingredients must be a list');
select pg_temp.ok(pg_temp.bad(format('insert into public.recipes (kitchen_id, name, credit) values (%L, ''x'', ''{"from":"website","name":"x","url":"javascript:alert(1)"}'')', :'k')), 'credit can only be a web link');
select public.cooked_it(:'r') as c1 \gset
select pg_temp.ok((select last_made is not null from public.recipes), 'cooking a recipe sets its last made date');
select public.cooked_it(:'r') as c2 \gset
update public.cooked set shared = true where id = :'c2';
select pg_temp.ok(pg_temp.refused('update public.recipes set last_made = now()'), 'nobody can set the last made date directly');
select pg_temp.ok(pg_temp.refused('update public.cooked set cooked_at = now()'), 'nobody can change when it was cooked');
insert into storage.objects (bucket_id, name) values ('dish-photos', :'k' || '/soup.jpg');
update public.recipes set photo_path = :'k' || '/soup.jpg';
select pg_temp.ok((select count(*) from storage.objects) = 1, 'a cook adds a dish photo');
select pg_temp.ok(pg_temp.bad(format('update public.recipes set photo_path = %L', gen_random_uuid() || '/x.jpg')), 'a recipe cannot point at another kitchen''s photo');
select pg_temp.ok(pg_temp.refused('insert into storage.objects (bucket_id, name) values (''dish-photos'', ''loose.jpg'')'), 'a photo outside a kitchen folder is refused');

reset role;
insert into public.memberships (kitchen_id, person_id, role) values (:'k', :ben, 'cook'), (:'k', :gus, 'guest');

select pg_temp.be(:gus);
select pg_temp.ok((select count(*) from public.sections) = 2, 'guest sees sections');
select pg_temp.ok((select count(*) from public.memberships) = 1, 'guest cannot list who is in the kitchen');
select pg_temp.ok(pg_temp.refused(format('insert into public.sections (kitchen_id, name, color) values (%L, ''Mine'', ''blue'')', :'k')), 'guest cannot add a section');
select pg_temp.ok(pg_temp.refused('delete from public.sections'), 'guest cannot remove a section');
select pg_temp.ok(pg_temp.refused('update public.sections set name = ''x'''), 'guest cannot rename a section');
select pg_temp.ok(pg_temp.refused('update public.kitchens set name = ''x'''), 'guest cannot rename the kitchen');
select pg_temp.ok(pg_temp.refused('update public.memberships set role = ''cook'''), 'guest cannot become a cook');

select pg_temp.ok((select count(*) from public.recipes) = 1 and (select count(*) from public.recipe_sections) = 1, 'guest sees recipes');
select pg_temp.ok((select count(*) from public.cooked) = 1 and (select last_made is not null from public.recipes), 'guest sees only shared dinners, and the last made date');
select pg_temp.ok((select count(*) from storage.objects) = 1, 'guest sees dish photos');
select pg_temp.ok(pg_temp.refused(format('insert into storage.objects (bucket_id, name) values (''dish-photos'', %L)', :'k' || '/x.jpg')) and pg_temp.refused('delete from storage.objects'), 'guest cannot add or remove dish photos');
select pg_temp.ok(pg_temp.refused(format('select public.cooked_it(%L)', :'r')), 'guest cannot say it was cooked');
select pg_temp.ok(pg_temp.refused('update public.cooked set shared = false'), 'guest cannot take a shared dinner back');
select pg_temp.ok(pg_temp.refused('delete from public.cooked'), 'guest cannot undo a dinner');
select pg_temp.ok(pg_temp.refused(format('insert into public.recipes (kitchen_id, name) values (%L, ''Mine'')', :'k')), 'guest cannot add a recipe');
select pg_temp.ok(pg_temp.refused('update public.recipes set name = ''x'''), 'guest cannot change a recipe');
select pg_temp.ok(pg_temp.refused('delete from public.recipes'), 'guest cannot remove a recipe');
select pg_temp.ok(pg_temp.refused(format('select public.set_recipe_sections(%L, ''{}'')', :'r')), 'guest cannot move a recipe');

select pg_temp.be(:zoe);
select pg_temp.ok((select count(*) from storage.objects) = 0, 'a stranger sees no dish photos');
select pg_temp.ok(pg_temp.refused(format('insert into storage.objects (bucket_id, name) values (''dish-photos'', %L)', :'k' || '/x.jpg')) and pg_temp.refused('delete from storage.objects'), 'a stranger cannot add or remove dish photos');
select pg_temp.ok((select count(*) from public.cooked) = 0 and pg_temp.refused(format('select public.cooked_it(%L)', :'r')), 'a stranger cannot see or add dinners');
select pg_temp.ok((select count(*) from public.recipes) + (select count(*) from public.recipe_sections) = 0, 'a stranger sees no recipes');
select pg_temp.ok(pg_temp.refused(format('insert into public.recipes (kitchen_id, name) values (%L, ''x'')', :'k')), 'a stranger cannot add a recipe');
select pg_temp.ok(pg_temp.refused(format('select public.set_recipe_sections(%L, ''{}'')', :'r')), 'a stranger cannot move a recipe');
select pg_temp.ok((select count(*) from public.kitchens) + (select count(*) from public.sections) + (select count(*) from public.memberships) = 0, 'a stranger sees nothing');
select pg_temp.ok((select count(*) from public.people) = 1, 'a stranger sees only themselves');
select pg_temp.ok(pg_temp.refused(format('insert into public.sections (kitchen_id, name, color) values (%L, ''x'', ''blue'')', :'k')), 'a stranger cannot add a section');
select public.create_kitchen('Zoe') as z \gset
insert into public.sections (kitchen_id, name, color) values (:'z', 'Hers', 'blue');
select pg_temp.ok(pg_temp.refused(format('update public.sections set kitchen_id = %L', :'k')), 'a section cannot be moved into another kitchen');
insert into public.recipes (kitchen_id, name) values (:'z', 'Toast');
do $$ begin
  perform public.set_recipe_sections((select id from public.recipes), array[current_setting('test.soups')::uuid]);
  raise exception 'FAILED: recipe put in another kitchen''s section';
exception when foreign_key_violation then raise notice 'ok: a recipe stays out of another kitchen''s sections'; end $$;
select pg_temp.ok(pg_temp.refused(format('update public.recipes set kitchen_id = %L', :'k')), 'a recipe cannot be moved into another kitchen');

select pg_temp.be(null);
select pg_temp.ok((select count(*) from storage.objects) = 0 and pg_temp.refused(format('insert into storage.objects (bucket_id, name) values (''dish-photos'', %L)', :'k' || '/x.jpg')), 'signed-out visitors cannot see or add dish photos');
select pg_temp.ok(pg_temp.refused('select * from public.cooked') and pg_temp.refused(format('select public.cooked_it(%L)', :'r')), 'signed-out visitors cannot see or add dinners');
select pg_temp.ok(pg_temp.refused('select * from public.recipes'), 'signed-out visitors cannot read recipes');
select pg_temp.ok(pg_temp.refused('select * from public.kitchens'), 'signed-out visitors cannot read kitchens');
select pg_temp.ok(pg_temp.refused('select * from public.people'), 'signed-out visitors cannot read people');
select pg_temp.ok(pg_temp.refused('select public.create_kitchen(''x'')'), 'signed-out visitors cannot make a kitchen');
select pg_temp.ok(pg_temp.refused('select public.delete_my_account()'), 'signed-out visitors cannot delete accounts');

select pg_temp.be(:ana);
insert into storage.objects (bucket_id, name) values ('profile-photos', :ana || '/me.jpg');
update public.people set photo_path = :ana || '/me.jpg' where id = :ana;
select pg_temp.ok((select photo_path is not null from public.people where id = :ana), 'someone adds their own photo');
select pg_temp.ok(pg_temp.bad(format('update public.people set photo_path = %L where id = %L', :ben || '/me.jpg', :ana)), 'nobody can use a photo from someone else''s folder');
select pg_temp.ok(pg_temp.refused(format('insert into storage.objects (bucket_id, name) values (''profile-photos'', %L)', :ben || '/me.jpg')), 'nobody can add a photo for someone else');
select pg_temp.be(:zoe);
select pg_temp.ok(not exists (select 1 from storage.objects where bucket_id = 'profile-photos'), 'a stranger sees no profile photos');
select pg_temp.ok(pg_temp.refused('delete from storage.objects where bucket_id = ''profile-photos'''), 'a stranger cannot remove a profile photo');

select pg_temp.be(:ben);
select pg_temp.ok((select count(*) from storage.objects where bucket_id = 'profile-photos') = 1, 'people in the kitchen see each other''s photos');
select pg_temp.ok(pg_temp.refused('delete from storage.objects where bucket_id = ''profile-photos''') and pg_temp.refused(format('update public.people set photo_path = null where id = %L', :ana)), 'but cannot change or remove them');
select pg_temp.ok((select count(*) from public.memberships) = 3, 'a cook sees everyone in the kitchen');
select pg_temp.ok(pg_temp.refused(format('update public.people set name = ''x'' where id = %L', :ana)), 'nobody can rename someone else');
update public.kitchens set name = 'Two Forks';
delete from public.sections where name = 'Soups';
select pg_temp.ok((select name from public.kitchens) = 'Two Forks' and (select count(*) from public.sections) = 1, 'the second cook can change the kitchen');
select pg_temp.ok((select count(*) from public.recipes) = 1 and (select count(*) from public.recipe_sections) = 0, 'removing a section keeps its recipes');
delete from public.cooked;
select pg_temp.ok((select last_made is null from public.recipes), 'undoing every dinner clears the last made date');
update public.recipes set name = 'Red lentil soup';
select pg_temp.ok((select name from public.recipes) = 'Red lentil soup', 'the second cook can change a recipe');

select pg_temp.be(:ana);
select public.delete_my_account();
select pg_temp.be(:ben);
select pg_temp.ok((select count(*) from public.kitchens) = 1 and (select count(*) from public.sections) = 1, 'the kitchen stays with the other cook');
select pg_temp.ok((select count(*) from public.recipes) = 1, 'and so do its recipes');
select public.delete_my_account();
reset role;
select pg_temp.ok(not exists (select 1 from public.kitchens where id = :'k') and not exists (select 1 from public.sections where kitchen_id = :'k'), 'a kitchen with no cook left is deleted');
select pg_temp.ok((select count(*) from auth.users) = 2 and (select count(*) from public.people) = 2, 'deleted accounts are gone, others stay');

-- Invites. Zoe cooks in her own kitchen. Gus has none.
create function pg_temp.fails(statement text) returns text language plpgsql as $$
begin execute statement; return 'nothing'; exception when others then return sqlstate; end $$;
select pg_temp.be(:zoe);
select public.make_invite(:'z', 'guest') as guest_code \gset
select public.make_invite(:'z', 'cook') as cook_code \gset
select pg_temp.ok(:'guest_code' ~ '^[2-9A-HJ-NP-Z]{10}$' and :'guest_code' <> :'cook_code', 'an invite gets its own code');
select pg_temp.ok(pg_temp.refused('select * from public.invites'), 'nobody reads the list of invites, not even its cook');
select pg_temp.ok(pg_temp.fails(format('select public.accept_invite(%L)', :'guest_code')) = 'IN002', 'a cook cannot join their own kitchen as a guest');
select pg_temp.be(:gus);
select pg_temp.ok(pg_temp.refused(format('select public.make_invite(%L, ''cook'')', :'z')), 'a stranger cannot make an invite');
select pg_temp.ok((select kitchen_name || invited_by || as_role from public.look_at_invite(:'guest_code')) = 'ZoeZoeguest', 'an invite says whose kitchen it is and which role');
select pg_temp.ok((select count(*) from public.kitchens) = 0, 'looking at an invite does not open the kitchen');
select pg_temp.ok(public.accept_invite(:'guest_code') = :'z', 'a guest joins');
select pg_temp.ok((select count(*) from public.recipes) = 1 and (select name from public.kitchens) = 'Zoe', 'and sees the recipes');
select pg_temp.ok(pg_temp.refused('update public.recipes set name = ''x'''), 'but cannot change them');
select pg_temp.ok(pg_temp.refused(format('select public.make_invite(%L, ''guest'')', :'z')), 'and cannot invite others');
select pg_temp.ok(pg_temp.fails(format('select public.look_at_invite(%L)', :'guest_code')) = 'IN001', 'an invite works once');
select pg_temp.ok(pg_temp.refused(format('delete from public.memberships where person_id = %L', :zoe)), 'a guest cannot remove the cook');
select pg_temp.be(:zoe);
select pg_temp.ok((select count(*) from public.memberships) = 2, 'the cook sees the new guest');
select pg_temp.ok(pg_temp.refused(format('delete from public.memberships where person_id = %L', :zoe)), 'a cook cannot leave the kitchen without one');
delete from public.memberships where person_id = :gus;
select pg_temp.be(:gus);
select pg_temp.ok((select count(*) from public.recipes) = 0, 'a removed guest sees nothing');
select public.create_kitchen('Gus') as g \gset
select pg_temp.ok(pg_temp.fails(format('select public.accept_invite(%L)', :'cook_code')) = 'IN003', 'someone with a kitchen cannot join another as a cook');
select public.delete_my_account();
reset role;
insert into auth.users (id, email) values (:gus, 'gus@example.com');
select pg_temp.be(:gus);
select pg_temp.ok(public.accept_invite(:'cook_code') = :'z', 'and their failed try did not use the invite up');
update public.recipes set name = 'French toast';
select pg_temp.ok((select name from public.recipes) = 'French toast', 'an invited cook can change recipes');
select public.make_invite(:'z', 'guest') as late_code \gset
reset role;
update public.invites set expires_at = now() where code = :'late_code';
select pg_temp.be(:zoe);
select pg_temp.ok(pg_temp.fails(format('select public.accept_invite(%L)', :'late_code')) = 'IN001', 'an invite runs out');
select pg_temp.be(null);
select pg_temp.ok(pg_temp.refused(format('select public.look_at_invite(%L)', :'late_code')), 'signed-out visitors cannot look at invites');

-- "Can't decide". Zoe and Gus cook together. Una has never been in their kitchen.
select '99999999-0000-0000-0000-000000000009' as una \gset
reset role;
insert into auth.users (id, email) values (:'una', 'una@example.com');
delete from public.recipes where kitchen_id = :'z';
insert into public.recipes (kitchen_id, name, last_made) values (:'z', 'Toast', now()), (:'z', 'Soup', null), (:'z', 'Tacos', now() - interval '8 days'), (:'z', 'Curry', now()), (:'z', 'Stew', now());
select array_agg(id) as dishes from public.recipes where kitchen_id = :'z' \gset
select pg_temp.be(:zoe);
select pg_temp.ok(pg_temp.fails(format('select public.start_deciding(%L, %L)', :'z', '{}')) = '22023', 'the pocket needs two recipes');
create function pg_temp.now(k uuid) returns jsonb language sql as $$ select public.decision_now(k) $$;
select public.start_deciding(:'z', :'dishes');
select pg_temp.now(:'z') ->> 'id' as d, pg_temp.now(:'z') -> 'cards' ->> 0 as c0, pg_temp.now(:'z') -> 'cards' ->> 1 as c1 \gset
select pg_temp.ok((select array_agg(name order by name) from public.recipes where id in (:'c0', :'c1')) = '{Soup,Tacos}', 'what was made this week waits its turn');
select pg_temp.ok(pg_temp.refused('select * from public.decisions'), 'nobody reads the choices directly');
select public.choose_dinner(:'d', :'c1');
select pg_temp.ok(pg_temp.now(:'z') ->> 'mine' = '1' and pg_temp.now(:'z') ->> 'kept' is null, 'a choice is kept');
select pg_temp.be(:'una');
select pg_temp.ok(pg_temp.refused(format('select public.decision_now(%L)', :'z')) and pg_temp.refused(format('select public.choose_dinner(%L, %L)', :'d', :'c0'))
  and pg_temp.refused(format('select public.pull_two_more(%L)', :'d')) and pg_temp.refused(format('select public.start_deciding(%L, %L)', :'z', :'dishes')), 'a stranger cannot look, choose or start');
select public.stop_deciding(:'d');
select pg_temp.be(:gus);
select pg_temp.ok(pg_temp.now(:'z') ->> 'mine' is null and pg_temp.now(:'z') ->> 'theirs' is null, 'the other cook cannot see it before choosing, and a stranger could not stop it');
select public.pull_two_more(:'d');
select pg_temp.ok((pg_temp.now(:'z') ->> 'swapped')::boolean and not (pg_temp.now(:'z') ->> 'more')::boolean and not (pg_temp.now(:'z') -> 'cards' ? :'c0'), 'neither brings out two more, once');
select pg_temp.now(:'z') -> 'cards' ->> 0 as n0, pg_temp.now(:'z') -> 'cards' ->> 1 as n1 \gset
select public.choose_dinner(:'d', :'c0');
select pg_temp.ok(pg_temp.now(:'z') ->> 'mine' is null, 'a late tap on a card that left changes nothing');
select public.choose_dinner(:'d', :'n1');
select pg_temp.ok(pg_temp.now(:'z') ->> 'kept' is null, 'and the first choice was cleared');
select pg_temp.be(:zoe);
select public.choose_dinner(:'d', :'n0');
select pg_temp.now(:'z') ->> 'kept' as kept \gset
select pg_temp.ok(:'kept' in ('0', '1') and pg_temp.now(:'z') ->> 'theirs' = '1', 'a split keeps one of the two');
select public.choose_dinner(:'d', :'n1');
select pg_temp.be(:gus);
select pg_temp.ok(pg_temp.now(:'z') ->> 'kept' = :'kept', 'and it is the same dinner on both phones');
select pg_temp.be(:zoe);
select public.start_deciding(:'z', :'dishes');
select pg_temp.now(:'z') ->> 'id' as d, pg_temp.now(:'z') -> 'cards' ->> 1 as c1 \gset
select pg_temp.ok(pg_temp.fails(format('select public.choose_dinner(%L, null)', :'d')) = '22023', 'whoever starts has to choose');
select pg_temp.be(:gus);
select public.choose_dinner(:'d', null);
select pg_temp.ok((pg_temp.now(:'z') ->> 'either')::boolean and pg_temp.now(:'z') ->> 'kept' is null, 'happy with either waits for the first cook');
select pg_temp.be(:zoe);
select pg_temp.ok(not (pg_temp.now(:'z') ->> 'either')::boolean, 'who is not told');
select public.choose_dinner(:'d', :'c1');
select pg_temp.ok(pg_temp.now(:'z') ->> 'kept' = '1', 'and goes with their choice');
select public.stop_deciding(:'d');
select pg_temp.ok(pg_temp.now(:'z') is null, 'a cook can put it away');
select pg_temp.be(null);
select pg_temp.ok(pg_temp.refused(format('select public.decision_now(%L)', :'z')), 'signed-out visitors cannot look');

-- Taking the other cook out. Zoe and Gus cook together, and Una joins as a guest.
select pg_temp.be(:zoe);
select public.make_invite(:'z', 'guest') as una_code \gset
select pg_temp.be(:'una');
select public.accept_invite(:'una_code');
select pg_temp.ok(pg_temp.refused(format('select public.remove_cook(%L, %L)', :'z', :zoe)), 'a guest cannot take a cook out');
select pg_temp.be(:gus);
select public.make_invite(:'z', 'cook') as way_back \gset
select public.start_deciding(:'z', :'dishes');
select pg_temp.ok(pg_temp.refused(format('select public.remove_cook(%L, %L)', :'z', :gus)), 'a cook cannot take themselves out');
select pg_temp.be(:zoe);
select public.remove_cook(:'z', :'una');
select pg_temp.ok((select count(*) from public.memberships) = 3, 'it only takes out cooks');
select count(*) as before from public.recipes \gset
select public.remove_cook(:'z', :gus);
select pg_temp.ok((select count(*) from public.memberships) = 2 and (select count(*) from public.recipes) = :before, 'a cook takes the other out, and the recipes stay');
select pg_temp.ok(pg_temp.now(:'z') is null, 'and what they were deciding is put away');
select pg_temp.be(:gus);
select pg_temp.ok((select count(*) from public.recipes) = 0 and pg_temp.refused(format('select public.remove_cook(%L, %L)', :'z', :zoe)), 'the one taken out sees nothing and cannot answer back');
select pg_temp.ok(pg_temp.fails(format('select public.accept_invite(%L)', :'way_back')) = 'IN001', 'and an invite they kept does not let them back in');
select pg_temp.be(null);
select pg_temp.ok(pg_temp.refused(format('select public.remove_cook(%L, %L)', :'z', :zoe)), 'signed-out visitors cannot take anyone out');

-- Putting sections in a new order. Zoe cooks in :z, where there's one section already.
select pg_temp.be(:zoe);
insert into public.sections (kitchen_id, name, color) values (:'z', 'Second', 'peach'), (:'z', 'Third', 'green');
create function pg_temp.sections_now(k uuid) returns text language sql as $$ select string_agg(name, ',' order by position) from public.sections where kitchen_id = k $$;
select pg_temp.sections_now(:'z') as was \gset
select public.order_sections(:'z', array(select id from public.sections where kitchen_id = :'z' and name in ('Second', 'Third') order by name desc));
select pg_temp.ok(pg_temp.sections_now(:'z') = 'Third,Second,' || replace(:'was', ',Second,Third', ''), 'a cook reorders sections, and any left out go last');
select pg_temp.be(:gus);
select pg_temp.ok(pg_temp.refused(format('select public.order_sections(%L, ''{}'')', :'z')), 'a stranger cannot reorder sections');
select pg_temp.be(null);
select pg_temp.ok(pg_temp.refused(format('select public.order_sections(%L, ''{}'')', :'z')), 'signed-out visitors cannot reorder sections');
