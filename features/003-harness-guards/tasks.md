# Tasks: harness guards

> **Summary**
> - **What:** the ordered tasks: red tests, then code, then checks.
> - **Who:** the test author, the implementer and the verifier.
> - **Decision:** each scenario has a red test before any code.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [hook input contract](contracts/hook-input.md#1-input-shapes).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase. Each scenario test runs `node tools/factory/src/cli.ts` as a process in a fixture repository from `test/fixture.ts` (`Fixture`). It sends the hook input of the harness on standard input, and asserts on the exit code and standard error ([contract §2](contracts/hook-input.md#2-results)).

## Phase 1: red tests (test author)

- [X] T001 [P] [S-001, S-002] Write `003/S-001 …` and `003/S-002 …`. Build a fixture with a red commit that freezes a scenario test, as `edit-guard.test.ts` does. S-001 sends a Codex `apply_patch` input: `tool_name` `apply_patch`, and a `tool_input.command` patch that updates the frozen test and one other file. S-002 sends an OpenCode input with the path in `tool_input.filePath`. Assert exit 2, the frozen path in the reason, and `/speckit-specify`. Files: `tools/factory/test/scenarios/harness-guard.test.ts`
- [X] T002 [P] [S-003] Write `003/S-003 …`. Reuse `namesRepo` and `runNames` of `names-fixture.ts`. Send a Codex `apply_patch` input that adds three files of 1,000 lines each, the size that FR-005 sets. Only `src/added-file.ts` holds `getInfo`, on its last line. A clean file outside the patch holds `handleOther`. Assert exit 2, `getInfo` and `names §4`, no `handleOther`, and 2 seconds or less (FR-005). Files: `tools/factory/test/scenarios/harness-names.test.ts`
- [X] T003 Write `test-map.json` with one layer 3 entry for each scenario, as [plan §3](plan.md#3-test-strategy) gives. Set the spec status to `current`. Run `node --test --test-name-pattern 003/ 'tools/factory/test/scenarios/*.test.ts'`. Confirm that each test fails because the commands find no path in the input, not for a fixture fault. Commit with the trailer `Factory-Step: red`. Files: `features/003-harness-guards/spec.md`, `features/003-harness-guards/test-map.json`

## Phase 2: code (implementer)

- [X] T004 [S-001 to S-003] Done before the red commit, in its own commit, to clear the names check of `/speckit-analyze`. Add the glossary rows of [plan §5](plan.md#5-names): Agent harness, Hook, Hook input, Edited path and Patch body. Change the existing "Edit guard" row so that it names the hook of every harness, not only `PreToolUse`. Run `node tools/factory/src/cli.ts names --plan features/003-harness-guards/plan.md` and confirm 0 faults. Files: `docs/glossary.md`
- [X] T005 [S-001 to S-003] Write `parsePatchPaths` for the lines of [data model §2](data-model.md#2-patch-file-lines), and `findEditedPaths` for the shapes of [contract §1](contracts/hook-input.md#1-input-shapes). Each result is a data-model.md `Edited path` (`path`, `deleted`). Drop paths outside the root (FR-006) and repeated paths. Add unit tests for a move, a delete, no path, and a path outside the root. Files: `tools/factory/src/hook-input.ts`, `tools/factory/test/hook-input.test.ts`
- [X] T006 [S-001, S-002] Make `edit-guard` check each path of `findEditedPaths`, and join the reason of each frozen path (FR-003). Exit 0 on bad JSON ([research R6](research.md#1-decisions)). Update the help text, which names only Claude Code. Add unit tests for a patch with no frozen file and for bad JSON. Files: `tools/factory/src/cli.ts`, `tools/factory/test/edit-guard.test.ts`
- [X] T007 [S-003] Make `names --hook` check each path that is not deleted (data-model.md `Edited path.deleted`). Exit 0 on bad JSON. Files: `tools/factory/src/cli.ts`
- [X] T008 [P] [S-001, S-003] Write `.codex/hooks.json`: `PreToolUse` runs `edit-guard`, and `PostToolUse` runs `names --hook`. Both use the matcher `^(apply_patch|Edit|Write|Bash)$`, because some models send a patch through the shell tool, start from `git rev-parse --show-toplevel` ([research R3](research.md#1-decisions)), and have a time-out of 30 seconds. Files: `.codex/hooks.json`
- [X] T009 [P] [S-002] Write the plugin, with no import of a package ([research R5](research.md#1-decisions)). The live events of [research §3](research.md#3-facts-found-in-the-code-step) set the field names. The permission hook runs `edit-guard` once for each `edit` resource, and sets `deny` with the reason on exit 2. The tool hook after `edit`, `write` or `patch` runs `names --hook` and adds the faults to the result. When `node` or the CLI cannot run, or exits with a code other than 0 or 2, the plugin allows the edit, as Claude Code and Codex do on a hook error. OpenCode has no plugin logger, so a name check that did not run adds a warning line to the tool result. The edit guard stays silent ([research R6](research.md#1-decisions)). If OpenCode writes runtime files beside the plugin ([research §3](research.md#3-facts-found-in-the-code-step)), ignore them in `.gitignore`. Files: `.opencode/plugins/factory-guard.ts`, `.gitignore`, `tools/factory/test/opencode-plugin.test.ts`
- [X] T010 [P] FR-009: write `opencode.json` with the read denies and the force push denies of `.claude/settings.json`, as `tool.use` policies of OpenCode 2. A policy applies after the rules of each agent, so an agent rule cannot lift it. Files: `opencode.json`
- [X] T011 [P] FR-010: add `opencode.json`, `opencode.jsonc`, `.mcp.json`, `.opencode/**`, `.codex/**` and `.gemini/**` to the high class, and `.agents/**` to the medium class. Run `mise run factory:codeowners`. Files: `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `tools/factory/test/risk.test.ts`
- [X] T012 FR-011: record ENG-31 and U39 ([plan §2](plan.md#2-architecture)). Name the three harnesses and their hook files in factory §8, the hook layer of guardrails §1 and the matrix rows "Agent permissions" and "Secrets" of guardrails §3. Add the new paths to the risk class table of factory §10. Files: `docs/architecture/decision-register.md`, `docs/factory/README.md`, `docs/factory/guardrails.md`, `docs/glossary.md` (the id range U1 to U39)

## Phase 3: checks (verifier)

- [X] T013 Run each command and each live check of the [quickstart](quickstart.md#1-run-the-tests). Record a harness that is not installed as a skipped row, with the reason.
- [X] T014 Run `/speckit-factory-verify`. Record the diff size against the appetite, with a reason for each line over it. Confirm FR-012: `git diff --stat origin/main -- '*package.json' '*pnpm-lock.yaml'` shows no change.

## Order and parallel work

T001 and T002 run in parallel, then T003. T004 is done. In Phase 2, T005 comes first. T006 and T007 come after T005. T008 to T011 can run beside T005 to T007. T012 comes last.
