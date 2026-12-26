# Plan: Antigravity harness

> **Summary**
> - **What:** the shared hook reader reads the Antigravity input, and `edit-guard --json` answers in its deny format. `.agents/` gets the hook, skills and cloud files.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** a few lines in the reader and the CLI, a fail-closed hook command, three files from the PR 9 branch, and four high risk paths. No new dependency.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [hook contract](contracts/antigravity-hook.md#1-input), [quickstart](quickstart.md#1-run-the-tests).

## 1. Approach

`findEditedPaths` reads `toolCall.args.Path` after the fields of the other harnesses ([research R1](research.md#1-decisions)). `edit-guard` gets a `--json` flag, the name that `risk` already uses for JSON output. With it, the guard exits 0 and prints one decision ([contract §2](contracts/antigravity-hook.md#2-output)). `.agents/hooks.json` runs the guard from the root, and prints a fixed deny when the guard does not exit 0 (R3). The hook matches only `edit_file` and `write_file` (R4). `.agents/skills.json`, `.agents/environment.json` and `.agents/bootstrap-cloud.sh` come from the PR 9 branch, with new ids in their comments. `factory.config.json` puts the four files in the high risk class, and `mise run factory:codeowners` writes CODEOWNERS again.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: Antigravity calls the factory CLI from its workspace hook file. The CLI reads the edited paths with the shared reader, then runs the guard. If the guard cannot run, the hook file denies the edit itself. The remote agent install step runs the checked bootstrap. No CALM node changes.
  AG["Antigravity: .agents/hooks.json"] --> R["findEditedPaths"]
  R --> G["edit-guard --json"]
  AG -.->|"guard cannot run"| D["Fixed deny"]
  RA["Remote agent: .agents/environment.json"] --> B["bootstrap-cloud.sh"]
```

| Item | Value |
|---|---|
| CALM change | None. `calm.ignoreFolders` holds `tools/**`, and `.agents/` holds no workspace package. |
| Decision records | ENG-31 names Antigravity and its fail-closed hook. U42 adds Antigravity to the harnesses of U39, with its gaps. U41 is not a gap: slice SL-52, `features/005-spec-risk-class`, holds it. |
| Impact | `tools/factory/src/hook-input.ts`, `tools/factory/src/cli.ts`, `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `.agents/` (four new files), tests in `tools/factory/test/`, factory §8, guardrails §3, pins §7, glossary, decision register |

## 3. Test strategy

Each scenario test runs a real process on a fixture repository from the `Fixture` helper, as in slice 003.

| Scenario | Layer | Test file |
|---|---|---|
| S-001, S-002, S-003 | 3 | `tools/factory/test/scenarios/antigravity-guard.test.ts` |

- S-001 runs `edit-guard --base main --json` with an `edit_file` input.
- S-002 reads the `PreToolUse` command from the real `.agents/hooks.json`. It runs it with `/bin/sh` in the fixture, with `HOME` in a temporary folder and a `PATH` that holds only `git`.
- S-003 runs the real `.agents/bootstrap-cloud.sh` with `HOME` in a temporary folder, and a stub `curl` first on `PATH` (R7).

Unit tests guard the edge cases of [spec §5](spec.md#5-edge-cases). `hook-input.test.ts` covers a relative `Path` and an input with no `Path`. `edit-guard.test.ts` covers the `{}` output and bad JSON with `--json`. A new `agents-files.test.ts` checks that the hook matches only `edit_file` and `write_file`, and that `skills.json` names `.claude/skills`. `risk.test.ts` covers the four high risk paths. `agents-hooks.ts` holds the one reader of the hook file and the one fixture builder, which both test files use. The live checks are in the [quickstart](quickstart.md#2-live-checks).

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| The `Path` field in `findEditedPaths` | S-001 | None. It is one more field of the existing reader. |
| `--json` on `edit-guard` | S-001 | Detect the harness from the input. It hides the format from the hook file (R2). |
| File `.agents/hooks.json`, with the fail-closed wrapper | S-002 | None. Antigravity reads no other hook file. |
| Files `.agents/environment.json` and `.agents/bootstrap-cloud.sh` | S-003 | No cloud setup. Remote agents would have no `node` or `mise`, so the guard could not run. |
| File `.agents/skills.json` | FR-006, no scenario. The brief lists it, and the project lead approved the brief on 26 December 2026. | Copy the skills. Two copies drift. |
| Test helper `agents-hooks.ts`: one reader of the hook file and one fixture builder | S-001, S-002. It removes the repeat that review finding R2-SIM-01 found. | A copy in each test file. A change to the hook file shape or the fixture would then need two edits. |
| Four risk class paths | FR-008, no scenario. The brief lists them, and the project lead approved it. | No class. A hook change would merge with no person. |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `--json` on `edit-guard` | None: an existing option of `risk` | `factory:names json`: the `risk --json` option |
| `antigravity-guard.test.ts`, `agents-files.test.ts` | Agent harness (existing row, which this slice makes name Antigravity) | `harness-guard.test.ts`: no clash |
| Glossary rows: Agent harness, and Antigravity | Agent harness is an existing row that gets Antigravity. Antigravity is a new row. | `glossary.md` had no Antigravity row |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No subagents, no name hook and no tokeniser. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. One reader for every input. The hook file uses the Antigravity hook format directly. |
| Appetite: estimate of changed lines | Estimate 265 of 300: reader and CLI 20, `.agents/` files 70, config and CODEOWNERS 8, scenario tests 110, unit tests 57. Slice 003 came in at 1.7 times its estimate, mostly from tests. The simplest cut, if needed, is the hook file unit test, since S-002 reads the same file. Actual: 324 counted lines at verify, 1.08 times (U36). The scenario test helpers took the extra lines. |

## 7. Risks

| Risk | Response |
|---|---|
| A clone with no `origin/main` makes the guard throw on a scenario test edit | Fail closed denies that edit, with the "could not run" reason. Edits to other files read no history, so they pass. |
| `sha256sum` is missing on macOS | The bootstrap is for Linux remote agents. S-003 runs in CI on Linux. |
| Remote agents skip workspace hooks or manifests | The quickstart live check finds it. CI stays the authority. The fallback for skills is a link folder (R6). |
| The payload field names change | S-001 pins the documented payload. A change shows as a missing deny in the live check. |

## 8. Read next

- [Research](research.md#1-decisions), [contract](contracts/antigravity-hook.md#1-input), [quickstart](quickstart.md#1-run-the-tests).
- Tasks: [tasks.md](tasks.md#phase-1-red-tests-test-author).
