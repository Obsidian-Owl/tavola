# Quickstart: schemas and tree types

> **Summary**
> - **What:** the commands that prove the schema package, with the result to expect.
> - **Who:** the verifier and the reviewer.
> - **Decision:** each command below gives the stated result on the merged branch.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios).

## 1. Run the checks

| Command | Expected result |
|---|---|
| `mise run install` | Installs the workspace, with ajv, esbuild and json-schema-to-typescript |
| `mise run types` | Runs the build script first. Exit 0. `packages/schemas/dist/` holds `index.js` and `index.d.ts`. |
| `node --test 'tools/factory/test/scenarios/schemas-build.test.ts'` | The tests `008/S-001`, `008/S-002` and `008/S-003` pass |
| `git status --short packages/schemas` | Shows no generated file |
| `mise run lint`, `mise run format` and `mise run knip` | Exit 0 |
| `mise run factory:check` | Exit 0. The trace matrix shows a proof for each scenario. |
