-- =====================================================================
-- event_pokes — ETKİNLİĞE DÜRT: nudging somebody on an evening's guest
-- list to say whether they are coming.
--
-- WHERE IT HAPPENS: an evening's card on the home screen. While a card is
-- open the petek is the KEFİL's petek (setHiveFocus in profile-card.js):
-- the kefil in the middle, the six places around them, each hexagon
-- coloured by its answer (going / not going / no answer). A member who is
-- standing on that same petek may press anybody drawn there who has not
-- answered yet and poke them -- "are you coming?".
--
-- NOT ONLY YOUR OWN BONDS, and that is the point. The game poke
-- (db/hive_pokes.sql) is between the two ends of a bond. This one is not:
-- the guest list is the kefil's petek, and the people on it are often
-- people the reader has never been attached to. The app exists partly to
-- put Istanbulites who barely know each other in the same room, and an
-- evening is the one place where that is the whole idea. The receiver is
-- told how the poke reached them: from their own petek (the poker is
-- attached to them) or from their petek's petek (everybody else on it).
--
-- WHO MAY POKE WHOM:
--   * the poker stands on the kefil's map (hive_cells.map_id) -- "I am in
--     that petek" -- or IS the kefil;
--   * the poked is one of the places drawn on the guest list: a member
--     grid-adjacent to the kefil on that same map (the kefil themselves
--     is never poked -- the evening is theirs);
--   * both can read the evening (a city evening is everybody's; a plan
--     only reaches as far as its own reach, hive_reaches);
--   * neither has blocked the other;
--   * the poked has not answered yet: no RSVP (event_rsvps) and no
--     verdict (event_interest);
--   * the evening has not ended.
--
-- HOW OFTEN: once per person per evening, from each poker -- no daily
-- total. A kefil can call everybody around them; nobody is pinged twice
-- about the same evening by the same person. A second poke answers
-- 'already'.
--
-- NO WORDS. A poke carries nothing the poker wrote; a poke with text in
-- it is a DM, and there are no DMs, ever.
--
-- THE PUSH: kind 'event_poke' (db/push_notifications.sql -- re-run it),
-- re-checked at release against everything above (an answer given in the
-- meantime cancels it), expiring when the evening does. A tap opens the
-- evening's card.
--
-- Run in the Supabase SQL editor AFTER db/events_v4_plan_reach.sql,
-- db/hive_event_interest.sql, db/plan_reports_blocks.sql, and then
-- (re-)run db/push_notifications.sql. Idempotent.
-- =====================================================================

create table if not exists public.event_pokes (
  id        bigint      generated always as identity primary key,
  event_id  uuid        not null references public.events(id) on delete cascade,
  poker     uuid        not null references public.profiles(id) on delete cascade,
  poked     uuid        not null references public.profiles(id) on delete cascade,
  poked_at  timestamptz not null default now(),
  check (poker <> poked)
);
create unique index if not exists event_pokes_once_idx on public.event_pokes (event_id, poker, poked);
create index if not exists event_pokes_poked_idx on public.event_pokes (poked, event_id);

alter table public.event_pokes enable row level security;
-- No client policies: written through event_poke(), read through
-- event_pokes_for().


-- ── May p_poker poke p_poked about p_event, right now? ───────────────
-- The whole rule in one place, used when the poke is given AND again by
-- push_compose() when its push is released. Answers 'ok' or a word the
-- UI phrases itself. Internal: no grant to anyone, since it answers about
-- any two members.
create or replace function public.event_poke_check(p_poker uuid, p_poked uuid, p_event uuid)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  e      public.events;
  ends   timestamptz;
  kefil  uuid;
  kmap   uuid;
  kq     int;
  kr     int;
  pm     uuid;
  tc     public.hive_cells;
begin
  if p_poker is null or p_poked is null then return 'self'; end if;
  if p_poker = p_poked then return 'self'; end if;
  select * into e from public.events where id = p_event;
  if e is null then return 'gone'; end if;
  -- An evening that runs over several days (events_v5_ranges) can still
  -- be answered until its last day ends; read through jsonb so a database
  -- without that column still works.
  ends := coalesce(nullif(to_jsonb(e) ->> 'end_date', '')::timestamptz, e.event_date);
  if ends <= now() then return 'past'; end if;

  kefil := case when e.audience = 'petek' then e.created_by else e.kefil_id end;
  if kefil is null then return 'no_kefil'; end if;
  if p_poked = kefil then return 'kefil'; end if;

  -- Both must be able to read it. A city evening is everybody's.
  if e.audience = 'petek' then
    if p_poker <> kefil and not public.hive_reaches(kefil, p_poker, public.plan_reach_hops(e.reach)) then
      return 'not_visible';
    end if;
    if not public.hive_reaches(kefil, p_poked, public.plan_reach_hops(e.reach)) then
      return 'not_visible';
    end if;
  end if;

  -- The poker stands on the kefil's petek (or is the kefil).
  select c.map_id, c.q, c.r into kmap, kq, kr from public.hive_cells c where c.user_id = kefil;
  if kmap is null then return 'not_on_petek'; end if;
  if p_poker <> kefil then
    select c.map_id into pm from public.hive_cells c where c.user_id = p_poker;
    if pm is distinct from kmap then return 'not_on_petek'; end if;
  end if;

  -- The poked is drawn on the guest list: right beside the kefil.
  select * into tc from public.hive_cells c where c.user_id = p_poked;
  if tc is null or tc.map_id is distinct from kmap
     or not ((tc.q - kq, tc.r - kr) in ((0,-1), (1,-1), (-1,0), (1,0), (-1,1), (0,1))) then
    return 'not_on_petek';
  end if;

  if to_regclass('public.member_blocks') is not null and exists (
       select 1 from public.member_blocks b
       where (b.blocker = p_poker and b.blocked = p_poked) or (b.blocker = p_poked and b.blocked = p_poker)) then
    return 'blocked';
  end if;

  if exists (select 1 from public.event_rsvps v where v.event_id = e.id and v.user_id = p_poked)
     or (to_regclass('public.event_interest') is not null
         and exists (select 1 from public.event_interest i where i.event_id = e.id and i.user_id = p_poked)) then
    return 'answered';
  end if;
  return 'ok';
end;
$$;
revoke all on function public.event_poke_check(uuid, uuid, uuid) from public, anon, authenticated;


-- ── Poke ─────────────────────────────────────────────────────────────
-- Answers a status the UI words itself:
--   ok / ok_far   poked (ok_far: not attached, "peteğinin peteğinden")
--   already       you already poked them about this evening
--   answered      they have already said whether they are coming
--   kefil         that is the evening's kefil
--   not_on_petek  one of you is not on the guest list's petek
--   not_visible   one of you cannot see the evening
--   blocked / self / gone / past / no_kefil
create or replace function public.event_poke(p_event uuid, p_member uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  me     uuid := auth.uid();
  st     text;
  n      int;
  near   boolean;
  e      public.events;
  ends   timestamptz;
begin
  if me is null then raise exception 'not signed in'; end if;
  st := public.event_poke_check(me, p_member, p_event);
  if st <> 'ok' then return st; end if;

  insert into public.event_pokes (event_id, poker, poked) values (p_event, me, p_member)
  on conflict (event_id, poker, poked) do nothing;
  get diagnostics n = row_count;
  if n = 0 then return 'already'; end if;

  near := exists (select 1 from public.hive_bonds hb
                  where hb.a = least(me, p_member) and hb.b = greatest(me, p_member));

  -- Best-effort: a database without the push tables, or a push that
  -- fails, must never lose the poke itself.
  begin
    select * into e from public.events where id = p_event;
    ends := coalesce(nullif(to_jsonb(e) ->> 'end_date', '')::timestamptz, e.event_date);
    perform public.push_enqueue(p_member, 'event_poke', p_event,
      jsonb_build_object('actor', me),
      'event_poke:' || p_event || ':' || me,
      ends);
  exception when others then
    raise warning 'event_poke push: %', sqlerrm;
  end;
  return case when near then 'ok' else 'ok_far' end;
end;
$$;


-- ── The pokes about one evening, as the caller sees them ─────────────
-- dir 'out': whom the caller poked about it. dir 'in': who poked the
-- caller about it, with their first name and whether they are attached
-- (so the card can say "AYŞE SENİ DÜRTTÜ · PETEĞİNİN PETEĞİNDEN").
-- Nothing about pokes between other people.
--
-- ONLY WHILE THE CALLER CAN STILL READ THE EVENING. A poke row outlives
-- what made it legal: a plan's reach can be narrowed, or a block can land,
-- after somebody was poked about it. This is SECURITY DEFINER, so without
-- the gate it would go on handing back who poked them (a name, a bond)
-- about a plan they can no longer see. The same fence event_readable()
-- puts on the row: a city evening is everybody's; a plan is its creator's
-- and whoever its reach still reaches along hive_bonds (blocks win).
create or replace function public.event_pokes_for(p_event uuid)
returns table (member_id uuid, dir text, first_name text, bonded boolean, poked_at timestamptz)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with visible as (
    select 1 from public.events e
    where e.id = p_event
      and (e.audience is distinct from 'petek'
           or e.created_by = auth.uid()
           or (e.created_by is not null
               and public.hive_reaches(e.created_by, auth.uid(), public.plan_reach_hops(e.reach))))
  )
  select p.poked, 'out', null::text, null::boolean, p.poked_at
  from public.event_pokes p
  where p.event_id = p_event and p.poker = auth.uid()
    and exists (select 1 from visible)
  union all
  select p.poker, 'in', pr.first_name,
         exists (select 1 from public.hive_bonds hb
                 where hb.a = least(p.poker, auth.uid()) and hb.b = greatest(p.poker, auth.uid())),
         p.poked_at
  from public.event_pokes p
  join public.profiles pr on pr.id = p.poker
  where p.event_id = p_event and p.poked = auth.uid()
    and exists (select 1 from visible)
    and not exists (select 1 from public.member_blocks b
                    where (b.blocker = p.poker and b.blocked = auth.uid())
                       or (b.blocker = auth.uid() and b.blocked = p.poker));
$$;

revoke all on function public.event_poke(uuid, uuid) from public, anon;
revoke all on function public.event_pokes_for(uuid) from public, anon;
grant execute on function public.event_poke(uuid, uuid) to authenticated;
grant execute on function public.event_pokes_for(uuid) to authenticated;
