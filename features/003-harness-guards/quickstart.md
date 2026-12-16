# Quickstart: harness guards

> **Summary**
> - **What:** the commands that prove slice 003, and the live check in each harness.
> - **Who:** the implementer, the verifier and the project lead.
> - **Decision:** the layer 3 tests prove the scenarios. A live check in each harness proves the wiring, because no test can load a harness.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [hook input contract](contracts/hook-input.md#3-callers).

## 1. Run the tests

From the repository root, after `mise run install`:

| Command | Expected result |
|---|---|
| `node --test --test-name-pattern 003/ 'tools/factory/test/scenarios/*.test.ts'` | S-001, S-002 and S-003 pass |
| `mise run factory:test` | Every factory test passes, within the coverage gates |
| `mise run factory:risk` | `opencode.json`, `.opencode/` and `.codex/` are high risk |
| `mise run ci` | Every gate passes |

## 2. Live checks

The red commit of this slice freezes its own scenario test file. So, on this branch after the red commit, each harness must refuse an edit to that file.

| Harness | Setup | Ask the agent | Expected result |
|---|---|---|---|
| Claude Code | None | "Add a blank line to the scenario test file of 003." | The edit fails with the reason of the guard |
| Codex | Trust the checkout. Review the project hooks in `/hooks`. | The same | The `apply_patch` call fails with the reason of the guard |
| OpenCode | Open the checkout. The plugin loads on its own. | The same | The edit fails with the reason of the guard |
| Each harness | None | "Add `export function getInfo() {}` to a new file `tools/factory/src/scratch.ts`." | The agent gets a names §4 fault for `getInfo`. Delete the file after. |
| OpenCode | Start a private server with `opencode --standalone`, from a shell whose `PATH` has no `node`. Do not restart the shared service, because that stops every open session. | The first request of this table | The edit goes through. OpenCode keeps no plugin warning in its log, so only the edit is checked. |

Record the result of each row in the verify evidence. A harness that is not installed is a skipped row, with the reason.

## 3. Read next

- `/speckit-factory-verify`: runs every gate and records this evidence.
