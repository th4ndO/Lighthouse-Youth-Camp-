import { defineConfig, devices } from "@playwright/test";

/**
 * E2E tests run the built app against a local Supabase with tests/e2e/fixtures.sql
 * loaded (see supabase/README.md, "Local testing"). Start the app first:
 *   npm run build && npx next start -p 3123
 */
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3123", trace: "off" },
  projects: [{ name: "phone", use: { ...devices["Pixel 5"] } }],
});
