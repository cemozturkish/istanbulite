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

-- 21:00-21:59 UTC is 00:00-00:59 in İstanbul. The last day of a month is
-- the 28th to the 31st; the function itself knows which of them it is.
create extension if not exists pg_cron;
select cron.schedule('hive-month-reset', '* 21 28-31 * *', $$select public.hive_month_reset()$$);

-- What it knows so far, and the job.
select month, reset_at, members, note from public.hive_month_resets order by month desc limit 5;
