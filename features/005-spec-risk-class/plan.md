# Plan: spec risk class

> **Summary**
> - **What:** add two high globs to the factory config, write CODEOWNERS from it, move both files to the High row of factory §10, and close the rename and symbolic link gaps in `git.ts` and `features.ts`.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** two high globs set the class. Two small code changes close the rename and symbolic link gaps (FR-005, FR-006). No change to `risk.ts`.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

`risk.ts` already sets the class from the globs of `factory.config.json`. Two globs, `features/*/spec.md` and `features/*/test-map.json`, close the gap. `*` matches one path segment in both Node's matcher and CODEOWNERS, so deeper files stay low (spec §5). `mise run factory:codeowners` then writes the two lines into CODEOWNERS.

## 2. Architecture

| Item | Value |
|---|---|
| CALM change | None. `tools/**` is in the ignore list of the CALM check. |
| Decision records | New owner decision U41: a feature's spec and test map are high risk. ENG-21 stays as it is, because paths still set the class. |
| Impact | `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `tools/factory/src/git.ts`, `tools/factory/src/features.ts`, `tools/factory/test/trace.test.ts`, `docs/factory/README.md` §10 and §13, `docs/architecture/decision-register.md`, `docs/glossary.md` (the U range row), `docs/architecture/delivery-roadmap.md` |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/spec-risk-class.test.ts`: builds a fixture repository with the real factory config, commits one changed or renamed file on a branch, and runs `factory risk` |
| S-002 | 3 | `tools/factory/test/scenarios/spec-risk-class.test.ts`: reads the real CODEOWNERS for both lines, and runs `checkCodeowners` on the real repository |
| FR-006 | 1 | `tools/factory/test/trace.test.ts`: a linked `spec.md`, `test-map.json`, feature folder or features folder gives a trace problem |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Two high globs | S-001 | One `features/**` glob: it would also raise briefs, plans and reports, which decide no proof |
| Two CODEOWNERS lines, generated | S-002 | None: `factory check` fails when CODEOWNERS and the config differ |
| `--no-renames` in `changedFiles` | S-001, FR-005 | None: git lists only the new path of a rename |
| A link check in `loadFeature` | FR-006 | Ban links in the whole repository: wider than the slice |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `spec-risk-class.test.ts` | spec, risk class | `core-build.test.ts`: one file for the scenarios of a slice |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One git flag and one link check, each for a rule of the spec. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The config stays the one home of the paths. |
| Appetite: estimate of changed lines | About 130 of 150. The scenario test about 50, the trace test about 30, the code about 15, the config and CODEOWNERS 4. Docs do not count. |

## 7. Read next

- [Tasks](tasks.md): the ordered tasks and the test map.
