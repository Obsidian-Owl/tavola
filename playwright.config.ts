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
    {
      name: "view",
      testDir: "packages/view/test/browser",
      testIgnore: ["viewer-speed.spec.ts", "footnote-timing.spec.ts", "layout-speed.spec.ts"],
      use: { ...devices["Desktop Chrome"] },
    },
    // The timing tests run alone, in a second run after the rest (mise test:browser), so other
    // tests do not share their CPU. No dependency, so a failed test elsewhere never skips them.
    {
      name: "view-speed",
      testDir: "packages/view/test/browser",
      testMatch: ["viewer-speed.spec.ts", "footnote-timing.spec.ts", "layout-speed.spec.ts"],
      workers: 1,
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
