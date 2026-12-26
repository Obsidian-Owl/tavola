# Plan: spec risk class

> **Summary**
> - **What:** add two high globs to the factory config, write CODEOWNERS from it, and move both files to the High row of factory §10.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** no code changes in `risk.ts`. The config holds the paths, so the slice changes data and docs only.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

`risk.ts` already sets the class from the globs of `factory.config.json`. Two globs, `features/*/spec.md` and `features/*/test-map.json`, close the gap. `*` matches one path segment in both Node's matcher and CODEOWNERS, so deeper files stay low (spec §5). `mise run factory:codeowners` then writes the two lines into CODEOWNERS.

## 2. Architecture

| Item | Value |
|---|---|
| CALM change | None. `tools/**` is in the ignore list of the CALM check. |
| Decision records | New owner decision U41: a feature's spec and test map are high risk. ENG-21 stays as it is, because paths still set the class. |
| Impact | `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `docs/factory/README.md` §10 and §13, `docs/architecture/decision-register.md`, `docs/glossary.md` (the U range row), `docs/architecture/delivery-roadmap.md` |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/spec-risk-class.test.ts`: builds a fixture repository with the real factory config, commits one changed file on a branch, and runs `factory risk` |
| S-002 | 3 | `tools/factory/test/scenarios/spec-risk-class.test.ts`: reads the real CODEOWNERS for both lines, and runs `checkCodeowners` on the real repository |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Two high globs | S-001 | One `features/**` glob: it would also raise briefs, plans and reports, which decide no proof |
| Two CODEOWNERS lines, generated | S-002 | None: `factory check` fails when CODEOWNERS and the config differ |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `spec-risk-class.test.ts` | spec, risk class | `core-build.test.ts`: one file for the scenarios of a slice |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No new code path. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The config stays the one home of the paths. |
| Appetite: estimate of changed lines | About 90 of 150. The test about 70, the config and CODEOWNERS 4. Docs do not count. |

## 7. Read next

- [Tasks](tasks.md): the ordered tasks and the test map.
