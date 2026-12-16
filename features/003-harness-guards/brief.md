# Brief: harness guards

> **Summary**
> - **What:** the factory hooks and the agent settings work only in Claude Code. OpenCode and Codex edit scenario tests with no guard, and their settings files have no risk class.
> - **Who:** each agent session in OpenCode, Codex or Claude Code, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 350 changed lines. A second slice, `004-harness-agents`, takes the agents and the skills.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [guardrails §1](../../docs/factory/guardrails.md#1-where-guardrails-sit).

## 1. Problem

The project lead now works in OpenCode, Claude Code and Codex. The `edit-guard` and `names --hook` commands read only the hook input of Claude Code, and only `.claude/settings.json` calls them. In OpenCode and Codex, an implementer can edit a frozen scenario test, and only CI finds it. Also, `tools/factory/factory.config.json` gives no risk class to `opencode.json`, `.opencode/`, `.codex/`, `.gemini/` or `.agents/`. A change to a hook in those paths is low risk, so it can merge with no person.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | None ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. No change to the CALM model. |
| Appetite | 350 changed lines, tests included |
| Risk class | high: `tools/factory/`, `docs/factory/`, the decision register and the agent settings |

The slice has three parts:

- **Hook input.** `edit-guard` and `names --hook` read the edited paths from the input of each harness: `file_path`, `filePath`, or the file lines of a Codex `apply_patch` body.
- **Hook wiring.** `.codex/hooks.json` and a small OpenCode plugin call the same commands. `opencode.json` repeats the read and push denies of `.claude/settings.json`.
- **Risk classes and records.** The new harness paths become high risk. A decision record, factory §8 and the guardrail matrix name the three harnesses.

The proposed slice `004-harness-agents` takes the rest. It generates `.opencode/agents/` and `.codex/agents/` from `.claude/agents/`, adds `.agents/skills/` links and the Gemini settings, and checks them for drift.

## 3. Non-goals

- No change to the rule of the guard. It blocks the same edits as today.
- No agents, skills or Gemini, Cursor or Copilot files. Slice 004 adds them.
- No change to the review panel in CI. It stays on Claude Code (U15, U26).
- No Codex permission profile. It is beta, so the gap is a record, not a control.
- No new dependency.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A hook in OpenCode or Codex fails open | An edit to a frozen test goes through | CI stays the authority ([guardrails §1](../../docs/factory/guardrails.md#1-where-guardrails-sit)). The spec has a test for each harness input. |
| The Codex patch format changes | The guard finds no paths | The guard reads only the documented file lines. A test pins the format. |
| The OpenCode plugin API changes | The plugin stops loading | The plugin only calls the factory command. The log shows a load failure. |
| Codex skips project hooks in a trust gap | No guard in Codex | The decision record states the trust step and the hook review in `/hooks`. |

## 5. Next step

The project lead approves the lane, the appetite and the split. Then run `/speckit-specify`.
