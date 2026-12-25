-- =====================================================================
-- hive_snapshots — a dated copy of EVERY petek.
--
-- The petek is cleared at the start of each month, and hive_cells only
-- ever says who stands where NOW. A cleared petek could not be read
-- again by anybody. From here on a copy is kept: every petek there is
-- (each is one map_id), who stood in it, and exactly where.
--
-- When a copy is taken:
--   gunluk    every night at 23:50 İstanbul (pg_cron)
--   silmeden  just BEFORE rows are deleted from hive_cells, or it is
--             truncated -- so clearing the petek by hand, in the SQL
--             editor or anywhere else, cannot lose it
--   elle      select public.hive_snapshot_take();
-- A petek nobody moved in since the last copy is not copied again.
--
-- Nothing deletes a copy by time. A member who deletes their account
-- leaves every copy with it (on delete cascade).
--
-- No client reads these tables: RLS is on with no policies. The admin
-- reads them through admin_hive_snapshots() and
-- admin_hive_snapshot_cells(id), or in the SQL editor.
--
-- Run in the Supabase SQL editor AFTER db/petek_no_bonds.sql.
-- Idempotent. It takes the first copy itself, at the end.
--
-- To put a copy back (its peteks, for members standing nowhere now; the
-- bonds follow by themselves, hive_cells_sync_bonds):
--   insert into public.hive_cells (user_id, map_id, q, r, joined_at)
--   select s.user_id, s.map_id, s.q, s.r, s.joined_at
--   from public.hive_snapshot_cells s
--   where s.snapshot_id = <id>
--   on conflict (user_id) do nothing;
-- =====================================================================

create table if not exists public.hive_snapshots (
  id          bigint generated always as identity primary key,
  taken_at    timestamptz not null default now(),
  reason      text        not null,
  members     int         not null,
  peteks      int         not null,
  -- What the copy looked like, so an unchanged night is not copied twice.
  fingerprint text        not null
);

create table if not exists public.hive_snapshot_cells (
  snapshot_id bigint      not null references public.hive_snapshots(id) on delete cascade,
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  map_id      uuid        not null,
  q           int         not null,
  r           int         not null,
  joined_at   timestamptz not null,
  primary key (snapshot_id, user_id)
);
create index if not exists hive_snapshot_cells_user_idx on public.hive_snapshot_cells (user_id);

-- Since when two members have stood side by side: the one thing the
-- places alone do not say.
create table if not exists public.hive_snapshot_bonds (
  snapshot_id bigint      not null references public.hive_snapshots(id) on delete cascade,
  a           uuid        not null references public.profiles(id) on delete cascade,
  b           uuid        not null references public.profiles(id) on delete cascade,
  bonded_at   timestamptz not null,
  primary key (snapshot_id, a, b)
);
create index if not exists hive_snapshot_bonds_a_idx on public.hive_snapshot_bonds (a);
create index if not exists hive_snapshot_bonds_b_idx on public.hive_snapshot_bonds (b);

alter table public.hive_snapshots      enable row level security;
alter table public.hive_snapshot_cells enable row level security;
alter table public.hive_snapshot_bonds enable row level security;
revoke all on public.hive_snapshots, public.hive_snapshot_cells, public.hive_snapshot_bonds
  from public, anon, authenticated;

-- ── Taking a copy ────────────────────────────────────────────────────
-- Answers the new copy's id, or null when there was nothing new to copy.
create or replace function public.hive_snapshot_take(p_reason text default 'elle')
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  n    int;
  maps int;
  fp   text;
  sid  bigint;
begin
  -- Two at once would copy the same petek twice.
  perform pg_advisory_xact_lock(hashtext('hive_snapshot_take'));

  -- Only members who still have a profile. Inside an account deletion
  -- this runs AFTER the profile has gone and before its cell has, and a
  -- row pointing at it would fail the whole deletion.
  select count(*), count(distinct c.map_id),
         md5(string_agg(concat_ws(',', c.user_id, c.map_id, c.q, c.r), ';' order by c.user_id))
    into n, maps, fp
  from public.hive_cells c
  where exists (select 1 from public.profiles p where p.id = c.user_id);

  if n = 0 then return null; end if;
  if fp = (select s.fingerprint from public.hive_snapshots s order by s.id desc limit 1) then
    return null;
  end if;

  insert into public.hive_snapshots (reason, members, peteks, fingerprint)
  values (p_reason, n, maps, fp)
  returning id into sid;

  insert into public.hive_snapshot_cells (snapshot_id, user_id, map_id, q, r, joined_at)
  select sid, c.user_id, c.map_id, c.q, c.r, c.joined_at
  from public.hive_cells c
  where exists (select 1 from public.profiles p where p.id = c.user_id);

  insert into public.hive_snapshot_bonds (snapshot_id, a, b, bonded_at)
  select sid, b.a, b.b, b.bonded_at
  from public.hive_bonds b
  where exists (select 1 from public.profiles p where p.id = b.a)
    and exists (select 1 from public.profiles p where p.id = b.b);

  return sid;
end;
$$;
revoke all on function public.hive_snapshot_take(text) from public, anon, authenticated;

-- ── Before anything is deleted ───────────────────────────────────────
-- Statement level: a clear of a thousand rows is one copy, not a
-- thousand. If the copy cannot be made the delete does not happen
-- either, which is the right way round for a clear.
create or replace function public.hive_snapshot_before_delete()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.hive_snapshot_take('silmeden');
  return null;
end;
$$;
revoke all on function public.hive_snapshot_before_delete() from public, anon, authenticated;

drop trigger if exists hive_snapshot_before_delete on public.hive_cells;
create trigger hive_snapshot_before_delete
  before delete on public.hive_cells
  for each statement execute function public.hive_snapshot_before_delete();

drop trigger if exists hive_snapshot_before_truncate on public.hive_cells;
create trigger hive_snapshot_before_truncate
  before truncate on public.hive_cells
  for each statement execute function public.hive_snapshot_before_delete();

-- ── Reading, for the admin ───────────────────────────────────────────
create or replace function public.admin_hive_snapshots()
returns table (id bigint, taken_at timestamptz, reason text, members int, peteks int)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select s.id, s.taken_at, s.reason, s.members, s.peteks
    from public.hive_snapshots s order by s.id desc;
end;
$$;

create or replace function public.admin_hive_snapshot_cells(p_id bigint)
returns table (
  user_id uuid, map_id uuid, q int, r int,
  first_name text, last_name text, neighborhood text, joined_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select c.user_id, c.map_id, c.q, c.r,
           p.first_name, p.last_name, p.neighborhood, c.joined_at
    from public.hive_snapshot_cells c
    join public.profiles p on p.id = c.user_id
    where c.snapshot_id = p_id
    order by c.map_id, c.r, c.q;
end;
$$;
revoke all on function public.admin_hive_snapshots() from public, anon;
revoke all on function public.admin_hive_snapshot_cells(bigint) from public, anon;
grant execute on function public.admin_hive_snapshots() to authenticated;
grant execute on function public.admin_hive_snapshot_cells(bigint) to authenticated;

-- ── The first copy, now ──────────────────────────────────────────────
select public.hive_snapshot_take('elle');

-- ── Every night at 23:50 İstanbul (20:50 UTC) ────────────────────────
-- Last on purpose: if pg_cron cannot be turned on here, everything above
-- is run without this block and still guards every delete.
create extension if not exists pg_cron;
select cron.schedule('hive-snapshot', '50 20 * * *', $$select public.hive_snapshot_take('gunluk')$$);

-- What there is so far.
select id, taken_at, reason, members, peteks from public.hive_snapshots order by id desc limit 5;
