# Spec: binary and serve protocol

> **Summary**
> - **What:** `@tavola/cli` gives `tavola version` and `tavola serve --stdio`, and `node --build-sea` builds it as the native binary on six targets.
> - **Who:** the sessions that build the Go and Python wrappers, the validator and the release, and the project lead, who reviews this spec.
> - **Decision:** `serve` answers `parse` for `text` or base64 `bytes`. Each parse runs in a Worker with the parse time limit of pins §10, and a request line has a size cap.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md), [implementation §3.2](../../docs/architecture/implementation.md#32-the-binary).

## 1. Journey

```mermaid
journey
  accTitle: A wrapper parses files through the binary
  accDescr: A wrapper checks the binary version, starts serve and sends parse requests. It gets a tree for each good file, an error for each bad line or slow file, and the process stays alive. CI then builds and proves the binary on six targets.
  title A wrapper parses files through the binary
  section Start
    Run tavola version --json: 5: Wrapper
    Start tavola serve --stdio: 5: Wrapper
  section Requests
    Send parse with text or bytes: 5: Wrapper
    Send a bad line or a slow file: 3: Wrapper
    Get an error and carry on: 4: Wrapper
  section Proof
    Build and run the parser cases on six targets: 5: CI, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. A test runs the CLI with Node from source, or the built binary when the plan's environment variable names one.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The CLI | The caller runs `tavola version`, `tavola version --json`, an unknown command and `serve` with no `--stdio` | The first two print the package version, as text and as JSON, and exit 0. The last two print usage to standard error and exit 2. The binary ignores `NODE_OPTIONS`, `NODE_COMPILE_CACHE` and `SIGUSR1`. | 3, from the plan |
| S-002 | `serve --stdio` | The caller writes three `parse` requests, with `text`, at once | Three responses come back in request order, each with `ok: true` and the tree and diagnostics that `parse` of `@tavola/core` gives | 3, from the plan |
| S-003 | `serve --stdio` | The caller sends `bytes` in base64, for valid UTF-8 and for invalid bytes | Each result equals `parse` of those exact bytes. The invalid bytes give U+FFFD, as in the core (U50). | 3, from the plan |
| S-004 | `serve --stdio` | The caller sends a line that is not JSON, a JSON array, a request with no `id`, both `text` and `bytes`, bad base64 and an unknown `op` | Each line gets one error response with the code of FR-006. A valid request after them still gets its result. | 3, from the plan |
| S-005 | `serve --stdio` | The caller sends `validate` and `fix` | `fix` gets the error `op.unsupported`. Since SL-27, `validate` gets the result of the validator. | 3, from the plan |
| S-006 | `serve --stdio` | The caller sends two O46 bodies, 16,000 `*` pairs and 7,000 fences in lists 31 deep, then a valid request | Each body gets `parse.timeout` after 2 s and within 3 s. The valid request gets its result. | 3, from the plan |
| S-007 | `serve --stdio` | The caller sends a 400 MiB line, then a 30 MB file in base64, then a valid request | The first gets `request.too-large`, and the process memory stays under the cap plus 256 MiB. The second and third get results. | 3, from the plan |
| S-008 | The binary built on the host | The harness runs all parser cases through the binary adapter | Every case passes, as it does through the Node adapter | 3, from the plan |

The CI job of FR-011 runs S-001, S-002 and S-008 on each of the six targets.

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `tavola version` MUST print `tavola X.Y.Z`. `tavola version --json` MUST print `{"version": "X.Y.Z"}` on one line. `X.Y.Z` is the version of `@tavola/cli`. |
| FR-002 | An unknown command or option MUST print usage to standard error and exit with code 2. Only `serve --stdio` starts the protocol. |
| FR-003 | A request is one JSON object on one line, ended by `\n`. It holds `id`, an integer or a string, `op`, one of `parse`, `validate` and `fix`, and `input`, an object. A `\r` before the `\n` is allowed. |
| FR-004 | `input` holds exactly one of `text`, a string, and `bytes`, base64 with padding as in RFC 4648 §4. It MAY hold `fileName`, a string, which `parse` receives. |
| FR-005 | `serve` MUST answer each request with one line, in request order. A good `parse` gives `{"id", "ok": true, "result": {"tree", "diagnostics"}}`, as `parse` of `@tavola/core` gives them. `text` reaches `parse` as its UTF-8 bytes. |
| FR-006 | Each failure MUST give `{"id", "ok": false, "error": {"code", "message"}}`. `id` is the request's, or `null` if the line has no valid `id`. [Implementation §3.2](../../docs/architecture/implementation.md#32-the-binary) gives each code and its trigger. |
| FR-007 | Each parse MUST run in a Worker thread. The time starts when the Worker is ready. If a parse runs past the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits), `serve` MUST end the Worker, answer `parse.timeout` and start a new Worker. A Worker that ends for any other reason gives `parse.failed`. |
| FR-008 | A line over the serve request line limit of pins §10 MUST give `request.too-large`. `serve` MUST NOT hold more than the cap of one line in memory. It drops the rest of that line. |
| FR-009 | After any error, `serve` MUST stay alive and answer the next line. At the end of standard input, it MUST answer each pending request, then exit with code 0. |
| FR-010 | `node --build-sea`, with the Node.js version of [pins §4](../../docs/architecture/pins.md#4-runtimes), MUST build the binary from a bundle of `@tavola/cli`. The binary needs no file beside it, loads no native addon and ignores `NODE_OPTIONS`, `NODE_COMPILE_CACHE` and `SIGUSR1`. |
| FR-011 | A CI job MUST build the binary on a native runner for each of the six targets of pins §4. On each runner, it runs `version --json`, one `parse` request and all parser cases through the binary adapter. |
| FR-012 | The binary adapter in `tools/conformance/` MUST turn each case request of [conformance §4](../../docs/spec/conformance.md#4-adapters-and-results) into a `parse` request with `bytes`, and answer with the tree and diagnostics. |

## 4. Non-goals

- No `validate` or `fix` result: SL-27 adds the validator. No other command of implementation §3.2.
- No signing, notarisation, release assets, SBOM or npm publish: SL-19 owns them. X-ENG-1 and X-ENG-3 belong to SL-60.
- No nightly speed job. The verify report gives one cold start and one request time on the Linux runner.
- No limit on Worker memory beyond Node's defaults. FR-008 bounds the input.

## 5. Edge cases

- An `id` of `true`, an object or a fraction is not valid, so the response has `id: null`.
- A blank line is not a request: it gets `request.invalid` with `id: null`.
- `text` with a lone surrogate reaches `parse` as UTF-8 with U+FFFD, as `TextEncoder` writes it.
- `bytes` of `""` is an empty file, not an error.
- A request whose `text` is over 32 MiB as UTF-8 gets the `limit.exceeded` diagnostic of `parse`, in a good response.
- A file that times out leaves no partial tree. The new Worker starts before the next request.
- Standard input that ends with no `\n` still counts its last line as a request.

## 6. Open questions

None. The project lead chose the `bytes` member and the SL-60 split on 27 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the build and the test strategy.
- [Conformance §4](../../docs/spec/conformance.md#4-adapters-and-results): the adapter protocol.
