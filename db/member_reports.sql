-- =====================================================================
-- member_reports — Şikayet et / Engelle live on a member's PROFILE.
--
-- They used to stand under every friend's plan on the map's card. The card
-- is for saying whether you are going, so the two moved to the place a
-- member is actually looked at: their profile sheet (profile-card.js,
-- openMemberSheet). App Store Guideline 1.2 is still met the same way: a
-- member can flag what another member wrote, block them, and the admin
-- hears about both (admin.html → Üyeler → Şikayetler).
--
-- report_member(p_member, p_block):
--   * never the caller themselves;
--   * A REPORT IS STILL A COPY: one content_reports row per plan of theirs
--     the caller can read right now (event_id set, so the admin's
--     "Planı kaldır" works on it exactly as before), and when they have
--     none standing, one row about the member alone (location
--     'Üye profili');
--   * p_block also blocks them and breaks the bond, as report_plan does
--     (member_blocks + hive_break_for_block, db/plan_reports_blocks*.sql).
--
-- unblock_member(p_member) lifts the caller's own block. It does not put
-- the bond back: a bond is made face to face, with a code.
--
-- Run in the Supabase SQL editor AFTER db/plan_reports_blocks_v2_petek.sql
-- and db/events_v4_plan_reach.sql. Idempotent.
-- =====================================================================

create or replace function public.report_member(p_member uuid, p_block boolean default false)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  e record;
  n int := 0;
  why text := case when p_block then 'block' else 'report' end;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_member is null or p_member = auth.uid()
     or not exists (select 1 from public.profiles where id = p_member) then
    raise exception 'not_reportable';
  end if;

  for e in
    select * from public.events
    where audience = 'petek'
      and created_by = p_member
      and event_date >= now() - interval '1 day'
      and public.event_readable(audience, created_by, reach)
  loop
    insert into public.content_reports (reporter, reported_user, event_id, reason, title, location, event_date)
    values (auth.uid(), p_member, e.id, why, e.title, e.location, e.event_date);
    n := n + 1;
  end loop;

  if n = 0 then
    insert into public.content_reports (reporter, reported_user, reason, location)
    values (auth.uid(), p_member, why, 'Üye profili');
  end if;

  if p_block then
    insert into public.member_blocks (blocker, blocked)
    values (auth.uid(), p_member)
    on conflict do nothing;
    perform public.hive_break_for_block(auth.uid(), p_member);
  end if;
end;
$$;

revoke all on function public.report_member(uuid, boolean) from public;
grant execute on function public.report_member(uuid, boolean) to authenticated;


create or replace function public.unblock_member(p_member uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  delete from public.member_blocks
  where blocker = auth.uid() and blocked = p_member;
$$;

revoke all on function public.unblock_member(uuid) from public;
grant execute on function public.unblock_member(uuid) to authenticated;
