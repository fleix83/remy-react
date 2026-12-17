-- ============================================================================
-- 038: Let admins mark an account as verified therapist.
--
-- "Therapeut:in" is not a user_role: it is users.therapist_verified_at
-- (migration 034), normally set only by HIN e-mail verification at signup.
-- Admins creating an account in Admin → Users ("+ Neuer User") can now tick
-- "Therapeut:in". Admins have no UPDATE policy on other users' rows and the
-- guard trigger reverts client changes to the column, so this goes through a
-- SECURITY DEFINER function that checks the caller and opts out of the guard
-- via remy.internal (same mechanism as the 034 internal functions).
-- ============================================================================

create or replace function public.admin_set_therapist_verified(target uuid, verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from users where id = auth.uid() and role = 'admin' and is_banned = false
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  perform set_config('remy.internal', 'on', true);
  update users
     set therapist_verified_at = case when verified then coalesce(therapist_verified_at, now()) else null end
   where id = target;
end;
$$;

revoke all on function public.admin_set_therapist_verified(uuid, boolean) from public, anon;
grant execute on function public.admin_set_therapist_verified(uuid, boolean) to authenticated;
