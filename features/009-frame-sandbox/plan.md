# Plan: frame sandbox

> **Summary**
> - **What:** a new `@tavola/view` package with the frame code. Playwright specs in `conformance/browser/` prove the frames and run the leak matrix in Chromium.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** each frame page holds one hashed boot script. The boot script runs the bundle in a Worker and passes messages through a `MessagePort` (U45). The test reads the Chromium net log.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

`mountFrame` makes an `iframe` with the attributes of [browser §3](../../docs/architecture/browser.md#3-rules-that-the-renderer-applies). It builds the frame page and assigns it to `srcdoc` through the Trusted Types policy `tavola-frame`. The policy accepts only a page that `buildFramePage` made. After the frame loads, the view posts the bundle text and one `MessagePort` to the frame window. The boot script starts a Worker from a `blob:` URL and joins the port to the Worker.

The frame page is fixed for each frame kind, so its boot script hash is fixed too. `buildFramePage` hashes the boot script with `crypto.subtle`, so it is async. The strict host page CSP takes the same hashes from the built package in Node.

The leak test launches its own Chromium with `--no-proxy-server`, a host resolver rule that maps `*.canary.test` to `127.0.0.1`, and `--log-net-log`. Each probe uses its own canary name, such as `lc1-fetch.canary.test`. After the browser closes, the test reads the net log and lists each canary name that it holds. No probe reaches a host outside the runner (FR-009).

The control run starts the same hostile bundle in a Worker of the host page, with no frame and no CSP. Each network probe MUST then show its canary name, so a silent detector fails the test (FR-008).

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The view package mounts the Diagram frame and the Scene frame. Each frame page runs only its boot script, which starts a Worker for the bundle. The view and the Worker talk over a message port. The leak matrix in the conformance suite runs a hostile bundle in each frame and reads the Chromium net log.
  V["view: mountFrame"] -->|"srcdoc via tavola-frame"| F["Diagram frame or Scene frame: boot script"]
  V -->|"bundle text and MessagePort"| F
  F -->|"blob: URL"| W["Worker: bundle"]
  W <-->|"MessagePort"| V
  C["conformance: leak matrix"] --> V
  C --> N["Chromium net log: canary names"]
```

| Item | Value |
|---|---|
| CALM change | Two relationships, `view-mounts-diagram-frame` and `view-mounts-scene-frame`. The `diagram-frame` description says that Mermaid runs in a Worker. Both frame nodes cite U45. |
| Decision records | [U45](../../docs/architecture/decision-register.md#owner-decisions-u): all third-party code runs in a Worker in each frame. U45 amends SEC-12: Mermaid runs in the Worker of the Diagram frame ([O39](../../docs/architecture/open-items.md)). SEC-13 stays. |
| Impact | `packages/view/`, `conformance/browser/`, `.oxlintrc.json`, `mise.toml`, `playwright.config.ts`, `pnpm-workspace.yaml`, `tsconfig.json`, `knip.json`, `pnpm-lock.yaml`, `calm/tavola.arch.json`, browser §1, §3, §5, §6 and §8, implementation §3.1, components §5, open item O39, the glossary, the decision register, the roadmap rows SL-16, SL-17 and SL-21 |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 5 | `conformance/browser/frame-sandbox.spec.ts`: reads the attributes, the `srcdoc` head and `origin` of each frame |
| S-002 | 5 | `conformance/browser/frame-sandbox.spec.ts`: an echo bundle in each frame, and a forged `window` message |
| S-003 | 5 | `conformance/browser/leak-matrix.spec.ts`: the control run, then six cells: two frame kinds by three host page CSPs |
| S-004 | 5 | `conformance/browser/frame-sandbox.spec.ts`: strict host page with `require-trusted-types-for 'script'` |

`conformance/browser/support/` holds the hostile bundle, the host pages and the net log reader. The bundle runs one probe for each leak channel that a Worker can reach. Each probe posts its channel id and an outcome: `blocked`, `absent` or `sent`.

Two layer 1 tests in `packages/view/test/unit/` back FR-001 and FR-002. One feeds a page that `buildFramePage` did not build to the `tavola-frame` guard, with and without Trusted Types. The other runs the lint sink rule on a seeded bad file.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Package `@tavola/view`, with no dependency | S-001 | None: the roadmap row names `packages/view/` |
| `buildFramePage`, `mountFrame` and the type `MountedFrame` | S-001, S-002 | One function: the strict test needs the page hashes before any mount |
| `conformance/browser/` as a second `testDir`, by a second Playwright project | S-001 to S-004 | One `testDir`: SL-01 keeps its smoke test in `packages/core/test/browser/` |
| The net log reader in `support/` | S-003 | A local server: it cannot see DNS jobs or preconnects (FR-007) |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `@tavola/view` | view | The `view` CALM node |
| `mountFrame`, `MountedFrame` | Diagram frame, Scene frame | No other `mount*` name. "Mount" puts an element in the page. |
| `buildFramePage` | Frame page | `build*` of the verb lexicon |
| `FrameKind`: `"diagram"`, `"scene"` | Diagram frame, Scene frame | `Isolation` of the renderer API |
| Boot script, frame bundle (glossary rows) | New rows | "BOOT" of browser §5 |
| `frame-sandbox.spec.ts`, `leak-matrix.spec.ts` | Frame page; leak matrix | `load.spec.ts` of SL-01 |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No scene check, no restricted mode, no `isolation` option. |
| Anti-abstraction: the platform directly | Pass. `iframe`, `MessageChannel`, `Worker` and Trusted Types, with no wrapper library. |
| Appetite: estimate of changed lines | About 780 of 900. View package about 200, hostile bundle about 180, host pages and net log reader about 150, the two specs about 200, config about 50. |

## 7. Read next

- [Research](research.md#2-spikes) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
