// Security checks against a RUNNING dev server (npm run dev) using the seeded demo data.
// Creates temporary sessions directly in the DB, exercises HTTP endpoints as different users, then cleans up.
import crypto from "node:crypto";
import { openDb } from "../db/migrate.mjs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const db = openDb();
const tokens = [];
function sessionFor(userId) {
  const t = crypto.randomBytes(24).toString("base64url");
  db.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?,?,datetime('now','+1 hour'))").run(crypto.createHash("sha256").update(t).digest("hex"), userId);
  tokens.push(t);
  return `uv_session=${t}`;
}
const req = (path, cookie, init = {}) => fetch(BASE + path, { redirect: "manual", ...init, headers: { ...(init.headers || {}), ...(cookie ? { cookie } : {}) } });
let pass = 0, failCount = 0;
function check(name, cond, info = "") { if (cond) pass++; else failCount++; console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  -> " + info}`); }

const AARAV = "demo-01", DIYA = "demo-02", NIKHIL = "demo-14", MANOJ = "demo-26", ADMIN = "demo-admin", RAHUL = "demo-18";
const pairIds = (a, b) => (a < b ? [a, b] : [b, a]);
const convId = db.prepare("SELECT id FROM conversations WHERE user_a = ? AND user_b = ?").get(...pairIds(AARAV, NIKHIL)).id;
const aarav = sessionFor(AARAV), diya = sessionFor(DIYA), manoj = sessionFor(MANOJ), admin = sessionFor(ADMIN), rahul = sessionFor(RAHUL);

try {
  let r = await req("/home");
  check("Anonymous user is redirected from protected page", r.status === 307 && r.headers.get("location")?.includes("/login"), r.status);
  r = await req(`/api/conversations/${convId}/messages`);
  check("Anonymous user cannot read messages API", r.status === 401, r.status);
  r = await req("/api/avatar/demo-01");
  check("Anonymous user cannot fetch avatars", r.status === 401, r.status);

  r = await req(`/api/conversations/${convId}/messages`, aarav);
  check("Member can read own conversation", r.status === 200, r.status);
  r = await req(`/api/conversations/${convId}/messages`, diya);
  check("Non-member cannot read a private conversation", r.status === 404, r.status);
  r = await req(`/api/conversations/${convId}/messages`, diya, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: "intrusion" }) });
  check("Non-member cannot post into a private conversation", r.status === 404, r.status);

  // Conversation row exists but the users are NOT connected -> sending must be refused.
  const [x, y] = pairIds(AARAV, RAHUL);
  db.prepare("INSERT OR IGNORE INTO conversations (user_a, user_b) VALUES (?,?)").run(x, y);
  const strayConv = db.prepare("SELECT id FROM conversations WHERE user_a = ? AND user_b = ?").get(x, y).id;
  r = await req(`/api/conversations/${strayConv}/messages`, rahul, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: "hi" }) });
  check("Unconnected students cannot message each other", r.status === 403, r.status);
  db.prepare("DELETE FROM conversations WHERE id = ?").run(strayConv);

  // Blocking cuts off access in both directions.
  db.prepare("INSERT INTO blocked_users (blocker_id, blocked_id) VALUES (?,?)").run(AARAV, NIKHIL);
  r = await req(`/api/conversations/${convId}/messages`, sessionFor(NIKHIL), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: "still here?" }) });
  check("Blocked user cannot continue messaging", r.status === 404, r.status);
  r = await req(`/profile/${AARAV}`, sessionFor(NIKHIL));
  check("Blocked user cannot view blocker's profile", r.status === 404, r.status);
  db.prepare("DELETE FROM blocked_users WHERE blocker_id = ? AND blocked_id = ?").run(AARAV, NIKHIL);

  r = await req("/discover", manoj);
  check("Unverified user is sent to verification", r.status === 307 && r.headers.get("location")?.includes("/verify"), `${r.status} ${r.headers.get("location")}`);
  r = await req(`/api/conversations/${convId}/messages`, manoj);
  check("Unverified user cannot use messaging API", r.status === 401, r.status);

  r = await req("/admin", aarav);
  check("Student cannot open admin dashboard", r.status === 404, r.status);
  const vId = db.prepare("SELECT id FROM student_verifications ORDER BY id LIMIT 1").get().id;
  r = await req(`/api/admin/doc/${vId}`, aarav);
  check("Student cannot fetch private ID documents", r.status === 404, r.status);
  r = await req("/admin", admin);
  check("Admin can open admin dashboard", r.status === 200, r.status);

  const html = await (await req(`/profile/${DIYA}`, aarav)).text();
  check("College email is never rendered on another student's profile", !html.includes("diya.iyer@demo.univibe.local"));
  check("Age is never rendered on another student's profile", !/\b21 years\b|Age:/.test(html));

  db.prepare("UPDATE users SET status = 'suspended' WHERE id = ?").run(RAHUL);
  r = await req("/home", rahul);
  check("Suspended user's session no longer works", r.status === 307 && r.headers.get("location")?.includes("/login"), r.status);
  db.prepare("UPDATE users SET status = 'active' WHERE id = ?").run(RAHUL);

  r = await req("/api/avatar/..%2F..%2Fdata%2Funivibe.db", aarav);
  check("Path traversal on avatar route is rejected", r.status === 404, r.status);
} finally {
  for (const t of tokens) db.prepare("DELETE FROM sessions WHERE id = ?").run(crypto.createHash("sha256").update(t).digest("hex"));
}
console.log(`\n${pass} passed, ${failCount} failed`);
process.exit(failCount ? 1 : 0);
