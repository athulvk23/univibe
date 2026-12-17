import { defineConfig, devices } from "@playwright/test";

// Runs against its own test server on :3200 with verification ON (OPEN_TESTING=0), so the normal dev server on
// :3000 can keep verification off. The test server builds into .next-test so both can run at once. Phone-sized Chromium.
export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  globalTeardown: "./e2e/teardown.mjs",
  use: { ...devices["Pixel 7"], baseURL: process.env.BASE_URL || "http://localhost:3200", trace: "retain-on-failure" },
  webServer: { command: "npx next dev -p 3200", url: "http://localhost:3200/login", reuseExistingServer: true, timeout: 180_000,
    env: { NEXT_DIST_DIR: ".next-test", OPEN_TESTING: "0" } },
});
