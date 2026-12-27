# Quickstart: Tavola YAML

> **Summary**
> - **What:** the commands that prove the Tavola YAML parser, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with `yaml` 2.9.1 as a development dependency of `@tavola/core` |
| `mise run types` | Exit 0. `packages/core/dist/` holds `index.js` and `yaml/`. |
| `node --test 'tools/factory/test/scenarios/tavola-yaml.test.ts'` | The tests `014/S-001` to `014/S-006` pass |
| `mise run test:unit` | The differential test passes for each hand-made text |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
