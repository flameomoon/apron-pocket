-- A cook puts the sections in a new order. Sections left out of the list, such as one the other cook just added, go last.
create function public.order_sections(kitchen uuid, section_ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  s uuid;
begin
  -- Holding the kitchen makes two cooks who reorder at the same moment take turns.
  perform 1 from public.kitchens where id = kitchen for update;
  if not private.cooks_in(kitchen) then raise exception 'not allowed' using errcode = '42501'; end if;
  for s in
    select id from public.sections where kitchen_id = kitchen order by array_position(section_ids, id) nulls last, position
  loop
    -- The column numbers itself, so asking for a new number puts this one after all the others.
    update public.sections set position = default where id = s;
  end loop;
end $$;
revoke all on function public.order_sections(uuid, uuid[]) from public, anon;
grant execute on function public.order_sections(uuid, uuid[]) to authenticated;
