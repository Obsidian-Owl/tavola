# Research: Antigravity harness

> **Summary**
> - **What:** the facts about Antigravity hooks, skills and remote agents that the design of slice 006 rests on, and the choices made from them.
> - **Who:** the implementer, and the reviewer of the plan.
> - **Decision:** the shared reader reads `toolCall.args.Path`. `edit-guard --json` answers in the Antigravity deny format. A shell wrapper in `.agents/hooks.json` denies the edit when the guard cannot run.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [hook contract](contracts/antigravity-hook.md#1-input).

## 1. Decisions

| Id | Decision | Reason | Options not chosen |
|---|---|---|---|
| R1 | `findEditedPaths` also reads `toolCall.args.Path`, relative to `cwd`. | One reader for every harness (003 R1). The Antigravity file tools name their path `Path`. | A second reader for Antigravity. It would repeat the path rules. |
| R2 | `edit-guard --json` exits 0 and prints `{"decision":"deny","reason":...}` to block, and `{}` to allow. | Antigravity blocks only on exit 0 with a deny decision. An exit code alone does nothing. `--json` already names JSON output in `risk`. | Detect the harness from the input shape. It hides the output format from the hook file. |
| R3 | The hook command keeps the output of the guard only when it exits 0. Else it prints a fixed deny decision. | Antigravity treats a missing binary, an exit other than 0 and bad JSON as allow. The project lead chose fail closed for edits on 26 December 2026 (U42). | Fail open, as in the other harnesses. A broken guard would let edits through. |
| R4 | The hook matches only `edit_file` and `write_file`. | Fail closed must not stop reads or shell calls. No tokeniser reads `run_command` (brief §3). | Match every tool, as PR 9 did. A broken guard then stops the whole session. |
| R5 | The hook command puts the `mise` shims, `~/.local/bin` and `/opt/homebrew/bin` before `PATH`. | An app that starts from the desktop gets a short `PATH`. Without `node`, fail closed would deny every edit. | Rely on the `PATH` of the app. A PR 9 review finding showed that it lacks `node`. |
| R6 | `.agents/skills.json` has one entry, `.claude/skills`. | The manifest schema has `entries` with a `path`, relative to the root. No skill file is copied. | A link folder at `.agents/skills/`. The docs do not say that links are followed. It is the fallback if remote agents skip the manifest. |
| R7 | The scenario test of the bootstrap puts a stub `curl` first on `PATH`. The stub writes bytes with the wrong digest. | The test then needs no network, and proves the check before extraction. | A real download with a changed pin. It needs the network in CI. |
| R8 | No name hook in Antigravity. | `PostToolUse` returns `{}`, and its docs name no field that reaches the agent. | A name check in `PreToolUse` on the new content. It would block before the edit, and needs a second reader for content. |

## 2. Facts from the Antigravity docs

Read on 26 December 2026.

- Workspace hooks live in `.agents/hooks.json`, in the App, the CLI and the IDE. The App skips them in Restricted Mode until the person trusts every folder of the project ([hooks](https://antigravity.google/docs/hooks)).
- A `matcher` is a regular expression on the tool name. Only `PreToolUse` and `PostToolUse` use one.
- A tool event has camelCase fields: `toolCall` with `id`, `name` and `args`, then `cwd`, `workspacePaths` and others. `edit_file` and `write_file` name their file in `args.Path`. The shell tool is `run_command`, with `args.CommandLine`.
- `PreToolUse` blocks only when the hook exits 0 and prints a `decision` of `deny`. A crash, an exit other than 0, a time-out, bad JSON or an unknown decision is logged and ignored. Only hooks that an enterprise administrator requires fail closed.
- A project manifest `.agents/skills.json` has `entries`, each with a `path`. A relative path starts at the folder that holds `.agents/` ([customization discovery](https://antigravity.google/docs/customization-discovery)).
- Remote agents run the `install` command of `.agents/environment.json` in each fresh environment. They read skills committed under `.agents/skills/`. The docs say nothing about workspace hooks or manifests there ([remote agents](https://antigravity.google/docs/remote-agents)).
- The digests of `mise` 2026.12.6 for Linux x64 and arm64 match the `SHASUMS256.txt` of its GitHub release, checked on 26 December 2026.

## 3. Read next

- [Plan](plan.md#2-architecture): the parts and the test strategy.
