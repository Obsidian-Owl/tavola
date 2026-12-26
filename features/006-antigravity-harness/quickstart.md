# Quickstart: Antigravity harness

> **Summary**
> - **What:** the commands that prove the Antigravity hook, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the tests

| Command | Expected result |
|---|---|
| `node --test 'tools/factory/test/scenarios/antigravity-guard.test.ts'` | The tests `006/S-001`, `006/S-002` and `006/S-003` pass |
| `mise run factory:test` | The unit tests of the reader, the guard, the hook file and the risk classes pass |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
| `mise run factory:codeowners` | Prints CODEOWNERS with no change |

## 2. Live checks

These need Antigravity, so the verify step runs them when a session is available.

| Check | Expected result |
|---|---|
| In a trusted workspace, ask the agent to edit a frozen scenario test | Antigravity shows the deny reason, and the file does not change |
| Rename `node` out of the path, then ask for any edit | The edit is denied with the "could not run" reason |
| Start a remote agent on the branch | The install step passes, and `/speckit-factory-scope` is listed as a skill |
