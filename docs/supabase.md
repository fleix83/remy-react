# Supabase Auth Loading Loop — Issue & Fixes

Context for Claude Code working on `staging.remyforum.ch` (REMY forum project).

## Symptom

Page sometimes hangs in loading state. Console logs:

```
Testing Supabase connection...
```

No further output. Network tab shows zero requests to `*.supabase.co`. The bfcache panel reports the page using WebLocks.

## Root Cause

Known issue in `@supabase/auth-js`: orphaned Web Locks cause `getSession()`, `getUser()` and related auth methods to hang indefinitely with no error and no network request.

The auth client coordinates session refresh across tabs via `navigator.locks`. The lock has no default timeout (`acquireTimeout = -1`, infinite wait). When a lock is acquired but never released, all subsequent auth calls queue behind it and never resolve.

Typical triggers for orphaned locks:

- React Strict Mode unmount/remount mid auth-operation
- Component unmount during a `useEffect` auth call
- `AbortError` on the lock acquisition that does not properly release it
- Deadlock from awaiting another Supabase method inside an `onAuthStateChange` callback

This matches the observed symptom precisely: log appears (code reaches `await ensureSessionExists()`), but the await never returns, so the next query line is never executed and no request is made.

## Evidence in this codebase

In the `testConnection()` method:

```js
async testConnection() {
    try {
        console.log('Testing Supabase connection...');
        await this.ensureSessionExists();   // <-- hangs here
        const { data, error } = await this.supabase
            .from('chat_messages')
            .select('count(*)', { count: 'exact', head: true });
        // ...
    }
}
```

`ensureSessionExists()` very likely calls `supabase.auth.getSession()` or `refreshSession()` internally. When the Web Lock is orphaned, this never returns and the `chat_messages` query is never reached. This explains the missing network request.

A second connection check (`dx()`, with the 🔍 emoji) never runs at all, confirming the first hang blocks everything downstream.

## Recommended Fixes

Apply in this order. Fix 1 alone resolves the symptom in most cases.

### Fix 1 — Disable Web Locks with `noOpLock` (recommended first action)

Where the Supabase client is created:

```js
const noOpLock = async (name, acquireTimeout, fn) => fn();

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        lock: noOpLock,
    },
});
```

Trade-off: tabs may race on token refresh. For a forum app this is acceptable. The Supabase team itself recommends this as a workaround in issue #1594.

### Fix 2 — Add a timeout guard around session calls (defence in depth)

```js
async ensureSessionExistsWithTimeout(timeoutMs = 5000) {
    return Promise.race([
        this.ensureSessionExists(),
        new Promise((_, reject) =>
            setTimeout(
                () => reject(new Error('Session check timed out')),
                timeoutMs
            )
        ),
    ]);
}
```

Then in `testConnection()`:

```js
try {
    await this.ensureSessionExistsWithTimeout();
} catch (err) {
    console.warn('Session check failed or timed out, continuing:', err);
    // optionally clear stale auth state and proceed without session
}
```

Guarantees the page can never hang forever, regardless of lock state.

### Fix 3 — Audit `onAuthStateChange` callbacks

Per Supabase docs: never `await` other Supabase methods inside an `onAuthStateChange` callback, and avoid async callbacks entirely.

Bad pattern (deadlock risk):

```js
supabase.auth.onAuthStateChange(async (event, session) => {
    await someSupabaseCall();
});
```

Better:

```js
supabase.auth.onAuthStateChange((event, session) => {
    // synchronous work only
    queueMicrotask(() => someSupabaseCall());
    // or: setTimeout(() => someSupabaseCall(), 0);
});
```

Grep the codebase for `onAuthStateChange` and verify all callbacks are synchronous and do not call back into Supabase methods directly.

### Fix 4 — Self-heal on stale auth storage

If users have corrupt `sb-*` entries in localStorage, the client may stall on parse. Add at startup:

```js
function clearStaleAuthIfNeeded() {
    try {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('sb-'));
        for (const k of keys) {
            try {
                JSON.parse(localStorage.getItem(k));
            } catch {
                localStorage.removeItem(k);
            }
        }
    } catch {
        // localStorage unavailable, ignore
    }
}

clearStaleAuthIfNeeded();
const supabase = createClient(/* ... */);
```

## Verification After Deployment

1. Hard reload `staging.remyforum.ch/post/59` repeatedly. No hangs expected.
2. Open in two tabs simultaneously, navigate between posts.
3. In console: `await navigator.locks.query()` — `held` should be empty once the page settles.
4. Session-expiry path: leave the tab open for 30+ minutes, return, confirm no hang.
5. Console should show both `Testing Supabase connection...` followed by either the success log or a clear error within ~5 seconds.

## Sources

- Supabase JS #1594 — no-timeout problem, `noOpLock` workaround:
  https://github.com/supabase/supabase-js/issues/1594
- Supabase JS #2111 — orphaned locks, hang without network request:
  https://github.com/supabase/supabase-js/issues/2111
- Supabase JS #2013 — active P0 deadlock report (Jan 2026):
  https://github.com/supabase/supabase-js/issues/2013
- Supabase docs — deadlock warning for auth callbacks:
  https://supabase.com/docs/reference/javascript/auth-getsession

## Open Questions for Felix

- Where exactly is `createClient()` called in REMY? (need the file path so Fix 1 can be applied)
- What does `ensureSessionExists()` do internally? Worth pasting it to confirm Fix 3 isn't also needed.
- Is anonymous sign-in or any custom auth flow used, or only standard email/password?
