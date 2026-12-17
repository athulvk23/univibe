# Architecture

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Styling | Tailwind CSS v4, custom tokens in `src/app/globals.css`, components in `src/components/ui.tsx` |
| Database | SQLite via `node:sqlite` at `data/univibe.db` (WAL, foreign keys ON) |
| Migrations | `db/migrations/NNN_*.sql`, applied once each in order by `db/migrate.mjs` (tracked in `schema_migrations`) |
| Auth | Own implementation: bcrypt (cost 12) password hashes, random 256-bit session tokens stored as SHA-256 hashes, httpOnly SameSite=Lax cookie, 30-day expiry |
| Email | Dev transport writes to `dev_mailbox` table, viewable at `/dev/mailbox` (disabled in production) |
| Realtime | Chat polls `/api/conversations/[id]/messages` every 2.5 s |
| Files | `data/uploads/{avatars,ids}` outside `public/`; type checked by magic bytes; served only through authorized route handlers |

## Authorization model
There is no row-level security in SQLite, so **every** server action and route handler re-checks access on the server:
- `requireUser` / `requireVerified` / `requireAdmin` in `src/lib/auth.ts` (DB lookup per request; suspended/removed users lose access immediately).
- Messaging: `conversationPeer` (membership) + `canSend` (accepted connection, no block, peer active) in `src/lib/messaging.ts`.
- Writes are scoped by the session user (`WHERE author_id = ?`, `WHERE sender_id = ?`), never by an id from the client.
- Blocks are applied in discovery, profiles, Q&A lists, mentors, avatars and messaging.

## Key tables
users, profiles, sessions, auth_tokens, student_verifications, connection_requests, connections (user_a < user_b), swipe_passes, blocked_users, reports, mentorship_profiles, mentorship_requests, questions, answers, comments, helpful_votes, conversations, messages, notifications, events, resources, announcements, admin_audit_logs, dev_mailbox.

## Moving to Supabase later
The SQL is close to Postgres. To migrate: translate `db/migrations/001_init.sql` (TEXT dates → timestamptz, INTEGER booleans → boolean, `json_each` → jsonb), replace `src/lib/auth.ts` with Supabase Auth, add RLS policies mirroring the checks above, and swap `src/lib/db.ts` for a Postgres client.
