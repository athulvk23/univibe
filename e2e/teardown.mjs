// Removes every account and file the E2E run created (emails start with "e2e-"). Demo and real data are untouched.
import fs from "node:fs";
import path from "node:path";
import { openDb, dbPath } from "../db/migrate.mjs";

export default function teardown() {
  const db = openDb();
  const root = path.join(path.dirname(dbPath()), "uploads");
  const ids = db.prepare("SELECT id FROM users WHERE email LIKE 'e2e-%'").all().map((r) => r.id);
  for (const id of ids) {
    const files = [
      ...db.prepare("SELECT avatar_path p FROM profiles WHERE user_id = ?").all(id),
      ...db.prepare("SELECT document_path p FROM student_verifications WHERE user_id = ?").all(id),
    ].map((r) => r.p).filter(Boolean);
    for (const f of files) fs.rmSync(path.join(root, f), { force: true });
    db.prepare("DELETE FROM reports WHERE target_id = ?").run(id);
    db.prepare("DELETE FROM users WHERE id = ?").run(id);
  }
  db.prepare("DELETE FROM dev_mailbox WHERE to_email LIKE 'e2e-%'").run();
  db.prepare("DELETE FROM admin_audit_logs WHERE target LIKE 'user:%' AND substr(target, 6) NOT IN (SELECT id FROM users)").run();
  console.log(`E2E teardown: removed ${ids.length} test accounts.`);
}
