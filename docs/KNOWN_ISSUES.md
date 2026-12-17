# Known issues and external dependencies

1. **College email domain unconfirmed.** Auto-verification uses `ALLOWED_EMAIL_DOMAINS` (default `srmist.edu.in`). Confirm SRMIST's official student email domain(s) before launch.
2. **No real email delivery.** `src/lib/mail.ts` writes to a dev mailbox. Plug in a provider (Resend/SES/SMTP) before production.
3. **Single-server design.** SQLite + in-memory rate limiting suit one server. For multi-instance hosting, move to Postgres/Supabase and a shared rate limiter.
4. **Chat uses polling (2.5 s),** not websockets. Messages are not end-to-end encrypted.
5. **`node:sqlite` is marked experimental** by Node; it prints a warning but works on Node 22.13+/24.
6. **Legal pages are drafts** and have not been reviewed by a lawyer; no compliance (e.g. DPDP Act) is claimed.
7. **No official SRMIST content is included.** The Guidance Hub only has student advice until an admin publishes official entries with source links.
8. **Unit tests** are not written; behaviour is covered by the E2E and security suites.
9. **Tester link is temporary.** It runs through a Cloudflare quick tunnel from this PC; it changes on restart and is offline when the PC is off.
