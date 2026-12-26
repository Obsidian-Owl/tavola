# Brief: Antigravity harness

> **Summary**
> - **What:** Antigravity edits scenario tests with no edit guard, and its workspace files have no risk class. The project lead asked for Antigravity on 14 December 2026.
> - **Who:** each agent session in Antigravity, locally or in a remote agent, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 300 changed lines. Agents for Antigravity wait for the harness agents slice.

**Status:** current. **Read next:** [factory §8](../../docs/factory/README.md#8-agents), [guardrails §1](../../docs/factory/guardrails.md#1-where-guardrails-sit).

## 1. Problem

The factory supports Claude Code, OpenCode and Codex (U39). Antigravity reads none of their hook files, so an implementer there can edit a frozen scenario test, and only CI finds it. Antigravity hooks fail open on any error, and an exit code alone never blocks a tool call ([Antigravity hooks](https://antigravity.google/docs/hooks)). `tools/factory/factory.config.json` puts all of `.agents/` in the medium risk class, so a change to an Antigravity hook can merge with no person. PR 9 tried this before the shared hook reader existed, and the project lead closed it on 26 December 2026.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-53 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. No change to the CALM model. |
| Appetite | 300 changed lines, tests included |
| Risk class | high: `tools/factory/`, `docs/factory/`, the decision register and the Antigravity hook files |

The slice has three parts:

- **Hook input and output.** `findEditedPaths` also reads `toolCall.args.Path`, the path of the Antigravity `edit_file` and `write_file` tools. `edit-guard` gets an output mode that exits 0 and prints a deny decision as JSON.
- **Workspace files.** `.agents/hooks.json` calls `edit-guard` before an edit and `names --hook` after it. `.agents/skills.json` shares `.claude/skills/`. `.agents/environment.json` runs a cloud bootstrap that checks the SHA-256 of the pinned `mise` archive. These come from the PR 9 branch, `chore/antigravity-setup`.
- **Risk classes and records.** The Antigravity hook, environment and bootstrap files become high risk. U42 adds Antigravity to the harnesses of U39. ENG-31, factory §8, the guardrail matrix and pins §7 name it.

## 3. Non-goals

- No change to the rule of the guard. It blocks the same edits as in the other harnesses.
- No shell tokeniser. A file write through `run_command` is the same gap as the shell tool of Codex, and CI stays the authority.
- No subagents for Antigravity. The harness agents slice generates the agents of every harness from `.claude/agents/`, with one drift check.
- No secret read block in Antigravity yet. The guardrail matrix records the gap, as it does for Codex.
- No change to the review panel in CI. It stays on Claude Code (U15, U26).
- No new dependency.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The guard cannot run, because `node` or `git` is missing | An edit to a frozen test goes through, since Antigravity ignores hook errors | The hook file denies `edit_file` and `write_file` when the guard cannot run. The project lead chose this on 26 December 2026. |
| Remote agents do not run workspace hooks | No guard in the cloud | The spec records what the Antigravity docs say. CI stays the authority. |
| Restricted Mode skips workspace hooks until the folder is trusted | No guard in an untrusted folder | Factory §8 states the trust step, as it does for Codex. |
| The Antigravity payload or tool names change | The guard finds no paths | A test pins the documented payload. The reader reads only `toolCall.args.Path`. |
| Remote agents read `.agents/skills/` but not `.agents/skills.json` | No skills in the cloud | The spec checks this. The fallback is a link folder, decided in the plan. |

## 5. Next step

The project lead approved the lane, the appetite and the deferral of agents on 26 December 2026. Next, run `/speckit-specify`.
