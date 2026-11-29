-- =====================================================================
-- guncel_puzzles v3 — the admin asks the board's own question.
--
-- A board used to ask one thing only: "Hangileri dün oldu?" (a card was
-- an answer when it was dated the board's day or the day before). Two
-- optional columns let the admin ask anything else, per board:
--
--   answer_from  date  -- the first day whose cards count as answers;
--                         every card dated from it through the board's
--                         own day is one. Null = the day before (as now).
--   question_tr  text  -- the question printed over the board. Null =
--   question_en  text     the game words one itself from the window.
--
-- Nothing else changes: the cards' own dates are still the whole answer.
-- Run in the Supabase SQL editor after db/guncel_puzzles_v2_nine.sql.
-- Idempotent.
-- =====================================================================

alter table public.guncel_puzzles add column if not exists answer_from date;
alter table public.guncel_puzzles add column if not exists question_tr text;
alter table public.guncel_puzzles add column if not exists question_en text;

alter table public.guncel_puzzles drop constraint if exists guncel_puzzles_answer_from_check;
alter table public.guncel_puzzles add constraint guncel_puzzles_answer_from_check
  check (answer_from is null or answer_from <= puzzle_date);
