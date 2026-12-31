-- =====================================================================
-- ADMIN: what is going on, everywhere (admin.html -> Genel bakış, Koloniler)
--
-- People nobody on the desk knows are signing up now. They attach to each
-- other and make colonies of their own, and a colony the admin does not
-- stand on is one the admin never sees: a member's event and a member's
-- note are readable only on that member's own petek (event_readable,
-- map_note_readable). That fence stays exactly as it is for every member,
-- the admin's own account in the app included. What is added here is a
-- window of the desk's own, for keeping the place safe:
--
--   admin_watch_members()      everybody, with their kefil, their colony,
--                              how many stand beside them, the last game
--                              they finished, and what they have up now
--   admin_watch_plans(days)    members' own events: the ones still ahead,
--                              and the ones put up in the last `days`
--   admin_watch_notes(days)    members' notes with their replies, of the
--                              last `days`
--   admin_colony_history()     every dated copy of the colonies, each with
--                              the month it belongs to
--
-- NO POLICY CHANGES. The four are SECURITY DEFINER, begin with an
-- is_admin() check and only read. `days` never goes past 14: this is for
-- looking after what is up, not an archive of what people wrote.
-- gizlilik.html says so to the members, in both languages; if what these
-- answer ever changes, that page changes with it.
--
-- It also lets the admin take down a member's event or note that nobody
-- has reported (admin_remove_plan, admin_remove_map_note: both used to
-- answer 'not_reported'). Reading something is what reveals it; waiting
-- for a report from a colony of three would mean leaving it up.
--
-- Run in the Supabase SQL editor AFTER db/petek_no_bonds.sql,
-- db/map_notes.sql, db/hive_snapshots.sql and db/hive_month_reset.sql.
-- Idempotent.
-- =====================================================================

-- ── How many people something reaches right now ───────────────────────
-- The members standing within p_hops rings of p_from on the same petek,
-- blocks left out: hive_reaches(), counted. Internal only.
create or replace function public.hive_reach_count(p_from uuid, p_hops int)
returns int
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::int
  from public.hive_cells a
  join public.hive_cells b on b.map_id = a.map_id and b.user_id <> a.user_id
  where a.user_id = p_from
    and (p_hops is null or public.hive_hex_dist(a.q, a.r, b.q, b.r) <= p_hops)
    and not exists (
      select 1 from public.member_blocks k
      where (k.blocker = a.user_id and k.blocked = b.user_id)
         or (k.blocker = b.user_id and k.blocked = a.user_id)
    );
$$;
revoke all on function public.hive_reach_count(uuid, int) from public, anon, authenticated;

-- ── Everybody ────────────────────────────────────────────────────────
create or replace function public.admin_watch_members()
returns table (
  id            uuid,
  first_name    text,
  last_name     text,
  neighborhood  text,
  birth_place   text,
  email         text,
  phone         text,
  referral_code text,
  joined_at     timestamptz,
  kefil         uuid,
  map_id        uuid,
  beside        int,
  last_game     timestamptz,
  plans         int,
  notes         int
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select p.id, p.first_name::text, p.last_name::text, p.neighborhood::text, p.birth_place::text,
           p.email::text, p.phone::text, p.referral_code::text, p.joined_at, p.referred_by,
           c.map_id,
           (select count(*)::int from public.hive_cells n
             where n.map_id = c.map_id and n.user_id <> p.id
               and public.hive_hex_dist(n.q, n.r, c.q, c.r) = 1),
           g.last_game,
           coalesce(e.n, 0), coalesce(m.n, 0)
    from public.profiles p
    left join public.hive_cells c on c.user_id = p.id
    left join (select r.user_id, max(r.created_at) as last_game
               from public.game_results r where r.attempts >= 1 group by r.user_id) g on g.user_id = p.id
    left join (select x.created_by, count(*)::int as n
               from public.events x where x.audience = 'petek' and x.event_date >= now()
               group by x.created_by) e on e.created_by = p.id
    left join (select x.created_by, count(*)::int as n
               from public.map_notes x where x.expires_at > now()
               group by x.created_by) m on m.created_by = p.id
    order by p.joined_at desc;
end;
$$;

-- ── Members' own events ──────────────────────────────────────────────
create or replace function public.admin_watch_plans(p_days int default 14)
returns table (
  id           uuid,
  created_by   uuid,
  title        text,
  description  text,
  neighborhood text,
  location     text,
  event_date   timestamptz,
  created_at   timestamptz,
  updated_at   timestamptz,
  reach        text,
  seen_by      int,
  going        int
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 14), 1), 14));
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select e.id, e.created_by, e.title::text, e.description::text, e.neighborhood::text, e.location::text,
           e.event_date, e.created_at, e.updated_at,
           coalesce(e.reach, 'petek')::text,
           public.hive_reach_count(e.created_by, public.plan_reach_hops(e.reach)),
           (select count(*)::int from public.event_rsvps r where r.event_id = e.id)
    from public.events e
    where e.audience = 'petek'
      and (e.event_date >= now() or e.created_at >= since)
    order by e.created_at desc;
end;
$$;

-- ── Members' notes, each with its replies (oldest first) ─────────────
create or replace function public.admin_watch_notes(p_days int default 14)
returns table (
  id           uuid,
  created_by   uuid,
  body         text,
  neighborhood text,
  reach        text,
  created_at   timestamptz,
  expires_at   timestamptz,
  seen_by      int,
  replies      jsonb
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  since timestamptz := now() - make_interval(days => least(greatest(coalesce(p_days, 14), 1), 14));
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select n.id, n.created_by, n.body, n.neighborhood, n.reach, n.created_at, n.expires_at,
           public.hive_reach_count(n.created_by, public.plan_reach_hops(n.reach)),
           coalesce((select jsonb_agg(jsonb_build_object(
                              'id', r.id, 'author', r.author_id, 'body', r.body, 'created_at', r.created_at)
                              order by r.created_at)
                     from public.map_note_replies r where r.note_id = n.id), '[]'::jsonb)
    from public.map_notes n
    where n.created_at >= since
    order by n.created_at desc;
end;
$$;

-- ── The dated copies, and the month each one belongs to ──────────────
-- The petek is cleared a moment after midnight on the first, and the copy
-- taken right before that (same transaction, same now()) carries the NEW
-- month's date while showing the old month. It is filed under the month it
-- shows. A month's last copy is how that month ended.
create or replace function public.admin_colony_history()
returns table (id bigint, taken_at timestamptz, month date, members int, peteks int)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'not admin' using errcode = '42501';
  end if;
  return query
    select s.id, s.taken_at,
           (case when x.month is null then t.m else (t.m - interval '1 month')::date end),
           s.members, s.peteks
    from public.hive_snapshots s
    cross join lateral (
      select date_trunc('month', s.taken_at at time zone 'Europe/Istanbul')::date as m
    ) t
    left join public.hive_month_resets x
      on x.month = t.m and x.members is not null and s.taken_at <= x.reset_at
    order by s.id desc;
end;
$$;

revoke all on function public.admin_watch_members()     from public, anon;
revoke all on function public.admin_watch_plans(int)    from public, anon;
revoke all on function public.admin_watch_notes(int)    from public, anon;
revoke all on function public.admin_colony_history()    from public, anon;
grant execute on function public.admin_watch_members()  to authenticated;
grant execute on function public.admin_watch_plans(int) to authenticated;
grant execute on function public.admin_watch_notes(int) to authenticated;
grant execute on function public.admin_colony_history() to authenticated;

-- ── Taking something down, reported or not ───────────────────────────
-- Same signatures as db/plan_reports_blocks.sql and db/map_notes.sql.
-- Every open report on it is closed, as before.
create or replace function public.admin_remove_plan(p_event_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'not admin'; end if;
  update public.content_reports set resolved_at = now()
   where event_id = p_event_id and resolved_at is null;
  delete from public.events where id = p_event_id and audience = 'petek';
end;
$$;
revoke all on function public.admin_remove_plan(uuid) from public, anon;
grant execute on function public.admin_remove_plan(uuid) to authenticated;

create or replace function public.admin_remove_map_note(p_note_id uuid, p_reply_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'not admin'; end if;
  if p_reply_id is null then
    update public.content_reports set resolved_at = now()
     where note_id = p_note_id and resolved_at is null;
    delete from public.map_notes where id = p_note_id;
  else
    update public.content_reports set resolved_at = now()
     where reply_id = p_reply_id and resolved_at is null;
    delete from public.map_note_replies where id = p_reply_id and note_id = p_note_id;
  end if;
end;
$$;
revoke all on function public.admin_remove_map_note(uuid, uuid) from public, anon;
grant execute on function public.admin_remove_map_note(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
