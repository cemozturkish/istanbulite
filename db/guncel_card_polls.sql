-- =====================================================================
-- Güncel: a card's own poll (guncel.html's end screen, "THE CARD PAGE").
--
-- On the end screen a card opens into a page of its own: what happened,
-- more of the story, its sources, and, if the admin wrote one, a two-option
-- question about it. The question lives in the card itself
-- (guncel_puzzles.cards[i].poll = { q, q_en, a, a_en, b, b_en }), so it
-- needed no column; what needs a table is the answers.
--
-- Same rules as İlçe Anketleri's votes (neighborhood_polls.sql): one answer
-- per member per card, INSERT-ONLY (an answer is what you thought when you
-- were asked), readable by its own voter and the admin, and counted for
-- everybody else by a SECURITY DEFINER function that returns two numbers
-- and no identities. Safe to run more than once.
-- =====================================================================

create table if not exists public.guncel_card_poll_votes (
  puzzle_date date not null references public.guncel_puzzles(puzzle_date) on delete cascade on update cascade,
  card        smallint not null check (card between 0 and 15),
  user_id     uuid not null references auth.users(id) on delete cascade default auth.uid(),
  choice      text not null check (choice in ('a', 'b')),
  created_at  timestamptz not null default now(),
  primary key (puzzle_date, card, user_id)
);

alter table public.guncel_card_poll_votes enable row level security;

drop policy if exists "guncel_card_poll_votes own read" on public.guncel_card_poll_votes;
create policy "guncel_card_poll_votes own read" on public.guncel_card_poll_votes
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Only a card that actually carries a poll can be answered.
drop policy if exists "guncel_card_poll_votes own insert" on public.guncel_card_poll_votes;
create policy "guncel_card_poll_votes own insert" on public.guncel_card_poll_votes
  for insert to authenticated with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.guncel_puzzles p
      where p.puzzle_date = guncel_card_poll_votes.puzzle_date
        and jsonb_typeof(p.cards -> guncel_card_poll_votes.card::int -> 'poll') = 'object'
    )
  );

drop policy if exists "guncel_card_poll_votes admin delete" on public.guncel_card_poll_votes;
create policy "guncel_card_poll_votes admin delete" on public.guncel_card_poll_votes
  for delete to authenticated using (public.is_admin());

-- The split, counted: no names.
create or replace function public.guncel_card_poll_results(p_date date, p_card int)
returns table (a_count bigint, b_count bigint)
language sql stable security definer set search_path = public as $$
  select count(*) filter (where choice = 'a'), count(*) filter (where choice = 'b')
  from public.guncel_card_poll_votes
  where puzzle_date = p_date and card = p_card;
$$;
revoke all on function public.guncel_card_poll_results(date, int) from public;
grant execute on function public.guncel_card_poll_results(date, int) to authenticated;
