# Brief: binary and serve protocol

> **Summary**
> - **What:** no `tavola` binary exists, so the Go and Python wrappers have nothing to call.
> - **Who:** the sessions that build SL-14, SL-15, SL-19 and SL-27, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 550 lines of code and config. X-ENG-1 and X-ENG-3 move to a new Experiment slice, SL-60.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [implementation §3.2](../../docs/architecture/implementation.md#32-the-binary), [open item O46](../../docs/architecture/open-items.md).

## 1. Problem

`packages/cli/` does not exist. No command builds the native binary, and nothing answers the wrapper protocol of [implementation §3.2](../../docs/architecture/implementation.md#32-the-binary). SL-14, SL-15, SL-19 and SL-27 all wait on it ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)). `serve` parses untrusted files, and micromark takes superlinear time on some short inputs (O46). So a wrapper can hang on one hostile file.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-13 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about eight scenarios. The CALM model gains the `serve` time limit as a control on `cli`. The plan records owner decision U66. |
| Appetite | 550 changed lines of code and config: the CLI and `serve` about 250, the build about 120, the CI job about 100, and the binary adapter and config about 80 |
| Forecast | 550 code and config, 250 tests, 60 test data and 260 review fixes: 1,120 in total. The closest slice is SL-02 ([size log](../../docs/architecture/size-log.md#1-rows)), a JSON line protocol with an adapter, with tests at 0.45 of code. |
| Risk class | high: `.github/`, `mise.toml` and `calm/` |

The slice has three parts:

- **CLI and protocol.** `@tavola/cli` with `tavola version`, `version --json` and `serve --stdio`, as implementation §3.2 gives them. `serve` answers `parse` with the tree and diagnostics of `@tavola/core`. A line that is not a valid request gives an error response, and the process stays alive. A request MAY carry `bytes` (base64) in place of `text`, so a file that is not valid UTF-8 reaches the core unchanged (O33).
- **Time and size limits (O46).** Each parse runs in a Worker thread. At the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits), `serve` ends the Worker, answers the [timeout error](../../docs/architecture/implementation.md#32-the-binary) and starts a new Worker. A request line over the file limit, as base64, plus a small envelope gives an error. `serve` never buffers more.
- **Build and proof.** `node --build-sea` with Node 26.15.0 builds `tavola` on each of the six targets, on a native GitHub runner. On each runner, the job runs `version --json` and all parser cases through a binary adapter in `tools/conformance/`. A spike built a Linux binary with a Worker that ends at its deadline.

Shared paths: implementation §3.2, the O46 row, `.github/workflows/ci.yml`, `mise.toml` and the roadmap rows of SL-13 and SL-60.

## 3. Non-goals

- No `validate` or `fix`: they answer an "unsupported operation" error until SL-27 adds the validator.
- No `check`, `lsp`, `pdf` or other command of implementation §3.2.
- No signing, notarisation, release assets, SBOM or npm publish: they belong to SL-19.
- No X-ENG-1 (macOS notarisation) or X-ENG-3 (puppeteer-core PDF in the binary). They move to SL-60, an Experiment slice that needs SL-13.
- No nightly speed jobs for the start-up and request budgets of pins §9. The verify report gives one measure of each.
- O46 stays open for SL-21 and SL-28. Its row records the `serve` answer.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A hostile file holds the parse past the deadline | A wrapper hangs | Worker with the parse time limit of pins §10, then a fresh Worker. A scenario sends an O46 input, such as 16,000 `*` pairs, then a valid request. |
| A huge request line fills memory | The process dies | A line cap before JSON parse, with a scenario over the cap |
| The macOS x64 or Windows arm64 runner is slow to start, or Node's CI skips that target | `ci-ok` waits, or a target breaks unseen | One matrix job for each target. If queue time breaks the pull request budget, the plan moves those targets to the merge queue. |
| The binary is about 146 MiB, as in the spike | Release assets and wheels get large | SL-19 and SL-15 own the size. This slice reports it. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 27 December 2026. They chose the `bytes` member and the SL-60 split. The SL-60 roadmap row needed the 4,500-word roadmap budget of U64. Next: `/speckit-specify`.
