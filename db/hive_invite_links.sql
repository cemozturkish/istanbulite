-- ─────────────────────────────────────────────────────────────────────
-- The petek invite LINK (run after db/hive_slot_codes_v5.sql and
-- db/kefil_parked.sql).
--
-- Pressing a free "+" on your own hexagon still mints that seat's code
-- (hive_offer_slot), but the code is no longer only read out: it is sent
-- as a link, https://istanbulite.net/p/?K7M2QX. The code stays exactly
-- what it was -- single use, ten minutes, that one seat -- the link only
-- carries it. Two things are new:
--
--   1. hive_offer_info(code): what the invite page (p/index.html) and the
--      app say before anything is claimed -- who is calling ("Kadıköy'den
--      Cem") and whether the link still works. Callable WITHOUT a session,
--      because the person opening the link may not have an account yet.
--      It answers one first name and one district for a six-character
--      code somebody was sent, which is no more than the sender meant to
--      show them, and never the code's owner id.
--
--   2. Whoever signs up THROUGH a link gets its sender as their kefil.
--      index.html sends the link's code as `petek_code` in the sign-up
--      metadata; kefil_default_admin (db/kefil_parked.sql), which already
--      fills in the admin's referral code when none is given, now fills in
--      the link owner's instead when the code names an offer nobody has
--      claimed. Expiry does not matter here: installing the app and filling
--      in the form can easily take longer than the seat's ten minutes, and
--      the person was still invited by them. handle_new_user is untouched
--      -- it receives a referral code exactly as it always has.
-- ─────────────────────────────────────────────────────────────────────

create or replace function public.hive_offer_info(p_code text)
returns table (status text, first_name text, neighborhood text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
  o      public.hive_slot_offers%rowtype;
begin
  select * into o from public.hive_slot_offers where code = v_code;
  if not found then
    return query select 'invalid'::text, null::text, null::text;
    return;
  end if;
  return query
    select case
             when o.claimed_by is not null then 'spent'
             when o.expires_at <= now()    then 'expired'
             else 'ok'
           end,
           p.first_name,
           n.name_tr
      from public.profiles p
      left join public.neighborhoods n on n.id = p.neighborhood
     where p.id = o.owner_id;
end;
$$;

revoke all on function public.hive_offer_info(text) from public;
grant execute on function public.hive_offer_info(text) to anon, authenticated;

-- ── The link's sender is the kefil of whoever signs up through it ──
create or replace function public.kefil_default_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code  text;
  v_petek text := upper(trim(coalesce(new.raw_user_meta_data ->> 'petek_code', '')));
begin
  if coalesce(trim(new.raw_user_meta_data ->> 'referral_code'), '') = '' then
    -- Came through a petek link: the member who sent it vouches for them.
    if v_petek <> '' then
      select p.referral_code into v_code
        from public.hive_slot_offers o
        join public.profiles p on p.id = o.owner_id
       where o.code = v_petek
         and o.claimed_by is null
       limit 1;
    end if;

    -- Otherwise (or a link that names nothing): the admin, as before.
    if v_code is null then
      select p.referral_code into v_code
        from public.profiles p
        join auth.users u on u.id = p.id
       where lower(u.email) = 'cemwozturk@gmail.com'
       limit 1;
    end if;

    if v_code is not null then
      new.raw_user_meta_data :=
        coalesce(new.raw_user_meta_data, '{}'::jsonb)
        || jsonb_build_object('referral_code', v_code);
    end if;
  end if;
  return new;
end;
$$;

-- The trigger itself is db/kefil_parked.sql's and is unchanged; it calls
-- the function by name, so replacing the body is enough.
