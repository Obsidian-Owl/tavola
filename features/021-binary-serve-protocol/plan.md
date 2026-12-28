# Plan: binary and serve protocol

> **Summary**
> - **What:** a new `@tavola/cli` package with `version` and `serve --stdio`, an esbuild bundle, a `node --build-sea` build and a six-target CI job.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** each parse runs in a Worker built from a bundled string, so the same code runs from source, from the npm bundle and in the binary.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [tasks](tasks.md).

## 1. Approach

`packages/cli/src/` holds four small modules. `cli.ts` reads the arguments and runs a command. `serve.ts` reads standard input in chunks, cuts lines with the cap of FR-008, and answers one request at a time. `request.ts` checks a line against FR-003 and FR-004 and gives a request or an error. `parse-worker.ts` runs `parse` of `@tavola/core` on bytes, inside a Worker.

From source, `serve` starts the Worker from `parse-worker.ts`. The build first bundles the Worker into a string, then bundles `cli.ts` with that string as a constant. `node --build-sea` then makes the binary from the second bundle ([research §1](research.md#1-decisions)).

A request waits in a queue until the one before it ends. So responses keep request order (FR-005), and a slow parse never overlaps a later one. A timer for the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits) starts with each parse. At the deadline, `serve` ends the Worker with `terminate` and starts a new one (FR-007).

The binary adapter in `tools/conformance/src/binary-adapter.ts` starts one `serve` process. It turns each case into a `parse` request with `bytes`.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: A wrapper or the binary adapter talks to the cli node, which holds the serve time limit control. The cli node uses the core, and the binary node holds the cli.
  W["Go and Python wrappers, binary adapter"] -->|"JSON lines"| C["cli: serve time limit"]
  C -->|"parse in a Worker"| K["core"]
  B["binary"] -.->|"holds"| C
```

| Item | Value |
|---|---|
| CALM change | The `cli` node gains the decisions ENG-04 and U66, and the control `serve-time-limit` under SEC-17, with its home in [implementation §3.2](../../docs/architecture/implementation.md#32-the-binary). `cli-uses-core` already exists. |
| Decision records | U66: the `bytes` member, the error codes, the serve request line limit of pins §10, the Worker deadline for `serve` and the SL-60 split. ENG-04 stays as it is. |
| Docs | Implementation §3.2: the request, response and error rows. Open items: the O46 row records the `serve` answer and drops SL-13 from its gates. |
| Impact | New package `packages/cli/` (medium risk). Two Windows fixes: `tools/conformance/src/adapter.ts` keeps the adapter shell attached and ends it with `taskkill`, and a root `.gitattributes` keeps LF line ends. Without them, S-008 fails on the Windows runners. `.github/workflows/ci.yml`, `mise.toml`, `pnpm-workspace.yaml`, `tsconfig.json`, `knip.json` and `calm/` (high risk). |

## 3. Test strategy

Each test spawns the CLI. `TAVOLA_BIN`, when set, names the built binary. Otherwise the test runs `node packages/cli/src/cli.ts`. S-007 reads the peak memory of the child from `/proc`, so it checks memory on Linux only.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/cli-serve.test.ts` |
| S-002 | 3 | `tools/factory/test/scenarios/cli-serve.test.ts` |
| S-003 | 3 | `tools/factory/test/scenarios/cli-serve.test.ts` |
| S-004 | 3 | `tools/factory/test/scenarios/cli-serve.test.ts` |
| S-005 | 3 | `tools/factory/test/scenarios/cli-serve.test.ts` |
| S-006 | 3 | `tools/factory/test/scenarios/cli-serve-limits.test.ts` |
| S-007 | 3 | `tools/factory/test/scenarios/cli-serve-limits.test.ts` |
| S-008 | 3 | `tools/factory/test/scenarios/cli-binary.test.ts` |

The CI job `binary` runs on `ubuntu-24.04`, `ubuntu-24.04-arm`, `macos-15`, `macos-15-intel`, `windows-2025` and `windows-11-arm`. Each runs `mise run build:binary`, then S-001, S-002 and S-008 with `TAVOLA_BIN` set. `ci-ok` needs it.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| A Worker for each parse | S-006 | A timer on the main thread cannot stop a synchronous parse. A child process for each request costs about 40 ms of start-up. |
| The Worker as a bundled string | S-008, FR-010 | A Worker file beside the binary breaks FR-010. SEA assets would need two code paths, one for npm and one for the binary. |
| A chunked line reader | S-007 | `readline` holds a whole line in memory before it gives it, so a huge line fills memory. |
| The package `@tavola/cli` | S-001 | Core exports a library and has no command line. A script in `tools/` would not ship in the binary or on npm. |
| `TAVOLA_BIN` in the scenario tests | S-008, FR-011 | Tests that run only from source would not prove the built binary on each target. |
| A six-target matrix job | FR-011 | One Linux job cannot prove the macOS signature step or the Windows `.exe`. |

## 5. Names

Follow [names](../../docs/factory/names.md#2-the-lexicon). Add a glossary row before a new word.

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `@tavola/cli` | `@tavola/cli` in [implementation §3.1](../../docs/architecture/implementation.md#31-packages) | none |
| `tavola serve --stdio`, `tavola version` | Native binary | none |
| Binary adapter | Adapter ([conformance §4](../../docs/spec/conformance.md#4-adapters-and-results)) | `node-adapter.ts` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. `validate` and `fix` share the request check but give `op.unsupported`. No command router beyond two commands. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Node's `worker_threads` and esbuild, with no CLI framework. |
| Appetite: forecast of code and config | About 540 of 550: CLI and `serve` 250, build 110, CI job 100, adapter 40, config 40. Tests about 250, test data 0, review fixes about 240. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
- [Quickstart](quickstart.md): how to build and run the binary.
