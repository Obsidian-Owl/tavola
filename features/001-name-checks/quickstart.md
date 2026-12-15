# Quickstart: name checks

> **Summary**
> - **What:** the commands that prove the name checks work, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [contract](contracts/names-command.md#1-usage), [plan](plan.md#3-test-strategy).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with no lockfile change |
| `node --test 'tools/factory/test/scenarios/*.test.ts'` | Each test from `001/S-001` to `001/S-013` passes |
| `mise run factory:names -- --ratchet` | Exit 0. The counts equal the baseline. |
| `mise run factory:names -- document` | A list of symbols, or no lines |
| `mise run factory:names -- --commits --base origin/main` | One line for each commit subject that breaks names §5.3 |
| `mise run lint` | Exit 0, with the new oxlint rules on |
| `mise run factory:check` | Exit 0. The trace matrix shows a layer 3 proof for each scenario. |
