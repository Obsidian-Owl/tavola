# Contract: hook input

> **Summary**
> - **What:** the standard input that `edit-guard` and `names --hook` accept, and what each one returns.
> - **Who:** the implementer, the test author and each harness file that calls the commands.
> - **Decision:** three input shapes give the edited paths. Exit 2 with a reason on standard error blocks or reports. Every other case exits 0.

**Status:** current. **Read next:** [spec rules](../spec.md#3-rules), [data model](../data-model.md#1-entities).

## 1. Input shapes

Each command reads one JSON object on standard input. It reads the paths from the first field that is present, in this order.

| Order | Field | Harness | Paths |
|---|---|---|---|
| 1 | `tool_input.file_path` | Claude Code | One path, absolute or relative |
| 2 | `tool_input.filePath` | OpenCode, through the plugin | One path, absolute or relative |
| 3 | `tool_input.command` | Codex `apply_patch`, and OpenCode `patch` through the plugin | Each path of a patch file line ([data model §2](../data-model.md#2-patch-file-lines)) |

- A relative path starts from the `cwd` field of the input, which can be below the root, or else from the root. The OpenCode plugin sends its session folder as `cwd`.
- Each path is normalised and made relative to the root. A path outside the root is dropped (FR-006).
- A `command` with no patch file line, such as `cat file`, gives no path. A shell command that holds a patch, such as `apply_patch <<'PATCH'`, gives its paths, because Codex sends a patch through its shell tool for some models.

## 2. Results

| Command | Case | Exit | Standard error |
|---|---|---|---|
| `edit-guard` | A path is a frozen scenario test or test map | 2 | The reason of each frozen path |
| `edit-guard` | No path is frozen, no path, or bad JSON | 0 | Empty |
| `names --hook` | An added or changed file has a name fault above the baseline | 2 | One fault on each line |
| `names --hook` | No fault, only deleted paths, no path, or bad JSON | 0 | Empty |

## 3. Callers

| Harness | Before an edit | After an edit |
|---|---|---|
| Claude Code | `PreToolUse` in `.claude/settings.json`, no change | `PostToolUse`, no change |
| Codex | `PreToolUse` in `.codex/hooks.json`, matcher `^(apply_patch\|Edit\|Write\|Bash)$` | `PostToolUse`, the same matcher |
| OpenCode | The permission hook of `.opencode/plugins/factory-guard.ts`: one call for each `edit` resource, resolved against the session folder, with `filePath` | The tool hook after `edit`, `write` or `patch`: its `path` field sent as `filePath`, or its `patchText` sent as `command` |

## 4. Read next

- [Quickstart](../quickstart.md#1-run-the-tests): how to prove each caller.
