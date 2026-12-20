-- =====================================================================
-- guncel_puzzles v5 — a sixth template: TEMA (a themed board).
--
-- The five templates of v4 all ask WHEN something happened; a card's own
-- date is its answer. A themed board asks something else about one
-- subject the admin names -- "LFI, Mélenchon'un 2027 programını açıkladı.
-- Hangileri gerçekten programda?" -- and every card says itself whether
-- it is one of the answers:
--
--   card   { "text": "…", "text_en": "…" | null,
--            "real": true | false,
--            "note": "…" | null, "note_en": "…" | null }
--
-- `real` is the answer (exactly four of nine, as on every board); `note`
-- is an optional line the card shows once it is turned over ("Programda
-- yok — gerçek vaat 1.700 €"). A tema card carries no date.
--
-- Four columns say the rest, all null on every other kind:
--
--   topic_tr / topic_en   the context line printed over the board and on
--                         the intro ("LFI, Mélenchon'un 2027 programını
--                         açıkladı.")
--   yes_tr / yes_en       the stamp a right card gets   (default "Gerçek")
--   no_tr / no_en         the stamp a wrong card gets   (default "Uydurma")
--
-- The question is the existing question_tr / question_en (v3).
--
-- An app still holding an older guncel-kinds.js does not know 'tema' and
-- says "update the app" rather than playing it (see guncel.html, init).
--
-- Run in the Supabase SQL editor after db/guncel_puzzles_v4_kind.sql.
-- Idempotent.
-- =====================================================================

alter table public.guncel_puzzles add column if not exists topic_tr text;
alter table public.guncel_puzzles add column if not exists topic_en text;
alter table public.guncel_puzzles add column if not exists yes_tr text;
alter table public.guncel_puzzles add column if not exists yes_en text;
alter table public.guncel_puzzles add column if not exists no_tr text;
alter table public.guncel_puzzles add column if not exists no_en text;

alter table public.guncel_puzzles drop constraint if exists guncel_puzzles_kind_check;
alter table public.guncel_puzzles add constraint guncel_puzzles_kind_check
  check (kind is null or kind in ('dun', 'haftasonu', 'hafta', 'ay', 'yil', 'tema'));

-- A themed board has to ask its own question.
alter table public.guncel_puzzles drop constraint if exists guncel_puzzles_tema_question_check;
alter table public.guncel_puzzles add constraint guncel_puzzles_tema_question_check
  check (kind is distinct from 'tema' or coalesce(btrim(question_tr), '') <> '');
