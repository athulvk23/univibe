// Creates (or resets the password of) an admin account in the database DATABASE_URL points at.
// Usage: node --env-file=<env file> scripts/create-admin.mjs <email> <output-file>
// The random password is written only to <output-file> (keep it in the git-ignored data/ folder).
import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import fs from "node:fs";
import { get, run, tx, end } from "./pg.mjs";

const [email, out] = process.argv.slice(2).map((s) => s?.trim());
if (!email || !out || !email.includes("@")) { console.error("Usage: create-admin.mjs <email> <output-file>"); process.exit(1); }
const password = crypto.randomBytes(12).toString("base64url") + "9a";
const hash = bcrypt.hashSync(password, 12);
await tx(async () => {
  const existing = await get("SELECT id FROM users WHERE lower(email) = ?", email.toLowerCase());
  const id = existing?.id ?? crypto.randomUUID();
  if (existing) await run("UPDATE users SET password_hash = ?, role = 'admin', status = 'active' WHERE id = ?", hash, id);
  else {
    await run("INSERT INTO users (id, email, password_hash, email_verified_at, role) VALUES (?,?,?,now(),'admin')", id, email.toLowerCase(), hash);
    await run(`INSERT INTO profiles (user_id, full_name, age, department, degree, academic_year, bio, show_in_discover, verification_status)
               VALUES (?, 'Uni-Verse Admin', 25, 'Other', 'Other', 6, 'Platform administrator.', 0, 'verified')`, id);
  }
  await run("DELETE FROM sessions WHERE user_id = ?", id);
});
fs.writeFileSync(out, `${email.toLowerCase()}\n${password}\n`, { mode: 0o600 });
await end();
console.log(`Admin ready: ${email.toLowerCase()} (password saved to ${out})`);
