# Plan: agent output

> **Summary**
> - **What:** a throw-away harness on an experiment branch has two agents write Tavola files, checks them and writes `report.md` for EXP-01.
> - **Who:** the session that runs the experiment, and the project lead who reviews this plan.
> - **Decision:** build a prototype checker and Skill in this container. Run the agents on the project lead's Mac through Remote Control, with their signed-in CLIs.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [data model](data-model.md#1-entities), [quickstart](quickstart.md#1-check-the-harness).

## 1. Approach

The harness lives in `bench/agent-output/` on the branch `test/exp-01-agent-output`, which never merges. It has four parts:

1. **Checker.** `checkFile(bytes)` reuses the micromark prototype of the [EXP-06 branch](../002-parse-speed/plan.md#1-approach). It returns diagnostics in the [diagnostic shape](../../docs/spec/diagnostic.md#fields), with rule ids from [rules](../../docs/spec/rules.md#rule-ids). Ajv validates the front matter, `chart` and `dataset` against `docs/spec/schemas/`. `applyFixes` applies the `machineApplicable` fixes.
2. **Skill.** `skill/tavola/` holds `SKILL.md`, the vocabulary card, the `chart`, `dataset`, `front-matter` and `deck` references, two examples and the bundled checker script.
3. **Task set and runner.** `tasks/` holds 40 task files. `run.ts` runs each task 5 times for each agent, then the repair loop, and appends one result line to `results.jsonl`.
4. **Report.** `report.ts` reads `results.jsonl` and prints each rate, interval and count. The session writes `report.md` from that output.

This container builds and self-checks the checker and the Skill. The runs need the signed-in CLIs, so they run on the project lead's Mac through Remote Control.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts of the agent output harness
  accDescr: The runner gives each task to an agent in an empty folder with the Skill. The checker reads each draft and feeds diagnostics back for repair. The runner writes results, and the report reads them.
  T["Task set"] --> R["Runner on the Mac"]
  K["Prototype Skill"] --> R
  R --> A["Claude Code or Codex"]
  A --> D["Draft file"]
  D --> C["Prototype checker"]
  C -->|"diagnostics, up to 3 rounds"| A
  C --> J["results.jsonl"]
  J --> P["report.md"]
```

| Item | Value |
|---|---|
| CALM change | None. The harness is not a product node, and it never merges. |
| Decision records | None now. SL-08 decides on a missed target. |
| Impact | No CALM node. Merged paths: `features/010-agent-output/`, `docs/architecture/traceability.md`, `docs/architecture/delivery-roadmap.md`. |

## 3. Test strategy

The Experiment lane proves each scenario with a section of the report ([factory §2](../../docs/factory/README.md#2-lanes)). The harness has no unit tests, because the branch never merges. A self-check guards the checker before any run: each syntax trap fixture gives its rule, and each Skill example gives no error.

| Scenario | Proof | Source on the branch |
|---|---|---|
| S-001 | `report.md`: before repair | `bench/agent-output/run.ts`, `check.ts` |
| S-002 | `report.md`: after repair | `bench/agent-output/run.ts` (`repairFile`) |
| S-003 | `report.md`: markers | `bench/agent-output/markers.ts`, the deck tasks |
| S-004 | `report.md`: fixes | `bench/agent-output/fixes.ts`, `seed-faults.ts` |
| S-005 | `report.md`: syntax traps | `bench/agent-output/traps.ts` |

## 4. Complexity ledger

All rows sit on the experiment branch. None reaches `main`.

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `micromark` 4.0.3, `micromark-extension-gfm` 3.0.0 and `yaml` 2.9.1, from the EXP-06 branch | S-001, S-005: the parser of FR-001 | None. EXP-06 timed this stack. |
| `ajv` 8.20.0, as in [pins §6](../../docs/architecture/pins.md#6-libraries) | S-001: the schemas of FR-001 | Hand-written checks: they drift from the schemas |
| esbuild 0.28.2 | S-002: one bundled `tavola-check.mjs` in the Skill, as validator §7 plans | Ship the source tree: the Skill needs one file |
| Two agent CLIs: Claude Code and Codex, as installed on the Mac | S-001 to S-005: the agents under test (FR-004) | Raw model APIs: the project lead chose subscriptions |

## 5. Names

The harness code never merges, so these names are not public. They still follow [names §3](../../docs/factory/names.md#3-the-verb-lexicon).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `checkFile` | Validator | The check of [validator §1](../../docs/architecture/validator.md#1-stages). No code yet. |
| `applyFixes` | Fix level | None |
| `runTask`, `repairFile` | Repair loop | None |
| `findTrap` | Syntax trap | None |
| `checkMarkers` | View marker | None |
| `seedFault` | None: a seeded fault is not a glossary term | None |
| `renderReport` | None | `renderReport` on the EXP-06 branch, which this branch does not import |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One folder, no package, and options only for the agent, the task filter and the output path. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The runner calls each CLI directly. One result model ([data model](data-model.md#1-entities)). |
| Safety: the agents run on the project lead's Mac | Pass. Each run works in a new temporary folder. Claude Code runs without shell or web tools. Codex runs in its `workspace-write` sandbox on that folder. |
| Appetite: changed code lines merged to `main` | Pass. None. The report and the records are docs. |

## 7. Read next

- `tasks.md` comes next: `/speckit-tasks`.
