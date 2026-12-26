# Spec: conformance harness

> **Summary**
> - **What:** a harness in `tools/conformance` runs each conformance case through an adapter, matches the answer and writes a results file.
> - **Who:** each session that builds SL-09 or a later core slice, each adapter author, and the project lead, who reviews this spec.
> - **Decision:** the adapter protocol and the results members freeze in [conformance §4](../../docs/spec/conformance.md#4-adapters-and-results). A run never counts a broken case or a broken adapter as a pass.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [case format](../../docs/spec/conformance.md#2-conformance-case).

## 1. Journey

```mermaid
journey
  accTitle: A session proves a parser rule with the harness
  accDescr: A session adds a case and a class claim to its adapter. It runs the conformance task on a laptop and reads the results file. Then the conformance job of ci-ok runs the same task on the pull request and fails on any failed case.
  title A session proves a parser rule with the harness
  section Laptop
    Add a case to conformance/cases: 4: Agent
    Claim a class in the adapter: 4: Agent
    Run the conformance task: 5: Agent
    Read the results file: 4: Agent
  section Pull request
    The conformance job runs the same task: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test under `tools/factory/test/scenarios/`. Each test runs the real harness command on a fixture suite with a fixture adapter.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A suite of two cases, one with a `text` input and one with a `path` input, and an adapter that answers both correctly | A user runs the harness with that adapter | The command exits 0. It writes `conformance/results/<implementation>/<version>.json`, with each case passed. The Node adapter answers the handshake with the id `tavola-core` and the version of `@tavola/core`. | 3, from the plan |
| S-002 | A suite of cases and an adapter that answers with a missing tree member, a wrong diagnostic column and an extra diagnostic. The diagnostics of both hold members outside the four matched members, such as `message`. | A user runs the harness with that adapter | The command exits 1. The output and the results file name each failed case and the member that differs. A member outside the four diagnostic members, in the case or in the response, does not fail a case. | 3, from the plan |
| S-003 | A malformed case, a duplicate id, a `path` input outside `conformance/files/`, a suite with no `files/` folder, a `--classes` value that the adapter does not claim, and an adapter that exits. Also an adapter that writes a line that is not a response, a response with no tree, a line after its last response, and one that hangs and keeps running. | A user runs the harness on each | The command exits 2 and names the cause. No case counts as passed, and no results file claims a pass. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The harness MUST read each `*.json` file under the cases folder of the suite as one case, in a fixed order. |
| FR-002 | The harness MUST check each case against the member rules of [conformance §2](../../docs/spec/conformance.md#2-conformance-case). A case that breaks one stops the run with exit code 2. |
| FR-003 | The harness MUST resolve a `path` input under `conformance/files/` of the suite, and reject any path outside it. It sends the exact bytes to the adapter. |
| FR-004 | The harness MUST start the adapter command once, send one request line and read one response line for each case and class. The first exchange is a handshake that gives the implementation, its version and its claimed classes. |
| FR-005 | The harness MUST run a case for each class that the case lists and the adapter claims. `--classes` limits the classes. A class in `--classes` that the adapter does not claim stops the run with exit code 2. |
| FR-006 | The harness MUST match the tree as a subset, and the diagnostics as a full list on `rule`, `severity`, `location.startLine` and `location.startColumn`. |
| FR-007 | An adapter exit, a line that is not a valid response or has no `tree` object or `diagnostics` list, a line that answers no request, a response for another case, or no response in the time limit MUST stop the run with exit code 2. The harness then ends the adapter and each process that it started. |
| FR-008 | The harness MUST write the results file only when every case ran. The file lists each case, class and outcome, with the counts. |
| FR-009 | The implementation and version from the handshake MUST start with a lowercase letter or a digit, then hold only lowercase letters, digits, `.` and `-`. So each is safe as a path part. |
| FR-010 | The Node adapter MUST answer the handshake with the id `tavola-core` and the version of `@tavola/core`. It claims no class until `@tavola/core` can parse. |
| FR-011 | A `conformance` `mise` task MUST run the harness with the Node adapter on `conformance/`. A `conformance` job in `ci-ok` MUST run that task. |
| FR-012 | [Conformance §4](../../docs/spec/conformance.md#4-adapters-and-results) MUST give the request, response and results members. |

## 4. Non-goals

- No parse code in `@tavola/core`, and no class claim in the Node adapter.
- No `tools/spec-extract`, no cases from specification examples and no browser cases.
- No binary, Go, Python or browser adapter, and no `tavola conformance run` command.
- No results page, no committed results file and no JSON Schema for cases.
- No requirement coverage gate, corpus run or example file run.

## 5. Edge cases

- The suite has no case. The run exits 0 and writes a results file with zero cases.
- The adapter claims no class, as the Node adapter does today. The run exits 0 and runs no case.
- Two cases share an `id`. The run stops with exit code 2, because an id is unique in the suite.
- A case lists an unknown class, or a `treeMatch` other than `subset`. The run stops with exit code 2.
- The adapter writes to standard error. The harness passes it through and does not read it as a response.

## 6. Open questions

Two choices wait on the project lead. This spec follows the recommended option of each, and changes if the answer differs.

- The Node adapter claims no class, and the `conformance` job runs now (FR-010, FR-011).
- The harness checks cases in code, with no JSON Schema (FR-002).

## 7. Read next

- [Conformance §4](../../docs/spec/conformance.md#4-adapters-and-results): the protocol members and the results file.
- [Plan](plan.md#3-test-strategy): the files and the test strategy.
- [Implementation §4.2](../../docs/architecture/implementation.md#42-cases-and-the-suite): the suite and the adapters.
