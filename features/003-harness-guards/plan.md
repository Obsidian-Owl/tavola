# Plan: harness guards

> **Summary**
> - **What:** the factory CLI reads the hook input of Claude Code, OpenCode and Codex. A Codex hook file and an OpenCode plugin call the same two commands.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** one input reader in `tools/factory`, two thin harness files, `opencode.json` denies, and new risk class paths. No new dependency.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [data model](data-model.md#1-entities), [hook input contract](contracts/hook-input.md#1-input-shapes), [quickstart](quickstart.md#1-run-the-tests).

## 1. Approach

The CLI gets one reader, `findEditedPaths`, that turns each hook input into a list of edited paths ([contract §1](contracts/hook-input.md#1-input-shapes)). `edit-guard` checks each path with the current `editBlockReason`, so the rule of the guard does not change. `names --hook` checks each path that the edit does not delete. `.codex/hooks.json` calls both commands from the repository root. The OpenCode plugin calls `edit-guard` from the permission hook, and `names --hook` after each edit ([research R4](research.md#1-decisions)). `opencode.json` copies the denies of `.claude/settings.json`. `factory.config.json` puts the harness paths in their risk classes, and `mise run factory:codeowners` writes CODEOWNERS again.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: Claude Code, Codex and OpenCode each call the factory CLI from their own hook file. The CLI reads the edited paths once, then runs the guard and the name check. No CALM node changes, because the CALM model ignores tools.
  CC["Claude Code: .claude/settings.json"] --> R["findEditedPaths"]
  CX["Codex: .codex/hooks.json"] --> R
  OC["OpenCode: .opencode/plugins/factory-guard.ts"] --> R
  R --> G["edit-guard: guard.ts"]
  R --> N["names --hook: names.ts"]
```

| Item | Value |
|---|---|
| CALM change | None. `calm.ignoreFolders` in `tools/factory/factory.config.json` holds `tools/**`, and the harness files are not workspace packages, so the CALM check does not see them. |
| Decision records | ENG-31: one factory guard for each agent harness. U39: the factory supports Claude Code, OpenCode and Codex, and slice 004 adds their agents and skills. |
| Impact | `tools/factory/src/cli.ts`, `tools/factory/src/hook-input.ts` (new), `tools/factory/test/hook-input.test.ts` (new), `tools/factory/test/opencode-plugin.test.ts` (new), `tools/factory/test/risk.test.ts`, `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `.codex/hooks.json`, `.opencode/plugins/`, `opencode.json`, factory §8 and §10, guardrails §1 and §3, glossary, decision register |

## 3. Test strategy

Each test runs the real command as a process on a fixture repository from the `Fixture` helper. It sends the hook input of the harness on standard input. The tests are layer 3, as in slice 001.

| Scenario | Layer | Test file |
|---|---|---|
| S-001, S-002 | 3 | `tools/factory/test/scenarios/harness-guard.test.ts` |
| S-003 | 3 | `tools/factory/test/scenarios/harness-names.test.ts` |

Unit tests guard the edge cases of [spec §5](spec.md#5-edge-cases). `tools/factory/test/edit-guard.test.ts` covers a move, a patch with no frozen file, no path and bad JSON. `tools/factory/test/hook-input.test.ts` covers a path outside the root. The live check of each harness is in the [quickstart](quickstart.md#2-live-checks).

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Module `hook-input.ts` with `findEditedPaths` and the patch reader `parsePatchPaths` | S-001, S-002, S-003 | A converter in each harness file. Codex runs plain commands, so it would need a second program ([research R1](research.md#1-decisions)). |
| File `.codex/hooks.json` | S-001, S-003 | None. Codex does not read `.claude/settings.json`. |
| Plugin `.opencode/plugins/factory-guard.ts` | S-002 | None. OpenCode does not run the hooks of other harnesses. |
| File `opencode.json` with denies | FR-009, no scenario. The brief lists it, and the project lead approved the brief on 16 December 2026. | Leave OpenCode open. It would read `.env` files that Claude Code denies. |
| Seven risk class globs in `factory.config.json`, with `opencode.jsonc` and `.mcp.json` from the review | FR-010, no scenario. The brief lists it, and the project lead approved it. | No class. A hook change would merge with no person. |

## 5. Names

Follow [names](../../docs/factory/names.md#2-the-lexicon). The glossary rows come first in the tasks. Until then, `factory:names --plan` reports the words "edited" and "patch". The rows below clear those faults.

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `findEditedPaths` | Edited path (new row) | `repoPath`, `editBlockReason`, `namesHook`: no clash |
| `parsePatchPaths` | Patch body (new row); `parse*` of names §3 | `factory:names patch`: none |
| `EditedPath` | Edited path | `factory:names path`: `PathRule`, `CONFIG_PATH`; no clash |
| `factory-guard.ts`, plugin id `tavola-factory-guard` | Edit guard (existing row; this slice makes it name every harness) | `guard.ts`, `editBlockReason` |
| Glossary rows: Agent harness, Hook, Hook input, Edited path, Patch body | New | `glossary.md` has none of them. It has "Conformance harness", a different concept, and an "Edit guard" row that names only `PreToolUse`. |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No harness beyond the three. Agents and skills wait for slice 004. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. One reader for every input. Each harness uses its own hook API directly, with no shared adapter layer. |
| Appetite: estimate of changed lines | Estimate 330 of 350: reader and commands 60, plugin 70, `.codex/hooks.json` 30, `opencode.json` 30, config 10, tests 130. Actual: 591 counted lines, which is 1.7 times (U36). Reasons: the plugin has 133 lines, with local types and a fail-open warning; a symbolic link bug in path matching needed a fix and a test; and the unit tests cover each input shape, including the patch that Codex sends through the shell tool. The simplest cut that was considered: remove the local types of the plugin (about 45 lines), which tsc does not check. The project lead chose to keep them on 16 December 2026. The fixes of review round 1 took the change to about 2 times the appetite. The project lead chose not to split it on 26 December 2026. |

## 7. Risks

| Risk | Response |
|---|---|
| The OpenCode hook fields change in a later release | The live events fixed the field names ([research §3](research.md#3-facts-found-in-the-code-step)). A change shows as a missing fault or a missing block, and the live check of the quickstart finds it. |
| Codex re-trusts hooks by hash | Each change to `.codex/hooks.json` needs a review in `/hooks`. ENG-31 states it. |
| Codex does not read `.codex/` in an untrusted checkout or worktree | ENG-31 states it. CI stays the authority. |

## 8. Read next

- [Research](research.md#1-decisions), [data model](data-model.md#1-entities), [contract](contracts/hook-input.md#1-input-shapes), [quickstart](quickstart.md#1-run-the-tests).
- Tasks: `/speckit-tasks` writes `tasks.md`.
