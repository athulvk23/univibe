// Measures how fast a message reaches the other phone (realtime push), and that the inbox list updates with no polling.
import { test, expect, devices } from "@playwright/test";
import crypto from "node:crypto";
import postgres from "postgres";
import fs from "node:fs";

const url = fs.readFileSync(".env.local", "utf8").match(/^DATABASE_URL=(.*)$/m)![1];
const sql = postgres(url, { prepare: false, max: 1, ssl: "require" });
const base = process.env.BASE_URL || "http://localhost:3000";
const run = Date.now().toString(36);

async function makeUser(tag: string) {
  const id = crypto.randomUUID();
  await sql`INSERT INTO users (id, email, password_hash, email_verified_at) VALUES (${id}, ${`e2e-lat-${tag}-${run}@example.com`}, 'x', now())`;
  await sql`INSERT INTO profiles (user_id, full_name, age, department, degree, academic_year, verification_status) VALUES (${id}, ${`Lat ${tag} ${run}`}, 19, 'Other', 'B.Tech', 2, 'verified')`;
  const token = crypto.randomBytes(24).toString("base64url");
  await sql`INSERT INTO sessions (id, user_id, expires_at) VALUES (${crypto.createHash("sha256").update(token).digest("hex")}, ${id}, now() + interval '1 hour')`;
  return { id, token };
}

test("message latency between two phones", async ({ browser }) => {
  const a = await makeUser("a"), b = await makeUser("b");
  const [x, y] = a.id < b.id ? [a.id, b.id] : [b.id, a.id];
  await sql`INSERT INTO connections (user_a, user_b) VALUES (${x}, ${y})`;
  const [{ id: conv }] = await sql`INSERT INTO conversations (user_a, user_b) VALUES (${x}, ${y}) RETURNING id`;
  const phone = async (token: string) => {
    const ctx = await browser.newContext({ ...devices["Pixel 7"], baseURL: base });
    await ctx.addCookies([{ name: "uv_session", value: token, url: base }]);
    return ctx.newPage();
  };
  const pa = await phone(a.token), pb = await phone(b.token);
  await pa.goto(`/messages/${conv}`); await pb.goto(`/messages/${conv}`);
  const box = pa.getByRole("textbox", { name: "Message" });
  await expect(box).toBeVisible(); await pb.waitForTimeout(4000);
  const times: number[] = [];
  for (let n = 1; n <= 5; n++) {
    await box.fill(`Latency ${n}`);
    const t0 = Date.now();
    const post = pa.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/api/conversations/")).then(() => Date.now() - t0);
    const get = pb.waitForRequest((r) => r.method() === "GET" && r.url().includes("/api/conversations/")).then(() => Date.now() - t0);
    const getDone = pb.waitForResponse((r) => r.request().method() === "GET" && r.url().includes("/api/conversations/")).then(() => Date.now() - t0);
    await box.press("Enter");
    await expect(pb.getByText(`Latency ${n}`)).toBeVisible({ timeout: 5000 });
    const shown = Date.now() - t0;
    console.log(`#${n}: POST done ${await post} | B starts fetch ${await get} | B fetch done ${await getDone} | shown ${shown}`);
    times.push(shown); await pb.waitForTimeout(1200);
  }
  console.log("chat delivery ms:", times.join(", "));
  // Inbox list (no polling): only the push can update it
  await pb.goto("/messages"); await pb.waitForTimeout(3000);
  await box.fill("Inbox live"); const t1 = Date.now(); await box.press("Enter");
  await expect(pb.getByText("Inbox live")).toBeVisible({ timeout: 5000 });
  console.log("inbox list updated in ms:", Date.now() - t1);
  await sql`DELETE FROM users WHERE id IN (${a.id}, ${b.id})`; await sql.end();
});
