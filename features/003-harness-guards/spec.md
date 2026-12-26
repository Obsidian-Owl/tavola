# Spec: harness guards

> **Summary**
> - **What:** the scenario test guard and the name hook work in OpenCode and Codex as well as in Claude Code, and the settings of each harness get a risk class.
> - **Who:** each agent session in OpenCode, Codex or Claude Code, and the project lead, who reviews this spec.
> - **Decision:** one guard and one name hook read the edit input of all three harnesses. Each harness calls them from its own hook file.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md#1-approach).

## 1. Journey

```mermaid
journey
  accTitle: An agent in any harness edits a frozen scenario test
  accDescr: An implementer in OpenCode or Codex tries to edit a scenario test after its red commit. The harness hook calls the guard, which blocks the edit with a reason. The agent stops and reports. After an allowed edit, the name hook reports bad names in the edited files.
  title An agent in any harness edits a frozen scenario test
  section Edit
    Agent edits a frozen scenario test: 2: Implementer
    Harness hook calls the guard: 3: Harness
    Guard blocks the edit with a reason: 4: Implementer
  section After an allowed edit
    Name hook checks the edited files: 4: Harness
    Agent fixes a bad name: 4: Implementer
```

## 2. Scenarios

Each scenario has a layer 3 integration test. It runs the real command on a fixture repository under `tools/factory/test/scenarios/`, with the hook input of the harness on standard input.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A feature whose red commit froze the scenario test `t.test.ts` | Codex sends `edit-guard` an `apply_patch` input that updates `t.test.ts` and one other file | The guard exits 2. Its reason names `t.test.ts` and tells the agent to change the spec first. | 3, from the plan |
| S-002 | The same frozen test | OpenCode sends `edit-guard` an edit input with the path in `filePath` | The guard blocks the edit with the same reason | 3, from the plan |
| S-003 | A file with the name `getInfo`, and the baseline of names | Codex sends `names --hook` an `apply_patch` input that adds that file | The hook exits 2 and gives the fault for that file only | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `edit-guard` and `names --hook` MUST read each edited path from `tool_input.file_path`, from `tool_input.filePath`, or from the file lines of an `apply_patch` body in `tool_input.command`. |
| FR-002 | The file lines of a patch are `*** Add File:`, `*** Update File:`, `*** Delete File:` and `*** Move to:`. The guard MUST check each path that they name. |
| FR-003 | The guard MUST block an input when any of its paths is frozen. The reason MUST name each frozen path. |
| FR-004 | A blocked edit MUST exit with code 2 and give the reason on standard error, the block signal of Claude Code and Codex. |
| FR-005 | `names --hook` MUST check each added or changed path, and skip deleted paths. It MUST answer in 2 seconds or less for a patch of 3 files of 1,000 lines. |
| FR-006 | An absolute path inside the repository MUST become a path relative to its root. The guard and the hook MUST ignore a path outside it. |
| FR-007 | `.codex/hooks.json` MUST call `edit-guard` before each file edit and `names --hook` after it. |
| FR-008 | An OpenCode project plugin MUST deny each edit that `edit-guard` blocks, with its reason. It MUST give the agent the faults of `names --hook` after each edit. |
| FR-009 | `opencode.json` MUST deny the reads and the force pushes that `.claude/settings.json` denies. |
| FR-010 | `opencode.json`, `opencode.jsonc`, `.mcp.json`, `.opencode/`, `.codex/` and `.gemini/` MUST be high risk, like `.claude/settings.json`. `.agents/` MUST be medium risk, like `.claude/`. |
| FR-011 | A decision record, factory §8 and the guardrail matrix MUST name the three harnesses and the hook of each. |
| FR-012 | The change MUST add no new dependency. |

## 4. Non-goals

- No change to the rule of the guard. It blocks the same edits as today.
- No agents, skills or Gemini, Cursor or Copilot files. Slice 004 adds them.
- No change to the review panel in CI. It stays on Claude Code (U15, U26).
- No Codex permission profile. It is beta, so the gap is a record, not a control.
- No guard on a file that a shell command changes, such as `sed -i`. CI stays the authority (guardrails §1).

## 5. Edge cases

- A patch moves a frozen test to a new path. The guard blocks it, because the old path is frozen.
- A patch changes only files that are not frozen. The guard exits 0 and prints nothing.
- An input has no path, such as a shell call with no patch file line, like `cat file`. The guard and the hook exit 0.
- An input is not valid JSON. The guard and the hook exit 0 and do not stop the agent. CI still checks the rule.
- A patch adds a file that does not parse, such as a schema in the middle of an edit. The hook reports nothing for it, as today.
- Codex skips project hooks in a repository that it does not trust. The decision record states the trust step.

## 6. Answers

No question is open. The brief settles the scope. The split of the risk classes in FR-010 follows the classes of `.claude/settings.json` and `.claude/`.

## 7. Read next

- [Plan](plan.md#1-approach): the design and the test strategy.
- [Guardrails §1](../../docs/factory/guardrails.md#1-where-guardrails-sit): why hooks repeat CI checks for speed.
