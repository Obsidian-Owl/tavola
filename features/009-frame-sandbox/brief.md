# Brief: frame sandbox

> **Summary**
> - **What:** build the Diagram frame and the Scene frame in `@tavola/view`, and prove in Chromium that hostile code in either frame cannot leak.
> - **Who:** each later session that runs Mermaid, Vega or an extension in a frame, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 900 changed lines. Slice SL-16.

**Status:** current. **Read next:** [browser §1](../../docs/architecture/browser.md#1-frames-and-data-flow), [leak channels](../../docs/architecture/security.md#21-leak-channels).

## 1. Problem

Third-party code runs only in the Diagram frame and the Scene frame ([browser §1](../../docs/architecture/browser.md#1-frames-and-data-flow)). Neither frame exists yet. The safety claim covers a browser engine only after it passes the EXP-03 leak test ([security §2](../../docs/architecture/security.md#2-the-safety-claim)). SL-17, SL-21 and SL-24 all need the frames first. M1 needs the leak matrix to pass in Chromium ([roadmap §2.1](../../docs/architecture/roadmap.md#21-milestone-exit-criteria)).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-16 ([delivery roadmap §5](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): four scenarios and a new decision record |
| Appetite | 900 changed lines, tests included: a guide, not a gate |
| Risk class | high: `packages/view/**` and `playwright.config.ts` |

The slice has three parts:

- **Frames.** `packages/view/src/frames/` mounts each frame with the attributes of [browser §3](../../docs/architecture/browser.md#3-rules-that-the-renderer-applies). It sets `srcdoc` only through the Trusted Types policy `tavola-frame`. Each frame page holds the `<meta>` CSP of [browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode). The Scene frame runs its code in a Worker. Each frame returns data to the view by message, never HTML.
- **Leak harness.** `conformance/browser/` loads a hostile test bundle into each frame. The bundle probes each leak channel. A local canary host and the Chromium net log count each request and DNS query.
- **Matrix.** The matrix runs both frames under the three host page CSPs: none, lax and strict ([browser §8](../../docs/architecture/browser.md#8-tests-for-each-browser-mode)). Each cell needs zero canary hits.

The four scenarios are these. Each frame mounts with its attributes and policy. Each frame returns data and no HTML. The leak matrix gives zero canary hits. The strict host page has no Trusted Types violation.

## 3. Non-goals

- No Mermaid, Vega or extension code in a frame. SL-24, SL-23 and SL-17 add them.
- No scene check and no SVG drawing from a scene. SL-21 and later slices add them.
- No Firefox or WebKit job, no restricted mode and no start-up probe for frame navigation. SL-26 adds them.
- No image channels LC17 and LC18. No renderer shows an image before SL-21, so SL-21 proves them.
- No `isolation="frame"` or `isolation="origin"`, and no visual or axe-core test.
- No `tavola-csp.json` release file. The strict test policy is built from the frame page hashes at test time.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Chromium may not apply CSP to `RTCPeerConnection` (LC2). Browsers have not shipped the CSP `webrtc` directive. | Hostile frame code can send STUN traffic to the canary host. | The frame boot script removes the WebRTC interfaces before the bundle runs. A decision record states this. |
| A busy loop in the Diagram frame blocks input in the page (LC16). | A hostile diagram freezes the viewer. | Measure it. If it fails, record the finding and its fix before the PR. |
| The net log misses a DNS-only leak, such as a prefetch (LC5, LC6). | A leak passes as clean. | A positive control: each probe also runs once in a page with no CSP, and must hit the canary. |
| SL-02 also writes under `conformance/`. | The two pull requests conflict. | SL-16 writes only in `conformance/browser/`. The second to merge resolves. |

Shared paths: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` and `playwright.config.ts`, for the new package and the new `testDir`. The owner decision id is U45.

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
