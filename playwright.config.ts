import { defineConfig, devices } from "@playwright/test";

// Browser tests (engineering §5.1, test layer 5). Chromium only until SL-26 adds Firefox and WebKit.
export default defineConfig({
  testMatch: "*.spec.ts",
  forbidOnly: true,
  projects: [
    {
      name: "chromium",
      testDir: "packages/core/test/browser",
      use: { ...devices["Desktop Chrome"] },
    },
    { name: "conformance", testDir: "conformance/browser", use: { ...devices["Desktop Chrome"] } },
    { name: "view", testDir: "packages/view/test/browser", use: { ...devices["Desktop Chrome"] } },
  ],
});
