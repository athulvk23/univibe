# Architecture

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS v4, custom tokens in `src/app/globals.css`, components in `src/components/ui.tsx` |
| Database | Supabase Postgres (Mumbai). Projects: **univibe** (production) and **univibe-dev**. Accessed with `postgres` (postgres.js) via the session pooler (port 5432) as role `univibe_app` |
| Schema | `db/postgres/001_init.sql` |
| Auth | Own implementation: bcrypt (cost 12) password hashes, random 256-bit session tokens stored as SHA-256 hashes, httpOnly SameSite=Lax cookie, 30-day expiry |
| Email | SMTP via nodemailer when `SMTP_*` is set; otherwise the `dev_mailbox` table, viewable at `/dev/mailbox` (in production only with `ENABLE_TEST_MAILBOX=1`) |
| Realtime | Supabase Realtime Broadcast: after a message or notification the server sends a content-free `ping` to an unguessable channel (HMAC of `REALTIME_SECRET`); the phone then fetches through the normal permission-checked API. Open chats fetch at once; badges and lists refresh. Polling (10–30 s, or 2.5–15 s if realtime is unavailable) is only a safety net |
| Rate limits | `rate_events` table, shared by all server instances |
| Hosting | Vercel (region `bom1`, see `vercel.json`) |
| Files | `files` table (bytea, max 3 MB); type checked by magic bytes; served only through authorized route handlers |

## Authorization model
The database is reachable only from the app's server. Every table has row-level security on, with a single policy for `univibe_app`; Supabase's public `anon`/`authenticated` roles have no grants, so the public Supabase API exposes nothing. **Every** server action and route handler re-checks access on the server:
- `requireUser` / `requireVerified` / `requireAdmin` in `src/lib/auth.ts` (DB lookup per request; suspended/removed users lose access immediately).
- Messaging: `conversationPeer` (membership) + `canSend` (accepted connection, no block, peer active) in `src/lib/messaging.ts`.
- Writes are scoped by the session user (`WHERE author_id = ?`, `WHERE sender_id = ?`), never by an id from the client.
- Blocks are applied in discovery, profiles, Q&A lists, mentors, avatars and messaging.

## Key tables
users, profiles, sessions, auth_tokens, student_verifications, connection_requests, connections (user_a < user_b), swipe_passes, blocked_users, reports, mentorship_profiles, mentorship_requests, questions, answers, comments, helpful_votes, conversations, messages, notifications, events, resources, announcements, admin_audit_logs, dev_mailbox.

## College-email verification
A college address auto-verifies a student only when real email delivery is configured (or in development). Without SMTP, nothing proves the person owns the address, so in production everyone verifies with an ID card reviewed by an admin.
