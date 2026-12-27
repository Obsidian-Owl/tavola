# Quickstart: conformance harness

> **Summary**
> - **What:** the commands that prove the harness, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with `tools/conformance` |
| `mise run conformance` | Exit 0. It writes `conformance/results/tavola-core/0.0.0.json` with zero cases. |
| `node --test 'tools/factory/test/scenarios/conformance-harness.test.ts'` | The tests `007/S-001`, `007/S-002` and `007/S-003` pass |
| `mise run lint`, `mise run format`, `mise run types` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
