-- =====================================================================
-- map_notes — a member leaves a NOTE on the map, and others reply to it.
--
-- A plan (db/events_v2_plans.sql) says "I'll be here, this day, this
-- time". A note says something about a PLACE: "Moda sahili bu akşam çok
-- güzel", "Kadıköy çarşısında balıkçı yine açık". It stands on the home
-- screen's map as a small speech-bubble mark in its district, and its
-- words are NOT on the map: they show only when the mark is pressed, in
-- a small window pinned to it. Under that window the replies open in
-- THE sheet, with a place to write one.
--
-- WHO SEES A NOTE is the plan's own fence, said once more: its creator,
-- and anybody within the note's reach along hive_bonds ('petek' one
-- bond, 'petek2' two, 'istanbul' the big petek -- see
-- db/events_v4_plan_reach.sql for what each means and why distance is
-- counted in bonds). Blocks win at every distance. The admin reads no
-- note through the client either, exactly as with plans; reports carry
-- a copy (below).
--
-- A REPLY IS READ BY WHOEVER CAN READ ITS NOTE, minus anybody either
-- side of a block with the replier. It is not a DM: it is written under
-- a note everybody who can see the note can see. Only a reply's own
-- writer can take it down.
--
-- A NOTE STANDS FOR 24 HOURS, and its replies with it. Nothing deletes
-- it; the read policy simply stops letting it through once expires_at
-- has passed, and its replies go with it. Its author can take it back
-- sooner. There are no edits: a note that could be rewritten under its
-- replies would make the replies lie.
--
-- A NOTE STANDS IN ITS WRITER'S OWN DISTRICT. "Bakırköy'den Cem" writes
-- from Bakırköy, so there is no district to pick: a BEFORE INSERT
-- trigger stamps the writer's current profiles.neighborhood (and the
-- 24 hours) whatever the client sends.
--
-- At most THREE notes standing per member at once -- a few things said
-- about the city, not a channel to fill.
--
-- REPORTS (App Store Guideline 1.2): content_reports gains note_id and
-- reply_id; report_map_note() copies the words server-side, and with
-- p_block files a block that also breaks the bond, the way report_plan
-- does. admin_remove_map_note() is the admin's one write here.
--
-- Run in the Supabase SQL editor AFTER db/events_v4_plan_reach.sql
-- (hive_reaches, plan_reach_hops) and db/plan_reports_blocks_v2_petek.sql
-- (member_blocks, content_reports, hive_break_for_block). Idempotent.
-- =====================================================================


-- ── The notes ────────────────────────────────────────────────────────
create table if not exists public.map_notes (
  id           uuid primary key default gen_random_uuid(),
  created_by   uuid not null references public.profiles(id) on delete cascade,
  neighborhood text not null references public.neighborhoods(id),
  body         text not null check (char_length(btrim(body)) between 1 and 280),
  reach        text not null default 'petek' check (reach in ('petek', 'petek2', 'istanbul')),
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null default (now() + interval '24 hours')
);

-- A database that ran the first cut of this file (seven days) moves to 24 hours.
alter table public.map_notes alter column expires_at set default (now() + interval '24 hours');
update public.map_notes set expires_at = created_at + interval '24 hours'
  where expires_at > created_at + interval '24 hours';

-- Where and how long are the server's, never the client's.
create or replace function public.map_notes_stamp()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  select p.neighborhood into new.neighborhood from public.profiles p where p.id = new.created_by;
  new.created_at := now();
  new.expires_at := now() + interval '24 hours';
  return new;
end;
$$;

drop trigger if exists map_notes_stamp on public.map_notes;
create trigger map_notes_stamp
  before insert on public.map_notes
  for each row execute function public.map_notes_stamp();

create index if not exists map_notes_live_idx on public.map_notes (expires_at desc);
create index if not exists map_notes_creator_idx on public.map_notes (created_by, expires_at);

alter table public.map_notes enable row level security;


-- ── The replies ──────────────────────────────────────────────────────
create table if not exists public.map_note_replies (
  id         uuid primary key default gen_random_uuid(),
  note_id    uuid not null references public.map_notes(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

create index if not exists map_note_replies_note_idx on public.map_note_replies (note_id, created_at);

alter table public.map_note_replies enable row level security;


-- ── Who may read a note ──────────────────────────────────────────────
-- SECURITY DEFINER for the same reason event_readable is: hive_bonds and
-- member_blocks have no client read policies. It answers only about the
-- CALLER.
create or replace function public.map_note_readable(p_created_by uuid, p_reach text, p_expires timestamptz)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then return false; end if;
  if p_created_by = auth.uid() then return true; end if;
  if p_expires <= now() then return false; end if;
  return public.hive_reaches(p_created_by, auth.uid(), public.plan_reach_hops(p_reach));
end;
$$;

revoke all on function public.map_note_readable(uuid, text, timestamptz) from public;
grant execute on function public.map_note_readable(uuid, text, timestamptz) to authenticated;

-- Is there a block between the caller and this member, either way?
create or replace function public.blocked_with_me(p_other uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.member_blocks k
    where (k.blocker = auth.uid() and k.blocked = p_other)
       or (k.blocker = p_other and k.blocked = auth.uid())
  );
$$;

revoke all on function public.blocked_with_me(uuid) from public;
grant execute on function public.blocked_with_me(uuid) to authenticated;


-- ── Note policies ────────────────────────────────────────────────────
drop policy if exists "map_notes read" on public.map_notes;
create policy "map_notes read"
  on public.map_notes for select
  to authenticated
  using (expires_at > now() and public.map_note_readable(created_by, reach, expires_at));

drop policy if exists "map_notes insert own" on public.map_notes;
create policy "map_notes insert own"
  on public.map_notes for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and neighborhood = (select p.neighborhood from public.profiles p where p.id = auth.uid())
    and expires_at <= now() + interval '24 hours 1 minute'
    and expires_at > now()
    and (
      select count(*) from public.map_notes n
      where n.created_by = auth.uid() and n.expires_at > now()
    ) < 3
  );

drop policy if exists "map_notes delete own" on public.map_notes;
create policy "map_notes delete own"
  on public.map_notes for delete
  to authenticated
  using (created_by = auth.uid());


-- ── Reply policies ───────────────────────────────────────────────────
-- Read: the note is readable to the caller (RLS on map_notes applies
-- inside the subquery) and nobody on either side of a block.
drop policy if exists "map_note_replies read" on public.map_note_replies;
create policy "map_note_replies read"
  on public.map_note_replies for select
  to authenticated
  using (
    exists (select 1 from public.map_notes n where n.id = note_id)
    and (author_id = auth.uid() or not public.blocked_with_me(author_id))
  );

drop policy if exists "map_note_replies insert own" on public.map_note_replies;
create policy "map_note_replies insert own"
  on public.map_note_replies for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and exists (select 1 from public.map_notes n where n.id = note_id)
  );

-- Only your own reply: a note's author cannot take down what others
-- said under it (db/map_notes_v2_reply_owner.sql).
drop policy if exists "map_note_replies delete" on public.map_note_replies;
create policy "map_note_replies delete"
  on public.map_note_replies for delete
  to authenticated
  using (author_id = auth.uid());


-- ── Reports reach notes and replies ──────────────────────────────────
alter table public.content_reports
  add column if not exists note_id  uuid references public.map_notes(id) on delete set null,
  add column if not exists reply_id uuid references public.map_note_replies(id) on delete set null;

-- Report a note (p_reply_id null) or one reply on it; p_block also
-- blocks its writer and breaks the bond, as report_plan does. Only what
-- the caller can read right now, and never their own words.
create or replace function public.report_map_note(p_note_id uuid, p_reply_id uuid default null, p_block boolean default false)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  n public.map_notes%rowtype;
  r public.map_note_replies%rowtype;
  who uuid;
  words text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;

  select * into n from public.map_notes where id = p_note_id;
  if not found or not public.map_note_readable(n.created_by, n.reach, n.expires_at) then
    raise exception 'not_reportable';
  end if;

  if p_reply_id is null then
    who := n.created_by;
    words := n.body;
  else
    select * into r from public.map_note_replies where id = p_reply_id and note_id = p_note_id;
    if not found then raise exception 'not_reportable'; end if;
    who := r.author_id;
    words := r.body;
  end if;
  if who = auth.uid() then raise exception 'not_reportable'; end if;

  insert into public.content_reports (reporter, reported_user, note_id, reply_id, reason, title, location)
  values (auth.uid(), who, n.id, p_reply_id,
          case when p_block then 'block' else 'report' end,
          words,
          case when p_reply_id is null then 'Harita notu' else 'Harita notuna yanıt' end);

  if p_block then
    insert into public.member_blocks (blocker, blocked)
    values (auth.uid(), who)
    on conflict do nothing;
    perform public.hive_break_for_block(auth.uid(), who);
  end if;
end;
$$;

revoke all on function public.report_map_note(uuid, uuid, boolean) from public;
grant execute on function public.report_map_note(uuid, uuid, boolean) to authenticated;


-- ── The admin takes a reported note (or reply) down ──────────────────
-- Only something somebody has actually reported; closes every open
-- report on it.
create or replace function public.admin_remove_map_note(p_note_id uuid, p_reply_id uuid default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_admin() then raise exception 'not admin'; end if;
  if p_reply_id is null then
    if not exists (select 1 from public.content_reports where note_id = p_note_id and reply_id is null) then
      raise exception 'not_reported';
    end if;
    update public.content_reports set resolved_at = now()
     where note_id = p_note_id and resolved_at is null;
    delete from public.map_notes where id = p_note_id;
  else
    if not exists (select 1 from public.content_reports where reply_id = p_reply_id) then
      raise exception 'not_reported';
    end if;
    update public.content_reports set resolved_at = now()
     where reply_id = p_reply_id and resolved_at is null;
    delete from public.map_note_replies where id = p_reply_id;
  end if;
end;
$$;

revoke all on function public.admin_remove_map_note(uuid, uuid) from public;
grant execute on function public.admin_remove_map_note(uuid, uuid) to authenticated;
