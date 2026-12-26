# Research: conformance harness

> **Summary**
> - **What:** the design choices of the SL-02 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** one adapter process, base64 bytes, exit codes 0, 1 and 2, and a results file only after a full run.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Adapter life | One process for the run, one request at a time | Implementation §4.2 names JSON lines on standard I/O. One process keeps the run fast. "In process" in its table means that `@tavola/core` runs inside the Node adapter process, not inside the harness. | One process for each case: slow, and the protocol then needs no handshake |
| Input bytes | Base64 of the exact bytes, for `text` and `path` inputs alike | A `path` input holds exact bytes, which can be invalid UTF-8. One form means one adapter code path. | Text for `text`, base64 for `path`: two forms for each adapter |
| Exit codes | 0 all pass, 1 a case failed, 2 the run stopped | CI and a person can tell a wrong answer from a broken run | One non-zero code: a broken adapter then reads as a failed case |
| Results on a stop | No file. A file from an earlier run of the same id and version is deleted after the handshake. | A results file must never claim a pass that the run did not prove (FR-008) | Write a partial file: a reader can mistake it for a full run |
| Case checks | In code, in `loadCases` | No new dependency. SL-03 owns the schema checks. | A JSON Schema with ajv: the second card of the brief |
| Node adapter version | Read `packages/core/package.json` by a path relative to the adapter | `@tavola/core` exports no `./package.json`, and this slice does not own `packages/core/` | An export of `package.json`: a change in a path that SL-02 does not own |
| Results in Git | Ignored by `.gitignore` in this slice | The results page and the release step come later. A local run must not leave a change. | Commit the results: no reader exists yet |
| Language | TypeScript run by Node, with no build, like `tools/factory` | The workspace Node runs `.ts` files with type stripping | A built package: one more build step for a tool |
