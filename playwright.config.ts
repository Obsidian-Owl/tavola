import { defineConfig, devices } from "@playwright/test";

// Browser tests (engineering §5.1, test layer 5). Chromium only until a later slice adds Firefox and WebKit.
export default defineConfig({
  testDir: "packages/core/test/browser",
  testMatch: "*.spec.ts",
  forbidOnly: true,
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
