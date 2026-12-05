-- =====================================================================
-- petek_no_bonds — there are no BONDS any more, only the PETEK.
--
-- Until now "who is near me" had two answers: where people stand on the
-- grid (hive_cells), and who is attached to whom (hive_bonds). Two
-- members could stand side by side without a bond (a third member's
-- attachment put them there), and a plan's reach walked bonds, not
-- cells. That was one concept too many. From here on the petek is the
-- only thing:
--
--   PETEĞİM           the places touching you on the grid (ring 1)
--   PETEĞİMİN PETEĞİ  the two rings around you (ring <= 2)
--   İSTANBUL          everybody standing on your petek (the same map)
--
-- Distance is the GRID's: axial hex distance between two cells on the
-- same map. BLOCKS STILL WIN at every distance.
--
-- hive_bonds stays as a TABLE, because the claim, the admin's tools, the
-- pokes and the pushes all read it -- but it no longer says anything of
-- its own: it is kept equal to grid adjacency (minus blocked pairs) by a
-- deferred trigger on hive_cells, and backfilled here once. So every
-- "bonded" in the database and on the client now simply means "standing
-- next to each other on the petek".
--
-- Run in the Supabase SQL editor AFTER db/events_v4_plan_reach.sql.
-- Idempotent.
-- =====================================================================


-- ── Grid distance ────────────────────────────────────────────────────
create or replace function public.hive_hex_dist(q1 int, r1 int, q2 int, r2 int)
returns int
language sql
immutable
as $$
  select (abs(q1 - q2) + abs(r1 - r2) + abs((q1 + r1) - (q2 + r2))) / 2;
$$;


-- ── Is p_to within p_hops rings of p_from on the same petek? ─────────
-- Null p_hops is "anywhere on the same petek". Same signature as
-- events_v4_plan_reach.sql, so event_readable(), map_notes, push_compose
-- and event_poke_check all follow without being restated.
create or replace function public.hive_reaches(p_from uuid, p_to uuid, p_hops int)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  d int;
begin
  if p_from is null or p_to is null then return false; end if;
  if p_from = p_to then return true; end if;

  if exists (
    select 1 from public.member_blocks k
    where (k.blocker = p_from and k.blocked = p_to)
       or (k.blocker = p_to   and k.blocked = p_from)
  ) then
    return false;
  end if;

  select public.hive_hex_dist(a.q, a.r, b.q, b.r) into d
  from public.hive_cells a
  join public.hive_cells b on b.user_id = p_to and b.map_id = a.map_id
  where a.user_id = p_from;

  if d is null then return false; end if;      -- not on the same petek
  return p_hops is null or d <= p_hops;
end;
$$;

revoke all on function public.hive_reaches(uuid, uuid, int) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on function public.hive_reaches(uuid, uuid, int) from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on function public.hive_reaches(uuid, uuid, int) from authenticated';
  end if;
end $$;


-- ── The plan form's three numbers, counted on the grid ───────────────
create or replace function public.plan_reach_counts()
returns table (petek int, petek2 int, istanbul int)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with me as (
    select c.* from public.hive_cells c where c.user_id = auth.uid()
  ),
  others as (
    select public.hive_hex_dist(me.q, me.r, c.q, c.r) as d
    from me
    join public.hive_cells c on c.map_id = me.map_id and c.user_id <> me.user_id
    where not exists (
      select 1 from public.member_blocks k
      where (k.blocker = me.user_id and k.blocked = c.user_id)
         or (k.blocker = c.user_id and k.blocked = me.user_id)
    )
  )
  select
    (select count(*) from others where d <= 1)::int,
    (select count(*) from others where d <= 2)::int,
    (select count(*) from others)::int;
$$;

revoke all on function public.plan_reach_counts() from public;
grant execute on function public.plan_reach_counts() to authenticated;


-- ── hive_bonds follows the grid ──────────────────────────────────────
-- A member's bonds are exactly the members standing next to them on the
-- same map, except across a block. Internal only.
create or replace function public.hive_sync_bonds(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  me public.hive_cells%rowtype;
begin
  select * into me from public.hive_cells where user_id = p_user;

  if not found then
    delete from public.hive_bonds where a = p_user or b = p_user;
    return;
  end if;

  -- Gone: anybody no longer beside them on this map.
  delete from public.hive_bonds hb
  where (hb.a = p_user or hb.b = p_user)
    and not exists (
      select 1 from public.hive_cells c
      where c.user_id = case when hb.a = p_user then hb.b else hb.a end
        and c.map_id = me.map_id
        and public.hive_hex_dist(c.q, c.r, me.q, me.r) = 1
    );

  -- New: everybody beside them, unless one of the two blocked the other.
  insert into public.hive_bonds (a, b, map_id, locked_until)
  select least(p_user, c.user_id), greatest(p_user, c.user_id), me.map_id,
         public.hive_week_start() + 7
  from public.hive_cells c
  where c.map_id = me.map_id
    and c.user_id <> p_user
    and public.hive_hex_dist(c.q, c.r, me.q, me.r) = 1
    and not exists (
      select 1 from public.member_blocks k
      where (k.blocker = p_user and k.blocked = c.user_id)
         or (k.blocker = c.user_id and k.blocked = p_user)
    )
  on conflict (a, b) do update set map_id = excluded.map_id;
end;
$$;

revoke all on function public.hive_sync_bonds(uuid) from public;

create or replace function public.hive_cells_sync_bonds()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    perform public.hive_sync_bonds(old.user_id);
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    perform public.hive_sync_bonds(new.user_id);
  end if;
  return null;
end;
$$;

-- DEFERRED to the end of the transaction: the claim and the admin's
-- tools write cells and bonds in several statements (a merge moves a
-- whole map at once, the claim inserts its own bond afterwards without
-- ON CONFLICT), and only the end state means anything.
drop trigger if exists hive_cells_sync_bonds on public.hive_cells;
create constraint trigger hive_cells_sync_bonds
  after insert or update or delete on public.hive_cells
  deferrable initially deferred
  for each row execute function public.hive_cells_sync_bonds();


-- ── Backfill: every pair standing side by side is now joined ─────────
insert into public.hive_bonds (a, b, map_id, locked_until)
select least(x.user_id, y.user_id), greatest(x.user_id, y.user_id), x.map_id,
       public.hive_week_start() + 7
from public.hive_cells x
join public.hive_cells y
  on y.map_id = x.map_id and x.user_id < y.user_id
 and public.hive_hex_dist(x.q, x.r, y.q, y.r) = 1
where not exists (
  select 1 from public.member_blocks k
  where (k.blocker = x.user_id and k.blocked = y.user_id)
     or (k.blocker = y.user_id and k.blocked = x.user_id)
)
on conflict (a, b) do nothing;

-- And nothing joins two people who do not stand side by side.
delete from public.hive_bonds hb
where not exists (
  select 1 from public.hive_cells x
  join public.hive_cells y on y.map_id = x.map_id
  where x.user_id = hb.a and y.user_id = hb.b
    and public.hive_hex_dist(x.q, x.r, y.q, y.r) = 1
);

notify pgrst, 'reload schema';
