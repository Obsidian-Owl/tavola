# Quickstart: end-to-end skeleton

> **Summary**
> - **What:** the commands that prove the skeleton, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with Vitest, Vite and Playwright Test |
| `pnpm exec playwright install chromium` | Installs the Chromium of the pinned Playwright, once for each laptop |
| `mise run types` | Exit 0. `packages/core/dist/` holds `index.js` and `index.d.ts`. |
| `mise run test:unit` | Vitest runs the `@tavola/core` unit test, and it passes |
| `mise run test:browser` | Builds first, then the test `004/S-003` passes in Chromium |
| `node --test 'tools/factory/test/scenarios/core-build.test.ts'` | The tests `004/S-001` and `004/S-002` pass |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
| `mise run ci` | Runs both new tasks, and each check passes |
