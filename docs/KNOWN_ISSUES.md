# Known issues and external dependencies

1. **College email domain unconfirmed.** Auto-verification uses `ALLOWED_EMAIL_DOMAINS` (default `srmist.edu.in`). Confirm SRMIST's official student email domain(s) before launch.
2. **Real email needs your SMTP account.** Until `SMTP_*` is set in Vercel, emails go to the in-app test mailbox, college emails don't auto-verify (students use ID upload), and logged-out users can't receive password-reset links. See `docs/LAUNCH.md`.
3. **Free-tier limits.** Supabase free projects pause after 7 days with no activity (open the dashboard to resume; data is kept) and hold 500 MB. Vercel Hobby is for non-commercial use.
4. **Chat is near-instant via Supabase Realtime**, within the free plan's connection and message quotas (https://supabase.com/docs/guides/realtime/limits). If realtime is unavailable, chat falls back to polling. Messages are not end-to-end encrypted.
5. **Use the session pooler (port 5432).** The transaction pooler (6543) makes this driver hang when transactions and parallel queries mix; `src/lib/db.ts` refuses a 6543 URL.
6. **Legal pages are drafts** and have not been reviewed by a lawyer; no compliance (e.g. DPDP Act) is claimed.
7. **No official SRMIST content is included.** The Guidance Hub only has student advice until an admin publishes official entries with source links.
8. **Unit tests** are not written; behaviour is covered by the E2E and security suites.
9. **Cloudflare tester link is temporary.** Use the deployed Vercel URL for testers instead.
