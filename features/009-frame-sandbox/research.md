# Research: frame sandbox

> **Summary**
> - **What:** the spike results in Chromium that shaped the SL-16 design, and the choices that follow from them.
> - **Who:** the implementer, the review panel and the security lead.
> - **Decision:** each frame runs its bundle in a Worker, because Chromium preconnects to a frame navigation target before it applies `frame-src`.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [plan](plan.md#1-approach).

## 1. Decisions

| Question | Choice | Why | Rejected |
|---|---|---|---|
| Where does third-party code run? | In a Worker in each frame. The frame window runs only the boot script. | Spike 3 shows a navigation leak from the frame window. A Worker cannot navigate, and has no DOM and no `RTCPeerConnection`. | Mermaid in the frame window, with LC3 as a known gap |
| How does the bundle reach the Worker? | The view posts the bundle text with a `MessagePort`. The boot script starts the Worker from a `blob:` URL. | The frame page then has one fixed script, so its hash is fixed for each frame kind. | The bundle inline in `srcdoc`: a second hash, and a `</script>` escape to get right |
| How does the view get replies? | Only on the `MessagePort` that it gave to the frame | A script in the host page cannot post on that port, so it cannot forge a reply. | `window` messages with a source check |
| How does the test see a leak? | The Chromium net log, with each canary host mapped to `127.0.0.1` | The net log records DNS jobs and preconnects, which a local server never sees (FR-007). | A local HTTP and UDP server only |
| Where do LC17 and LC18 go? | SL-21, which first shows images | No renderer code shows an image before SL-21. A stand-in page would prove nothing about the real path. | A test-only image page in SL-16 |
| What is the "lax" host page CSP? | `default-src * data: blob: 'unsafe-inline' 'unsafe-eval'` | A `srcdoc` frame inherits the host page CSP. `default-src *` alone blocks the frame's inline boot script, so the frame would pass by not running. | `default-src *` alone |

## 2. Spikes

Each spike ran Chromium 159 with `--host-resolver-rules="MAP *.canary.test 127.0.0.1"` and `--log-net-log`. A sandboxed `srcdoc` frame held `default-src 'none'` and a hashed script.

| Spike | Result |
|---|---|
| 1. WebRTC in the frame window (LC2) | `new RTCPeerConnection` with a STUN host made a DNS query for that host. No CSP directive stops it. |
| 2. Remove `RTCPeerConnection` in the boot script | No DNS query. A Worker has no `RTCPeerConnection`. A child frame has its own opaque origin, so its window cannot be read. |
| 3. The frame window navigates itself (LC3) | `location`, a link click, a meta refresh and `window.open(url, "_self")` each made a preconnect: a DNS job and a TCP connect. This held with `frame-src 'none'` on the host page. A form submission was blocked by the sandbox. |
| 4. Stop spike 3 inside the frame | No effect from a `navigate` listener that calls `preventDefault`, a `beforeunload` listener, `--disable-features=LoadingPredictor` or a `Connection-Allowlist` meta element. |
| 5. A 3 s busy loop in the frame (LC16) | Timers in the page kept their rate. |

Chrome's [Connection-Allowlist](https://developer.chrome.com/blog/connection-allowlist-announcement.md) header blocks WebRTC and more. It is an HTTP header, so a `srcdoc` frame cannot use it. It may suit `isolation="origin"` frames, which SL-26 owns.

## 3. Open risk

The Worker design raises open item [O35](../../docs/architecture/open-items.md): can Mermaid lay out a diagram in a Worker, with no DOM? SL-16 proves the frames with test bundles only.
