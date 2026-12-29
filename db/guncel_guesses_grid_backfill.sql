-- =====================================================================
-- guncel_guesses_grid_backfill — redraw old Güncel results as the board
--
-- Since guncel.html's share-grid change, game_results.guesses for Güncel
-- is the board as the share draws it: rows (3 for a 3×3, 4 for a 4×4) of
-- 'correct' (a find), 'present' (a wrong press), 'absent' (never
-- pressed), in the board's own order. The petek's board (profile-card.js,
-- once, now only the count is read off it) drew that. Rows written before it hold a flat list
-- in PRESS order ('correct'/'absent' per press), which says nothing about
-- where each card stood, so the petek fell back to "✓ 3✗".
--
-- The positions are in game_state.state: `order` (the board, card
-- indices) and `picks` (the cards pressed, in the order pressed). The
-- k-th press is the k-th entry of the old flat list, so each board cell
-- is: not in picks -> 'absent'; pressed k-th -> that press's word, with
-- 'absent' (a wrong press) becoming 'present'. No answer logic needed.
--
-- Rows with no game_state (or a state without order/picks) are left as
-- they are. Run in Supabase SQL editor. Idempotent: only flat rows are
-- touched.
-- =====================================================================

with old as (
  select gr.id, gr.guesses as flat,
         gs.state::jsonb -> 'order' as ord,
         gs.state::jsonb -> 'picks' as picks
  from public.game_results gr
  join public.game_state gs
    on gs.user_id = gr.user_id and gs.game = 'guncel'
   and gs.date::text = gr.date::text
  where gr.game = 'guncel'
    and gr.attempts >= 1
    and jsonb_typeof(gr.guesses) = 'array'
    and jsonb_array_length(gr.guesses) > 0
    and jsonb_typeof(gr.guesses -> 0) = 'string'
    and jsonb_typeof(gs.state::jsonb -> 'order') = 'array'
    and jsonb_typeof(gs.state::jsonb -> 'picks') = 'array'
),
cells as (
  select o.id, c.pos, jsonb_array_length(o.ord) as n,
         case
           when p.k is null then 'absent'
           when o.flat ->> (p.k - 1)::int = 'correct' then 'correct'
           else 'present'
         end as w
  from old o
  cross join lateral jsonb_array_elements_text(o.ord) with ordinality as c(card, pos)
  left join lateral (
    select pk.k
    from jsonb_array_elements_text(o.picks) with ordinality as pk(card, k)
    where pk.card = c.card
    limit 1
  ) p on true
),
grid_rows as (
  select id, (pos - 1) / (case when n = 16 then 4 else 3 end) as r,
         jsonb_agg(to_jsonb(w) order by pos) as row
  from cells
  group by id, n, (pos - 1) / (case when n = 16 then 4 else 3 end)
),
grids as (
  select id, jsonb_agg(row order by r) as grid
  from grid_rows
  group by id
)
update public.game_results gr
set guesses = g.grid
from grids g
where gr.id = g.id;
