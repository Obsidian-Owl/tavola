# Data model: harness guards

> **Summary**
> - **What:** the two values that the hook commands read: the hook input and the edited path.
> - **Who:** the implementer and the test author.
> - **Decision:** each input becomes a list of edited paths. Each path records whether the edit deletes it.

**Status:** current. **Read next:** [hook input contract](contracts/hook-input.md#1-input-shapes).

## 1. Entities

| Entity | Fields | Rules |
|---|---|---|
| Hook input | One JSON object. The commands read only `tool_input`. | The three shapes of [contract §1](contracts/hook-input.md#1-input-shapes). Other fields are ignored. |
| Edited path | `path`: normalised and relative to the root. `deleted`: true for a `Delete File` line. | Paths outside the root are dropped. A path appears once. |

`edit-guard` checks every edited path, deleted or not. `names --hook` checks only the paths that are not deleted.

## 2. Patch file lines

A line of a patch body gives a path only when it starts with one of these markers, after any padding. Codex trims the padding around an Add, Update or Delete line ([research §2](research.md#2-facts-from-the-harness-docs)). The reader accepts padding before every marker. The path is the rest of the line, with spaces trimmed.

| Marker | Edited path |
|---|---|
| `*** Add File: ` | The new file |
| `*** Update File: ` | The changed file |
| `*** Delete File: ` | The deleted file, with `deleted` true |
| `*** Move to: ` | The new path of the file above it. The old path, from its `Update File` line, keeps `deleted` false. `names --hook` skips it, because the file no longer exists. |

## 3. Read next

- [Plan](plan.md#3-test-strategy): the tests that prove each shape.
