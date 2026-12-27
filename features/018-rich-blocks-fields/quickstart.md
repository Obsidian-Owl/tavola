# Quickstart: rich blocks and front matter fields

> **Summary**
> - **What:** the commands that prove the SL-10 pass, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run types` | Exit 0. `packages/core/dist/` holds `blocks/`. |
| `node --test 'tools/factory/test/scenarios/core-rich-blocks.test.ts'` | The tests `018/S-001` to `018/S-006` pass |
| `node --test 'tools/factory/test/scenarios/core-parse.test.ts'` | The SL-09 tests still pass |
| `mise run test:unit`, `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
