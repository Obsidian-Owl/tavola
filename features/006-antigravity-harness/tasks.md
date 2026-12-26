# Tasks: Antigravity harness

> **Summary**
> - **What:** the ordered tasks: red tests, then code, then checks.
> - **Who:** the test author, the implementer and the verifier.
> - **Decision:** each scenario has a red test before any code.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [hook contract](contracts/antigravity-hook.md#1-input).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase. Each scenario test runs a real process in a fixture repository from `test/fixture.ts` (`Fixture`), as `harness-guard.test.ts` does.

## Phase 1: red tests (test author)

- [X] T001 [S-001] Write `006/S-001 …`. Build a fixture whose red commit freezes `conformance/t.test.ts`. Run `edit-guard --base main --json` with the `edit_file` input of [contract §1](contracts/antigravity-hook.md#1-input), with `Path` relative to `cwd`. Assert exit 0, and standard output that parses to `decision` `deny`, with the frozen path and `/speckit-specify` in `reason`. Files: `tools/factory/test/scenarios/antigravity-guard.test.ts`
- [X] T002 [S-002] Write `006/S-002 …`. Read the `PreToolUse` command for the matcher of `write_file` from the real `.agents/hooks.json`. Run it with `/bin/sh -c` in the same fixture, with a `write_file` input on standard input. Set `HOME` to a temporary folder, and `PATH` to a temporary folder that links only `git` ([plan §3](plan.md#3-test-strategy)). Assert exit 0, `decision` `deny`, and a reason that says the guard could not run. Files: `tools/factory/test/scenarios/antigravity-guard.test.ts`, `tools/factory/test/agents-hooks.ts`
- [X] T003 [S-003] Write `006/S-003 …`. Run the real `.agents/bootstrap-cloud.sh` with `/bin/sh`, in a temporary folder. Set `HOME` to a temporary folder. Put first on `PATH` a folder with a stub `curl` that writes `not mise` to the file after `-o` ([research R7](research.md#1-decisions)). Leave `mise` off `PATH`. Assert an exit code other than 0, a digest failure on standard error, and no `$HOME/.local/bin/mise`. Files: `tools/factory/test/scenarios/antigravity-guard.test.ts`
- [X] T004 Write `test-map.json` with one layer 3 entry for each scenario, as [plan §3](plan.md#3-test-strategy) gives. Set the spec status to `current`. Run `node --test --test-name-pattern 006/ 'tools/factory/test/scenarios/*.test.ts'`. Confirm that S-001 fails for no deny output, and S-002 and S-003 for the missing `.agents/` files, not for a fixture fault. Commit with the trailer `Factory-Step: red`. Files: `features/006-antigravity-harness/spec.md`, `features/006-antigravity-harness/test-map.json`

## Phase 2: code (implementer)

- [X] T005 [S-001] Read `toolCall.args.Path` in `findEditedPaths`, after the fields of the other harnesses ([research R1](research.md#1-decisions)). Add unit tests for a relative `Path` and for an Antigravity input with no `Path`. Files: `tools/factory/src/hook-input.ts`, `tools/factory/test/hook-input.test.ts`
- [X] T006 [S-001] Give `edit-guard` the `--json` flag of [contract §2](contracts/antigravity-hook.md#2-output): exit 0, and a deny decision or `{}`. Keep exit 2 without it (FR-003). Update the help text so that it names Antigravity and `--json`. Add unit tests for the `{}` output and for bad JSON with `--json`. Files: `tools/factory/src/cli.ts`, `tools/factory/test/edit-guard.test.ts`
- [X] T007 [P] [S-002] Write `.agents/hooks.json`. `PreToolUse` has the matcher `^(edit_file|write_file)$` and a time-out of 30 seconds. Its command puts the `mise` shims, `$HOME/.local/bin` and `/opt/homebrew/bin` first on `PATH` (R5). It starts from `git rev-parse --show-toplevel` and runs `edit-guard --json`. It prints the output only when the guard exits 0. Else it prints a fixed deny decision that says the guard could not run (R3). Add a unit test that the hook matches no other tool, and that `.agents/skills.json` names `.claude/skills`. Files: `.agents/hooks.json`, `tools/factory/test/agents-files.test.ts`, `tools/factory/test/agents-hooks.ts`
- [X] T008 [P] [S-003] Copy `.agents/bootstrap-cloud.sh` and `.agents/environment.json` from the branch `chore/antigravity-setup`. Change the ids in the script comment to ENG-31 and U42. Keep the digests, which match the release of `mise` 2026.12.6 ([research §2](research.md#2-facts-from-the-antigravity-docs)). Files: `.agents/bootstrap-cloud.sh`, `.agents/environment.json`
- [X] T009 [P] FR-006: copy `.agents/skills.json` from the same branch. Files: `.agents/skills.json`
- [X] T010 [P] FR-008: add `.agents/hooks.json`, `.agents/environment.json`, `.agents/skills.json` and `.agents/bootstrap-cloud.sh` to the high class. Keep `.agents/**` in the medium class. Run `mise run factory:codeowners`. Add the four paths to `risk.test.ts`. Files: `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `tools/factory/test/risk.test.ts`
- [X] T011 FR-009: name Antigravity and `.agents/hooks.json` in the harness table of factory §8, with the Restricted Mode trust step and the unknown hook support in remote agents. Add the new paths to the risk class table of factory §10. In guardrails §3, name Antigravity in the "Secrets" and "Names" rows, with the gaps of U42. Add the `mise` digests to pins §7.1 and an Antigravity row to pins §7.2. Files: `docs/factory/README.md`, `docs/factory/guardrails.md`, `docs/architecture/pins.md`

## Phase 3: checks (verifier)

- [X] T012 Run each command of the [quickstart](quickstart.md#1-run-the-tests). Run each live check when an Antigravity session is available. Else record it as a skipped row, with the reason.
- [X] T013 Run `/speckit-factory-verify`. Record the diff size against the appetite, with a reason for each line over it. Confirm FR-010: `git diff --stat origin/main -- '*package.json' '*pnpm-lock.yaml'` shows no change.

## Order and parallel work

T001 to T003 write one file, in order, then T004. In Phase 2, T005 comes before T006. T007 to T010 can run beside T005 and T006. T011 comes last. U42, ENG-31 and the glossary rows are in the plan commit.
