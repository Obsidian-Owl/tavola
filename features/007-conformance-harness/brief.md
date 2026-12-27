# Brief: conformance harness

> **Summary**
> - **What:** no program runs a conformance case, so no slice can prove a parser or validator rule against the suite.
> - **Who:** each session that builds SL-09 and later core slices, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 450 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [conformance case format](../../docs/spec/conformance.md#2-conformance-case).

## 1. Problem

The [case format](../../docs/spec/conformance.md#2-conformance-case) exists only as text. No `conformance/` folder and no `tools/conformance/` harness exist. The adapter protocol has one sentence: one JSON request and one JSON response on each line. It names no request member, no response member and no results member. SL-09 needs a frozen harness and protocol to prove its parser cases on Node ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-02, a contract slice ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. The harness and the Node adapter go in `tools/`, which the CALM model ignores, so the model does not change. |
| Appetite | 450 changed lines, tests included. The harness is real code: a case reader, an adapter process, a matcher and a results writer. |
| Risk class | high: `docs/spec/`, `features/*/spec.md`, `mise.toml` and `.github/` |

The slice has three parts, one for each scenario:

- **Run and write results.** `tools/conformance` reads each case in `conformance/cases/`, sends it to an adapter and writes `conformance/results/<implementation>/<version>.json`.
- **Fail on a mismatch.** The harness matches the tree as a subset and the diagnostics on four members. A mismatch fails the run and names the case and the member.
- **Fail closed.** A bad case, a crashed adapter, a bad response line or a timeout fails the run. It never counts as a pass.

The slice also adds a Node adapter over `@tavola/core`, a `conformance` `mise` task and a `conformance` job in `ci-ok`. `@tavola/core` has no parse function yet, so the Node adapter claims no class. The first decision card asks how to treat that.

The plan freezes the adapter protocol and the results members in [conformance §4](../../docs/spec/conformance.md#4-adapters-and-results). That is the contract of this slice.

Shared and unowned paths: `docs/spec/conformance.md`, `.github/workflows/ci.yml` and `mise.toml` are shared paths. Layer 3 proofs go in `tools/factory/test/scenarios/`, as in SL-01, because only that folder has a layer 3 command.

### Overlap with the other slices in flight

| Slice | Overlap | Response |
|---|---|---|
| SL-03 schemas | A JSON Schema for cases would go in `docs/spec/schemas/`, which SL-03 checks | The second decision card asks where case checks live |
| SL-16 frame sandbox | SL-16 owns `conformance/browser/` | This slice never touches `conformance/browser/` |
| SL-03, SL-16 | Each may add a job to `ci.yml` | Keep edits to the new job. Merge `main` when another slice lands first. |

## 3. Non-goals

- No parse code in `@tavola/core`. SL-09 adds it and claims the Parser class.
- No `tools/spec-extract` and no cases from specification examples.
- No browser cases and no `conformance/browser/`. SL-16 and later slices add them.
- No binary, Go, Python or browser adapter. No `tavola conformance run` command, because no `tavola` binary exists yet.
- No results page on GitHub Pages and no `pages.yml`.
- No requirement coverage gate, corpus run or example file run. Each needs a parser first.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The protocol freezes too early | SL-09 or the Go and Python adapters must change it | Keep the protocol small: one request for each case and class, and one response. Version it with a `protocol` member. |
| An adapter hangs or writes noise | The run never ends, or noise reads as a pass | Set a timeout for each case. Treat each line that is not a valid response as a failure. |
| A case path escapes `conformance/files/` | The harness reads a file outside the suite | Resolve each `{"path"}` input and reject it outside `conformance/files/`. |
| The diff exceeds the appetite | The review takes too long | Over the appetite, record the reason and the simplest cut. Over twice it, go back to the project lead (U36). |

## 5. Next step

The project lead approved the lane and the appetite, and answered the two choices ([U43](../../docs/architecture/decision-register.md#owner-decisions-u)). The [spec](spec.md#2-scenarios) is next.
