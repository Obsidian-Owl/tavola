# Spec: Antigravity harness

> **Summary**
> - **What:** the scenario test guard runs in Antigravity, and fails closed when it cannot run. Antigravity gets the factory skills and a checked cloud bootstrap.
> - **Who:** each agent session in Antigravity, locally or in a remote agent, and the project lead, who reviews this spec.
> - **Decision:** the shared hook reader also reads the Antigravity input. The guard answers in the deny format of Antigravity.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md#1-approach).

## 1. Journey

```mermaid
journey
  accTitle: An agent in Antigravity edits a frozen scenario test
  accDescr: An implementer in Antigravity tries to edit a scenario test after its red commit. The workspace hook calls the guard, which denies the edit with a reason. If the guard cannot run, the hook still denies the edit. The agent stops and reports.
  title An agent in Antigravity edits a frozen scenario test
  section Edit
    Agent edits a frozen scenario test: 2: Implementer
    Workspace hook calls the guard: 3: Antigravity
    Guard denies the edit with a reason: 4: Implementer
  section Guard cannot run
    Hook denies the edit and names the failure: 3: Implementer
```

## 2. Scenarios

Each scenario has a layer 3 integration test under `tools/factory/test/scenarios/`. It runs the real command on a fixture repository.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A feature whose red commit froze the scenario test `t.test.ts` | Antigravity sends `edit-guard` an `edit_file` input with the path in `toolCall.args.Path` | The guard exits 0 and prints a deny decision. Its reason names `t.test.ts` and tells the agent to change the spec first. | 3, from the plan |
| S-002 | The same frozen test, and no `node` on the path | The `PreToolUse` command of `.agents/hooks.json` runs with a `write_file` input | The command exits 0 and prints a deny decision that says the guard could not run | 3, from the plan |
| S-003 | No `mise` on the path, not even in a system folder, and a download whose SHA-256 differs from the pin | `.agents/bootstrap-cloud.sh` runs | The script exits non-zero before it extracts the archive, and installs no `mise` | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `edit-guard` MUST also read the edited path from `toolCall.args.Path`. A relative path is relative to the `cwd` of the input. |
| FR-002 | For an Antigravity input, a block MUST exit 0 and print `{"decision":"deny","reason":...}` on standard output. An allowed edit MUST exit 0 and print no deny. |
| FR-003 | For the inputs of the other harnesses, the guard MUST keep exit code 2 and the reason on standard error. |
| FR-004 | `.agents/hooks.json` MUST call `edit-guard` before each `edit_file` and `write_file` call. It MUST NOT match `read_file` or `run_command`. |
| FR-005 | When the guard cannot run, or exits other than 0, the hook command MUST print a deny decision whose reason names the failure (U42). |
| FR-006 | `.agents/skills.json` MUST list `.claude/skills` as the one skill folder. No skill file is copied. |
| FR-007 | `.agents/environment.json` MUST run `.agents/bootstrap-cloud.sh`. The script MUST check the SHA-256 of the `mise` archive against pins §7.1 before it extracts it. |
| FR-008 | `.agents/hooks.json`, `.agents/environment.json`, `.agents/skills.json` and `.agents/bootstrap-cloud.sh` MUST be high risk. The rest of `.agents/` stays medium risk. |
| FR-009 | U42, ENG-31, factory §8, the guardrail matrix and pins §7 MUST name Antigravity. Factory §8 MUST name its hook file. The matrix MUST record that Antigravity has no secret read block and no name hook. |
| FR-010 | The change MUST add no new dependency. |

## 4. Non-goals

- No change to the rule of the guard. It blocks the same edits as in the other harnesses.
- No shell tokeniser, and no guard on a file that `run_command` changes. CI stays the authority.
- No name hook in Antigravity. Its `PostToolUse` hook gives no text back to the agent, so `factory:names` in CI finds the faults.
- No subagents for Antigravity. A later slice adds them.
- No secret read block in Antigravity yet.
- No change to the review panel in CI. It stays on Claude Code (U15, U26).

## 5. Edge cases

- An input has no `toolCall.args.Path`. The guard allows it.
- An input is not valid JSON. The guard allows it, as in the other harnesses. FR-005 covers only a guard that cannot run.
- Restricted Mode skips workspace hooks until the project lead trusts the folder. Factory §8 states the trust step.
- The Antigravity docs do not say whether remote agents run workspace hooks. Factory §8 says so, and CI stays the authority.
- Remote agents read committed skills from `.agents/skills/`. The quickstart live check finds out whether they also read `.agents/skills.json`. If not, the fallback is a folder of links (research R6).
- The guard runs for more than the 30 seconds of the hook time-out. Antigravity then ignores the hook, so the edit goes through. The guard reads only local git history, and macOS has no `timeout` command for an inner limit. CI stays the authority.
- `mise` is already on the path. The bootstrap skips the download and uses it.

## 6. Answers

No question is open. The project lead chose the fail mode on 26 December 2026: fail closed, for edits only. The brief planned a name hook. The spec drops it, because an Antigravity `PostToolUse` hook returns nothing to the agent ([Antigravity hooks](https://antigravity.google/docs/hooks)).

## 7. Read next

- [Plan](plan.md#1-approach): the design and the test strategy.
- [Guardrails §1](../../docs/factory/guardrails.md#1-where-guardrails-sit): why hooks repeat CI checks for speed.
