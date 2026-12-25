-- =====================================================================
-- guncel_bank -- GÜNCEL'in haber bankası: every news item ever written
-- for the game, or simply put aside, with its real date, its sources and
-- where it has been played. Run in the Supabase SQL Editor AFTER
-- db/guncel_puzzles_v5_tema.sql. Idempotent.
--
-- One row per event. A story played as "dün oldu" today is an old story
-- next month, so the same row comes back later as a wrong card; what it
-- is on a given board is worked out from its date, never stored.
--
-- "Where it was used" is not stored here either: it is read off
-- guncel_puzzles (admin_guncel_bank() below), so it cannot disagree with
-- what was really played.
--
-- A trigger on guncel_puzzles files every dated card a saved board
-- carries and stamps its bank_id onto the card. A themed board's cards
-- have no date and are not news, so they are left out.
--
-- Admin-only, reads included: these are future boards.
-- =====================================================================

-- One spelling of an item: Turkish lowercase, letters and digits only.
create or replace function public.guncel_norm(t text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(
    lower(translate(coalesce(t, ''), 'IİĞÜŞÖÇÂÎÛâîû', 'ıiğüşöçaiuaiu')),
    '[^a-z0-9ığüşöç]', '', 'g')
$$;

-- Is b a rewording of a? At least half the words of the shorter one are
-- shared. Told apart from "another story typed into the same row".
create or replace function public.guncel_same_story(a text, b text)
returns boolean language sql immutable set search_path = '' as $$
  with wa as (select distinct public.guncel_norm(w) as w from regexp_split_to_table(coalesce(a, ''), '\s+') w),
       wb as (select distinct public.guncel_norm(w) as w from regexp_split_to_table(coalesce(b, ''), '\s+') w),
       n as (select (select count(*) from wa where w <> '') as na,
                    (select count(*) from wb where w <> '') as nb,
                    (select count(*) from wa join wb using (w) where w <> '') as shared)
  select least(na, nb) > 0 and shared * 2 >= least(na, nb) from n
$$;

create table if not exists public.guncel_bank (
  id         uuid        primary key default gen_random_uuid(),
  body       text        not null check (char_length(btrim(body)) > 0),
  body_en    text,
  event_date date        not null,          -- the day it really happened
  more       text,                          -- the rest of the story
  more_en    text,
  sources    jsonb       not null default '[]'::jsonb check (jsonb_typeof(sources) = 'array'),
  poll       jsonb       check (poll is null or jsonb_typeof(poll) = 'object'),
  tags       text[]      not null default '{}',
  note       text,                          -- for the desk only
  created_at timestamptz not null default now()
);

-- The same words on another day are another event.
create unique index if not exists guncel_bank_norm_key
  on public.guncel_bank (public.guncel_norm(body), event_date);
create index if not exists guncel_bank_date_idx on public.guncel_bank (event_date desc);

alter table public.guncel_bank enable row level security;

drop policy if exists "guncel_bank admin only" on public.guncel_bank;
create policy "guncel_bank admin only" on public.guncel_bank
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ── Every saved board files its news ──
-- A card that is new or edited brings the bank up to date (an empty field
-- never erases one that is written there). A card the save did not touch
-- only fills blanks, so re-saving an old board cannot undo an edit made
-- in the bank since.
create or replace function public.guncel_puzzle_to_bank()
returns trigger language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  c         jsonb;
  bare      jsonb;
  out_c     jsonb := '[]'::jsonb;
  old_cards jsonb := '[]'::jsonb;
  untouched boolean;
  txt       text;
  day       date;
  src       jsonb;
  pol       jsonb;
  bid       uuid;
  given     uuid;
begin
  if jsonb_typeof(new.cards) is distinct from 'array' then return new; end if;
  if tg_op = 'UPDATE' then
    if jsonb_typeof(old.cards) = 'array' then old_cards := old.cards; end if;
  end if;

  for c in select e from jsonb_array_elements(new.cards) with ordinality x(e, n) order by n loop
    bare := c - 'bank_id';
    txt  := btrim(coalesce(c ->> 'text', ''));
    if new.kind is not distinct from 'tema' or guncel_norm(txt) = ''
       or coalesce(c ->> 'date', '') !~ '^\d{4}-\d{2}-\d{2}$' then
      out_c := out_c || jsonb_build_array(bare);
      continue;
    end if;
    day := (c ->> 'date')::date;
    src := case when jsonb_typeof(c -> 'sources') = 'array' then c -> 'sources' else '[]'::jsonb end;
    pol := case when jsonb_typeof(c -> 'poll') = 'object' then c -> 'poll' end;
    untouched := exists (select 1 from jsonb_array_elements(old_cards) o where o - 'bank_id' = bare);

    given := null;
    select id into given from guncel_bank where id::text = c ->> 'bank_id';

    bid := null;
    if untouched then bid := given; end if;
    if bid is null then
      select id into bid from guncel_bank
        where guncel_norm(body) = guncel_norm(txt) and event_date = day;
    end if;
    -- Its own row, reworded or re-dated: a correction, not a new story.
    if bid is null and given is not null then
      select id into bid from guncel_bank
        where id = given
          and (guncel_norm(body) = guncel_norm(txt)
               or (event_date = day and guncel_same_story(body, txt)));
    end if;

    if bid is null then
      insert into guncel_bank (body, body_en, event_date, more, more_en, sources, poll)
      values (txt, nullif(btrim(c ->> 'text_en'), ''), day,
              nullif(btrim(c ->> 'more'), ''), nullif(btrim(c ->> 'more_en'), ''), src, pol)
      returning id into bid;
    elsif untouched then
      update guncel_bank b set
        body_en = coalesce(b.body_en, nullif(btrim(c ->> 'text_en'), '')),
        more    = coalesce(b.more,    nullif(btrim(c ->> 'more'), '')),
        more_en = coalesce(b.more_en, nullif(btrim(c ->> 'more_en'), '')),
        sources = case when b.sources = '[]'::jsonb then src else b.sources end,
        poll    = coalesce(b.poll, pol)
      where b.id = bid;
    else
      update guncel_bank b set
        body       = txt,
        event_date = day,
        body_en = coalesce(nullif(btrim(c ->> 'text_en'), ''), b.body_en),
        more    = coalesce(nullif(btrim(c ->> 'more'), ''),    b.more),
        more_en = coalesce(nullif(btrim(c ->> 'more_en'), ''), b.more_en),
        sources = case when src = '[]'::jsonb then b.sources else src end,
        poll    = coalesce(pol, b.poll)
      where b.id = bid;
    end if;
    out_c := out_c || jsonb_build_array(bare || jsonb_build_object('bank_id', bid));
  end loop;

  new.cards := out_c;
  return new;
end $$;

drop trigger if exists guncel_puzzle_to_bank on public.guncel_puzzles;
create trigger guncel_puzzle_to_bank
  before insert or update of cards on public.guncel_puzzles
  for each row execute function public.guncel_puzzle_to_bank();

-- ── The bank with its history ──
-- One jsonb value rather than rows: the API cuts a result at 1000 rows,
-- which nine cards a day reaches in four months. `uses` is every board it
-- stands on, newest first, future ones included, with what that board
-- asked, so the desk can say whether it was an answer there.
create or replace function public.admin_guncel_bank()
returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  with u as (
    select e ->> 'bank_id' as bank_id,
           jsonb_agg(jsonb_build_object('puzzle_date', p.puzzle_date, 'kind', p.kind,
                                        'answer_from', p.answer_from, 'date', e ->> 'date')
                     order by p.puzzle_date desc) as uses
    from guncel_puzzles p
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(p.cards) = 'array' then p.cards else '[]'::jsonb end) e
    where e ->> 'bank_id' is not null
    group by 1
  )
  select coalesce(jsonb_agg(to_jsonb(b) || jsonb_build_object('uses', coalesce(u.uses, '[]'::jsonb))
                            order by b.event_date desc, b.created_at desc, b.id), '[]'::jsonb)
  from guncel_bank b
  left join u on u.bank_id = b.id::text
$$;
revoke all on function public.admin_guncel_bank() from public, anon;
grant execute on function public.admin_guncel_bank() to authenticated;

-- File everything already played (the trigger does the work).
update public.guncel_puzzles set cards = cards;

notify pgrst, 'reload schema';

-- Verify:
--   select count(*), min(event_date), max(event_date) from public.guncel_bank;
