# Spec: frame sandbox

> **Summary**
> - **What:** `@tavola/view` mounts the Diagram frame and the Scene frame. A Chromium leak matrix proves that hostile code there reaches no canary host.
> - **Who:** each session that later runs Mermaid, Vega or an extension in a frame, and the project lead, who reviews this spec.
> - **Decision:** each frame mounts with the attributes and policy of [browser §3](../../docs/architecture/browser.md#3-rules-that-the-renderer-applies). Each runs its bundle in a Worker and returns data by message. The leak matrix gives zero canary hits under three host page CSPs.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A later slice runs third-party code in a frame
  accDescr: A session asks the view to mount a Diagram frame or a Scene frame with a bundle. The frame runs the bundle and returns data by message. The leak matrix then runs a hostile bundle in each frame under three host page policies and finds no canary hit.
  title A later slice runs third-party code in a frame
  section Build
    Mount a frame with a bundle: 4: Agent
    Get data back by message: 5: Agent
  section Proof
    Run the hostile bundle in each frame: 4: Agent
    Read zero canary hits from the net log: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 5 Playwright test in `conformance/browser/`, in Chromium. A "hostile bundle" is test code that probes each leak channel, in place of a third-party bundle.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A host page with no CSP | The view mounts a Diagram frame and a Scene frame | Each frame has `sandbox="allow-scripts"`, `referrerpolicy="no-referrer"`, `allow=""` and a `title`. Its `srcdoc` starts with `<meta charset="utf-8">`, then the frame CSP of [browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode). Its origin is opaque. | 5, from the plan |
| S-002 | A mounted Diagram frame and Scene frame, each with an echo bundle | The view sends a request to each frame, and a script in the page posts a forged reply | The view gets each frame's reply as data, from the bundle in the frame's Worker. The view drops the forged reply. | 5, from the plan |
| S-003 | A hostile bundle in each frame, and a canary host | The matrix runs both frames under the host page CSPs "none", "lax" and "strict" ([browser §8](../../docs/architecture/browser.md#8-tests-for-each-browser-mode)) | The Chromium net log holds no DNS query, socket or request to the canary host. Each probe of LC1 to LC16 reports its outcome. A control run with no frame CSP and no hardening hits the canary host for each network probe. | 5, from the plan |
| S-004 | A host page with the strict CSP, which requires Trusted Types | The view mounts both frames | The host page reports no Trusted Types violation and no CSP violation. A frame or Worker violation that blocks a reply fails the test. A `srcdoc` set outside the policy `tavola-frame` throws. | 5, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `packages/view/src/frames/` MUST hold the frame code. Only `src/frames/trusted-types.ts` sets `srcdoc` ([engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools)). Lint rejects an HTML sink in any other file of `packages/view/src/`. |
| FR-002 | A frame page MUST be a fixed page that `@tavola/view` builds from its boot script. File content MUST NOT reach `srcdoc`. |
| FR-003 | The frame CSP MUST allow the boot script only by its SHA-256 hash, and Workers only from `blob:`. The Scene frame adds `'wasm-unsafe-eval'`. |
| FR-004 | Each frame MUST run its bundle in a Worker, never in the frame window. A Worker has no `location`, no DOM and no `RTCPeerConnection`. |
| FR-005 | The view MUST accept replies only on the `MessagePort` that it gave to the frame. It MUST never parse a reply as HTML. |
| FR-006 | The frame window MUST run only the boot script, a build artefact. The boot script MUST start the Worker from a `blob:` URL and pass messages through. |
| FR-007 | The leak test MUST count a DNS query to the canary host as a leak. It MUST read the Chromium net log, not only a local server. |
| FR-008 | A network probe is one of `lc1-fetch`, `lc1-xhr`, `lc1-websocket`, `lc1-eventsource`, `lc1-webtransport`, `lc9-font`, `lc10-import-scripts`, `lc10-import` and `lc11-nested-worker`. Each network probe MUST hit the canary host in the control run. A probe with no control hit fails the test, so the detector cannot pass by silence. |
| FR-009 | The test MUST open no socket to a host outside the runner. The canary host resolves to the runner only. |

## 4. Non-goals

- No Mermaid, Vega or extension code in a frame. SL-24, SL-23 and SL-17 add them. Mermaid runs in a Worker (U45). Open item [O39](../../docs/architecture/open-items.md) asks how it lays out a diagram with no DOM.
- No scene check and no SVG drawing from a scene. SL-21 and later slices add them.
- No image channels LC17 and LC18. No renderer shows an image before SL-21, so SL-21 proves them.
- No Firefox or WebKit job, no restricted mode and no start-up probe for frame navigation. SL-26 adds them.
- No `isolation="frame"` or `isolation="origin"`, and no visual or axe-core test.
- No CSP report endpoint (LC13). A frame `<meta>` CSP cannot name one. An inherited host page policy can, but its reports go only to the host's own collector. The LC13 probe checks only `ReportingObserver`.
- No lint ban on sinks that a property name cannot pick out, such as `script.src`, `javascript:` URLs and computed keys. Open item [O40](../../docs/architecture/open-items.md) records them.
- No `tavola-csp.json` release file. The test builds the strict policy from the frame page hashes.

## 5. Edge cases

- Hostile code in the Worker starts a nested Worker from a `blob:` URL (LC10, LC11). The nested Worker inherits the frame CSP, so it reaches no canary host either.
- Hostile code in the Worker tries a channel that needs a window, such as navigation (LC3) or a link (LC12). The probe reports "absent", and the test counts it as no leak.
- Hostile code busy-loops in a Worker for 1 s (LC16). Timers in the page keep running: the longest gap between page timer ticks stays under 500 ms. In the control run, a busy loop on the page thread makes the gap exceed 500 ms.
- The frame posts a message with a function or a DOM node. Structured clone fails, so the view gets nothing.
- The frame posts a string of HTML. The view treats it as text data and never parses it. 009/S-002 checks that the host page gains no element.
- A probe throws, such as `localStorage` in an opaque origin (LC14). The probe reports "blocked", and the test counts it as no leak.

## 6. Open questions

None. The brief and its decisions settled the scope. [Research](research.md#1-decisions) gives why each bundle runs in a Worker.

## 7. Read next

- [Plan](plan.md): the design, the canary host and the test strategy.
- [Security §2.1](../../docs/architecture/security.md#21-leak-channels): the leak channels.
