import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // A Stryker run copies the tests into its sandbox, so leave that folder out.
    exclude: [...configDefaults.exclude, ".stryker-tmp/**"],
    setupFiles: ["packages/core/test/unit/hermetic-setup.ts"],
  },
});
