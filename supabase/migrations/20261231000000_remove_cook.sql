-- One cook can take another out. What they added stays, and there is always a cook left: the one who asked.
create function public.remove_cook(kitchen uuid, person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Holding the kitchen makes two cooks who remove each other at the same moment take turns, so the second is refused.
  perform 1 from public.kitchens where id = kitchen for update;
  if person = auth.uid() or not private.cooks_in(kitchen) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from public.memberships where kitchen_id = kitchen and person_id = person and role = 'cook';
  if not found then return; end if;
  -- An invite they made earlier could let them straight back in.
  delete from public.invites where kitchen_id = kitchen and made_by = person;
  delete from public.decisions where kitchen_id = kitchen and (started_by = person or joined_by = person);
end $$;
revoke all on function public.remove_cook(uuid, uuid) from public, anon;
grant execute on function public.remove_cook(uuid, uuid) to authenticated;
