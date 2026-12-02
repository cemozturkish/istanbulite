-- ─────────────────────────────────────────────────────────────────────
-- A seat's link has NO time limit (run after db/hive_invite_links.sql).
--
-- A free place beside you is one place, and it has one code: you can send
-- its link to as many people as you like, wherever you like, and whoever
-- opens it first lands there. If the first person never joins, the same
-- link is still good for the next one -- the seat is still free. It stops
-- working only when somebody has taken the seat.
--
-- So:
--   - hive_offer_ttl() is a thousand years (in effect, never). Every
--     function that reads expires_at keeps working unchanged; an offer
--     simply does not run out any more.
--   - hive_offer_slot(dir) hands back the seat's STANDING code if it has
--     one, instead of minting a new one on every press (which used to
--     replace it). Pressing "+" twice sends the same link twice.
-- Offers minted under the old ten-minute rule run out as they always did.
-- ─────────────────────────────────────────────────────────────────────

create or replace function public.hive_offer_ttl()
returns interval
language sql
immutable
as $$ select interval '1000 years' $$;

create or replace function public.hive_offer_slot(p_dir smallint)
returns table (code text, expires_at timestamptz)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  uid    uuid := auth.uid();
  alpha  text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  gen    text;
  tries  int := 0;
  keep   public.hive_slot_offers%rowtype;
begin
  if uid is null then
    raise exception 'hive_offer_slot: authentication required' using errcode = '42501';
  end if;
  if p_dir is null or p_dir < 0 or p_dir > 5 then
    raise exception 'hive_offer_slot: direction out of range' using errcode = '22003';
  end if;

  -- Spent and run-out offers are cleared here, as before.
  delete from public.hive_slot_offers o
  where o.owner_id = uid
    and (o.expires_at < now() or o.claimed_at is not null);

  -- The seat already has a live code: that is its code.
  select * into keep
    from public.hive_slot_offers o
   where o.owner_id = uid and o.dir = p_dir
   order by o.created_at desc
   limit 1;
  if found then
    return query select keep.code, keep.expires_at;
    return;
  end if;

  loop
    tries := tries + 1;
    gen := '';
    for i in 1..6 loop
      gen := gen || substr(alpha, 1 + floor(random() * length(alpha))::int, 1);
    end loop;
    exit when not exists (select 1 from public.hive_slot_offers o where o.code = gen);
    if tries > 40 then
      raise exception 'hive_offer_slot: could not mint a code';
    end if;
  end loop;

  insert into public.hive_slot_offers (code, owner_id, dir, expires_at)
  values (gen, uid, p_dir, now() + public.hive_offer_ttl());

  return query select gen, now() + public.hive_offer_ttl();
end;
$$;
