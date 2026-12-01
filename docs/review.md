# REMY Forum — Technical Review Checklist

A list of questions to work through before scaling becomes a problem. Ordered roughly by where bottlenecks usually appear first.

---

## 1. Hosting (Metanet)

- [ ] What is the monthly bandwidth limit on the current plan?
- [ ] Are there request-per-second or concurrent-connection caps?
- [ ] Is gzip or brotli compression enabled for static assets?
- [ ] Are cache headers (`Cache-Control`, `ETag`) set correctly for the React bundle?
- [ ] Is HTTP/2 or HTTP/3 supported?
- [ ] Is there a CDN in front, or are users hitting the origin directly?
- [ ] Backup of the static build artefact: where, how often, and is recovery tested?

---

## 2. Supabase Configuration

- [ ] Free tier or Pro? Pro removes the inactivity pause and gives daily backups.
- [ ] Spend cap enabled or disabled? (Pro stays at $25 with cap on, scales with cap off.)
- [ ] Region selected: closest is `eu-central-1` (Frankfurt) for Swiss users.
- [ ] Compute size: still on Micro? Forum reads benefit from Small or larger once active.
- [ ] Daily backups configured and tested (i.e. have you actually restored one)?
- [ ] Point-in-time recovery needed for a patient-facing forum?

---

## 3. Database Schema and Indexes

- [ ] Index on `posts.thread_id` (for loading a thread)
- [ ] Index on `posts.created_at` (for sorting)
- [ ] Index on `posts.user_id` (for "user's posts" views)
- [ ] Index on `threads.forum_id` and `threads.last_activity_at`
- [ ] Composite indexes where queries filter on multiple columns
- [ ] Full-text search: using `pg_trgm` or `tsvector`? Is the index `GIN` and on the right column?
- [ ] Foreign keys defined and indexed? (Postgres does NOT auto-index FKs.)

---

## 4. Row Level Security (RLS)

- [ ] RLS enabled on every table, no exceptions
- [ ] Policies tested for performance, not just correctness
- [ ] No `SELECT` policies that re-query the same table inside the policy (recursive cost)
- [ ] `auth.uid()` calls wrapped in `(select auth.uid())` to allow Postgres to cache them within a query
- [ ] Service role only used server-side, never exposed to client
- [ ] Anonymous read policies tight enough? A forum often allows public reading of posts but only authenticated writes.

---

## 5. Query Patterns in React

- [ ] No N+1 queries: a thread page should load posts + authors + avatars in one or two queries, not one per post
- [ ] Pagination on thread lists and post lists (cursor-based ideally, not offset for deep pages)
- [ ] Infinite scroll uses `range()` correctly with proper limits
- [ ] No `select('*')` on large tables. Pick only the columns you render.
- [ ] React Query / SWR or similar to avoid duplicate requests across components
- [ ] Stale-while-revalidate caching strategy in place

---

## 6. Realtime (if used)

- [ ] Subscriptions filtered to the relevant thread/forum, not the whole `posts` table
- [ ] Unsubscribe on component unmount (memory leak otherwise)
- [ ] Connection limit per browser tab considered
- [ ] Fallback if WebSocket fails (polling, or graceful "reload to see new posts")

---

## 7. Storage (Avatars, Image Uploads)

- [ ] Image transformation enabled (Supabase resizes on the fly, saves egress)
- [ ] Upload size limits enforced both client and server side
- [ ] File type validation server-side (do not trust the client)
- [ ] Public vs private buckets configured intentionally
- [ ] Egress monitoring: media-heavy forums burn through the 250 GB Pro quota faster than you'd expect

---

## 8. Auth and User Management

- [ ] MAU tracking: do you know your current monthly active users?
- [ ] Email provider configured (default Supabase SMTP has low rate limits, you'll want a custom one like Resend or Postmark)
- [ ] Password reset flow tested
- [ ] Email confirmation required, especially for a mental-health context
- [ ] Rate limiting on login and signup endpoints
- [ ] Session length and refresh behaviour reasonable for forum use

---

## 9. Security and Privacy (extra-important for a patient forum)

- [ ] What personal data is stored? Mapped against Swiss DSG / nDSG requirements?
- [ ] Where is the Supabase project hosted geographically? EU region for Swiss users.
- [ ] Privacy policy lists Supabase as a sub-processor?
- [ ] Right to deletion implemented (user can actually delete their account and content)?
- [ ] Audit log of admin actions
- [ ] Moderation tools: report post, hide post, ban user
- [ ] Content moderation policy written down

---

## 10. Monitoring and Observability

- [ ] Supabase usage dashboard checked weekly (DB size, egress, MAU)
- [ ] Billing alerts configured below the spend cap
- [ ] Error tracking on the frontend (Sentry, GlitchTip, or similar)
- [ ] Uptime monitoring (UptimeRobot, Better Stack, etc.)
- [ ] Slow query log reviewed periodically in Supabase dashboard

---

## 11. Code Health

- [ ] Components broken into reasonable sizes (no 1000-line files)
- [ ] Shared logic extracted into hooks or utilities, not duplicated
- [ ] TypeScript types generated from Supabase schema (`supabase gen types`)
- [ ] Environment variables not committed to git
- [ ] At least smoke tests for the critical paths: signup, post, reply, delete
- [ ] CI runs the build before deploy (catches missing imports, type errors)

---

## 12. Open Questions / To Investigate

- [ ] Current MAU and DB size (baseline numbers I don't have yet)
- [ ] Metanet's actual bandwidth and connection limits per the contract
- [ ] Whether Realtime is being used and how broadly it is subscribed
- [ ] Migration path if Supabase pricing ever becomes uncomfortable (self-host on Hetzner is the usual fallback)
- [ ] Whether the forum needs full-text search in Swiss German specifically (stemming differs from standard German)

---

*Created: April 25, 2026*
