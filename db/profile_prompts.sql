-- =====================================================================
-- Profile tags + prompts: what a member says about themselves.
--
-- A profile used to be the avatar, the district and the numbers. It now
-- reads like a card you could walk up to somebody about: up to eight
-- short TAGS ("vapur", "tavla", "Kadıköy çarşısı") and three PROMPTS --
-- a question picked from the app's own list, answered in the member's
-- own words ("Vapurda hep oturduğum yer" -> "Arka güverte, sağ taraf").
--
--   profile_tags     text[]  at most 8, each 1-24 characters
--   show_birthplace  boolean the one tag the app writes itself, from
--                            birth_neighborhood: "ÜSKÜDAR DOĞUMLU" /
--                            "BORN IN ÜSKÜDAR", or "UZAKTA DOĞMA" /
--                            "BORN AWAY" for istanbul_disi. Off by
--                            default; the member turns it on.
--   profile_prompts  jsonb   an array of at most 3 objects { q, a }:
--                            q = the prompt's id (the list lives in
--                                profile-card.js, PROFILE_PROMPTS),
--                            a = the answer, 1-160 characters.
--
-- All three are written by the member themselves through the ordinary "update your own
-- row" policy: protect_profile_columns does not touch any of them.
-- Read by every signed-in member, like the rest of profiles. Anything
-- objectionable is reported from the foot of the profile sheet
-- (report_member, db/member_reports.sql), the same door a plan uses.
--
-- Until this has been run the client reads none of them and shows no
-- editor (profile-card.js checks that the row carries profile_prompts).
--
-- Run this in the Supabase SQL editor. It's idempotent.
-- =====================================================================

create or replace function public.profile_tags_ok(t text[])
returns boolean
language sql
immutable
as $$
  select coalesce(cardinality(t), 0) <= 8
     and not exists (
       select 1 from unnest(coalesce(t, '{}'::text[])) x
       where x is null or char_length(btrim(x)) < 1 or char_length(x) > 24
     );
$$;

create or replace function public.profile_prompts_ok(p jsonb)
returns boolean
language sql
immutable
as $$
  select jsonb_typeof(p) = 'array'
     and jsonb_array_length(p) <= 3
     and not exists (
       select 1 from jsonb_array_elements(p) e
       where jsonb_typeof(e) <> 'object'
          or jsonb_typeof(e -> 'q') is distinct from 'string'
          or jsonb_typeof(e -> 'a') is distinct from 'string'
          or char_length(e ->> 'q') not between 1 and 40
          or char_length(btrim(e ->> 'a')) < 1
          or char_length(e ->> 'a') > 160
     );
$$;

alter table public.profiles
  add column if not exists profile_tags text[] not null default '{}';
alter table public.profiles
  add column if not exists show_birthplace boolean not null default false;
alter table public.profiles
  add column if not exists profile_prompts jsonb not null default '[]'::jsonb;

alter table public.profiles drop constraint if exists profiles_profile_tags_ok;
alter table public.profiles
  add constraint profiles_profile_tags_ok check (public.profile_tags_ok(profile_tags));

alter table public.profiles drop constraint if exists profiles_profile_prompts_ok;
alter table public.profiles
  add constraint profiles_profile_prompts_ok check (public.profile_prompts_ok(profile_prompts));
