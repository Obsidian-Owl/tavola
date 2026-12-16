# Plan: name fixes

> **Summary**
> - **What:** rename each faulty name and file in `tools/factory`, empty the baseline, drop the oxlint override, and rename the test task.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** pure renames with no change of behaviour. `risk.ts` becomes the TypeScript exemplar. One layer 3 test file checks the real repository.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

The work is renames only. Each rename follows the fault text of `factory:names` or oxlint, and the [rename map](#6-rename-map) below. A new layer 3 test file runs the real checks on the real `tools/factory` folder, so it fails today and passes once the faults are gone. The existing factory tests prove that no behaviour changed (FR-004, FR-005). The baseline file stays, with an empty list, so the ratchet keeps its input. The `mise` task, its `depends` entry and the CI step change together in one commit.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The renames change the factory tool source and tests. The name checks and lint read them. The renamed factory:test task runs the tests, and the CI workflow calls the task. No CALM node changes.
  S["tools/factory src and test"] --> N["factory:names --ratchet"]
  S --> L["oxlint with .oxlintrc.json"]
  S --> T["mise factory:test"]
  T --> CI["ci.yml and the ci task"]
  E["risk.ts: exemplar"] --> D["names §6 and implementer brief"]
```

| Item | Value |
|---|---|
| CALM change | None. `calm.ignoreFolders` in `tools/factory/factory.config.json` holds `tools/**`, and no package changes. |
| Decision records | [U38](../../docs/architecture/decision-register.md#owner-decisions-u): the scenario tests read the real repository, not a fixture folder. The outcome is a fact about this repository, so a fixture cannot show it ([research](research.md#1-decisions)). U38 amends U34. |
| Impact | `tools/factory/`, `.oxlintrc.json`, `mise.toml`, `.github/workflows/ci.yml`, four glossary rows (Edit guard, Fixture, Repository, Workflow run), the U38 row of the decision register, factory §5 and §13, names §6 and §7, `.claude/agents/implementer.md`, the roadmap rows of SL-50, SL-51 and SL-01 |

## 3. Test strategy

The scenario tests run the real tools in the repository root, on the real `tools/factory` folder. The existing unit and scenario tests of `tools/factory` guard FR-004 and FR-005.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/name-fixes.test.ts`: runs `cli.ts names --ratchet`, and reads the baseline |
| S-002 | 3 | `tools/factory/test/scenarios/name-fixes.test.ts`: runs `node_modules/.bin/oxlint` on `tools/factory`, and reads `.oxlintrc.json` |
| S-003 | 3 | `tools/factory/test/scenarios/name-fixes.test.ts`: reads `mise.toml` and `.github/workflows/*.yml` |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| None | | The slice adds no dependency, option, interface or helper. It removes one oxlint override. |

## 5. Names

The new public names. Each uses a current glossary term or a full English word that the code already uses.

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `factory:test` (task) | Factory, test | `factory:check`, `factory:names`: the same `area:name` form |
| `checkPullRequestBody`, file `pull-request-body.ts` | Pull request (full words, names §4) | `findPullRequest` in `review.ts` |
| File `red-first.ts`, `edit-guard.test.ts` | Red-first, edit guard (new glossary row) | The commands `red-first` and the module `guard.ts` |
| File `test/fixture.ts` | Fixture (new glossary row) | `names-fixture.ts`, `class Repo` |
| `renderCodeowners`, `checkCodeowners`, `getRiskClass` in `risk.ts` | Risk class, CODEOWNERS | `codeowners`, `codeownersProblems`, `classOf`: the old names |
| `assertRepository`, `assertRunId`, `assertSha` in `review.ts` | `assert*` (names §3) | `checkRepository`, `checkRunId`, `checkSha`: the old names |
| `class Fixture` in `test/fixture.ts`, `toRepositoryFile` in `cli.ts` | Fixture, repository | `Repo`, `repoPath`: the old names |

## 6. Rename map

| Fault | New name |
|---|---|
| `pr`, `prs`, `PrOptions` | `pullRequest`, `pullRequests`, `PullRequestOptions` |
| `item` in `calm.ts` and `review.ts` | The thing it holds: `child`, `glob`, `entry` or `decision` |
| `register`, `workspace` in `calm.test.ts` | `REGISTER`, `WORKSPACE` (names §5.1) |
| `F` in test files | `FEATURE_DIR` |
| One-letter callback parameters | The singular of the list: `(feature) =>`, `(line) =>`, `(problem) =>` |
| `_` placeholder parameters | A `for` loop with `index`, or the named parameter. The one in the SL-50 hook test changes in the red commit (Article 3). |
| `helpers.ts`, `prbody.ts`, `redfirst.ts`, `editguard.test.ts` | The file names of §5 |
| `checkRepository`, `checkRunId`, `checkSha`, which throw | `assertRepository`, `assertRunId`, `assertSha` |
| `Repo`, a local `repo`, `repoPath`, `pkg` (R3-DOC-01) | `Fixture`, `fixture`, `toRepositoryFile`, `packageJson`. The SL-50 scenario tests keep `repo`, so `namesRepo` and `REPO_ROOT` keep their names. |

## 7. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. The slice only renames, and removes an override. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. No new type or helper. |
| Appetite: estimate of changed lines | Warning: 685 changed lines measured against 400 (427 insertions, 258 deletions) before round 3, with the 127-line scenario test file and the review fixes. The code step alone was about 530. The first estimate was about 330. Reason: longer callback names push about 100 lines past the width, so Biome wraps them. Simplest cut considered: move the exemplar to its own slice. It saves about 20 lines, so the plan keeps it. The R3-DOC-01 renames then raised it to 1,111 (647 insertions, 464 deletions), over twice the appetite. The project lead accepted that on 15 December 2026 (U36). |

## 8. Risks

| Risk | Response |
|---|---|
| A rename hits a string, such as the `pr-body` command or an output message | Rename symbols only. The existing CLI tests compare the output text. |
| `knip` or the type check finds a stale import after a file rename | Run `mise run types` and `mise run knip` after each file rename. |
| The names check flags the `pr` key of the review bundle | Rename the key to `pullRequest`, and record the exception in FR-004. Only `review.ts` reads it, and the review workflow reads only `run` and `model`. |

## 9. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- Tasks: `/speckit-tasks` writes `tasks.md`.
