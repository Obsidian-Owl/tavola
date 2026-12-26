# Plan: conformance harness

> **Summary**
> - **What:** add `tools/conformance`: a harness command, a Node adapter, a `conformance` `mise` task and a `conformance` job in `ci-ok`.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** one harness process drives one adapter process over JSON lines. A setup commit before the red commit holds the package config, the task and the CI job ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

`tools/conformance` is a private workspace package, like `tools/factory`. Node runs its TypeScript files directly, so it has no build. The command is `node tools/conformance/src/cli.ts run --adapter "<command>"`. It takes `--suite` (default `conformance`), `--classes` and `--timeout` (default 10 seconds).

The harness reads and checks every case first. It then starts the adapter, sends the handshake and sends one case request at a time. [Conformance §4](../../docs/spec/conformance.md#4-adapters-and-results) gives the members. After the last response, it writes the results file and exits 0 or 1. Any stop exits 2 and kills the adapter.

The Node adapter reads the version of `@tavola/core` from its manifest, answers the handshake and claims no class. It needs no import of `@tavola/core` yet. SL-09 adds the import with the first class claim.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The harness reads the cases and the files of the conformance suite. It drives an adapter over JSON lines and writes the results file. The Node adapter reads the core manifest. A mise task runs the harness with the Node adapter, and a CI job that ci-ok needs calls the task.
  S["conformance node: cases, files"] --> H["tools/conformance harness"]
  H <-->|"JSON lines"| A["Node adapter"]
  A -.->|"reads the manifest"| C["core node"]
  H --> R["conformance/results"]
  T["mise task conformance"] --> H
  J["ci.yml conformance job"] --> T
  J --> O["ci-ok"]
```

| Item | Value |
|---|---|
| CALM change | None. `calm.ignoreFolders` holds `tools/**`. The `conformance` node already names `conformance/**`. |
| Decision records | [U43](../../docs/architecture/decision-register.md#owner-decisions-u): the Node adapter claims no class while the `conformance` job runs, and the harness checks cases in code. U40 sets the setup commit before red. |
| Impact | `tools/conformance/`, `conformance/cases/.gitkeep`, root `tsconfig.json`, `pnpm-workspace.yaml`, `knip.json`, `.gitignore`, `mise.toml`, `.github/workflows/ci.yml`, `tools/factory/test/scenarios/`, conformance §4, the glossary rows Node adapter and Results file, U43 |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/conformance-harness.test.ts`: a fixture suite in a temporary folder, the fixture adapter with the `pass` behaviour, then the Node adapter in a handshake |
| S-002 | 3 | Same file: the fixture adapter with the `differ` behaviour |
| S-003 | 3 | Same file: bad cases and suites, and the fixture adapter with the `exit`, `noise`, `bare`, `trailing`, `late`, `hang` and `linger` behaviours, with a short `--timeout` |

`tools/factory/test/scenarios/conformance-fixture.ts` is the fixture adapter. Its behaviour comes from its first argument. Each test runs the real command with `spawnSync`.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Package `tools/conformance` | S-001 | A folder in `tools/factory`: the roadmap row and pins §7 name `tools/conformance` |
| Option `--suite` | S-001 to S-003 | A fixed `conformance/`: the tests then write into the real suite |
| Option `--timeout` | S-003 | A fixed limit: the hang test then takes 10 seconds |
| Option `--classes` | FR-005, S-003 | Run each claimed class: the roadmap run form names `--classes`, and a release run tests one claim |
| `mise` task and CI job `conformance` | FR-011 | None: roadmap §2 says each merge runs the suite |
| `conformance/cases/.gitkeep` | FR-011 | Treat a missing folder as empty: then a typo in `--suite` passes |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `conformance` (task, job, folder) | Conformance suite, conformance harness | `factory:test`; job names of engineering §7 |
| `loadCases` | Conformance case | The `load*` verb: read, then parse |
| `startAdapter`, `sendRequest` | Adapter, request | No match in `tools/` |
| `matchCase` | Conformance case | `match` is a specific verb of one meaning, as names §3 allows |
| `writeResults` | Results file (new row) | `write*` verb |
| `node-adapter.ts`, `conformance-harness.test.ts`, `conformance-fixture.ts` | Adapter, conformance harness, fixture | `names-fixture.ts` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No adapter error member, no parallel runs, no schema, no results page. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Node's `child_process` and `readline`, and one type for each protocol member. |
| Appetite: changed lines | Warning: 953 of 450, over twice the appetite. The project lead accepted 911 after review round 2, as [U43](../../docs/architecture/decision-register.md#owner-decisions-u) records (U36). Round 3 added 42 lines: the files link check and two S-003 rows. They are review fixes with their tests, like those the acceptance covered, so the slice keeps them. Harness 520 (with the Node adapter), tests and fixture 370, config and CI 63. Fourteen stop causes, with a test for each. The simplest cut considered: drop the `path` input and its bytes check, about 40 lines, but it leaves a member of conformance §2 untested. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
