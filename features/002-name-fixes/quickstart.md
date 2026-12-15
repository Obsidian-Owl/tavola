# Quickstart: name fixes

> **Summary**
> - **What:** the commands that prove the name fixes, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with no lockfile change |
| `node --test 'tools/factory/test/scenarios/name-fixes.test.ts'` | The tests `002/S-001` to `002/S-003` pass |
| `mise run factory:names -- --ratchet` | Exit 0 and `0 fault(s)` |
| `mise run lint` | Exit 0, with `id-length` and `id-denylist` on for `tools/factory` |
| `mise run factory:test` | Each factory test passes, with the coverage gates of `mise.toml` |
| `mise run types` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a layer 3 proof for each scenario. |
| `mise tasks` | Lists `factory:test` and no `test:factory` |
