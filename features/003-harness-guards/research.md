# Research: harness guards

> **Summary**
> - **What:** the facts about the hooks of Claude Code, OpenCode and Codex that the design of slice 003 rests on, and the choices made from them.
> - **Who:** the implementer, and the reviewer of the plan.
> - **Decision:** one input reader in the factory CLI. Codex calls the CLI from `.codex/hooks.json`. OpenCode calls it from a project plugin.

**Status:** current. **Read next:** [plan](plan.md#1-approach), [hook input contract](contracts/hook-input.md#1-input-shapes).

## 1. Decisions

| Id | Decision | Reason | Options not chosen |
|---|---|---|---|
| R1 | One function in the CLI reads the edited paths of each harness input. `edit-guard` and `names --hook` both call it. | One model for the hook input. Each harness file stays a thin call. | A converter in each harness file. Codex runs plain commands, so its converter would be a second program. |
| R2 | The patch reader reads only the four documented file lines. | The Codex and OpenCode patch formats share these lines. Other lines carry content, not paths. | A full patch parser. No scenario needs the content. |
| R3 | `.codex/hooks.json` runs the CLI from the repository root, found by `git rev-parse --show-toplevel`. | Codex runs hooks from the session folder, which can be below the root. | The `cwd` field of the input as the root. The CLI takes its root from the process folder. It uses `cwd` only as the start of a relative path. |
| R4 | The OpenCode plugin uses the permission hook for `edit-guard`, and the tool hook after an edit for `names --hook`. | The permission hook gets each edited path of `edit`, `write` and `patch` as a resource. A deny there stops the tool before it runs. | The tool hook before an edit. Its input differs for each tool. |
| R5 | The plugin imports no package. It exports the plugin object directly and runs the CLI with `node:child_process`. | No new dependency (FR-012). OpenCode needs only a default export with an `id` and a `setup` function. | `Plugin.define` from `@opencode/plugin`. It adds a dependency for one type check. |
| R6 | Bad JSON or an input with no path exits 0. | A hook must not stop an agent on its own fault. CI is the authority (guardrails §1). | Exit 1. Claude Code and Codex treat it as a hook error, and some versions show it to the agent. |

## 2. Facts from the harness docs

| Harness | Hook file | Edit tool and path field | Block signal | Source |
|---|---|---|---|---|
| Claude Code | `.claude/settings.json` | `Edit`, `Write`: `tool_input.file_path` | Exit 2, reason on standard error | [Claude Code hooks](https://code.claude.com/docs/en/hooks) |
| Codex 0.147 | `.codex/hooks.json`, in a trusted project only | `apply_patch` (matcher aliases `Edit`, `Write`): the patch body in `tool_input.command`, with no `file_path`. Some models run `apply_patch <<'PATCH'` through the shell tool, so the hook sees `Bash` and the same patch body in `command`. | Exit 2, reason on standard error. A hook error or time-out lets the tool run. | [Codex hooks](https://developers.openai.com/codex/hooks) |
| OpenCode 2.5 | A plugin in `.opencode/plugins/` | `edit`, `write`, `patch`: the permission action `edit`, with each target path as a resource. `patch` has its body in `patchText`. | The permission hook sets `effect` to `deny`, with a `message` | [Plugins: server](https://opencode.ai/docs/build/plugins/server/), [tools](https://opencode.ai/docs/tools/) |

- The patch lines are `*** Add File: P`, `*** Update File: P`, `*** Delete File: P` and `*** Move to: P`. Codex trims the padding around an Add, Update or Delete line before it matches the marker, and the match is case-sensitive ([`streaming_parser.rs`](https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/apply-patch/src/streaming_parser.rs), read on 26 December 2026).
- Codex reads a project `.codex/` folder only when the user trusts the project. Each new or changed hook needs a review in `/hooks` before it runs.
- In a git worktree, Codex reads the `.codex/` folder of the main checkout and ignores the one in the worktree. The hooks then work only after the files reach the main checkout. A live test on 16 December 2026 showed both this and the shell tool form.
- OpenCode 2 reads `opencode.json` or `opencode.jsonc`. A `tool.use` policy has the resource `<action>:<value>`, such as `read:*.env`, and hard-denies each matching check, after agent rules and saved approvals. `*` matches any characters, including `/`. A statement that fails validation is dropped, with a warning in the server log ([Policies](https://opencode.ai/docs/policies/), [Permissions](https://opencode.ai/docs/permissions/), read on 26 December 2026).
- OpenCode does not run the hooks of `.claude/settings.json`. It reads `AGENTS.md` and `.claude/skills/`.
- `names.ts` loads `oxc-parser` on first use. So `edit-guard` runs in a worktree with no installed dependencies, and `names --hook` fails open there.

## 3. Facts found in the code step

A live OpenCode 2.5.1 session gave these facts on 16 December 2026.

- The permission event for `edit` and `write` holds `resources` with the path relative to the session folder, here the root, such as `["probe-file.txt"]`.
- The event after a tool run has `tool`, `status`, `input` and `result`. `input` holds `path` for `edit` and `write`, not `filePath`. `result` is `{ output, content: [{ type, text }] }`.
- A plugin file in `.opencode/plugins/` loads on its own, with no package import and no restart.
- A live OpenCode 2.6.7 session in `tools/factory` on 26 December 2026 showed that `ctx.location.directory` is the session folder, not the root. Each `edit` resource is relative to that folder, whatever form the model sends: `./x` gives `x`, an absolute path gives `../x`, and a new file also gives `edit`. So the plugin resolves each resource against the session folder.
- The `patch` tool is only for some GPT models, so no live event of it exists. The plugin reads its `patchText` field from the docs.
- OpenCode gives a plugin no logger, and `console.warn` does not reach its log file. So a name check that did not run adds a warning line to the tool result, where the agent and the person see it. The edit guard has no such channel, and stays silent.
- The service `PATH` holds `/opt/homebrew/bin`, so the plugin finds `node` on this machine.

## 4. Read next

- [Plan](plan.md#2-architecture): the parts and the test strategy.
