-- =====================================================================
-- events_v5_ranges — an evening can run over SEVERAL DAYS.
--
-- A sergi open from Thursday to Sunday is not four evenings, and it is
-- not one: it is one thing the reader can go to on ANY of those days.
-- `end_date` is the moment its last day ends (the admin's form writes
-- 23:59 İstanbul on the day picked); null is every evening there has ever
-- been -- one day, at event_date.
--
-- The home screen shows a running range as TODAY's (its mark is today's,
-- it stands under today in the agenda), the card prints the span on its
-- calendar leaf ("4–7 / 4 GÜN"), and the month sheet draws the band
-- across its days. Only the admin's city evenings carry one: a member's
-- plan is one day, here and now (the check below).
--
-- Run in the Supabase SQL editor AFTER db/events_v2_plans.sql.
-- Idempotent.
-- =====================================================================

alter table public.events add column if not exists end_date timestamptz;

alter table public.events drop constraint if exists events_end_date_check;
alter table public.events add constraint events_end_date_check
  check (end_date is null
         or (end_date >= event_date and coalesce(audience, 'city') <> 'petek'));

create index if not exists events_end_date_idx on public.events (end_date)
  where end_date is not null;
