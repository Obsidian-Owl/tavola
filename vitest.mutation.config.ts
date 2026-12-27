import { defineConfig } from "vitest/config";

// The core unit tests of a Stryker run (features/016-mutation-score-trial). The limit tests
// parse inputs of up to 32 MiB with their own time limits, so they time out under Stryker.
export default defineConfig({
  test: {
    include: ["packages/core/test/unit/**/*.test.ts"],
    exclude: ["packages/core/test/unit/limits.test.ts"],
    setupFiles: ["packages/core/test/unit/hermetic-setup.ts"],
  },
});
