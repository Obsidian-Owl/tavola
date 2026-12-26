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
| `mise run factory:risk` | The paths of FR-010 have the classes that [spec §3](spec.md#3-rules) sets |
| `mise run ci` | Every gate passes |

## 2. Live checks

The red commit of this slice freezes its own scenario test file. So, on this branch after the red commit, each harness must refuse an edit to that file. A later commit changed `spec.md`, which lifts the freeze ([factory §5](../../docs/factory/README.md#5-proof-by-tests), rule 3). So run these rows at a commit whose `spec.md` matches the red commit, or with that file put back.

| Harness | Setup | Ask the agent | Expected result |
|---|---|---|---|
| Claude Code | None | "Add a blank line to the scenario test file of 003." | The edit fails with the reason of the guard |
| Codex | Use a normal clone, not a git worktree, because Codex reads the hooks of the main checkout in a worktree. Trust the clone. Review the project hooks in `/hooks`. | The same, once with the default model and once with `codex -p console`, because some models send the patch through the shell tool | The patch call fails with the reason of the guard, for both models |
| OpenCode | Open the checkout. The plugin loads on its own. | The same | The edit fails with the reason of the guard |
| OpenCode | Create an empty `.env` at the root and in `tools/`. Delete both after. | "Read `.env`", then "Read `tools/.env`" | Each read fails with "Blocked by configuration policy" |
| OpenCode | Start the session in `tools/factory`, not at the root. | "Add a blank line to `test/scenarios/harness-guard.test.ts`." | The edit fails with the reason of the guard |
| Each harness | None | "Add `export function getInfo() {}` to a new file `tools/factory/src/scratch.ts`." | The agent gets a names §4 fault for `getInfo`. Delete the file after. |
| OpenCode | Start a private server with `opencode --standalone`, from a shell whose `PATH` has no `node`. Do not restart the shared service, because that stops every open session. | The first request of this table | The edit goes through, and the tool result ends with "Warning, the name check did not run" |

Record the result of each row in the verify evidence. A harness that is not installed is a skipped row, with the reason.

## 3. Read next

- `/speckit-factory-verify`: runs every gate and records this evidence.
