# Quickstart: asset section with verified hashes

> **Summary**
> - **What:** the commands that prove the asset section reader, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with the new `@tavola/assets` package |
| `mise run types` | Exit 0 |
| `node --test tools/factory/test/scenarios/asset-section.test.ts` | The tests `020/S-001` to `020/S-008` pass |
| `mise run test:unit` | The SHA-256, base64, header line and magic byte tests pass |
| `mise run conformance` | Each case in `conformance/cases/` passes |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
