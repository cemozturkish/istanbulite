-- =====================================================================
-- İKİLEM, the fifth game: four this-or-that polls a day, and the points
-- go to whoever answers with the city.
--
-- Run in the Supabase SQL editor after db/game_night_slots_v2_three.sql
-- and db/petek_no_bonds.sql. Idempotent.
--
-- What it keeps:
--   ikilem_questions     the bank: a question and its two sides. A question
--                        asked again is the SAME row, so the old answer
--                        ("Ekim ayında Vapur %71 almıştı") is found by id.
--   ikilem_puzzles       one row per day: the theme the four share.
--   ikilem_puzzle_polls  which question stands in which of its four places.
--   ikilem_votes         one answer per member per poll, never changed.
--
-- No member reads any of these tables. Everything goes through functions,
-- because what somebody may know depends on what they have answered:
--   ikilem_board(date)   the day as the caller may see it. How a poll split
--                        is in it only once the caller has answered it; an
--                        open poll carries a clue instead: what those who
--                        gave the caller's own last answer said here. No
--                        clue has fewer than five people behind it.
--   ikilem_vote(...)     answers one poll, says whether the caller stood
--                        with the majority at that moment (a tie scores),
--                        and writes the day's row in game_results.
--   ikilem_petek(date)   what the people on the caller's own petek said, on
--                        the polls the caller has answered. Blocks win.
--
-- THE FIRST ANSWER IS THE ADMIN'S (`opening`): given while the day is being
-- written, so nobody finds an empty poll. It counts in the split like
-- anybody's and scores nothing.
--
-- game_results for this game: attempts = 10 × polls answered + polls with
-- the majority (43 is all four answered, three with the city), `won` always
-- false, so no "first solver" bonus is handed out for an opinion. Three
-- points a poll (scoreboard.js, pointsFor).
-- =====================================================================

create table if not exists public.ikilem_questions (
  id         uuid        primary key default gen_random_uuid(),
  q_tr       text        not null check (char_length(btrim(q_tr)) between 1 and 60),
  q_en       text        check (char_length(q_en) <= 60),
  a_tr       text        not null check (char_length(btrim(a_tr)) between 1 and 24),
  a_en       text        check (char_length(a_en) <= 24),
  b_tr       text        not null check (char_length(btrim(b_tr)) between 1 and 24),
  b_en       text        check (char_length(b_en) <= 24),
  created_at timestamptz not null default now()
);

create table if not exists public.ikilem_puzzles (
  puzzle_date date        primary key,
  theme_tr    text        not null check (char_length(btrim(theme_tr)) between 1 and 40),
  theme_en    text        check (char_length(theme_en) <= 40),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.ikilem_puzzle_polls (
  puzzle_date date     not null references public.ikilem_puzzles(puzzle_date) on delete cascade,
  slot        smallint not null check (slot between 0 and 3),
  question_id uuid     not null references public.ikilem_questions(id),
  primary key (puzzle_date, slot),
  unique (puzzle_date, question_id)
);
create index if not exists ikilem_puzzle_polls_question on public.ikilem_puzzle_polls (question_id, puzzle_date);

create table if not exists public.ikilem_votes (
  puzzle_date date        not null,
  slot        smallint    not null,
  user_id     uuid        not null references public.profiles(id) on delete cascade,
  choice      smallint    not null check (choice in (0, 1)),
  hit         boolean     not null default false,
  opening     boolean     not null default false,
  created_at  timestamptz not null default clock_timestamp(),
  primary key (puzzle_date, slot, user_id),
  foreign key (puzzle_date, slot) references public.ikilem_puzzle_polls (puzzle_date, slot)
);
create index if not exists ikilem_votes_user on public.ikilem_votes (user_id, puzzle_date);

-- RLS on and no policy at all: the functions below are the only way in.
alter table public.ikilem_questions    enable row level security;
alter table public.ikilem_puzzles      enable row level security;
alter table public.ikilem_puzzle_polls enable row level security;
alter table public.ikilem_votes        enable row level security;
revoke all on public.ikilem_questions, public.ikilem_puzzles,
  public.ikilem_puzzle_polls, public.ikilem_votes from anon, authenticated;

create or replace function public.ikilem_today()
returns date language sql stable set search_path = public, pg_temp
as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

-- How one poll stands: [a, b].
create or replace function public.ikilem_split(p_date date, p_slot smallint)
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  select jsonb_build_array(count(*) filter (where choice = 0), count(*) filter (where choice = 1))
  from public.ikilem_votes where puzzle_date = p_date and slot = p_slot
$$;

-- The last time the same question was asked before this day, or null.
create or replace function public.ikilem_was(p_question uuid, p_date date)
returns jsonb language sql stable security definer set search_path = public, pg_temp
as $$
  select jsonb_build_object('date', pp.puzzle_date, 'n', public.ikilem_split(pp.puzzle_date, pp.slot))
  from public.ikilem_puzzle_polls pp
  where pp.question_id = p_question and pp.puzzle_date < p_date
    and exists (select 1 from public.ikilem_votes v
                where v.puzzle_date = pp.puzzle_date and v.slot = pp.slot and not v.opening)
  order by pp.puzzle_date desc limit 1
$$;
revoke all on function public.ikilem_split(date, smallint) from public, anon, authenticated;
revoke all on function public.ikilem_was(uuid, date) from public, anon, authenticated;

-- ── The day, as the caller may see it ──
create or replace function public.ikilem_board(p_date date)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp
as $$
declare
  me uuid := auth.uid();
  z  record;
begin
  if me is null then return null; end if;
  -- Tomorrow's questions are nobody's but the admin's.
  if p_date > public.ikilem_today() and not coalesce(public.is_admin(), false) then return null; end if;
  select * into z from public.ikilem_puzzles where puzzle_date = p_date;
  if not found then return null; end if;
  return jsonb_build_object(
    'date', p_date, 'theme_tr', z.theme_tr, 'theme_en', z.theme_en,
    'polls', (
      select jsonb_agg(jsonb_build_object(
        'slot', pp.slot,
        'q_tr', q.q_tr, 'q_en', q.q_en, 'a_tr', q.a_tr, 'a_en', q.a_en, 'b_tr', q.b_tr, 'b_en', q.b_en,
        'mine', mv.choice, 'hit', coalesce(mv.hit, false), 'opening', coalesce(mv.opening, false),
        'at', mv.created_at,
        'n', case when mv.choice is not null then public.ikilem_split(p_date, pp.slot) end,
        'voters', (select count(*) from public.ikilem_votes v where v.puzzle_date = p_date and v.slot = pp.slot),
        'was', public.ikilem_was(pp.question_id, p_date),
        'clue', case when mv.choice is null then (
          -- Read off the caller's newest answer that has enough people behind it.
          select jsonb_build_object('slot', o.slot, 'choice', o.choice, 'n', jsonb_build_array(c.a, c.b))
          from public.ikilem_votes o
          cross join lateral (
            select count(*) filter (where there.choice = 0) as a, count(*) filter (where there.choice = 1) as b
            from public.ikilem_votes same
            join public.ikilem_votes there
              on there.puzzle_date = p_date and there.slot = pp.slot and there.user_id = same.user_id
            where same.puzzle_date = p_date and same.slot = o.slot and same.choice = o.choice
          ) c
          where o.puzzle_date = p_date and o.user_id = me and c.a + c.b >= 5
          order by o.created_at desc limit 1) end
      ) order by pp.slot)
      from public.ikilem_puzzle_polls pp
      join public.ikilem_questions q on q.id = pp.question_id
      left join public.ikilem_votes mv
        on mv.puzzle_date = p_date and mv.slot = pp.slot and mv.user_id = me
      where pp.puzzle_date = p_date));
end;
$$;

-- ── Answering ──
-- Returns the board again, with a status: 'ok', 'had' (already answered,
-- the first answer stands) or 'closed' (not today's poll).
create or replace function public.ikilem_vote(p_date date, p_slot int, p_choice int)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  me    uuid := auth.uid();
  seed  text := to_char(p_date, 'YYYY-FMMM-FMDD');
  n     jsonb;
  won   boolean;
  score int;
begin
  if me is null then raise exception 'sign in' using errcode = '42501'; end if;
  if p_choice is null or p_choice not in (0, 1) then
    raise exception 'one side or the other' using errcode = '22023';
  end if;
  if p_date is distinct from public.ikilem_today()
     or not exists (select 1 from public.ikilem_puzzle_polls where puzzle_date = p_date and slot = p_slot) then
    return coalesce(public.ikilem_board(p_date), '{}'::jsonb) || '{"status":"closed"}';
  end if;
  -- One answer at a time per day: the split each is judged against, and the
  -- member's own running score, are both read after a write.
  perform pg_advisory_xact_lock(71005, p_date - date '2000-01-01');
  insert into public.ikilem_votes (puzzle_date, slot, user_id, choice)
    values (p_date, p_slot, me, p_choice) on conflict do nothing;
  if not found then return public.ikilem_board(p_date) || '{"status":"had"}'; end if;
  n := public.ikilem_split(p_date, p_slot::smallint);
  won := (n ->> p_choice)::int >= (n ->> (1 - p_choice))::int;
  update public.ikilem_votes set hit = won
    where puzzle_date = p_date and slot = p_slot and user_id = me;

  select 10 * count(*) + count(*) filter (where hit) into score
    from public.ikilem_votes where puzzle_date = p_date and user_id = me;
  update public.game_results set attempts = score, won = false
    where user_id = me and game = 'ikilem' and date::text = seed;
  if not found then
    insert into public.game_results (user_id, game, date, attempts, won, neighborhood)
      select me, 'ikilem', seed, score, false, neighborhood from public.profiles where id = me;
  end if;
  return public.ikilem_board(p_date) || '{"status":"ok"}';
end;
$$;

-- ── The petek's answers ──
-- Only people standing on the caller's own map, and only on the polls the
-- caller has answered: before that it would be the answer sheet.
create or replace function public.ikilem_petek(p_date date)
returns table (member_id uuid, slot smallint, choice smallint)
language sql stable security definer set search_path = public, pg_temp
as $$
  select v.user_id, v.slot, v.choice
  from public.hive_cells me
  join public.hive_cells c on c.map_id = me.map_id and c.user_id <> me.user_id
  join public.ikilem_votes v on v.user_id = c.user_id and v.puzzle_date = p_date
  where me.user_id = auth.uid()
    and exists (select 1 from public.ikilem_votes mine
                where mine.user_id = me.user_id and mine.puzzle_date = p_date and mine.slot = v.slot)
    and not exists (
      select 1 from public.member_blocks k
      where (k.blocker = me.user_id and k.blocked = c.user_id)
         or (k.blocker = c.user_id and k.blocked = me.user_id))
$$;

-- ── The desk ──
create or replace function public.ikilem_need_admin()
returns void language plpgsql stable set search_path = public, pg_temp
as $$ begin
  if auth.uid() is null or not coalesce(public.is_admin(), false) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
end $$;

-- One day whole: for the form, and for the Instagram post.
create or replace function public.admin_ikilem_day(p_date date)
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp
as $$ begin
  perform public.ikilem_need_admin();
  return (select jsonb_build_object(
    'date', z.puzzle_date, 'theme_tr', z.theme_tr, 'theme_en', z.theme_en,
    'players', (select count(distinct user_id) from public.ikilem_votes where puzzle_date = p_date),
    'members', (select count(distinct user_id) from public.ikilem_votes where puzzle_date = p_date and not opening),
    'polls', (select jsonb_agg(jsonb_build_object(
        'slot', pp.slot, 'id', q.id,
        'q_tr', q.q_tr, 'q_en', q.q_en, 'a_tr', q.a_tr, 'a_en', q.a_en, 'b_tr', q.b_tr, 'b_en', q.b_en,
        'open', (select choice from public.ikilem_votes v where v.puzzle_date = p_date and v.slot = pp.slot and v.opening limit 1),
        'n', public.ikilem_split(p_date, pp.slot),
        'was', public.ikilem_was(pp.question_id, p_date)) order by pp.slot)
      from public.ikilem_puzzle_polls pp join public.ikilem_questions q on q.id = pp.question_id
      where pp.puzzle_date = p_date))
  from public.ikilem_puzzles z where z.puzzle_date = p_date);
end $$;

-- The days there are, newest first; `opened` is how many of the four
-- already have the admin's first answer.
create or replace function public.admin_ikilem_days()
returns table (puzzle_date date, theme_tr text, opened int, members int)
language plpgsql stable security definer set search_path = public, pg_temp
as $$ begin
  perform public.ikilem_need_admin();
  return query select z.puzzle_date, z.theme_tr,
    (select count(*)::int from public.ikilem_votes v where v.puzzle_date = z.puzzle_date and v.opening),
    (select count(distinct v.user_id)::int from public.ikilem_votes v where v.puzzle_date = z.puzzle_date and not v.opening)
  from public.ikilem_puzzles z order by z.puzzle_date desc;
end $$;

-- The bank: every question, when it was asked and how it split each time.
create or replace function public.admin_ikilem_bank()
returns jsonb language plpgsql stable security definer set search_path = public, pg_temp
as $$ begin
  perform public.ikilem_need_admin();
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', q.id, 'q_tr', q.q_tr, 'q_en', q.q_en, 'a_tr', q.a_tr, 'a_en', q.a_en, 'b_tr', q.b_tr, 'b_en', q.b_en,
      'used', coalesce((select jsonb_agg(jsonb_build_object('date', pp.puzzle_date,
                  'n', public.ikilem_split(pp.puzzle_date, pp.slot)) order by pp.puzzle_date desc)
                from public.ikilem_puzzle_polls pp where pp.question_id = q.id), '[]'::jsonb))
    order by q.created_at desc) from public.ikilem_questions q), '[]'::jsonb);
end $$;

-- Saving a day: the theme, four polls and the admin's own first answers.
-- p_polls: [{ id|null, q_tr, q_en, a_tr, a_en, b_tr, b_en, open: 0|1|null } ×4].
-- A poll with an id whose words are unchanged is that question again; with
-- changed words it is corrected in place if no other day asked it, and is a
-- new question if one did (the old day keeps the words it was asked in).
-- Once a member has answered, the four questions stand: only their words
-- (a typo) and the theme can still be corrected, and the first answers stay.
create or replace function public.admin_ikilem_save(p_date date, p_theme_tr text, p_theme_en text, p_polls jsonb)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$
declare
  k      int;
  p      jsonb;
  qid    uuid;
  was    uuid;
  ids    uuid[] := '{}';
  played boolean;
  f      text[];
begin
  perform public.ikilem_need_admin();
  if p_date is null or jsonb_typeof(p_polls) is distinct from 'array' or jsonb_array_length(p_polls) <> 4 then
    raise exception 'four polls are required' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(71005, p_date - date '2000-01-01');
  played := exists (select 1 from public.ikilem_votes where puzzle_date = p_date and not opening);

  for k in 0..3 loop
    p := p_polls -> k;
    f := array[btrim(p ->> 'q_tr'), nullif(btrim(p ->> 'q_en'), ''), btrim(p ->> 'a_tr'),
               nullif(btrim(p ->> 'a_en'), ''), btrim(p ->> 'b_tr'), nullif(btrim(p ->> 'b_en'), '')];
    qid := nullif(p ->> 'id', '')::uuid;
    if qid is not null and not exists (select 1 from public.ikilem_questions q where q.id = qid
         and q.q_tr = f[1] and q.a_tr = f[3] and q.b_tr = f[5]) then
      -- The Turkish words changed.
      if exists (select 1 from public.ikilem_puzzle_polls pp where pp.question_id = qid and pp.puzzle_date <> p_date) then
        if played then raise exception 'ikilem_played' using errcode = 'P0001'; end if;
        qid := null;
      end if;
    end if;
    if qid is null then
      select id into qid from public.ikilem_questions
        where lower(q_tr) = lower(f[1]) and lower(a_tr) = lower(f[3]) and lower(b_tr) = lower(f[5]) limit 1;
    end if;
    if qid is null then
      insert into public.ikilem_questions (q_tr, q_en, a_tr, a_en, b_tr, b_en)
        values (f[1], f[2], f[3], f[4], f[5], f[6]) returning id into qid;
    else
      update public.ikilem_questions set q_tr = f[1], q_en = f[2], a_tr = f[3], a_en = f[4], b_tr = f[5], b_en = f[6]
        where id = qid;
    end if;
    if qid = any (ids) then raise exception 'ikilem_twice' using errcode = 'P0001'; end if;
    ids := ids || qid;
    if played then
      select question_id into was from public.ikilem_puzzle_polls where puzzle_date = p_date and slot = k;
      if was is distinct from qid then raise exception 'ikilem_played' using errcode = 'P0001'; end if;
    end if;
  end loop;

  insert into public.ikilem_puzzles (puzzle_date, theme_tr, theme_en)
    values (p_date, btrim(p_theme_tr), nullif(btrim(p_theme_en), ''))
    on conflict (puzzle_date) do update
      set theme_tr = excluded.theme_tr, theme_en = excluded.theme_en, updated_at = now();
  if played then return; end if;

  delete from public.ikilem_votes where puzzle_date = p_date;
  delete from public.ikilem_puzzle_polls where puzzle_date = p_date;
  insert into public.ikilem_puzzle_polls (puzzle_date, slot, question_id)
    select p_date, (n - 1)::smallint, id from unnest(ids) with ordinality as u(id, n);
  insert into public.ikilem_votes (puzzle_date, slot, user_id, choice, opening)
    select p_date, (n - 1)::smallint, auth.uid(), (e ->> 'open')::smallint, true
    from jsonb_array_elements(p_polls) with ordinality as u(e, n)
    where e ->> 'open' in ('0', '1');
end $$;

-- A day nobody has played yet can be taken back; its questions stay.
create or replace function public.admin_ikilem_delete(p_date date)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$ begin
  perform public.ikilem_need_admin();
  if exists (select 1 from public.ikilem_votes where puzzle_date = p_date and not opening) then
    raise exception 'ikilem_played' using errcode = 'P0001';
  end if;
  delete from public.ikilem_votes where puzzle_date = p_date;
  delete from public.ikilem_puzzles where puzzle_date = p_date;
end $$;

-- A question no day has asked can leave the bank.
create or replace function public.admin_ikilem_forget(p_id uuid)
returns void language plpgsql security definer set search_path = public, pg_temp
as $$ begin
  perform public.ikilem_need_admin();
  delete from public.ikilem_questions where id = p_id;
end $$;

do $$
declare f text;
begin
  foreach f in array array['ikilem_today()', 'ikilem_board(date)', 'ikilem_vote(date,int,int)', 'ikilem_petek(date)',
    'ikilem_need_admin()', 'admin_ikilem_day(date)', 'admin_ikilem_days()', 'admin_ikilem_bank()',
    'admin_ikilem_save(date,text,text,jsonb)', 'admin_ikilem_delete(date)', 'admin_ikilem_forget(uuid)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- ── Let 'ikilem' through every fence a game key stands behind ──
-- Found by the column they check, never by name (see db/guncel_puzzles.sql).
do $$
declare
  r record;
  state_was_fenced boolean := false;
begin
  for r in
    select c.conrelid::regclass as tbl, c.conname, c.conrelid
    from pg_constraint c
    where c.contype = 'c'
      and c.conrelid in (
        select t::oid from unnest(array[
          to_regclass('public.game_results'), to_regclass('public.game_day_toggles'),
          to_regclass('public.game_night_slots'), to_regclass('public.game_state')]) as t where t is not null)
      and exists (select 1 from pg_attribute a
        where a.attrelid = c.conrelid and a.attname = 'game' and a.attnum = any (c.conkey))
  loop
    if r.conrelid = to_regclass('public.game_state')::oid then state_was_fenced := true; end if;
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
  end loop;
  alter table public.game_results add constraint game_results_game_check
    check (game in ('sozcel', 'bulmaca', 'tumcel', 'guncel', 'ikilem', 'baglantilar'));
  alter table public.game_day_toggles add constraint game_day_toggles_game_check
    check (game in ('sozcel', 'tumcel', 'bulmaca', 'guncel', 'ikilem'));
  alter table public.game_night_slots add constraint game_night_slots_game_check
    check (game in ('sozcel', 'tumcel', 'bulmaca', 'guncel', 'ikilem'));
  if state_was_fenced then
    execute 'alter table public.game_state add constraint game_state_game_check
      check (game in (''sozcel'', ''bulmaca'', ''tumcel'', ''guncel'', ''ikilem'', ''baglantilar''))';
  end if;
end $$;

-- ── The lineup save, now knowing five games ──
-- Otherwise the one in db/game_night_slots_v2_three.sql.
create or replace function public.admin_set_game_lineup(p_date date, p_lineup text[])
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  games constant text[] := array['sozcel', 'tumcel', 'bulmaca', 'guncel', 'ikilem'];
begin
  if auth.uid() is null or not coalesce(public.is_admin(), false) then
    raise exception 'admin access required' using errcode = '42501';
  end if;
  if p_date is null or p_lineup is null or cardinality(p_lineup) not in (2, 3)
     or array_ndims(p_lineup) <> 1 then
    raise exception 'a date and two or three slots are required' using errcode = '22023';
  end if;
  if exists (select 1 from unnest(p_lineup) g where g <> all (games))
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
    from unnest(games) g
    where not exists (select 1 from unnest(p_lineup) chosen where chosen = g)
    on conflict (game, game_date) do update
      set disabled_by = excluded.disabled_by, disabled_at = excluded.disabled_at;
end;
$$;

revoke all on function public.admin_set_game_lineup(date, text[]) from public;
grant execute on function public.admin_set_game_lineup(date, text[]) to authenticated;
notify pgrst, 'reload schema';
