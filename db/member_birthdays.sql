-- ============================================================
-- DOĞUM GÜNÜ — asked once, the first time a member reaches for a star
-- sign badge (profile-card.js, birthFormHTML / saveBirth).
--
-- A table of its own and not a column on profiles: every signed-in member
-- can read every profiles row, and a full date of birth is nobody else's.
-- A member reads their own row, the admin reads them all; what the others
-- see is only the sign on the badge, if the member wears it.
--
-- Written once. There is no UPDATE policy for members, or a sign would be
-- something you pick again whenever you like; a mistyped date is corrected
-- by the admin. Deleting the account deletes the row.
--
-- Run this whole file in Supabase Dashboard > SQL Editor > New query.
-- Safe to run more than once.
-- ============================================================

create table if not exists public.member_birthdays (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  birth_date date not null check (birth_date >= date '1900-01-01'),
  created_at timestamptz not null default now()
);

alter table public.member_birthdays enable row level security;

drop policy if exists "member_birthdays_select" on public.member_birthdays;
create policy "member_birthdays_select"
  on public.member_birthdays for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- Nobody under 13: the form does not offer those years either.
drop policy if exists "member_birthdays_insert_own" on public.member_birthdays;
create policy "member_birthdays_insert_own"
  on public.member_birthdays for insert to authenticated
  with check (
    user_id = auth.uid()
    and birth_date <= ((now() at time zone 'Europe/Istanbul')::date - interval '13 years')::date
  );

drop policy if exists "member_birthdays_admin_update" on public.member_birthdays;
create policy "member_birthdays_admin_update"
  on public.member_birthdays for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "member_birthdays_admin_delete" on public.member_birthdays;
create policy "member_birthdays_admin_delete"
  on public.member_birthdays for delete to authenticated
  using (public.is_admin());

revoke all on public.member_birthdays from anon;
grant select, insert, update, delete on public.member_birthdays to authenticated;
