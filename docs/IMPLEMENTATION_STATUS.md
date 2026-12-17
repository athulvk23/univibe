# Implementation status — 2026-12-17 (updated: themes, mobile, E2E)

## Completed modules
Auth (register, login, logout, email verification, forgot/reset password, change password, account deletion) · Student verification (college-email auto-verify, ID upload, admin approve/reject, private storage) · Home dashboard · Discover (swipe deck with mutual-connect celebration + weekly goal, and search/filter grid) · Connections (request, accept, decline, withdraw, remove, block, unblock, report) · Messaging (1:1, unread counts, Seen, report message) · Ask a Senior (CRUD, categories, search, answers, comments, helpful votes, report) · Mentorship Hub (mentor profiles, capacity, request/accept/decline/withdraw/end) · Guidance Hub (official vs student labels, student tips) · Notifications · Profile & privacy settings, photo upload · Admin (analytics, verifications, users suspend/remove/reactivate, reports, Q&A moderation, announcements, events, official resources, audit log) · Legal drafts · Demo seed/unseed.

## Design & mobile
Premium black theme by default with a light-mode switch (header, Menu, My profile → Appearance), saved per device in the `uv_theme` cookie. All colours go through theme variables in `src/app/globals.css`. Installable as a phone app (web app manifest + icons), 16px inputs (no iOS zoom), notch/home-bar safe areas, haptic taps on swipe, animated match moment.

## Pending / not built
Real email provider · Online hosting (Supabase project `univibe` created, empty; migration paused by user) · Event RSVP · Editing/deleting individual comments.

## Migrations
`db/migrations/001_init.sql`

## Tests executed (all passing)
- `npm run test:e2e` — 13/13 Playwright tests on a Pixel 7-sized Chromium: theme default + switch persistence, PWA manifest/icons, under-17 rejection, register + email verify ×2, swipe deck, mutual connection gate, live two-phone messaging with unread + Seen, Ask a Senior + notification + helpful vote, mentorship request/accept, blocking, ID upload + admin approval, every page in both themes with no console errors and no sideways scroll.
- `npm run typecheck`, `npm run lint`, `npm run build` — pass.
- `npm run test:security` — 18/18 pass (anonymous access, conversation membership, unconnected messaging blocked, block enforcement, unverified gating, admin-only routes and ID documents, email/age not exposed, suspended sessions revoked, path traversal).
- Manual browser checks: login, home, swipe connect, registration (under-17 rejected server-side, input kept on error), email verification link (single use), messaging API, mobile layout (375 px) for Discover and Ask.

## Localhost
`npm run dev` → http://localhost:3000

## Next exact task
Wire a real email provider, then move hosting online (Supabase + Vercel) for a permanent link.
