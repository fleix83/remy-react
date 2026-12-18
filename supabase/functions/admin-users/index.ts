// Admin-only user management for the admin dashboard: create and delete
// accounts. Both need the service-role key, which never reaches the browser,
// so the dashboard calls this function with the admin's own JWT.
//
// Every request: resolve the caller from the JWT and require
// public.users.role = 'admin' and not banned. Then, by `action`:
//
// action 'create' (default) — create the auth user with the service role: an initial
//      password (account confirmed right away) or, without a password, as an
//      e-mail invitation (the user sets their own password via the link).
// The existing on_auth_user_created trigger creates the public.users row with
// the given username. The role is NOT set here: the guard trigger on
// public.users only lets an admin JWT change roles, so the dashboard sets it
// afterwards with the admin's own session (ModerationService.updateUserRole).
//
// action 'delete' — { userId }: public.admin_delete_user (migration 037)
// cleans up the user's data in one transaction (own posts deleted or kept as
// "Beitrag gelöscht" shells when others commented, comments blanked,
// messages/blocks deleted, profile removed), then the auth user is deleted.
// Admins cannot delete themselves or the "Gelöschter User" placeholder.
//
// action 'get_email' — { userId }: returns the account's current login e-mail
// (public.users has no e-mail column), for the admin's change-email form.
//
// action 'set_email' — { userId, email }: recovery for users who lost access
// to their mailbox AND are logged out. Sets the new address directly as
// confirmed (no mail is sent); the admin is responsible for checking that the
// request really comes from the account owner. The on_auth_user_email_changed
// trigger still revokes therapist verification for non-HIN addresses.

import { createClient } from 'npm:@supabase/supabase-js@2'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const PLACEHOLDER_ID = '00000000-0000-4000-8000-00000000de1e'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405)

  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return json({ error: 'not authenticated' }, 401)

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  )

  // 1 + 2: who is calling, and are they an admin?
  const { data: caller, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !caller?.user) return json({ error: 'not authenticated' }, 401)
  const { data: profile } = await admin
    .from('users')
    .select('role, is_banned')
    .eq('id', caller.user.id)
    .maybeSingle()
  if (!profile || profile.role !== 'admin' || profile.is_banned) {
    return json({ error: 'forbidden' }, 403)
  }

  let body: {
    action?: unknown; userId?: unknown
    email?: unknown; username?: unknown; password?: unknown; redirectTo?: unknown
  }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid payload' }, 400)
  }

  if (body.action === 'delete') {
    const userId = typeof body.userId === 'string' ? body.userId : ''
    if (!UUID_RE.test(userId)) return json({ error: 'invalid_user' }, 400)
    if (userId === caller.user.id) return json({ error: 'cannot_delete_self' }, 400)
    if (userId === PLACEHOLDER_ID) return json({ error: 'cannot_delete_placeholder' }, 400)

    const { data: summary, error: cleanupError } = await admin.rpc('admin_delete_user', { target: userId })
    if (cleanupError) {
      console.error('admin-users delete cleanup:', cleanupError)
      return json({ error: 'delete_failed', message: cleanupError.message }, 500)
    }
    const { error: authError } = await admin.auth.admin.deleteUser(userId)
    // Already gone from auth (e.g. a retry) is fine.
    if (authError && !/not.?found/i.test(authError.message)) {
      console.error('admin-users delete auth:', authError)
      return json({ error: 'delete_failed', message: authError.message }, 500)
    }
    return json({ deleted: userId, summary })
  }

  if (body.action === 'get_email' || body.action === 'set_email') {
    const userId = typeof body.userId === 'string' ? body.userId : ''
    if (!UUID_RE.test(userId) || userId === PLACEHOLDER_ID) return json({ error: 'invalid_user' }, 400)

    if (body.action === 'get_email') {
      const { data, error } = await admin.auth.admin.getUserById(userId)
      if (error || !data?.user) return json({ error: 'invalid_user' }, 404)
      return json({ email: data.user.email ?? null, newEmail: data.user.new_email ?? null })
    }

    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    if (!EMAIL_RE.test(email)) return json({ error: 'invalid_email' }, 400)
    const { error } = await admin.auth.admin.updateUserById(userId, { email, email_confirm: true })
    if (error) {
      const code = /already.*(registered|exists)|email_exists/i.test(error.message) ? 'email_taken' : 'email_failed'
      console.error('admin-users set_email:', error.message)
      return json({ error: code, message: error.message }, code === 'email_taken' ? 409 : 500)
    }
    return json({ id: userId, email })
  }

  if (body.action !== undefined && body.action !== 'create') {
    return json({ error: 'unknown action' }, 400)
  }
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const username = typeof body.username === 'string' ? body.username.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const redirectTo = typeof body.redirectTo === 'string' ? body.redirectTo : undefined

  if (!EMAIL_RE.test(email)) return json({ error: 'invalid_email' }, 400)
  if (username.length < 2 || username.length > 50) return json({ error: 'invalid_username' }, 400)
  if (password && password.length < 8) return json({ error: 'weak_password' }, 400)

  // Username must be free (public.users.username); checked up front for a
  // clear error instead of a failed trigger.
  const { data: taken } = await admin
    .from('users')
    .select('id')
    .ilike('username', username.replace(/[%_\\]/g, '\\$&'))
    .limit(1)
  if (taken && taken.length > 0) return json({ error: 'username_taken' }, 409)

  // 3: create the account
  const result = password
    ? await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { username },
      })
    : await admin.auth.admin.inviteUserByEmail(email, {
        data: { username },
        redirectTo,
      })

  if (result.error || !result.data?.user) {
    const msg = result.error?.message ?? 'unknown error'
    const code = /already.*(registered|exists)/i.test(msg) ? 'email_taken' : 'create_failed'
    console.error('admin-users create:', msg)
    return json({ error: code, message: msg }, code === 'email_taken' ? 409 : 500)
  }

  return json({ id: result.data.user.id, invited: !password })
})
