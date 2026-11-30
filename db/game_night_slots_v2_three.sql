-- =====================================================================
-- game_night_slots v2 — up to THREE games a night.
--
-- A night had two slots (0, 1); it may now carry a third (2). The third
-- is optional: a lineup of two is still a whole night, exactly as before,
-- and admin.html sends two whenever the third is empty.
--
-- Widens the slot check and redefines admin_set_game_lineup to take a
-- lineup of 2 or 3 (otherwise identical to the one in
-- db/guncel_puzzles.sql). Every game not in the lineup still gets its
-- game_day_toggles off-row, so game-locks.js and the game pages agree.
--
-- Run in the Supabase SQL editor after db/guncel_puzzles.sql. Idempotent.
-- =====================================================================

do $$
declare c record;
begin
  for c in
    select con.conname
    from pg_constraint con
    join pg_attribute att on att.attrelid = con.conrelid and att.attnum = any (con.conkey)
    where con.conrelid = 'public.game_night_slots'::regclass
      and con.contype = 'c' and att.attname = 'slot'
  loop
    execute format('alter table public.game_night_slots drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.game_night_slots
  add constraint game_night_slots_slot_check check (slot in (0, 1, 2));

create or replace function public.admin_set_game_lineup(p_date date, p_lineup text[])
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not coalesce(public.is_admin(), false) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_date is null or p_lineup is null or cardinality(p_lineup) not in (2, 3)
     or array_ndims(p_lineup) <> 1 then
    raise exception 'a date and two or three slots are required' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_lineup) g where g not in ('sozcel', 'tumcel', 'bulmaca', 'guncel'))
     or (select count(g) <> count(distinct g) from unnest(p_lineup) g) then
    raise exception 'invalid or repeated game' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(71001, p_date - date '2000-01-01');
  delete from public.game_night_slots where game_date = p_date;
  insert into public.game_night_slots (game_date, slot, game)
    select p_date, (n - 1)::smallint, g
    from unnest(p_lineup) with ordinality as slots(g, n);

  delete from public.game_day_toggles
    where game_date = p_date and game in (select g from unnest(p_lineup) g where g is not null);
  insert into public.game_day_toggles (game, game_date, disabled_by, disabled_at)
    select g, p_date, auth.uid(), now()
    from unnest(array['sozcel', 'tumcel', 'bulmaca', 'guncel']) g
    where not exists (select 1 from unnest(p_lineup) chosen where chosen = g)
    on conflict (game, game_date) do update
      set disabled_by = excluded.disabled_by, disabled_at = excluded.disabled_at;
end;
$$;

revoke all on function public.admin_set_game_lineup(date, text[]) from public;
grant execute on function public.admin_set_game_lineup(date, text[]) to authenticated;
notify pgrst, 'reload schema';
