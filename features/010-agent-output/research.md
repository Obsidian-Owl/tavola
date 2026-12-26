# Research: agent output

> **Summary**
> - **What:** the method choices of the SL-05 harness, each with its reason and the options it rejects.
> - **Who:** the session that runs EXP-01, and the reviewer of the plan.
> - **Decision:** the runner drives each CLI in a new folder, holds back the checker for the first draft, and runs the repair loop itself.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options rejected |
|---|---|---|---|
| Agents | Claude Code with `claude -p --output-format json`, and Codex with `codex exec --json`. Each uses the default model of its CLI on the run date, and the report names it. | The project lead chose both agents on subscriptions (FR-004). A default model is what most writers use. | Raw model APIs: the cost that the project lead ruled out |
| Skill install | Copy `skill/tavola/` into `.claude/skills/tavola/` for Claude Code and `.agents/skills/tavola/` for Codex, in each run folder | Both CLIs find a Skill in the folder where they run ([Codex skills](https://learn.chatgpt.com/docs/build-skills)) | A user-level install: it leaks between runs |
| First draft | Copy the Skill without `scripts/`, and tell the agent to write one file and stop | FR-005: the before-repair rate must not include a self-check | A hidden script: the agent may find it |
| Tools | Claude Code runs with `--permission-mode acceptEdits` and with `Bash`, `WebFetch` and `WebSearch` denied. Codex runs with `--sandbox workspace-write` and `--skip-git-repo-check` in the run folder. | The agents need to read and write files only. This also keeps them inside the run folder on the Mac. | Full access: not needed, and less safe |
| Repair loop | The runner applies `--fix`, then resumes the same session with the `agent` format diagnostics, up to 3 rounds. It stops when a round does not reduce the error count. | FR-006. The runner counts each round itself, so the count is exact. Resume keeps the context that a real agent has. | The agent runs the script itself: the rounds are not countable |
| Resume | `claude -p --resume SESSION_ID` and `codex exec resume SESSION_ID` | Both CLIs return a session id in their JSON output | A new session per round: it loses the task |
| Interval | Wilson score interval at 95% | Exact enough near 95% and 99%, where the normal interval fails | Normal interval: it passes 100% at small counts |
| Token budgets | Count each Skill main file as the rise in input tokens when the agent reads it, in a CLI run with JSON usage | Pins counts with the tokenisers of two model families. Both CLIs report usage, so no separate tokeniser is needed. | A public tokeniser package: not the tokeniser of the model under test |
| Markers | Each deck task lists its intended slides as heading text, marker token and scope. A marker is right when the token and the scope match at that heading. | S-003 needs a check with no judge | A language model judge: not deterministic |
| Seeded faults | One fault kind for each `machineApplicable` fix of the checker, put into the valid files of S-001 at a seeded spot | FR-008: real agent files may give fewer than 200 fixes | Hand-written fault files: too few kinds |
| Fix oracle | Re-check after the fix. It is wrong when its rule count does not fall, or a new fence error or an error on an edited line appears. It is also wrong when the words outside fence lines and ids change. | FR-008. A fence fault can hide blocks, so their errors are not new when the fix shows them. | Any new error anywhere: it blames the fix for errors that the fault hid |
| Run folder | Each run works in a new folder under the system temporary folder. Claude Code loads only project and local settings. | No project instructions or skills of a parent repository can load. The user-level files of each CLI may still load, and the report says so. | A folder in the repository: the Tavola repository's own skills and `AGENTS.md` would load |
| Rate limits | On a rate limit message, wait 15 minutes and retry the same run, up to 8 times | Spec §5: a retry is not a new run | Stop the whole job: it wastes a night |
