# Quickstart: the validator and `tavola check`

> **Summary**
> - **What:** how to check a file and run the validator cases.
> - **Who:** a developer or an agent who checks SL-27 on a laptop.
> - **Decision:** none; this page shows commands only.

**Status:** current. **Read next:** [spec](spec.md#3-rules).

## 1. Check a file

```sh
mise run install
mise run types
node packages/cli/src/cli.ts check docs/architecture/examples/quarterly-review.tavola.md
node packages/cli/src/cli.ts check --format sarif docs/architecture/examples/
node packages/cli/src/cli.ts explain id.missing
```

## 2. Run the cases

```sh
node tools/conformance/src/cli.ts run --adapter "node tools/conformance/src/node-adapter.ts" --classes validator
```
