-- =====================================================================
-- hive_month_reset — the petek is cleared by itself at İstanbul midnight
-- on the first of every month.
--
-- Until now this was done by hand, while the app counts down to that very
-- second and, on a member's first opening of the month, says "Petekler
-- sıfırlandı" (edition-notice.js). From here on both are true whoever is
-- awake.
--
-- What it does: takes everybody off the petek (hive_cells). The bonds go
-- with the places (hive_cells_sync_bonds). Before anything is deleted a
-- copy of every petek is taken (hive_snapshot_before_delete); if the copy
-- cannot be made, nothing is deleted. Accounts, points, plans, notes and
-- invite links are not touched: a link nobody has used yet still opens.
--
-- Once per month, whatever happens: the month is written down in
-- hive_month_resets in the same transaction. The job asks every minute
-- between 00:00 and 00:59 on the first, so one failed minute is made up
-- for by the next. After 01:00 it never runs: a late clear would throw
-- out people who had already found each other again.
--
-- RUNNING THIS FILE CLEARS NOTHING. The month it is run in is written
-- down as done, so the first reset is the next first of the month.
--
-- Run in the Supabase SQL editor AFTER db/hive_snapshots.sql, before the
-- month ends. Idempotent.
--
-- To skip a month (here February 2027), before it begins:
--   insert into public.hive_month_resets (month, note) values ('2027-02-01', 'atlandı');
-- To stop it for good:
--   select cron.unschedule('hive-month-reset');
-- =====================================================================

do $$
begin
  if not exists (select 1 from pg_trigger where tgname = 'hive_snapshot_before_delete') then
    raise exception 'Önce db/hive_snapshots.sql çalıştırılmalı: kopya alınmadan petek sıfırlanmaz.';
  end if;
end $$;

create table if not exists public.hive_month_resets (
  month    date primary key,                 -- the first of the month that began
  reset_at timestamptz not null default now(),
  members  int,                              -- how many were standing on a petek
  note     text
);
alter table public.hive_month_resets enable row level security;
revoke all on public.hive_month_resets from public, anon, authenticated;

-- The month this file is run in has already begun.
insert into public.hive_month_resets (month, note)
values (date_trunc('month', now() at time zone 'Europe/Istanbul')::date, 'dosya çalıştırıldı, sıfırlanmadı')
on conflict (month) do nothing;

-- Answers how many members were taken off, or null when it is not time or
-- this month is already done.
create or replace function public.hive_month_reset(p_now timestamptz default now())
returns int
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  ist timestamp := p_now at time zone 'Europe/Istanbul';
  m   date := date_trunc('month', ist)::date;
  n   int;
begin
  if ist >= m + interval '1 hour' then return null; end if;

  insert into public.hive_month_resets (month) values (m)
  on conflict (month) do nothing;
  if not found then return null; end if;

  delete from public.hive_cells where true;
  get diagnostics n = row_count;
  update public.hive_month_resets set members = n where month = m;
  return n;
end;
$$;
revoke all on function public.hive_month_reset(timestamptz) from public, anon, authenticated;

-- ── The petek the caller stood on as last month ended ────────────────
-- For the screen that opens a month (edition-notice.js), which shows it
-- emptying. Read off the last copy taken before the clearing, so it
-- answers the same all month. Only the caller's own petek, positions
-- relative to them like hive_map(), and a member either side of a block is
-- left out. No row for a caller who stood nowhere.
create or replace function public.hive_last_month()
returns table (
  member_id uuid, q int, r int,
  avatar_url text, avatar_hair text, avatar_hat text, avatar_accessory text, avatar_shirt text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with m as (
    select date_trunc('month', now() at time zone 'Europe/Istanbul') as b
  ),
  cut as (
    select coalesce((select x.reset_at from public.hive_month_resets x where x.month = m.b::date and x.members is not null),
                    (m.b + interval '1 hour') at time zone 'Europe/Istanbul') as upto,
           coalesce((select x.reset_at from public.hive_month_resets x where x.month = (m.b - interval '1 month')::date and x.members is not null),
                    (m.b - interval '1 month') at time zone 'Europe/Istanbul') as since
    from m
  ),
  snap as (
    select s.id from public.hive_snapshots s, cut
    where s.taken_at <= cut.upto and s.taken_at > cut.since
    order by s.id desc limit 1
  ),
  me as (
    select c.* from public.hive_snapshot_cells c join snap on snap.id = c.snapshot_id
    where c.user_id = auth.uid()
  )
  select c.user_id, c.q - me.q, c.r - me.r,
         p.avatar_url, p.avatar_hair, p.avatar_hat, p.avatar_accessory, p.avatar_shirt
  from me
  join public.hive_snapshot_cells c
    on c.snapshot_id = me.snapshot_id and c.map_id = me.map_id and c.user_id <> me.user_id
  join public.profiles p on p.id = c.user_id
  where not exists (
    select 1 from public.member_blocks k
    where (k.blocker = me.user_id and k.blocked = c.user_id)
       or (k.blocker = c.user_id and k.blocked = me.user_id)
  );
$$;
revoke all on function public.hive_last_month() from public, anon;
grant execute on function public.hive_last_month() to authenticated;

-- 21:00-21:59 UTC is 00:00-00:59 in İstanbul. The last day of a month is
-- the 28th to the 31st; the function itself knows which of them it is.
create extension if not exists pg_cron;
select cron.schedule('hive-month-reset', '* 21 28-31 * *', $$select public.hive_month_reset()$$);

notify pgrst, 'reload schema';

-- What it knows so far, and the job.
select month, reset_at, members, note from public.hive_month_resets order by month desc limit 5;
