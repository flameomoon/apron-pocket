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

select pg_temp.be(:zoe);
select pg_temp.ok((select count(*) from public.kitchens) + (select count(*) from public.sections) + (select count(*) from public.memberships) = 0, 'a stranger sees nothing');
select pg_temp.ok((select count(*) from public.people) = 1, 'a stranger sees only themselves');
select pg_temp.ok(pg_temp.refused(format('insert into public.sections (kitchen_id, name, color) values (%L, ''x'', ''blue'')', :'k')), 'a stranger cannot add a section');
select public.create_kitchen('Zoe') as z \gset
insert into public.sections (kitchen_id, name, color) values (:'z', 'Hers', 'blue');
select pg_temp.ok(pg_temp.refused(format('update public.sections set kitchen_id = %L', :'k')), 'a section cannot be moved into another kitchen');

select pg_temp.be(null);
select pg_temp.ok(pg_temp.refused('select * from public.kitchens'), 'signed-out visitors cannot read kitchens');
select pg_temp.ok(pg_temp.refused('select * from public.people'), 'signed-out visitors cannot read people');
select pg_temp.ok(pg_temp.refused('select public.create_kitchen(''x'')'), 'signed-out visitors cannot make a kitchen');
select pg_temp.ok(pg_temp.refused('select public.delete_my_account()'), 'signed-out visitors cannot delete accounts');

select pg_temp.be(:ben);
select pg_temp.ok((select count(*) from public.memberships) = 3, 'a cook sees everyone in the kitchen');
select pg_temp.ok(pg_temp.refused(format('update public.people set name = ''x'' where id = %L', :ana)), 'nobody can rename someone else');
update public.kitchens set name = 'Two Forks';
delete from public.sections where name = 'Soups';
select pg_temp.ok((select name from public.kitchens) = 'Two Forks' and (select count(*) from public.sections) = 1, 'the second cook can change the kitchen');

select pg_temp.be(:ana);
select public.delete_my_account();
select pg_temp.be(:ben);
select pg_temp.ok((select count(*) from public.kitchens) = 1 and (select count(*) from public.sections) = 1, 'the kitchen stays with the other cook');
select public.delete_my_account();
reset role;
select pg_temp.ok(not exists (select 1 from public.kitchens where id = :'k') and not exists (select 1 from public.sections where kitchen_id = :'k'), 'a kitchen with no cook left is deleted');
select pg_temp.ok((select count(*) from auth.users) = 2 and (select count(*) from public.people) = 2, 'deleted accounts are gone, others stay');
