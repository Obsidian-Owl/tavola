# Plan: name checks

> **Summary**
> - **What:** a new `names` command in `tools/factory` checks names with `oxc-parser` (U37), and reads its rules from the docs.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** one command with four modes, a committed ratchet baseline, and one new dev dependency, `oxc-parser` (U37). Layer 3 tests run the command on fixture folders.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [data model](data-model.md#1-entities), [command contract](contracts/names-command.md#1-usage), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

The factory CLI gets one command, `names`. It reads the rules from their homes: the verbs of names §3, the generic names of names §4, the short forms of glossary §5 and the new synonym table. It parses each TypeScript file with `oxc-parser`, with no type checker, so the hook stays fast. A glob table in `factory.config.json` sets the case of each path and schema (U30). A committed baseline lists each old fault. `--ratchet` fails when a rule has more faults than the baseline, and names the new ones. Oxlint adds three rules. Until SL-51, an override turns off `id-length` and `id-denylist` for the current faults of `tools/factory`.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The names command reads the glossary, the names doc, the factory config and the baseline. CI, the PostToolUse hook and the analyze command call it. No CALM node changes, because the CALM model ignores tools.
  G["docs/glossary.md"] --> N["factory names command"]
  D["docs/factory/names.md"] --> N
  C["factory.config.json"] --> N
  B["names-baseline.json"] --> N
  N --> CI["ci-ok: factory gates"]
  N --> H["PostToolUse hook"]
  N --> A["/speckit-analyze"]
```

| Item | Value |
|---|---|
| CALM change | None. The model sets `ignoreFolders: ["tools/**"]`, and no package changes. |
| Decision records | U33: the synonym table is in the glossary. U34: layer 3 tests prove the scenarios of a factory tool. U35: the commit scope `features`. U37: `oxc-parser` parses TypeScript for `factory:names`. |
| Impact | `tools/factory/`, `.oxlintrc.json`, `mise.toml`, `.github/workflows/ci.yml`, `.claude/settings.json`, the analyze preset, glossary, names §7, decision register |

## 3. Test strategy

Each test runs `node tools/factory/src/cli.ts names` as a process on a fixture folder that the `Repo` helper writes. The tests are layer 3 ([answer 2](spec.md#6-answers)). The config gets the test glob and a layer 3 command. SL-02 adds the conformance runner to that command later.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-006 | 3 | `tools/factory/test/scenarios/names-rules.test.ts` |
| S-007 | 3 | `tools/factory/test/scenarios/names-commits.test.ts` |
| S-008 | 3 | `tools/factory/test/scenarios/names-find.test.ts` |
| S-009, S-010 | 3 | `tools/factory/test/scenarios/names-ratchet.test.ts` |
| S-011 | 3 | `tools/factory/test/scenarios/names-lint.test.ts` |
| S-012 | 3 | `tools/factory/test/scenarios/names-hook.test.ts` |
| S-013 | 3 | `tools/factory/test/scenarios/names-plan.test.ts` |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `oxc-parser` in `tools/factory` devDependencies (U37) | S-002, S-003, S-008 | A regular expression scan. It cannot tell a type from a value. TypeScript 7 has no compiler API in JavaScript. Knip already brings `oxc-parser` into the lockfile. |
| Command `names` with `--commits`, `--plan`, `--ratchet`, `--write`, `--hook` | S-007, S-013, S-009, S-010, S-012 | Five commands. One command shares the lexicon load and the output format. |
| Config block `names` | S-005, S-006 | Fixed paths in code. U30 puts the glob table in the config. |
| File `tools/factory/names-baseline.json` | S-009, S-010 | A count from `main` at run time. That needs a second checkout in each run, and FR-008 wants the change in the diff. |
| Oxlint override: `id-length` and `id-denylist` off for `tools/factory/**` | S-011 | Fix 63 one-letter names now. SL-51 owns that work. |
| Preset command `speckit.analyze.md` | S-013 | An edit to the installed skill. `speckit:drift` rejects it. |

## 5. Names

Follow [names](../../docs/factory/names.md#2-the-lexicon). The glossary rows come first in the tasks.

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `names` (command), `factory:names` (task) | Name check (new row) | `check`, `trace`, `red-first`, `risk`: no clash |
| `checkNames`, `checkCommits`, `checkPlanNames`, `checkRatchet` | Name check, ratchet | `checkCalm`, `checkRedFirst`: the same `check*` form |
| `loadLexicon`, `Lexicon` | Lexicon | `loadConfig`, `loadFeatures`: the same `load*` form |
| `findSymbols` | Factory graph (symbol) | None |
| `splitWords` | Lexicon (word) | None |
| `NameProblem` | Name check; `problems` in `tools/factory` (names §3) | `problems` arrays in `trace.ts` and `redfirst.ts` |
| `RatchetBaseline`, `names-baseline.json` | Ratchet baseline (new row) | None |
| `synonyms` | Synonym (new glossary table, U33) | None |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. Go and Python checks wait for SL-14 and SL-15. The modes map to scenarios. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The parser is used directly. One `NameProblem` type serves each mode. |
| Appetite: estimate of changed lines | Counted as factory §2 says (code, config and tests): about 1,800 lines against 1,200. The first estimate, about 1,050 lines outside this folder, mixed in docs. The pull request gives the reason for the size. The project lead accepted this size on 14 December 2026. The owner answer of 14 December 2026 makes the appetite a guide, not a gate. PR #13 records it as U36. The plan keeps each part that a scenario needs. |

## 7. Risks

| Risk | Response |
|---|---|
| A rule in names §3 to §5 changes | The check reads the rule from its doc home, so the docs edit changes the check |
| The rules parse Markdown tables, and an edit to a table breaks the parse | A unit test loads the real glossary and names docs. A parse failure stops the command with the file and line. |

## 8. Read next

- [Research](research.md#1-decisions), [data model](data-model.md#1-entities), [contract](contracts/names-command.md#1-usage), [quickstart](quickstart.md#1-run-the-checks).
- Tasks: `/speckit-tasks` writes `tasks.md`.
