# Quickstart: frame sandbox

> **Summary**
> - **What:** the commands that prove the frame sandbox, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with `@tavola/view` |
| `pnpm exec playwright install chromium` | Installs the Chromium of the pinned Playwright, once for each laptop |
| `mise run types` | Exit 0. `packages/view/dist/` holds `index.js` and `index.d.ts`. |
| `mise run test:browser` | The tests `009/S-001` to `009/S-004` pass in Chromium |
| `pnpm exec playwright test --grep 009/S-003` | The control run lists a canary name for each network probe. Each matrix cell lists none. |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
