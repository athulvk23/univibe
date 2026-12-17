# Local setup

Requirements: Node.js 22.13+ (Node 24 recommended). Nothing else.

```powershell
npm install
npm run db:seed      # creates data/univibe.db, applies migrations, adds demo data
npm run dev          # http://localhost:3000
```

Demo logins (development only, also printed by the seed script):
- Student: `aarav.sharma@demo.univibe.local` / `Demo@1234`
- Admin: `admin@demo.univibe.local` / `Admin@1234`

Emails (verification, password reset) are not really sent locally — open http://localhost:3000/dev/mailbox.

Other scripts: `npm run db:unseed` (remove demo data only), `npm run test:security` (needs the dev server running), `npm run lint`, `npm run typecheck`, `npm run build`.

Optional `.env.local` (see `.env.example`): `ALLOWED_EMAIL_DOMAINS`, `APP_URL`, `DATABASE_PATH`.
To start fresh, stop the server and delete the `data/` folder.
