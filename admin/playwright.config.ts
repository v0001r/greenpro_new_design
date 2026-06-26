import { defineConfig, devices } from "@playwright/test";

/**
 * RBAC UI regression suite
 * - Starts Next dev server (port 3004)
 * - Mocks RBAC + list APIs inside tests for stability
 * - Produces HTML report in `admin/playwright-report/`
 */
export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  retries: 0,
  reporter: [
    ["html", { open: "never" }],
    ["json", { outputFile: "playwright-report/rbac-results.json" }],
  ],
  use: {
    baseURL: "http://localhost:3004",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev",
    port: 3004,
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});

