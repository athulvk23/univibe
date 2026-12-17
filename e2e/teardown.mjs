// Removes every account the E2E run created (emails start with "e2e-"), with their uploaded files,
// mail and audit rows. Demo and real data are untouched. Uses DATABASE_URL from .env.local.
import fs from "node:fs";
import postgres from "postgres";

export default async function teardown() {
  const url = process.env.DATABASE_URL ?? fs.readFileSync(".env.local", "utf8").match(/^DATABASE_URL=(.*)$/m)?.[1];
  const sql = postgres(url, { prepare: false, max: 1, ssl: "require", onnotice: () => {} });
  try {
    const ids = (await sql`SELECT id FROM users WHERE email LIKE 'e2e-%'`).map((r) => r.id);
    if (ids.length) {
      await sql`DELETE FROM files WHERE path IN (
        SELECT avatar_path FROM profiles WHERE user_id IN ${sql(ids)} AND avatar_path IS NOT NULL
        UNION SELECT document_path FROM student_verifications WHERE user_id IN ${sql(ids)} AND document_path IS NOT NULL)`;
      await sql`DELETE FROM reports WHERE target_id IN ${sql(ids)}`;
      await sql`DELETE FROM users WHERE id IN ${sql(ids)}`;
    }
    await sql`DELETE FROM dev_mailbox WHERE to_email LIKE 'e2e-%'`;
    await sql`DELETE FROM admin_audit_logs WHERE target LIKE 'user:%' AND substr(target, 6) NOT IN (SELECT id FROM users)`;
    await sql`DELETE FROM rate_events WHERE key LIKE '%e2e-%'`;
    console.log(`E2E teardown: removed ${ids.length} test accounts.`);
  } finally { await sql.end({ timeout: 5 }); }
}
