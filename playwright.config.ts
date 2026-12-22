import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end, smoke and security tests against a production build.
 *   npm run build && npm run test:e2e
 * The server gets its own throwaway database (.data/e2e-db-<port>.json) and staff PINs,
 * so the tests never touch real data.
 */
const PORT = Number(process.env.E2E_PORT || 3200);
export const E2E_PINS = { owner: "246813", cs: "135792", crew: "864209" };

// Firefox and Safari (WebKit) need their own browser downloads, so they run where
// those are installed: in CI, or locally after `npx playwright install firefox webkit`.
const crossBrowser = process.env.CROSS_BROWSER === "1";

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
  },
  snapshotPathTemplate: "e2e/__screenshots__/{arg}{ext}",
  projects: [
    { name: "api", testMatch: /(security|seo|load)\.spec\.ts/ },
    { name: "mobile", testMatch: /(smoke|booking|a11y)\.spec\.ts/, use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "visual", testMatch: /visual\.spec\.ts/ },
    { name: "desktop", testMatch: /(smoke|admin|a11y)\.spec\.ts/, use: { viewport: { width: 1360, height: 900 } } },
    ...(crossBrowser
      ? [
          { name: "firefox", testMatch: /(smoke|booking)\.spec\.ts/, use: { ...devices["Desktop Firefox"] } },
          { name: "safari-iphone", testMatch: /(smoke|booking)\.spec\.ts/, use: { ...devices["iPhone 13"] } },
          { name: "safari-desktop", testMatch: /smoke\.spec\.ts/, use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/catalog`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      TRUCKVENTURE_DB_PATH: `.data/e2e-db-${PORT}.json`,
      ADMIN_SESSION_SECRET: "e2e-only-secret-0123456789abcdef0123456789",
      TV_OWNER_PIN: E2E_PINS.owner,
      TV_CS_PIN: E2E_PINS.cs,
      TV_CREW_PIN: E2E_PINS.crew,
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
    },
  },
});
