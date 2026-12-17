# Launch and hosting

**Live app:** https://uni-verse-srm.vercel.app (Vercel Hobby, region `bom1` Mumbai) — free, always on, no PC needed.

| Piece | Where | Free-tier notes |
|---|---|---|
| App | Vercel project `univibe` | Hobby plan is for non-commercial use |
| Production data | Supabase project **univibe** (ap-south-1) | 500 MB; pauses after 7 days with no visits — resume it in the Supabase dashboard, data is kept |
| Test data | Supabase project **univibe-dev** | Used by `npm run dev`, the seed and the tests |

## Production settings (Vercel → Project → Settings → Environment Variables)
- `DATABASE_URL` — production database, session pooler (port 5432), role `univibe_app`. A copy is in `data/prod.env` on the maintainer's PC (git-ignored).
- `ALLOWED_EMAIL_DOMAINS` — `srmist.edu.in` (confirm the official domain with SRMIST).
- `ENABLE_TEST_MAILBOX` — `1` until real email is set up; remove it afterwards.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (public by design) and `REALTIME_SECRET` (secret) — instant chat updates.
- `OPEN_TESTING` — `1` = **verification off** (current setting): every sign-up (any email) gets in instantly, and the app hides all verification wording. **To bring verification back:** delete it in Vercel and redeploy; the verify step, badges and college-email wording return automatically.

## Admin
Production admin: `admin@univibe.local`. The password is in `data/prod-admin-credentials.txt` on the maintainer's PC. To reset it:
`node --env-file=data/prod.env scripts/create-admin.mjs admin@univibe.local data/prod-admin-credentials.txt`

## Turn on real email (recommended)
1. On a Gmail account: Google Account → Security → turn on 2-Step Verification → **App passwords** → create one.
2. In Vercel, add `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=<the gmail address>`, `SMTP_PASS=<the 16-character app password>`, and delete `ENABLE_TEST_MAILBOX`.
3. Redeploy (`npx vercel deploy --prod`, or push to GitHub once Git is connected).

With real email on, college addresses verify students automatically and "Forgot password" works. Without it, students verify by uploading their ID and an admin approves it (Admin → Verifications).

## Deploying changes
`npx vercel deploy --prod` from this folder. To deploy on every GitHub push instead: `npx vercel git connect`.

## Schema changes
Write a new file in `db/postgres/`, apply it to **univibe-dev** first, test, then apply to **univibe**.
