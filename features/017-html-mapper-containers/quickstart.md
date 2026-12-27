# Quickstart: HTML mapper and reserved containers

> **Summary**
> - **What:** the commands that prove the HTML mapper and the containers, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace. No new package. |
| `mise run types` | Exit 0 |
| `node --test 'tools/factory/test/scenarios/html-mapper.test.ts' 'tools/factory/test/scenarios/containers.test.ts'` | The tests `017/S-001` to `017/S-007` pass |
| `mise run test:unit` | The fence parser and pair stack tests pass |
| `mise run conformance` | Each case in `conformance/cases/syn/` passes |
| `mise run factory:test` | The SL-09 differential test passes, with five examples left out |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
