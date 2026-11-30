-- =====================================================================
-- ADMIN v3: putting a member on a petek (admin.html -> Petek)
--
-- v2 (db/admin_hive_v2_move.sql) moves somebody who is already standing
-- on a petek around THAT petek. This file lets the admin put anybody
-- anywhere — including a member who has never been attached to anyone:
--
--   admin_hive_place(member, map, q, r)
--     Puts the member on an EMPTY place of an existing petek. They are
--     attached to everybody they stand beside there (except where either
--     has blocked the other), exactly as a v2 move attaches.
--     A member standing on ANOTHER petek is taken off it first (their
--     bonds there break, that petek is tidied and re-split like after a
--     removal). Moving within the same petek is v2's job (same_map).
--
--   admin_hive_pair(a, b)
--     Starts a NEW petek out of two members who are on none: a at (0,0),
--     b beside it, one bond.
--
-- A bond made here is locked for this week, like any bond a member
-- makes with a code; the admin ignores that lock, members do not.
--
-- Statuses (worded by admin.html, PK_PLACE_ERR):
--   ok        — done
--   no_map    — that petek no longer exists
--   taken     — somebody already stands there
--   same_map  — the member is already on this petek (drag it instead)
--   alone     — nobody (who has not blocked them) would stand beside them
--   placed    — (pair) one of the two is already on a petek
--   blocked   — (pair) one of the two has blocked the other
--   self      — (pair) the same member twice
--
-- Run in the Supabase SQL editor AFTER db/admin_hive.sql and
-- db/admin_hive_v2_move.sql. Idempotent.
-- =====================================================================

create or replace function public.admin_hive_place(p_member uuid, p_map uuid, p_q int, p_r int)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  old_map uuid;
  nb      uuid;
  wk      date := public.hive_week_start();
begin
  if not public.is_admin() then
    raise exception 'not admin' using errcode = '42501';
  end if;
  if p_member is null or p_map is null or p_q is null or p_r is null then
    raise exception 'admin_hive_place: member, map and place are required' using errcode = '22004';
  end if;

  -- Nobody else may claim a seat on the target petek meanwhile.
  perform 1 from public.hive_cells c where c.map_id = p_map for update;
  if not found then
    return 'no_map';
  end if;

  select c.map_id into old_map from public.hive_cells c where c.user_id = p_member;
  if old_map = p_map then
    return 'same_map';
  end if;

  if exists (select 1 from public.hive_cells c
             where c.map_id = p_map and c.q = p_q and c.r = p_r) then
    return 'taken';
  end if;

  if not exists (
    select 1 from public.hive_cells c
    where c.map_id = p_map
      and public.hive_adjacent(c.q, c.r, p_q, p_r)
      and not public.hive_pair_blocked(p_member, c.user_id)
  ) then
    return 'alone';
  end if;

  -- Off the petek they were on, if any.
  if old_map is not null then
    delete from public.hive_bonds b where b.a = p_member or b.b = p_member;
    delete from public.hive_cells c where c.user_id = p_member;
    perform public.hive_tidy_map(old_map);
  end if;

  insert into public.hive_cells (user_id, map_id, q, r)
  values (p_member, p_map, p_q, p_r);

  for nb in
    select c.user_id from public.hive_cells c
    where c.map_id = p_map
      and c.user_id <> p_member
      and public.hive_adjacent(c.q, c.r, p_q, p_r)
  loop
    continue when public.hive_pair_blocked(p_member, nb);
    insert into public.hive_bonds (a, b, map_id, locked_until)
    values (least(p_member, nb), greatest(p_member, nb), p_map, wk + 7)
    on conflict (a, b) do nothing;
  end loop;

  return 'ok';
end;
$$;

create or replace function public.admin_hive_pair(p_a uuid, p_b uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  m  uuid := gen_random_uuid();
  wk date := public.hive_week_start();
begin
  if not public.is_admin() then
    raise exception 'not admin' using errcode = '42501';
  end if;
  if p_a is null or p_b is null then
    raise exception 'admin_hive_pair: two members are required' using errcode = '22004';
  end if;
  if p_a = p_b then
    return 'self';
  end if;
  if exists (select 1 from public.hive_cells c where c.user_id in (p_a, p_b)) then
    return 'placed';
  end if;
  if public.hive_pair_blocked(p_a, p_b) then
    return 'blocked';
  end if;

  insert into public.hive_cells (user_id, map_id, q, r) values (p_a, m, 0, 0);
  insert into public.hive_cells (user_id, map_id, q, r) values (p_b, m, 1, 0);
  insert into public.hive_bonds (a, b, map_id, locked_until)
  values (least(p_a, p_b), greatest(p_a, p_b), m, wk + 7);

  return 'ok';
end;
$$;

revoke all on function public.admin_hive_place(uuid, uuid, int, int) from public;
revoke all on function public.admin_hive_pair(uuid, uuid) from public;
grant execute on function public.admin_hive_place(uuid, uuid, int, int) to authenticated;
grant execute on function public.admin_hive_pair(uuid, uuid) to authenticated;
