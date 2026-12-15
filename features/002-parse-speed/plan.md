# Plan: parse speed

> **Summary**
> - **What:** a throw-away speed harness on an experiment branch times a prototype core and writes `report.md` for EXP-06.
> - **Who:** the session that runs the experiment, and the project lead who reviews this plan.
> - **Decision:** time the planned stack as it is: micromark with GFM in Node.js, in headless Chromium and in a Node.js SEA. Run it in a GitHub Actions job on the branch.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [data model](data-model.md#1-entities), [quickstart](quickstart.md#1-run-on-a-ci-runner).

## 1. Approach

The harness lives in `bench/parse-speed/` on the branch `test/exp-06-parse-speed`, which never merges. The project lead approved the branch. A seeded generator writes the test files of FR-003. One prototype `parse(bytes)` splits the front matter, parses the body with micromark and GFM, and parses each rich block body as YAML. Three measures time it in Node.js, in headless Chromium and through a Node.js SEA (FR-004 to FR-006). A sweep grows the body in Chromium with a 4 times CPU throttle until a parse takes 2 s (FR-007). A GitHub Actions job runs it all on a `ubuntu-24.04` runner and uploads `results.json`. The session writes `report.md` from it, and merges only the report and the record changes of FR-010.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts of the speed harness
  accDescr: The generator writes test files. The prototype parse runs in three hosts: Node.js, headless Chromium and a Node.js SEA. Each host returns samples, and the report reads them.
  G["Generator"] --> F["Test files"]
  F --> N["Node.js"]
  F --> C["Headless Chromium"]
  F --> S["Node.js SEA"]
  P["Prototype parse"] --> N
  P --> C
  P --> S
  N --> R["results.json, then report.md"]
  C --> R
  S --> R
```

| Item | Value |
|---|---|
| CALM change | None. The harness is not a product node, and it never merges. |
| Decision records | None now. The results change pins §9 and §10 and close O16 (FR-010). |
| Impact | No CALM node. Merged paths: `features/002-parse-speed/`, `docs/architecture/pins.md`, `docs/architecture/open-items.md`. |

## 3. Test strategy

The Experiment lane proves each scenario with a section of the report ([factory §2](../../docs/factory/README.md#2-lanes)). The harness has no unit tests, because it is thrown away.

| Scenario | Proof | Source on the branch |
|---|---|---|
| S-001 | `report.md`: budgets | `bench/parse-speed/measure-node.ts`, `measure-browser.ts`, `measure-binary.ts` |
| S-002 | `report.md`: body byte limit | `bench/parse-speed/measure-browser.ts` |
| S-003 | `report.md`: calibration | `bench/parse-speed/run.ts`, run on the CI runner and on the laptop |

## 4. Complexity ledger

All rows sit on the experiment branch. None reaches `main`.

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `micromark` 4.0.3 and `micromark-extension-gfm` 3.0.0 | S-001, S-002: the parser under test ([pins §6](../../docs/architecture/pins.md#6-libraries)) | None. They are the subject of EXP-06. |
| `yaml` 2.9.1, as a stand-in for the Tavola YAML parser | S-001: C08 counts a YAML parse in each rich block | No YAML parse. It would hide a real cost. |
| esbuild 0.28.2 ([pins §7.1](../../docs/architecture/pins.md#71-pinned-tools)) | S-001, S-002: one bundle for Chromium and its Worker, and one for the SEA (FR-004, FR-006) | Import maps over `node_modules`: the CommonJS parts of the tree break, and the SEA needs one file anyway. |
| Playwright 1.66.0 | S-001, S-002: headless Chromium and its CPU throttle | A browser without a throttle. It cannot stand in for the slowest device. |
| A GitHub Actions workflow on the branch | S-001, S-003: timings from a CI runner | This container. It is not the runner that pins §9 calibrates. |

## 5. Names

The harness code never merges, so these names are not public. They still follow [names §3](../../docs/factory/names.md#3-the-verb-lexicon).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `parse(bytes)` | Tavola tree | The interface of [implementation §2](../../docs/architecture/implementation.md#2-one-core). No code yet. |
| `buildTestFile`, `writeTestFiles` | None: a test file is not a glossary term | None |
| `measureParse`, `measureEdit`, `measureRequest` | None: `measure*` times a call, and returns its samples | None |
| `findBodyByteLimit` | Body byte limit ([pins §10](../../docs/architecture/pins.md#10-resource-limits)) | None |
| `getCalibrationFactor` | Calibration factor | None |
| `renderReport` | None | None |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One folder, no package, no options beyond the seed and the output path. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Each measure calls micromark, Playwright or the SEA directly. One sample model ([data model](data-model.md#1-entities)). |
| Appetite: estimate of changed lines merged to `main` | About 510 of 550. Now 352: the brief, the spec, the plan files and the Experiment lane. Then the report, about 130, and the records, about 25. The project lead raised the appetite from 400. |

## 7. Read next

- `tasks.md` comes next: `/speckit-tasks`.
