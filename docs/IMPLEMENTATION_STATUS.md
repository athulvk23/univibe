# Implementation status — 2026-12-17

## Completed modules
Auth (register, login, logout, email verification, forgot/reset password, change password, account deletion) · Student verification (college-email auto-verify, ID upload, admin approve/reject, private storage) · Home dashboard · Discover (swipe deck with mutual-connect celebration + weekly goal, and search/filter grid) · Connections (request, accept, decline, withdraw, remove, block, unblock, report) · Messaging (1:1, unread counts, Seen, report message) · Ask a Senior (CRUD, categories, search, answers, comments, helpful votes, report) · Mentorship Hub (mentor profiles, capacity, request/accept/decline/withdraw/end) · Guidance Hub (official vs student labels, student tips) · Notifications · Profile & privacy settings, photo upload · Admin (analytics, verifications, users suspend/remove/reactivate, reports, Q&A moderation, announcements, events, official resources, audit log) · Legal drafts · Demo seed/unseed.

## Pending / not built
Real email provider · Playwright E2E suite · Supabase migration (optional) · Event RSVP · Editing/deleting individual comments.

## Migrations
`db/migrations/001_init.sql`

## Tests executed (all passing)
- `npm run typecheck`, `npm run lint`, `npm run build` — pass.
- `npm run test:security` — 18/18 pass (anonymous access, conversation membership, unconnected messaging blocked, block enforcement, unverified gating, admin-only routes and ID documents, email/age not exposed, suspended sessions revoked, path traversal).
- Manual browser checks: login, home, swipe connect, registration (under-17 rejected server-side, input kept on error), email verification link (single use), messaging API, mobile layout (375 px) for Discover and Ask.

## Localhost
`npm run dev` → http://localhost:3000

## Next exact task
Add a Playwright E2E suite covering register → verify → swipe → accept → chat, then wire a real email provider.
