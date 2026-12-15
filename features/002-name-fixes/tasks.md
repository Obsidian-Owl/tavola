# Tasks: name fixes

> **Summary**
> - **What:** the ordered tasks: red tests, then code, then checks.
> - **Who:** the test author, the implementer and the verifier.
> - **Decision:** each scenario has a red test before any code.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [rename map](plan.md#6-rename-map).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase. Each rename follows the [rename map](plan.md#6-rename-map) and changes no string, output or behaviour (FR-004). After each Phase 2 task, run `mise run factory:test`, `mise run types` and `mise run knip`.

## Phase 1: red tests (test author)

- [X] T001 [S-001, S-002, S-003] Write three tests, `002/S-001 …` to `002/S-003 …`, one for each row of spec §2. They run in the repository root, with `REPO_ROOT` from `names-fixture.ts`. S-001 runs `cli.ts names --ratchet`, and reads the baseline. S-002 runs `node_modules/.bin/oxlint` on `tools/factory`, and reads the overrides of `.oxlintrc.json`. S-003 reads `mise.toml` and `.github/workflows/*.yml`. Files: `tools/factory/test/scenarios/name-fixes.test.ts`
- [X] T002 [S-002] Replace the `_` parameter in the SL-50 hook test with a named one. Only a red commit may change that scenario test. Files: `tools/factory/test/scenarios/names-hook.test.ts`
- [X] T003 Write `test-map.json`: one layer 3 entry for each scenario. Set the spec status to `current`. Run `node --test tools/factory/test/scenarios/name-fixes.test.ts`, and confirm that each test fails for its stated reason: faults remain, the override exists, and `test:factory` exists. Commit with the trailer `Factory-Step: red`. Files: `features/002-name-fixes/spec.md`, `features/002-name-fixes/test-map.json`

## Phase 2: code (implementer)

- [X] T004 [S-001] Rename `helpers.ts` to `fixture.ts`, and each import of it. Files: `docs/glossary.md`, `tools/factory/test/helpers.ts`, `tools/factory/test/fixture.ts`, `tools/factory/test/*.test.ts`, `tools/factory/test/scenarios/names-fixture.ts`
- [X] T005 [S-001] Rename `prbody.ts` to `pull-request-body.ts` and `checkPrBody` to `checkPullRequestBody`. Rename `redfirst.ts` to `red-first.ts`, `redfirst.test.ts` to `red-first.test.ts` and `editguard.test.ts` to `edit-guard.test.ts` (FR-003). Files: `docs/glossary.md`, `tools/factory/src/prbody.ts`, `tools/factory/src/pull-request-body.ts`, `tools/factory/src/redfirst.ts`, `tools/factory/src/red-first.ts`, `tools/factory/src/cli.ts`, `tools/factory/test/redfirst.test.ts`, `tools/factory/test/red-first.test.ts`, `tools/factory/test/editguard.test.ts`, `tools/factory/test/edit-guard.test.ts`
- [X] T006 [S-001] Rename the other baseline faults: `pr`, `prs`, `PrOptions`, `item`, `register` and `workspace`. Then run `names --write`, so the baseline holds an empty list. Files: `tools/factory/src/calm.ts`, `tools/factory/src/review.ts`, `tools/factory/test/calm.test.ts`, `tools/factory/test/review.test.ts`, `tools/factory/names-baseline.json`
- [X] T007 [S-002] Remove the `tools/factory` override from `.oxlintrc.json`. Rename each one-letter and denied name that `mise run lint` reports (FR-002). Files: `.oxlintrc.json`, `tools/factory/src/*.ts`, `tools/factory/test/*.test.ts`, `tools/factory/test/fixture.ts`
- [X] T008 [S-001] Make `risk.ts` the exemplar: `renderCodeowners`, `checkCodeowners`, `getRiskClass` ([plan §5](plan.md#5-names)). Name `risk.ts` in names §6, and point the implementer brief to it (FR-007). Files: `tools/factory/src/risk.ts`, `tools/factory/src/cli.ts`, `tools/factory/test/risk.test.ts`, `docs/factory/names.md`, `.claude/agents/implementer.md`
- [X] T009 [S-003] Rename the task `test:factory` to `factory:test`, in its `depends` entry and in the CI step, in one commit (FR-006). Files: `mise.toml`, `.github/workflows/ci.yml`
- [X] T010 [S-002] Drop each "until SL-51" note from names §7 (FR-008). Files: `docs/factory/names.md`

## Phase 3: checks (verifier)

- [X] T011 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 400.
- [X] T012 Set SL-50 and SL-51 to Done, and SL-01 to Ready, in the roadmap (FR-008). Files: `docs/architecture/delivery-roadmap.md`
- [X] T013 Record U38, which amends U34, and link it from factory §5 and §13 and the plan (R2-ARC-01). Files: `docs/architecture/decision-register.md`, `docs/factory/README.md`, `features/002-name-fixes/plan.md`, `features/002-name-fixes/research.md`
- [ ] T014 Rename `Repo` to `Fixture`, a local `repo` to `fixture`, `repoPath` to `toRepositoryFile` and `pkg` to `packageJson` (FR-009, R3-DOC-01). Leave the SL-50 scenario tests as they are. Files: `tools/factory/src/calm.ts`, `tools/factory/src/cli.ts`, `tools/factory/test/fixture.ts`, `tools/factory/test/*.test.ts`, `tools/factory/test/scenarios/names-fixture.ts`
