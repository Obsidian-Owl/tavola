# Browser rendering

> **Summary**
> - **What:** how a browser shows a Tavola file: native rendering, trust zones, the three browser modes and their exact policies, bundle chunks and interaction.
> - **Who:** renderer developers, people who put the viewer in their own pages or sites, and security reviewers.
> - **Decision:** the reader's browser receives the source file and renders it. Each engine runs in a sandboxed `srcdoc` frame with its own CSP, under a host page `frame-src` rule. A pre-render is only a cache.

**Status:** current. **Read next:** [security](security.md), [data policy](data-policy.md), [components](components.md), [pins](pins.md).

## 1. Trust zones

```mermaid
flowchart LR
  subgraph host["Host page: CSP with a frame-src rule"]
    EL["tavola-view element"] --> SR["Open shadow root: typed DOM and theme"]
  end
  subgraph df["Diagram frame: srcdoc, sandbox allow-scripts, own CSP"]
    MM["Mermaid, dagre, scene converter"]
  end
  subgraph sf["Scene frame: srcdoc, sandbox allow-scripts, own CSP"]
    WK["Worker: Vega or a Wasm extension"]
  end
  SR -->|"checked diagram text"| MM
  MM -->|"scene data"| SR
  SR -->|"locked spec or request"| WK
  WK -->|"scene data"| SR
  SR --> SVG["SVG built from the checked scene"]
  SR --> IMG["img from a blob URL: raster assets only"]
```

Trusted viewer code runs in the page. Third-party engines run only in the Diagram frame and the Scene frame. They return scene data, never live markup. The [security](security.md) file gives the full trust boundaries.

## 2. Native rendering

| Rule | Detail |
|---|---|
| The source file is the document | People share the `.tavola.md` file. The renderer in the reader's browser is the only code that turns it into a view (BRW-01). |
| No converter | Tavola has no converter, no server-side rendering and no HTML export. |
| Pre-render is a cache | A publisher MAY pre-render static HTML with the same renderer release, in headless Chromium. The cache serves first paint, readers with JavaScript off and crawlers. |
| The source stays the authority | Each pre-render links its source and records its SHA-256 (§4.6). Agents read the source, not the HTML. |

## 3. Rules that the renderer enforces

The renderer enforces these rules in every mode. It does not depend on the host page for them.

| Rule | How |
|---|---|
| No HTML sink for file content | The renderer builds the DOM with `createElement`, `createElementNS` and `textContent` only. A lint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`. |
| No engine code in the page | Mermaid, Vega and extensions exist only inside frames and Workers. |
| Frame network blocked | Each frame document starts with `<meta charset="utf-8">`, then a `<meta>` CSP with `default-src 'none'` and the hashes of its own scripts (§5). |
| No frame navigation | The host page policy MUST have a `frame-src` rule that allows no attacker network host. Without it, the renderer uses restricted mode (§4.4). |
| No active image documents | The renderer MUST NOT create a `blob:` or `data:` URL for SVG, HTML or XML bytes. It checks the magic bytes of each raster asset against its declared media type first. |
| No fetch that the file names | No code path goes from a URL in the file to `fetch`. The one exception is an approved declared source in embedded mode ([data policy](data-policy.md)). |
| No navigation without a click | Frames have no `allow-top-navigation`, `allow-popups` or `allow-same-origin`. The link handler applies the link rules in [security](security.md). |
| Trusted Types | The renderer assigns `srcdoc` only through the Trusted Types policy `tavola-frame`. Frame documents are build artefacts, never file content. |
| No DOM clobbering | Renderer code makes no named-property lookups, such as `window.revenue`. A lint rule checks this. |
| Limits first | The core applies the [resource limits](security.md) before any engine sees data. |
| Checked output | The renderer checks each scene from a frame before it draws SVG from it. |

**Frame attributes.** Each engine frame has `sandbox="allow-scripts"`, `referrerpolicy="no-referrer"`, `allow=""` and a `title`. The frame has an opaque origin, so it has no cookies and no storage of the host page.

## 4. Browser modes

| Mode | Way in | DOM ids | Policy owner | External data in v1 |
|---|---|---|---|---|
| Embedded mode | `<tavola-view src="report.tavola.md">` from a module script, or `render(element, source, options)` from npm | `tav-` prefix | The host page | Approved declared sources only ([data policy](data-policy.md)) |
| Standalone mode | `tavola-viewer.html`, one file with all bundle chunks inline; or the installable viewer web app | Author ids | The viewer | Never fetches. Each external data block shows its static data and a note. |
| Pre-rendered mode | `tavola build`, or `Obsidian-Owl/tavola/publish-action`, with the `static` pre-render profile | Author ids | The web server, plus the `<meta>` CSP that the build writes | Never fetches |

### 4.1 Five ways in

Each way in takes one step (BRW-07). All five come from one release.

| Way in | Mode |
|---|---|
| Script tag: copy the release folder to the site, then add one `<script type="module">` and one `<tavola-view>` element | Embedded mode |
| npm: `npm install @tavola/view`, then `render(element, source, options)` | Embedded mode |
| Standalone viewer file `tavola-viewer.html`: open a file with the file picker or by drag and drop | Standalone mode |
| Viewer web app: the hosted viewer page is also an installable web app with a file handler for `.md` files | Standalone mode |
| Publish action: validates a folder, pre-renders each file, copies the sources and the renderer, and writes an index and a sitemap | Pre-rendered mode |

A script tag MAY load the renderer from a CDN only with an exact version and an `integrity` hash. An emailed file needs one step: a text editor, the viewer web app, or a drag onto the viewer page. The viewer page reads the file locally and sends nothing.

### 4.2 Embedded mode

- **Trust equals host trust.** The host page owns the toolbar and the policy. A script in the host page can read the document.
- **No signer names.** The view shows only "Open in a Tavola viewer to check the signature".
- **Trusted events only.** Consent controls accept only events with `isTrusted` true.
- **Id prefix.** The renderer writes each DOM id with the prefix `tav-` and maps `#revenue` to `#tav-revenue` in its fragment map. The shadow root, not the prefix, stops DOM clobbering, because ids in a shadow root never become `window` properties.
- **Open shadow root.** The `<tavola-view>` element renders into an open shadow root. The shadow root keeps host page styles and theme styles apart. It is not a security control.
- **Element source.** The element fetches its `src` once, with `credentials: "same-origin"`. The URL MUST be same-origin or give a CORS response.
- **Fullscreen.** An `<iframe>` that holds the view needs `allowfullscreen` for the deck.

### 4.3 Isolation options

The `isolation` attribute of `<tavola-view>`, and the `isolation` option of `render`, choose where the engines run.

| Value | What runs where | Host page `frame-src` | Use it for |
|---|---|---|---|
| `frames` (default) | Document in the shadow root; each engine in a `srcdoc` frame | `'none'`. A `srcdoc` frame still loads under `frame-src 'none'`. | All host pages |
| `frame` | The whole view in one sandboxed `srcdoc` frame | `'none'` | Platforms that show files from untrusted users next to their own interface |
| `origin` | Engines in frames from a separate renderer origin, named in `renderer-origin` | The renderer origin only | A hosted viewer that can set HTTP headers |

With `isolation="origin"`, the host page's `frame-src` MUST list the renderer origin and no other origin. Every other host policy keeps `frame-src 'none'`. The renderer origin serves its frame pages with the policy in §5.3, sets no cookies and has no `frame-ancestors` limit. These frame pages hold no data, so a hostile page that embeds them gains nothing.

### 4.4 Restricted mode

The renderer shows each rich block as source in these cases:

| Case | Mode |
|---|---|
| The host page policy has no `frame-src` rule. | Embedded mode |
| The start-up probe finds that the host page policy does not stop frame navigation. [EXP-03](experiments.md) specifies the probe. | Embedded mode |
| The page is cross-origin isolated (`crossOriginIsolated` is true). | All modes with script |

Tavola makes the [safety claim](security.md) for a browser engine only after that engine passes EXP-03. Open item O4 decides what WebKit does if it runs sandboxed frames on the page thread.

### 4.5 Standalone mode

- `tavola-viewer.html` holds every bundle chunk inline, so it makes no request.
- The viewer never fetches in v1. Its CSP has `default-src 'none'` and no `connect-src` directive. Organisation policy and reader policy apply in embedded mode only. Live data in standalone mode is open item O14 ([open items](open-items.md)).
- The viewer web app has a manifest `file_handlers` entry for `.md` files. The operating system reads only the last suffix, so the handler offers itself for all `.md` files. The viewer shows a file with no version line as plain Markdown.
- Whether the hosted viewer accepts a `?src=` URL is open item O6. A yes needs a `connect-src` rule for that URL.

### 4.6 Pre-rendered mode

v1 has one pre-render profile, `static`. It writes no script.

| Rule | Detail |
|---|---|
| Source link | A pre-render MUST link the source with `<link rel="alternate">` and the Tavola media type of [packaging](packaging.md). |
| Source hash | A pre-render MUST record `<meta name="tavola-source-sha256">`. The publish action fails when a recorded hash does not match its source. |
| Renderer version | A pre-render MUST record `<meta name="tavola-renderer">`, for example `@tavola/view 1.0.0`. |
| No network at build | The build runs with request interception. It aborts every request except `data:`, `blob:` and the renderer files. It never fetches declared sources or remote images. |
| No secrets | The publish action MUST NOT run on `pull_request_target` events. It gets no secrets. |
| Drawn output | Text and tables come from the DOM serialiser, which escapes all file text. Charts, diagrams and extension output become inline SVG drawn from the checked scene. |
| No signature badge | The page shows no "signed" badge, because any HTML page can copy a badge. Readers check a signature on the source. |

## 5. Content security policies

The renderer does not depend on the host page CSP for its own rules (§3). The policies below add walls around it. In each value, `'sha256-…'` stands for the hashes that the release publishes. `BOOT` and `BUNDLE` name the boot script and the engine bundle of a frame.

### 5.1 Directives for each mode

| Directive | Diagram frame and Scene frame (`<meta>` in `srcdoc`) | Embedded mode: host page adds | Standalone mode (`<meta>`) | Pre-rendered mode (`<meta>`) |
|---|---|---|---|---|
| `default-src` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `script-src` | `'sha256-BOOT' 'sha256-BUNDLE'`; the Scene frame adds `'wasm-unsafe-eval'` | The renderer files, each frame script hash and `'wasm-unsafe-eval'` | `'sha256-…'` for the viewer and each frame script, and `'wasm-unsafe-eval'` | None: no script |
| `style-src` | `'unsafe-inline'` | Host page's own value | `'sha256-…'` | `'self'` |
| `img-src` | `data:` | `blob:` | `blob: data:` | `'self' data:` |
| `font-src` | `data:` | Host page's own value | `data:` | `'self'` |
| `connect-src` | None | Host page's own value. It MUST allow the `src` URL. | None | None |
| `worker-src` | `blob:` | `blob:` | `blob:` | None |
| `frame-src` | None | `'none'`; with `isolation="origin"`, the renderer origin only | `'none'` | `'none'` |
| `base-uri` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `form-action` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `require-trusted-types-for` | None | `'script'` (recommended) | `'script'` | None |
| `trusted-types` | None | `tavola-frame`, if the host page enforces Trusted Types | `tavola-frame` | None |

"None" means that the policy omits the directive, so `default-src 'none'` applies. A `srcdoc` frame inherits the host page policy as well as its own. Thus a strict host page MUST allow the frame script hashes too, and `'wasm-unsafe-eval'` for extension blocks.

### 5.2 Release files and headers

Each frame document starts with `<meta charset="utf-8">`, then the frame `<meta>` CSP. The `charset` line is mandatory: a frame document in another encoding changes the bytes of the bundle, so its hash fails.

Embedded mode: each renderer release publishes `tavola-csp.json` with the values that a host page adds.

```json
{
  "release": "1.0.0",
  "script-src": ["'self'", "'sha256-BOOT-MERMAID'", "'sha256-BUNDLE-MERMAID'", "'sha256-BOOT-SCENE'", "'wasm-unsafe-eval'"],
  "worker-src": ["blob:"],
  "img-src": ["blob:"],
  "frame-src": ["'none'"],
  "trusted-types": ["tavola-frame"],
  "iframe-attributes": ["allowfullscreen"]
}
```

A host page with no CSP needs nothing. A host page MAY keep its own trusted origins in `frame-src`, but no origin that an attacker controls.

The viewer web app sends the standalone mode policy as an HTTP header, with `frame-ancestors 'none'` added, and these headers. It sends no `Cross-Origin-Embedder-Policy`, so `SharedArrayBuffer` and precise timers stay off.

```http
Cross-Origin-Opener-Policy: same-origin
Referrer-Policy: no-referrer
X-Content-Type-Options: nosniff
X-DNS-Prefetch-Control: off
Permissions-Policy: camera=(), microphone=(), geolocation=(), usb=(), serial=(), hid=(), bluetooth=(), payment=(), clipboard-read=(), display-capture=()
```

Pre-rendered mode, `static` pre-render profile:

```html
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; style-src 'self'; img-src 'self' data:; font-src 'self'; frame-src 'none'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="no-referrer">
<meta name="tavola-source-sha256" content="9f2c…">
<meta name="tavola-renderer" content="@tavola/view 1.0.0">
<link rel="alternate" type="text/markdown; charset=UTF-8; variant=tavola" href="q4.tavola.md">
```

A web server that can set headers SHOULD send the same policy as an HTTP header.

### 5.3 Renderer origin frames

With `isolation="origin"`, the renderer origin serves each frame page with these headers:

```http
Content-Security-Policy: sandbox allow-scripts; default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'
Referrer-Policy: no-referrer
X-DNS-Prefetch-Control: off
```

## 6. Bundle chunks

The release folder holds `view.js` and its bundle chunks (BRW-04). [Pins](pins.md) gives the size budget of each bundle chunk and the engine versions.

| Bundle chunk | Contents | Load rule |
|---|---|---|
| `view.js` | Core, Tavola tree, validator stages 1 to 6, doc and deck views, tables, scene drawer, themes | First render |
| `chart.js` | Chart compiler, Vega-Lite, Vega, vega-interpreter, scene converter, frame document | First chart within one viewport height |
| `diagram.js` | Mermaid flowchart and sequence subset, dagre, SVG-to-scene converter, frame document | First diagram within one viewport height |
| `exthost.js` | Extension host | First extension block |
| `tavola-viewer.html` | All of the above, inline | Standalone viewer |

- The renderer imports bundle chunks relative to `import.meta.url`. A file can never name a bundle chunk.
- An engine bundle chunk is a JavaScript module that exports the frame document as a string. The host page needs no `connect-src` for it.
- A text-only document loads only `view.js`.
- Each rich block first shows its placeholder at a fixed size ([components](components.md)).
- The viewer precompiles all JSON Schemas, so it needs no `'unsafe-eval'`.
- Each release pins exact engine versions in `tavola-release.json` and publishes `tavola-csp.json`. A release takes a HIGH or CRITICAL security fix for an engine within the time in [pins](pins.md).
- The parser sits behind `parse(bytes): Tree` (BRW-03). The renderer parses a large file in a Worker and shows a progress line. [Pins](pins.md) gives the size.

## 7. Interaction and presentation

All interaction is renderer code, keyed by block type. A file cannot add behaviour (BRW-05).

| Feature | JavaScript on | `static` pre-render, JavaScript off |
|---|---|---|
| Table sort | Header buttons with `aria-sort` | Source order |
| Chart detail | Focus and pointer detail from the core's copy of the data | An SVG `<title>` on each mark |
| Data and diagram text | "Show data" and "Show text" buttons | `<details>` elements |
| Deck | Slides, keys and the presenter window | The doc view |
| Speaker notes | Presenter window | `<details>` under each slide section |
| Links | Destination shown; one click to go | Plain links with `rel="noopener noreferrer"` |
| External data | The consent flow in embedded mode | Static data only |

**Presentation (BRW-06).** The deck uses the Fullscreen API. The main window opens the presenter window and draws into it. Thus the presenter view works from a local file and offline. If a popup blocker stops the second window, the deck uses one window with a split presenter layout. The URL fragment holds the id of the slide heading, so a citation link opens the right slide.

## 8. Tests for each mode

The Browser Viewer conformance class has three Browser Viewer profiles, one for each mode (BRW-08). Each runs in Chromium, Firefox and WebKit. The [implementation](implementation.md) file owns the conformance classes.

| Browser Viewer profile | Required tests |
|---|---|
| Embedded | Display plan and DOM snapshot. The EXP-03 leak matrix under the host page CSPs "none", "lax" (`default-src *`) and "strict" (`tavola-csp.json`). Zero Trusted Types violations. The `tav-` id prefix. |
| Standalone | As Embedded, from `https:` and from `file:`, with zero requests of any kind |
| Pre-render | No script. The `<meta>` CSP, the source link and the SHA-256 are present. The HTML passes the Nu validator. Display with JavaScript off, a crawler text check and zero requests. |

## 9. Decisions

| Id | Decision |
|---|---|
| BRW-01 | Use native rendering; pre-render with the same renderer only as a cache. |
| BRW-02 | Put the document in an open shadow root. Run each engine in a sandboxed `srcdoc` frame with its own CSP, under a host page `frame-src` rule. |
| BRW-03 | Keep a TypeScript core in the browser, behind a parser interface. |
| BRW-04 | Ship engines as lazy bundle chunks of the same release, from the renderer's own base URL. |
| BRW-05 | Put all interaction in renderer code, and give a useful static base. |
| BRW-06 | Present with the Fullscreen API, and control a presenter window from the main window. |
| BRW-07 | Offer five ways in, each one step. |
| BRW-08 | Test three Browser Viewer profiles in three browser engines. In v1 the only pre-render profile is `static`. |
| SEC-02 | Use three browser modes with the same trust zones. |
| SEC-03 | Build pages only from the Tavola tree, with Trusted Types and a strict CSP. |
| SEC-12, SEC-13 | Run Mermaid and Vega in sandboxed frames, and accept only a checked scene. |
| C39 | Standalone mode never fetches in v1. |
| C40 | `isolation="origin"` sets the host page `frame-src` to the renderer origin only. |

The [decision register](decision-register.md) and the [conflict log](conflict-log.md) hold the full text.

## 10. Why this design

- **Trust stays with the reader.** A browser cannot tell converter HTML from attacker HTML. With native rendering, the reader's own renderer applies the rules to files from anyone.
- **`srcdoc` frames with their own CSP.** They work in third-party pages, offline and from `file:`. The frame CSP blocks each tested channel. Without it, seven channels leak.
- **A host `frame-src` rule.** A frame CSP cannot stop a navigation of the frame itself. Only the host page policy can.
- **A pre-render as a cache.** It serves crawlers and readers with JavaScript off, and the source link keeps the source as the authority.

| Option | Who parses the hostile file | Safe for files from anyone | Offline and email | Crawlers with no JavaScript |
|---|---|---|---|---|
| Converter at build or on a server | The publisher or a shared server | No | No | Yes |
| Converter output plus a client script | The publisher, then the browser | No: the HTML is the authority | No | Yes |
| **Native rendering plus a same-code pre-render (chosen)** | The reader's browser | Yes | Yes | Yes |

## Read next

- [Security](security.md): trust boundaries, the safety claim, links, limits, hidden content and signatures.
- [Data policy](data-policy.md): external data, consent and organisation policy in embedded mode.
- [Components](components.md): the blocks, their placeholders and the scene.
- [Pins](pins.md): engine versions and the size budget of each bundle chunk.
