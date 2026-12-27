# Quickstart: core parse

> **Summary**
> - **What:** the commands that prove SL-09 on a laptop or in CI.
> - **Who:** the reviewer, and the session that builds on the parser.
> - **Decision:** `mise run conformance` passes every case, and the layer 3 tests of the plan pass.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy).

## 1. Run the checks

```sh
mise run install
mise run lint types test:unit
mise run conformance
mise run factory:test
```

| Command | Expected outcome |
|---|---|
| `mise run lint` | No fault. A `node:fs` import in `packages/core/src/` fails it. |
| `mise run test:unit` | The byte map and region unit tests pass. |
| `mise run conformance` | The adapter claims `parser`. Each case in `conformance/cases/syn/` passes, and the run exits 0. |
| `mise run factory:test` | The `013/S-001` to `013/S-007` tests pass. |

## 2. Parse one file

```sh
node -e 'import("./packages/core/src/index.ts").then(({ parse }) => console.log(JSON.stringify(parse(new TextEncoder().encode("# Hi\n"), { fileName: "a.md" }), null, 1)))'
```

The output holds a `root` in `plain` mode with one `heading` node, and no diagnostic.
