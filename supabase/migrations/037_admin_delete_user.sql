-- ============================================================================
-- 037: Admin "delete user" (Admin → Users → trash icon)
--
-- The account is removed by the `admin-users` edge function (service role):
--   1. public.admin_delete_user(target) cleans up the user's data (below),
--   2. auth.admin.deleteUser(target) removes the login.
-- public.users.id references auth.users with NO ACTION, and posts.user_id /
-- messages.* are NOT NULL, so step 1 must run first.
--
-- What happens to the user's data:
--   * posts nobody else commented on .......... deleted (with their own comments)
--   * posts that have comments by others ...... kept as an empty shell
--       ("Beitrag gelöscht"), re-assigned to the placeholder author
--       "Gelöschter User", no therapist / tags — the other comments stay
--   * their comments everywhere else .......... blanked ("Kommentar gelöscht"),
--       author removed (comments.user_id is nullable)
--   * messages, blocks ........................ deleted
--   * notifications, bookmarks, claims ........ deleted (ON DELETE CASCADE)
--   * moderated_by / created_by / reviewed_by . set to NULL
-- Everything runs in one transaction: all or nothing.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Placeholder author for kept post shells. Has an auth row only because
-- public.users.id must reference auth.users; no password, no identity, so it
-- can never sign in. The on_auth_user_created trigger creates its
-- public.users row from raw_user_meta_data.username.
-- ---------------------------------------------------------------------------
insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values (
  '00000000-0000-4000-8000-00000000de1e',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated',
  'deleted-user@remy.invalid', '',
  now(), '{"provider":"none","providers":[]}'::jsonb,
  '{"username":"Gelöschter User"}'::jsonb,
  now(), now()
)
on conflict (id) do nothing;

-- Safety net in case the trigger did not create the profile row.
insert into public.users (id, username)
values ('00000000-0000-4000-8000-00000000de1e', 'Gelöschter User')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Cleanup. Service role only (called by the edge function after it checked
-- that the caller is an admin). Idempotent: safe to re-run if the later
-- auth deletion failed.
-- ---------------------------------------------------------------------------
create or replace function public.admin_delete_user(target uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  placeholder constant uuid := '00000000-0000-4000-8000-00000000de1e';
  n_posts_deleted int := 0;
  n_posts_kept int := 0;
  n_comments int := 0;
  n_messages int := 0;
begin
  if target is null or target = placeholder then
    raise exception 'admin_delete_user: invalid target';
  end if;

  -- Posts without comments by anyone else: delete them, together with the
  -- user's own comments on them. Detach any posts that point at them first.
  create temporary table _gone on commit drop as
    select p.id from posts p
    where p.user_id = target
      and not exists (
        select 1 from comments c
        where c.post_id = p.id and c.user_id is distinct from target
      );
  update posts set parent_id = null where parent_id in (select id from _gone);
  delete from comments where post_id in (select id from _gone);
  delete from posts where id in (select id from _gone);
  get diagnostics n_posts_deleted = row_count;

  -- Posts others commented on: keep an empty shell under the placeholder.
  delete from post_tags where post_id in (select id from posts where user_id = target);
  update posts set
    user_id = placeholder,
    title = 'Beitrag gelöscht',
    content = '<p>Dieser Beitrag wurde gelöscht.</p>',
    therapist_id = null,
    therapist = null,
    tags = null,
    rejection_reason = null,
    moderation_result = null
  where user_id = target;
  get diagnostics n_posts_kept = row_count;

  -- The user's remaining comments (on other people's posts): blank them.
  update comments set
    user_id = null,
    content = '<p>Kommentar gelöscht.</p>',
    quoted_text = null,
    rejection_reason = null,
    moderation_result = null
  where user_id = target;
  get diagnostics n_comments = row_count;

  delete from messages where sender_id = target or receiver_id = target;
  get diagnostics n_messages = row_count;
  delete from user_blocks where blocker_id = target or blocked_id = target;

  -- References that must not block the delete.
  update posts set moderated_by = null where moderated_by = target;
  update comments set moderated_by = null where moderated_by = target;
  update therapists set created_by = null where created_by = target;
  update therapists set reviewed_by = null where reviewed_by = target;
  update therapist_claims set reviewed_by = null where reviewed_by = target;

  -- Profile (notifications, bookmarks, claims, therapists.user_id cascade /
  -- set null via their foreign keys).
  delete from public.users where id = target;

  return jsonb_build_object(
    'posts_deleted', n_posts_deleted,
    'posts_kept', n_posts_kept,
    'comments_blanked', n_comments,
    'messages_deleted', n_messages
  );
end;
$$;

revoke all on function public.admin_delete_user(uuid) from public, anon, authenticated;
grant execute on function public.admin_delete_user(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Counts for the confirmation dialog. Admins only (checked inside, since an
-- admin cannot read other users' messages through RLS).
-- ---------------------------------------------------------------------------
create or replace function public.admin_user_content_counts(target uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from users where id = auth.uid() and role = 'admin' and is_banned = false
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'posts', (select count(*) from posts where user_id = target),
    'comments', (select count(*) from comments where user_id = target),
    'messages', (select count(*) from messages where sender_id = target or receiver_id = target)
  );
end;
$$;

revoke all on function public.admin_user_content_counts(uuid) from public, anon;
grant execute on function public.admin_user_content_counts(uuid) to authenticated;
