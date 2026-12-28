# Research: the validator and `tavola check`

> **Summary**
> - **What:** the checked facts behind the design of SL-27.
> - **Who:** the implementer and the reviewers.
> - **Decision:** new cases list only the `validator` class, the CLI reuses the `serve` Worker, and the build writes the rule registry as code.

**Status:** current. **Read next:** [plan](plan.md#1-approach).

## 1. Decisions

| Question | Decision | Evidence |
|---|---|---|
| Can one case list both `parser` and `validator`? | Not for a rule outside `parse`. The harness matches the full diagnostic list for each class, and `parse` gives only Parse stage rules. | `tools/conformance/src/match.ts`, `findDiagnosticDifferences` |
| Which requirement id does a validator case cite? | An `R-VAL` id. The coverage run fails on a case whose id has no table row in `docs/spec/`. | `tools/conformance/src/coverage.ts`, `findCoverageProblems` |
| Where does a validator case live? | `conformance/cases/val/`. The case area is the first part of the id. | [Conformance §2](../../docs/spec/conformance.md#2-conformance-case) |
| Does `parse` give code point columns? | Yes. `report.ts` uses `ByteMap.lineAndCodePointColumn`. | `packages/core/src/parse/report.ts` |
| Does the YAML parser give spans for a JSON Pointer? | Yes. Each `YamlScalar`, mapping and sequence has `byteStart` and `byteEnd`. | `packages/core/src/yaml/types.ts` |
| Can `check` stop a slow file? | Only off the main thread. micromark takes 21 s on 16,000 `*` pairs (O46), and a timer cannot stop a synchronous parse. | [SL-13 research](../021-binary-serve-protocol/research.md#1-decisions) |
| Does the build already read `docs/spec/`? | Yes. `build-schemas.ts` writes the schema checks and the tree types into `generated/`. | `packages/schemas/scripts/build-schemas.ts` |
| Rows in the registry | 109 rule ids before SL-62. The approved brief says 127, which also counted the alias rows. SL-27 builds 34 of them (FR-006), with the 2 layout rules of SL-62. | `docs/spec/rules.md` |

## 2. Read next

- [Plan](plan.md): the design and the test strategy.
