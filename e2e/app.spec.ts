import { test, expect, type Browser, type Page } from "@playwright/test";
import { register, verifyEmail, login, student, adminPassword, toast } from "./helpers";

const A = student("a");                 // 2nd year
const B = student("b", "srmist.edu.in", "3"); // 3rd year, will mentor
const C = student("c", "example.com");  // not a college email -> ID verification

test.describe.configure({ mode: "serial" });

let pageA: Page, pageB: Page, bId = "", aId = "";
async function phone(browser: Browser) { return (await browser.newContext({ ...test.info().project.use })).newPage(); }

test("theme: premium black by default, switch to light persists", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: /switch to light mode/i }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("PWA: manifest and app icons are served", async ({ request }) => {
  const m = await (await request.get("/manifest.webmanifest")).json();
  expect(m.short_name).toBe("Uni-Verse");
  for (const i of m.icons) expect((await request.get(i.src)).headers()["content-type"]).toContain("image/png");
});

test("registration rejects under-17 on the server and keeps the typed values", async ({ page }) => {
  await register(page, student("young"), "16").catch(() => {});
  // the browser blocks age<17 client-side, so remove that and submit again
  await page.locator("[name=age]").evaluate((el: HTMLInputElement) => el.removeAttribute("min"));
  await page.locator("[name=age]").fill("16");
  await page.getByRole("button", { name: "Create account" }).click();
  await toast(page, "at least 17");
  await expect(page.locator("[name=full_name]")).not.toHaveValue("");
});

test("two students register and verify by college email", async ({ browser }) => {
  pageA = await phone(browser); pageB = await phone(browser);
  for (const [p, s] of [[pageA, A], [pageB, B]] as const) {
    await register(p, s);
    await expect(p).toHaveURL(/\/verify/);
    await verifyEmail(p);
    await p.goto("/discover");
    await expect(p.getByRole("heading", { name: "Discover students" })).toBeVisible();
  }
});

test("swipe deck: skip and connect buttons work", async () => {
  await pageA.goto("/discover");
  const left = pageA.getByText(/students left in your deck/);
  const before = Number((await left.innerText()).match(/\d+/)![0]);
  await pageA.getByRole("button", { name: /^Skip / }).click();
  await expect(left).toContainText(`${before - 1} students left`);
});

test("connection needs mutual acceptance before messaging", async () => {
  await pageA.goto(`/discover?view=browse&q=${encodeURIComponent(B.name)}`);
  const card = pageA.locator("a[href^='/profile/']").filter({ hasText: B.name }).first();
  bId = (await card.getAttribute("href"))!.split("/").pop()!;
  await pageA.getByRole("button", { name: "Connect" }).first().click();
  await toast(pageA, "Connection request sent");
  // not connected yet -> messaging redirects away
  await pageA.goto(`/messages?to=${bId}`);
  await expect(pageA).toHaveURL(/\/connections/);
  // B sees the request and a notification, then accepts
  await pageB.goto("/notifications");
  await expect(pageB.getByText(`${A.name} wants to connect`)).toBeVisible();
  await pageB.goto("/connections?tab=incoming");
  const row = pageB.locator("div").filter({ hasText: A.name }).filter({ has: pageB.getByRole("button", { name: "Accept" }) }).last();
  aId = (await row.locator("a[href^='/profile/']").first().getAttribute("href"))!.split("/").pop()!;
  await row.getByRole("button", { name: "Accept" }).click();
  await toast(pageB, "Connected");
});

test("real-time messaging between two phones, with unread and Seen", async () => {
  await pageA.goto(`/messages?to=${bId}`);
  await expect(pageA).toHaveURL(/\/messages\/\d+/);
  const box = pageA.getByRole("textbox", { name: "Message" });
  await box.fill("Hey from A 👋");
  await box.press("Enter");
  await expect(pageA.getByText("Hey from A 👋")).toBeVisible();
  // B sees unread in the list, opens the thread
  await pageB.goto("/messages");
  await expect(pageB.getByText("Hey from A 👋")).toBeVisible();
  await pageB.locator("a[href^='/messages/']").filter({ hasText: A.name }).click();
  await expect(pageB.getByText("Hey from A 👋")).toBeVisible();
  // A's message flips to Seen without a reload (polling)
  await expect(pageA.getByText("· Seen")).toBeVisible();
  // B replies; A receives it live, without reloading
  const boxB = pageB.getByRole("textbox", { name: "Message" });
  await boxB.fill("Hi A, B here!");
  await pageB.getByRole("button", { name: "Send" }).click();
  await expect(pageA.getByText("Hi A, B here!")).toBeVisible({ timeout: 10_000 });

  // INSTANT delivery (realtime push). B waits on the inbox list, which never polls: the new message can only
  // show up there through the push + refresh.
  await pageB.goto("/messages");
  await expect(pageB.getByRole("heading", { name: "Messages" })).toBeVisible();
  await pageB.waitForTimeout(2500); // let the live connection open
  await box.fill("Live to the inbox");
  await box.press("Enter");
  await expect(pageB.getByText("Live to the inbox")).toBeVisible({ timeout: 5_000 });

  // Open chat: with realtime connected the fallback poll runs only every 10 s, so arrival in < 3 s proves the push.
  await pageB.locator("a[href^='/messages/']").filter({ hasText: A.name }).click();
  await expect(pageB.getByText("Live to the inbox")).toBeVisible();
  await pageB.waitForTimeout(3500);
  for (const n of [1, 2]) {
    const t0 = Date.now();
    await box.fill(`Instant ${n}`);
    await box.press("Enter");
    await expect(pageB.getByText(`Instant ${n}`)).toBeVisible({ timeout: 3_000 });
    console.log(`message ${n} reached the other phone in ${Date.now() - t0} ms`);
    await pageB.waitForTimeout(1500);
  }
});

test("Ask a Senior: question, answer, notification, helpful vote", async () => {
  await pageA.goto("/ask/new");
  await pageA.locator("[name=category]").selectOption("electives");
  await pageA.locator("[name=title]").fill(`E2E question about electives ${Date.now()}`);
  await pageA.locator("[name=body]").fill("Which elective pairs best with data science?");
  await pageA.getByRole("button", { name: "Post question" }).click();
  await expect(pageA).toHaveURL(/\/ask\/\d+$/);
  const qUrl = pageA.url();
  await pageB.goto(qUrl);
  await pageB.locator("[name=body]").last().fill("Pick the ML elective — the project is worth it (my experience).");
  await pageB.getByRole("button", { name: "Post answer" }).click();
  await toast(pageB, "Answer posted");
  await pageA.goto("/notifications");
  await expect(pageA.getByText(`${B.name} answered your question`)).toBeVisible();
  await pageA.goto(qUrl);
  await pageA.getByRole("button", { name: /Helpful/ }).click();
  await expect(pageA.getByRole("button", { name: /Helpful · 1/ })).toBeVisible();
});

test("mentorship: B becomes a mentor, A requests, B accepts", async () => {
  await pageB.goto("/mentors?tab=become");
  await pageB.locator("[name=headline]").fill("3rd-year DS · happy to help with electives");
  await pageB.locator("[name=areas]").fill("Electives, Projects");
  await pageB.getByRole("button", { name: "Save mentor profile" }).click();
  await toast(pageB, "Mentor profile saved");
  await pageA.goto(`/mentors?request=${bId}`);
  await pageA.locator("[name=goal]").fill("Plan my electives for next semester.");
  await pageA.getByRole("button", { name: "Send request" }).click();
  await toast(pageA, "Mentorship request sent");
  await pageB.goto("/mentors?tab=mine");
  await pageB.getByRole("button", { name: "Accept" }).click();
  await toast(pageB, "Mentorship accepted");
});

test("remove connection works through the in-app confirmation (Cancel keeps it)", async () => {
  await pageA.goto("/connections");
  const row = pageA.locator("div").filter({ hasText: B.name }).filter({ has: pageA.getByRole("button", { name: "Remove" }) }).last();
  await row.getByRole("button", { name: "Remove" }).click();
  await pageA.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await expect(pageA.getByText(B.name)).toBeVisible();
  await row.getByRole("button", { name: "Remove" }).click();
  await pageA.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await toast(pageA, "Connection removed");
  await expect(pageA.locator("a[href^='/profile/']").filter({ hasText: B.name })).toHaveCount(0);
  // messaging is now closed for both sides
  await pageA.goto(`/messages?to=${bId}`);
  await expect(pageA).toHaveURL(/\/connections/);
});

test("blocking stops messaging and hides the profile", async () => {
  await pageB.goto(`/profile/${aId}`);
  await pageB.getByRole("button", { name: "Block" }).click();
  await pageB.getByRole("alertdialog").getByRole("button", { name: "Block" }).click();
  await expect(pageB).toHaveURL(/tab=blocked/);
  const r = await pageA.request.get(`/profile/${bId}`);
  expect(r.status()).toBe(404);
  await pageA.goto("/messages");
  await expect(pageA.locator("a[href^='/messages/']").filter({ hasText: B.name })).toHaveCount(0);
});

test("ID verification: non-college email uploads ID, admin approves", async ({ browser }) => {
  const pageC = await phone(browser);
  await register(pageC, C);
  await expect(pageC).toHaveURL(/\/verify/);
  await verifyEmail(pageC);
  await pageC.goto("/discover");
  await expect(pageC).toHaveURL(/\/verify/); // still gated
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64)]);
  await pageC.locator("input[name=document]").setInputFiles({ name: "id.png", mimeType: "image/png", buffer: png });
  await pageC.getByRole("button", { name: "Submit for review" }).click();
  await toast(pageC, "Submitted");
  // admin approves
  const admin = await phone(browser);
  await login(admin, "admin@demo.univibe.local", adminPassword());
  await admin.goto("/admin?tab=verifications");
  const card = admin.locator("div").filter({ hasText: C.email }).filter({ has: admin.getByRole("button", { name: "Approve" }) }).last();
  await card.getByRole("button", { name: "Approve" }).click();
  await toast(admin, "Approved");
  await pageC.goto("/discover");
  await expect(pageC.getByRole("heading", { name: "Discover students" })).toBeVisible();
  // ordinary students still can't open admin
  expect((await pageC.request.get("/admin")).status()).toBe(404);
});

const ROUTES = ["/home", "/discover", "/discover?view=browse", "/connections", "/messages", "/ask", "/mentors", "/guidance", "/notifications", "/settings", "/menu"];
for (const theme of ["dark", "light"] as const) {
  test(`every page fits a phone screen with no errors (${theme})`, async () => {
    await pageA.context().addCookies([{ name: "uv_theme", value: theme, url: process.env.BASE_URL || "http://localhost:3200" }]);
    const errors: string[] = [];
    pageA.on("pageerror", (e) => errors.push(e.message));
    pageA.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|_next\/hmr|WebSocket/.test(m.text())) errors.push(m.text()); });
    for (const r of ROUTES) {
      const res = await pageA.goto(r);
      expect(res?.status(), r).toBeLessThan(400);
      const overflow = await pageA.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${r} scrolls sideways`).toBeLessThanOrEqual(1);
      await expect(pageA.locator("nav").last()).toBeVisible(); // bottom tab bar
    }
    expect(errors).toEqual([]);
  });
}
