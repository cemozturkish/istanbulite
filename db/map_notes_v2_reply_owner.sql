-- =====================================================================
-- map_notes v2 -- a reply is deleted only by its writer, and no note
-- outlives its 24 hours.
--
-- 1. The note's author could delete any reply under it. They no longer
--    can: only the member who wrote a reply may take it down (the admin
--    still can, through admin_remove_map_note).
-- 2. Notes written under the first cut of map_notes.sql (seven days)
--    kept their old expires_at; the default changed but the rows did
--    not. Every note now ends 24 hours after it was written.
--
-- Run in the Supabase SQL editor after db/map_notes.sql. Idempotent.
-- =====================================================================

drop policy if exists "map_note_replies delete" on public.map_note_replies;
create policy "map_note_replies delete"
  on public.map_note_replies for delete
  to authenticated
  using (author_id = auth.uid());

update public.map_notes
   set expires_at = created_at + interval '24 hours'
 where expires_at > created_at + interval '24 hours';
