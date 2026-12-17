import { defineConfig, devices } from "@playwright/test";

// Runs against the dev server on :3000 (starts it if it isn't running). Phone-sized Chromium.
export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalTeardown: "./e2e/teardown.mjs",
  use: { ...devices["Pixel 7"], baseURL: process.env.BASE_URL || "http://localhost:3000", trace: "retain-on-failure" },
  webServer: { command: "npm run dev", url: "http://localhost:3000", reuseExistingServer: true, timeout: 180_000 },
});
