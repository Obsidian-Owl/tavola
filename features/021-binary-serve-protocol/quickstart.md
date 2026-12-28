# Quickstart: binary and serve protocol

> **Summary**
> - **What:** how to build the binary and send it a request.
> - **Who:** a developer or an agent who checks SL-13 on a laptop.
> - **Decision:** none; this page shows commands only.

**Status:** current. **Read next:** [spec](spec.md#3-rules).

## 1. Build and run

```sh
mise run install
mise run build:binary
packages/cli/dist/tavola version --json
printf '%s\n' '{"id": 1, "op": "parse", "input": {"text": "# Hi\n", "fileName": "a.tavola.md"}}' \
  | packages/cli/dist/tavola serve --stdio
```

On Windows the binary is `packages/cli/dist/tavola.exe`.

## 2. Run the checks

```sh
TAVOLA_BIN=packages/cli/dist/tavola node --test 'tools/factory/test/scenarios/cli-*.test.ts'
```

With no `TAVOLA_BIN`, the tests run the CLI from source with Node.
