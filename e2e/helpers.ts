import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";

export const RUN = Date.now().toString(36);
export type Student = { name: string; email: string; password: string; year: string; department: string };
export const student = (tag: string, domain = "srmist.edu.in", year = "2"): Student => ({
  name: `E2E ${tag} ${RUN}`, email: `e2e-${tag}-${RUN}@${domain}`, password: "E2eTest123", year, department: "Data Science",
});

export async function register(page: Page, s: Student, age = "19") {
  await page.goto("/register");
  await page.locator("[name=full_name]").fill(s.name);
  await page.locator("[name=email]").fill(s.email);
  await page.locator("[name=password]").fill(s.password);
  await page.locator("[name=age]").fill(age);
  await page.locator("[name=academic_year]").selectOption(s.year);
  await page.locator("[name=department]").selectOption(s.department);
  await page.locator("[name=degree]").selectOption("B.Tech");
  await page.getByText("Chess", { exact: true }).click();
  await page.getByText("Coding", { exact: true }).click();
  await page.locator("[name=bio]").fill("Automated end-to-end test account.");
  await page.locator("[name=agree]").check();
  await page.getByRole("button", { name: "Create account" }).click();
}

/** Opens the newest verification email in the test mailbox and follows its link. */
export async function verifyEmail(page: Page) {
  await page.goto("/dev/mailbox");
  const link = page.locator('a[href*="/verify-email?token="]').first();
  await expect(link).toBeVisible();
  await page.goto((await link.getAttribute("href"))!);
  await expect(page).toHaveURL(/\/verify(\?done=1)?|\/home/);
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.locator("[name=email]").fill(email);
  await page.locator("[name=password]").fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/home|\/verify/);
}

export function adminPassword() {
  const f = path.join(process.cwd(), "data", "admin-credentials.txt");
  return fs.readFileSync(f, "utf8").split(/\r?\n/)[1].trim();
}

export async function toast(page: Page, text: string | RegExp) {
  await expect(page.locator("[aria-live=polite]")).toContainText(text);
}
