import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests drive the real app in a browser against E2E_DATABASE_URL.
 * Start the app yourself and set PLAYWRIGHT_BASE_URL, or let this config run `pnpm start` after `pnpm build`.
 * Payments go to a local mock Paystack, so the app must run with
 * PAYSTACK_API_BASE=http://127.0.0.1:4010 PAYSTACK_SECRET_KEY=sk_test_e2e_mock INTEGRATION_MODE=mock.
 */
const mockPaystack = { command: "node tests/e2e/support/mock-paystack.mjs", url: "http://127.0.0.1:4010/health", reuseExistingServer: true, timeout: 20_000 };
const appEnv = { PAYSTACK_API_BASE: "http://127.0.0.1:4010", PAYSTACK_SECRET_KEY: "sk_test_e2e_mock", INTEGRATION_MODE: "mock" };

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "off",
    // Point at a preinstalled Chromium when the pinned Playwright browser is not downloaded.
    ...(process.env.PLAYWRIGHT_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH } } : {}),
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 860 } } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? [mockPaystack]
    : [mockPaystack, { command: "pnpm start -p 3000", url: "http://127.0.0.1:3000/login", reuseExistingServer: true, timeout: 120_000, env: appEnv }],
});
