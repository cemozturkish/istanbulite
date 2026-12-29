-- =====================================================================
-- Profile items: what stands on a member's page is what they put there.
--
-- The page used to fill itself: the last day played, every evening they
-- put on, every week they finished in the first five. Now it is up to six
-- pieces, each chosen by the member, in their own order, all optional.
--
--   profile_items  jsonb  null: nothing arranged yet (the answers already
--                         in profile_prompts are shown, nothing else).
--                         Otherwise an array of at most 6 objects:
--     { t: 'prompt', q, a }  a question (PROFILE_PROMPTS' id) answered,
--                            1-160 characters
--     { t: 'event', id }     an evening they put on (events.id)
--     { t: 'won', k }        a place they finished in: 'week:2026-11-16',
--                            'month:2026-12', or 'year' (as a member)
--     { t: 'games' }         the last day they played
--
-- An event and a place are only pointed at. Whoever opens the page looks
-- them up through their own session, so a plan that does not reach them
-- stays unseen (event_readable) and a place that was never won prints
-- nothing.
--
-- Written by the member through the ordinary "update your own row"
-- policy. profile_prompts stays and goes on being written with the first
-- three answers, for an app that has not been updated.
--
-- Until this has been run the client offers questions only, kept in
-- profile_prompts as before.
--
-- Run this after profile_prompts.sql. It's idempotent.
-- =====================================================================

create or replace function public.profile_item_ok(e jsonb)
returns boolean
language sql
immutable
as $$
  select coalesce(case
    when jsonb_typeof(e) <> 'object' then false
    -- Nothing may ride along in a key nobody reads.
    when e ->> 't' = 'prompt' then
      (e - 't' - 'q' - 'a') = '{}'::jsonb
      and jsonb_typeof(e -> 'q') = 'string' and jsonb_typeof(e -> 'a') = 'string'
      and char_length(e ->> 'q') between 1 and 40
      and char_length(btrim(e ->> 'a')) >= 1 and char_length(e ->> 'a') <= 160
    when e ->> 't' = 'event' then
      (e - 't' - 'id') = '{}'::jsonb
      and (e ->> 'id') ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    when e ->> 't' = 'won' then
      (e - 't' - 'k') = '{}'::jsonb
      and (e ->> 'k') ~ '^(week:[0-9]{4}-[0-9]{2}-[0-9]{2}|month:[0-9]{4}-[0-9]{2}|year)$'
    when e ->> 't' = 'games' then (e - 't') = '{}'::jsonb
    else false
  end, false);
$$;

create or replace function public.profile_items_ok(p jsonb)
returns boolean
language sql
immutable
as $$
  select case
    when p is null then true
    when jsonb_typeof(p) <> 'array' then false
    when jsonb_array_length(p) > 6 then false
    else not exists (
      select 1 from jsonb_array_elements(p) e where not public.profile_item_ok(e)
    )
  end;
$$;

alter table public.profiles
  add column if not exists profile_items jsonb;

alter table public.profiles drop constraint if exists profiles_profile_items_ok;
alter table public.profiles
  add constraint profiles_profile_items_ok check (public.profile_items_ok(profile_items));

notify pgrst, 'reload schema';
