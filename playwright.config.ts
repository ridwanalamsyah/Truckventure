import { defineConfig } from "@playwright/test";

/**
 * End-to-end, smoke and security tests against a production build.
 *   npm run build && npm run test:e2e
 * The server gets its own throwaway database (.data/e2e-db.json) and staff PINs,
 * so the tests never touch real data.
 */
const PORT = Number(process.env.E2E_PORT || 3200);
export const E2E_PINS = { owner: "246813", cs: "135792", crew: "864209" };

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  globalSetup: "./e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "api", testMatch: /security\.spec\.ts/ },
    { name: "mobile", testMatch: /(smoke|booking)\.spec\.ts/, use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    { name: "desktop", testMatch: /(smoke|admin)\.spec\.ts/, use: { viewport: { width: 1360, height: 900 } } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/catalog`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      TRUCKVENTURE_DB_PATH: ".data/e2e-db.json",
      ADMIN_SESSION_SECRET: "e2e-only-secret-0123456789abcdef0123456789",
      TV_OWNER_PIN: E2E_PINS.owner,
      TV_CS_PIN: E2E_PINS.cs,
      TV_CREW_PIN: E2E_PINS.crew,
      SUPABASE_URL: "",
      SUPABASE_SERVICE_ROLE_KEY: "",
    },
  },
});
