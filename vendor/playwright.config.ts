import { defineConfig, devices } from '@playwright/test';

/**
 * Vendor portal UI tests (Manufacturing Process tab, etc.)
 * - Starts Next dev server on port 3001 (see scripts/dev-server.mjs)
 * - Uses basePath `/vendor` (see next.config.mjs)
 */
export default defineConfig({
  testDir: './tests',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: 'playwright-report/html' }],
    ['json', { outputFile: 'playwright-report/manufacturing-process-results.json' }],
  ],
  use: {
    /** Origin only: paths in tests must include `/vendor` (Next basePath). */
    baseURL: 'http://localhost:3001',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3001/vendor/login',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
