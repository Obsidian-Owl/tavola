# Contract: Antigravity edit hook

> **Summary**
> - **What:** the input that `edit-guard` reads from Antigravity, and the output that it gives back.
> - **Who:** the implementer, the test author and the reviewer.
> - **Decision:** the guard reads `toolCall.args.Path`. With `--json`, it always exits 0 and prints one decision.

**Status:** draft. **Read next:** [research](../research.md#1-decisions), [003 contract](../../003-harness-guards/contracts/hook-input.md#1-input-shapes).

## 1. Input

The `PreToolUse` input of `edit_file` and `write_file`, with the fields that the guard reads:

```json
{
  "hookEventName": "PreToolUse",
  "cwd": "/abs/root",
  "toolCall": { "id": "toolu_01", "name": "edit_file", "args": { "Path": "conformance/t.test.ts" } }
}
```

A relative `Path` starts at `cwd`, as for the other harnesses. Other fields are ignored.

## 2. Output

| Case | Exit | Standard output |
|---|---|---|
| A frozen path | 0 | `{"decision":"deny","reason":"<each reason>"}` |
| No frozen path, no path or bad JSON | 0 | `{}` |
| The guard cannot run | Not 0, or no process | The hook command prints its fixed deny decision instead |

Without `--json`, the output stays as in the 003 contract: exit 2 and the reason on standard error.
