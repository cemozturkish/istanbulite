-- =====================================================================
-- guncel_puzzles v4 — a board is one of five TEMPLATES.
--
-- v3 let the admin type a start date (answer_from) and a question by
-- hand. A board is now one of five kinds, and the kind alone decides
-- which cards are answers, what the board asks and what each card says
-- (guncel-kinds.js, shared by the game, admin.html and instagram.html):
--
--   dun        Hangileri dün oldu?           the day before (or the day itself)
--   haftasonu  Hangileri hafta sonu oldu?    the Saturday + Sunday before
--   hafta      Hangileri geçen hafta oldu?   the Monday–Sunday week before
--   ay         Hangileri Kasım'da oldu?      the calendar month before
--   yil        Hangileri 2026'da oldu?       the calendar year before
--
-- Null = a board written before this: read the old way (answer_from,
-- question_tr/_en). The admin still writes answer_from and the question
-- alongside the kind, so an app holding a cached older guncel.html asks
-- the right question too.
--
-- Run in the Supabase SQL editor after db/guncel_puzzles_v3_question.sql.
-- Idempotent.
-- =====================================================================

alter table public.guncel_puzzles add column if not exists kind text;

alter table public.guncel_puzzles drop constraint if exists guncel_puzzles_kind_check;
alter table public.guncel_puzzles add constraint guncel_puzzles_kind_check
  check (kind is null or kind in ('dun', 'haftasonu', 'hafta', 'ay', 'yil'));
