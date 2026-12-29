# Browser rendering

> **Summary**
> - **What:** how a browser shows a Tavola file: native rendering, frames, the three browser modes and their exact policies, bundle chunks and interaction.
> - **Who:** renderer developers, people who put the renderer in their own pages or sites, and security reviewers.
> - **Decision:** the reader's browser receives the source file and renders it. Mermaid, Vega and Wasm extensions run only in sandboxed frames, each with its own CSP. A pre-render is only a cache.

**Status:** current. **Read next:** [security](security.md), [data policy](data-policy.md), [components](components.md), [pins](pins.md#8-bundle-chunk-budgets).

## 1. Frames and data flow

```mermaid
flowchart LR
  accTitle: Frames and data flow in the browser
  accDescr: Mermaid runs in a Worker in the Diagram frame, and Vega or a Wasm extension in a Worker in the Scene frame. Both are srcdoc frames with the default isolation value (section 4.3). Both return scene data to the view. If EXP-08 finds the scene conversion lossy, or over the cost limit of O17, the Diagram frame returns PNG bytes for all diagrams.
  subgraph host["Host page: CSP with a frame-src rule"]
    EL["tavola-view element"] --> SR["Open shadow root: typed DOM and theme"]
  end
  subgraph df["Diagram frame: srcdoc, sandbox allow-scripts, own CSP"]
    MM["Worker: Mermaid, ELK, scene converter"]
  end
  subgraph sf["Scene frame: srcdoc, sandbox allow-scripts, own CSP"]
    WK["Worker: Vega or a Wasm extension"]
  end
  SR -->|"checked diagram text"| MM
  MM -->|"scene data, or PNG bytes for all diagrams (EXP-08)"| SR
  SR -->|"locked spec or request"| WK
  WK -->|"scene data"| SR
  SR --> SVG["SVG built from the checked scene"]
  SR --> IMG["img from a blob URL: raster assets only"]
```

Trusted viewer code runs in the page. Third-party code (Mermaid, Vega and Wasm extensions) runs only in a Worker in the Diagram frame or the Scene frame. The frame window runs only its boot script, because a frame window can navigate itself (U45). The Worker returns scene data or PNG bytes, never HTML or SVG that the page runs. [Components §5](components.md#5-the-mermaid-block) gives when the Diagram frame returns PNG bytes. [Security §1](security.md#1-trust-boundaries) gives the trust zones.

## 2. Native rendering

| Rule | Detail |
|---|---|
| The source file is the document | People share the `.tavola.md` file. The renderer in the reader's browser is the only code that turns it into a view (BRW-01). |
| No converter | Tavola has no converter, no server-side rendering and no HTML export. |
| Pre-render is a cache | A publisher MAY pre-render HTML with the same renderer release, in headless Chrome for Testing. The pre-render serves the first display of a page, crawlers and readers with JavaScript off. |
| The source stays the authority | Each pre-render links its source and records its SHA-256 (§4.6). Agents read the source, not the HTML. |

## 3. Rules that the renderer applies

The renderer applies these rules in every browser mode. It does not depend on the host page for them.

| Rule | How |
|---|---|
| No HTML sink for file content | The renderer builds the DOM with `createElement`, `createElementNS` and `textContent` only. A lint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`. |
| No third-party code in the page | Mermaid, Vega and extensions run only in a Worker inside a frame (U45). |
| No network in frames | Each frame page has its own `<meta>` CSP with `default-src 'none'` (§5.1, §5.2). |
| No frame navigation | Third-party code runs in a Worker, which cannot navigate (U45). As a second check, the host page policy MUST have a `frame-src` rule that allows no attacker network host. Without it, the renderer uses restricted mode (§4.4). |
| No active images | The renderer makes a `blob:` URL only for checked raster bytes ([security §4](security.md#4-images)). |
| No fetch that the file names | Only a declared data source with approval reaches `fetch`, and only in embedded mode ([data policy §2](data-policy.md#2-who-fetches)). |
| No navigation without a click | Frames have no `allow-top-navigation`, `allow-popups` or `allow-same-origin`. The link handler applies the link rules in [security §3](security.md#3-links). |
| Trusted Types | The renderer assigns `srcdoc` only through the Trusted Types policy `tavola-frame`. Frame pages are build artefacts, never file content. |
| No DOM clobbering | Renderer code makes no named-property lookups, such as `window.revenue`. A lint rule checks this. |
| Limits first | `@tavola/core` applies the [resource limits](security.md#7-resource-limits) before Mermaid, Vega or an extension sees data. |
| Scene check | The renderer checks each scene from a frame before it draws SVG from it. |

**Frame attributes.** Each Diagram frame and Scene frame has `sandbox="allow-scripts"`, `referrerpolicy="no-referrer"`, `allow=""` and a `title`. The frame has an opaque origin, so it has no cookies and no storage of the host page.

## 4. Browser modes and restricted mode

| Browser mode | DOM ids | Policy source | External data in v1 |
|---|---|---|---|
| Embedded mode | `tav-` prefix | The host page | Declared data sources with approval only ([data policy §2](data-policy.md#2-who-fetches)) |
| Standalone mode | Author ids | The viewer | Never fetches |
| Pre-rendered mode | Author ids | The web server, plus the `<meta>` CSP that the build writes | Never fetches |

### 4.1 Five ways in

Each way in is one step, with no bundler or compile step for the site that embeds the renderer (BRW-07). All five come from one release.

| Way in | Browser mode |
|---|---|
| Script tag: copy the release folder to the site, then add one `<script type="module">` and one `<tavola-view>` element | Embedded mode |
| npm: `npm install @tavola/view`, then `render(element, source, options)` ([renderer interface](../spec/renderer-api.md#1-module-interface)) | Embedded mode |
| Standalone viewer file `tavola-viewer.html`: open a file with the file picker or by drag and drop | Standalone mode |
| Viewer web app: an installable web app on GitHub Pages, with a file handler for `.md` files | Standalone mode |
| Publish action `Obsidian-Owl/tavola/publish-action`, or `tavola build` ([command table](implementation.md#32-the-binary)). It validates a folder, pre-renders each file, copies the sources and the renderer, and writes an index. [§4.6](#46-pre-rendered-mode) sets indexing. | Pre-rendered mode |

`@tavola/view` runs only in a browser. A Node.js server cannot render HTML. Use `tavola build` for static pages, or call `render` in the client.

In a component framework, call `render` when the component mounts and `destroy` when it unmounts ([view object](../spec/renderer-api.md#4-the-view-object)). For a new source, call `destroy`, then `render`.

A script tag MAY load the renderer from a CDN only with an exact version and an `integrity` hash. An emailed file needs one step: open it in a text editor or in the viewer web app. The viewer web app reads the file locally and sends nothing.

### 4.2 Embedded mode

- **The host page decides trust.** The host page controls the toolbar and the policy. A script in the host page can read the document.
- **Signature.** [Security §9](security.md#9-signature) gives what embedded mode shows for a signature.
- **Trusted events only.** Consent controls follow the event rule of [data policy §5](data-policy.md#5-consent).
- **Id prefix.** The renderer writes each DOM id with the prefix `tav-` and maps `#revenue` to `#tav-revenue` in its fragment map.
- **Open shadow root.** The `<tavola-view>` element renders into an open shadow root. The shadow root stops DOM clobbering of `window` properties. It does not isolate styles or script from the host page.
- **Element source.** The element fetches its `src` once, with `credentials: "same-origin"`. The URL MUST be same-origin or give a CORS response.
- **Fullscreen.** An `<iframe>` that holds the view needs `allowfullscreen` for the deck.

### 4.3 Isolation options

The `isolation` attribute of `<tavola-view>`, and the `isolation` option of `render`, choose where Mermaid, Vega and extensions run.

| Value | What runs where | Host page `frame-src` | Use it for |
|---|---|---|---|
| `frames` (default) | The view in the shadow root; Mermaid in the Diagram frame, Vega and extensions in the Scene frame, each a `srcdoc` frame | `'none'`. A `srcdoc` frame still loads under `frame-src 'none'`. | All host pages |
| `frame` | The whole view in one sandboxed `srcdoc` frame | `'none'` | Platforms that show files from untrusted users next to their own interface |
| `origin` | The Diagram frame and the Scene frame load from a separate renderer origin, named in `renderer-origin` | The renderer origin only | A site that can set HTTP headers |

With `isolation="origin"`, the host page's `frame-src` MUST list the renderer origin and no other web origin. With `frames` or `frame`, the host page `frame-src` MUST allow no web origin that an attacker controls (§5.2). The renderer origin serves its frame pages with the policy in §5.3, sets no cookies and has no `frame-ancestors` limit. These frame pages hold no data, so a hostile page that embeds them gains nothing.

### 4.4 Restricted mode

The renderer shows each rich block as source in these cases:

| Case | Browser mode |
|---|---|
| The host page policy has no `frame-src` rule. | Embedded mode |
| At start-up, the renderer tests whether the host page policy stops frame navigation, and the test fails. [EXP-03](experiments.md#1-product-experiments) specifies the test. | Embedded mode |
| The page is cross-origin isolated (`crossOriginIsolated` is true). | Embedded mode, standalone mode |
| The browser engine has not passed the [EXP-03](experiments.md#1-product-experiments) leak test. | Embedded mode, standalone mode |

[Security §2](security.md#2-the-safety-claim) gives when the safety claim applies to a browser engine. Open item O4 decides what WebKit does if it runs sandboxed frames on the page thread.

### 4.5 Standalone mode

- `tavola-viewer.html` holds every bundle chunk inline, so it makes no request.
- [Data policy §2](data-policy.md#2-who-fetches) gives who fetches in each browser mode. §5.1 gives the CSP of the public standalone viewer.
- The viewer web app has a `file_handlers` entry for `.md` files in its web app manifest. The operating system reads only the last suffix, so the handler offers itself for all `.md` files. The viewer shows a `.md` file with no version line and no `.tavola.md` suffix as plain Markdown.
- Whether the viewer web app accepts a `?src=` URL is open item O6. A yes needs a `connect-src` rule for that URL.

### 4.6 Pre-rendered mode

v1 has one pre-render profile, `static`. It writes no script.

| Rule | Detail |
|---|---|
| Source link | A pre-render MUST link the source with `<link rel="alternate">` and the Tavola media type of [packaging §2](packaging.md#2-suffix-media-type-and-system-types). |
| Source hash | A pre-render MUST record `<meta name="tavola-source-sha256">`. The publish action fails when a recorded hash does not match its source. |
| Renderer version | A pre-render MUST record `<meta name="tavola-renderer">`, for example `@tavola/view 1.0.0`. |
| No network at build | The build runs with request interception. It aborts every request except `data:`, `blob:` and the renderer files. It never fetches declared data sources or remote images. |
| No secrets | The publish action MUST NOT run on `pull_request_target` events. It gets no secrets. |
| Page content | Text and tables come from the typed DOM of the renderer. The build writes that DOM as HTML and escapes all file text. Charts, diagrams and extension output become inline SVG from the checked scene. |
| Not indexed by default | Each page and the index MUST carry `<meta name="robots" content="noindex">`. No sitemap; a `robots.txt` disallows the sources. Crawlers obey it only at a host root and may still list a source URL. The build warns when the publish action's site URL has a path. `--public` or the action's `public` input lifts these. Anyone with the URL reads the page: this is not access control (U69). |
| No signature badge | The page shows no "signed" badge, because any HTML page can copy a badge. Readers check a signature on the source. |

## 5. Content security policies

The renderer does not depend on the host page CSP for its own rules (§3). The policies below are a second check. In each value, `'sha256-…'` stands for the hashes that the release publishes. `BOOT` names the boot script, which both frame kinds share. The frame bundle runs in a `blob:` Worker, so no hash names it (U45).

### 5.1 Directives for each browser mode

| Directive | Diagram frame and Scene frame (`<meta>` in `srcdoc`; §5.3 for `isolation="origin"`) | Embedded mode: host page adds | Standalone mode (`<meta>`) | Pre-rendered mode (`<meta>`) |
|---|---|---|---|---|
| `default-src` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `script-src` | `'sha256-BOOT'`; the Scene frame adds `'wasm-unsafe-eval'` | The renderer files, each frame script hash and `'wasm-unsafe-eval'` | `'sha256-…'` for the viewer and each frame script, and `'wasm-unsafe-eval'` | None: no script |
| `style-src` | `'unsafe-inline'` | Host page's own value | `'sha256-…'` | `'self'` |
| `img-src` | `data:` | `blob:` | `blob: data:` | `'self' data:` |
| `font-src` | `data:` | Host page's own value | `data:` | `'self'` |
| `connect-src` | None | Host page's own value. It MUST allow the `src` URL. | None | None |
| `worker-src` | `blob:` | `blob:` | `blob:` | None |
| `frame-src` | None | `'none'`; with `isolation="origin"`, the renderer origin only | `'none'` | `'none'` |
| `base-uri` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `form-action` | `'none'` | Host page's own value | `'none'` | `'none'` |
| `require-trusted-types-for` | None | `'script'` (recommended) | `'script'` | None |
| `trusted-types` | None | `tavola-frame`, if the host page requires Trusted Types | `tavola-frame` | None |

"None" means that the policy omits the directive, so `default-src 'none'` applies. A `srcdoc` frame inherits the host page policy as well as its own. Thus a strict host page MUST allow the frame script hashes as well, and `'wasm-unsafe-eval'` for extension blocks. That value also lets the host page's own scripts compile WebAssembly, but it does not let them run a string as JavaScript.

The `font-src` values serve the four fonts that the viewer ships ([U80](decision-register.md#owner-decisions-u)).

A managed viewer build (v1.1) is the one standalone policy with a `connect-src` directive. It lists exactly the web origins that the organisation's locked policy approves, set at build time ([data policy §6.3](data-policy.md#63-where-the-policy-comes-from)).

### 5.2 Release files and headers

Each frame page MUST start with `<meta charset="utf-8">`, then the frame `<meta>` CSP, then the boot script. A frame page in another encoding changes the bytes of the boot script, so its hash fails.

Embedded mode: each renderer release publishes `tavola-csp.json` with the values that a host page adds.

```json
{
  "release": "1.0.0",
  "script-src": ["'self'", "'sha256-BOOT'", "'wasm-unsafe-eval'"],
  "worker-src": ["blob:"],
  "img-src": ["blob:"],
  "frame-src": ["'none'"],
  "trusted-types": ["tavola-frame"],
  "iframe-attributes": ["allowfullscreen"]
}
```

A host page with no CSP has no `frame-src` rule, so the renderer uses restricted mode (§4.4). The smallest host page CSP for full display is `frame-src 'none'`, or the renderer origin with `isolation="origin"` (§4.3). A host page MAY keep its own trusted web origins in `frame-src`, but no web origin that an attacker controls.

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

The release folder holds `view.js` and its bundle chunks (BRW-04). [Pins](pins.md#8-bundle-chunk-budgets) gives the size budget of each bundle chunk.

| Bundle chunk | Contents | Load rule |
|---|---|---|
| `view.js` | `@tavola/core`, Tavola tree, validator stages 1 to 6, doc and deck views, tables, scene-to-SVG code, themes | First render |
| `chart.js` | Vega-Lite, Vega, vega-interpreter, Vega-to-scene code as a frame bundle; the compiler from SL-26 | First chart within one viewport height |
| `diagram.js` | Mermaid flowchart and sequence subset, ELK layout, scene converter, as a frame bundle | First diagram within one viewport height |
| `exthost.js` | Extension host | First extension block |
| `tavola-viewer.html` | All of the above, inline | Standalone viewer |

- The renderer imports bundle chunks relative to `import.meta.url`. A file can never name a bundle chunk.
- `chart.js` and `diagram.js` are JavaScript modules that export their frame bundle as a string. `view.js` builds each frame page and posts the frame bundle to it, so the host page needs no `connect-src` for either (U45). `tavola-release.json` lists the SRI hash of each frame bundle and of `view.js` ([engineering §8](engineering.md#8-releases)).
- `view.js` holds the compiler until SL-26 (C72).
- A text-only document loads only `view.js`.
- The validator stages in `view.js` give the fallback decisions, such as the theme fallback of [themes and PDF §2](themes-and-pdf.md#2-theme-file). [Validator §1](validator.md#1-stages) gives when a viewer runs stages 7 and 8.
- Each rich block first shows its title, description and control at a fixed size ([components §6](components.md#6-render-paths-in-the-browser)).
- The viewer precompiles all JSON Schemas, so it needs no `'unsafe-eval'`.
- Each release pins exact Mermaid and Vega versions in `tavola-release.json` and publishes `tavola-csp.json`. A release takes the patch for a HIGH finding in Mermaid or Vega under the 7-day advisory rule in [pins](pins.md#13-release-rules).
- The renderer calls the parser through `parse` ([implementation §2](implementation.md#2-one-core), BRW-03). It parses a file above the Worker size of [pins §9](pins.md#9-time-budgets) in a Worker, and shows a progress line.

## 7. Interaction and presentation

All interaction is renderer code, keyed by block type. A file cannot add behaviour (BRW-05).

| Feature | JavaScript on | `static` pre-render, JavaScript off |
|---|---|---|
| Table sort | Header buttons with `aria-sort` | Source order |
| Chart detail | Focus and pointer detail from the data that `@tavola/core` parsed | An SVG `<title>` on each mark |
| Data and diagram text | "Show data" and "Show text" buttons | `<details>` elements |
| Deck | Slides, keys and the presenter window | The doc view |
| Speaker notes | Presenter window | `<details>` under each slide section |
| Links | Destination shown; one click to go | Plain links with `rel="noopener noreferrer"` |
| External data | The consent flow in embedded mode | Static data only |

**Presentation (BRW-06).** The deck uses the Fullscreen API. The main window opens the presenter window and draws into it. Thus the presenter window works from a local file and offline. If the browser blocks the second window, the deck uses one window with a split presenter layout. The URL fragment holds the id of the slide heading, so a citation link opens the right slide.

**Touch.** On a touch screen, a horizontal swipe of at least the [swipe distance](pins.md#10-resource-limits) changes the slide. A tap in the left or right third of the slide also changes it.

## 8. Tests for each browser mode

The Browser Viewer class has three Browser Viewer profiles, one for each browser mode (BRW-08). Each runs in Chromium, Firefox and WebKit. [Implementation §4.1](implementation.md#41-classes) is the home of the conformance classes.

| Browser Viewer profile | Required tests |
|---|---|
| Embedded | Display plan and DOM snapshot. The EXP-03 leak matrix. No Trusted Types violation. The `tav-` id prefix. |
| Standalone | As Embedded, except the id test: author ids, not the `tav-` prefix. From `https:` and from `file:`, with zero requests of any kind. |
| Pre-render | No script. The `<meta>` CSP, source link and SHA-256. The HTML passes the Nu validator. Display with JavaScript off, a crawler text check, zero requests. §4.6 indexing, default and public. |

The leak matrix uses three host page CSPs: "none", "lax" (`default-src * data: blob: 'unsafe-inline' 'unsafe-eval'`) and "strict" (`tavola-csp.json`). A `srcdoc` frame inherits the host page CSP, so `default-src *` alone would block the boot script and prove nothing.

## Decisions

| Id | Title |
|---|---|
| [BRW-01](decision-register.md#08-browser-rendering-architecture-brw) | Native rendering; pre-render only as a cache |
| [BRW-02](decision-register.md#08-browser-rendering-architecture-brw) | Shadow root and sandboxed `srcdoc` frames |
| [BRW-03](decision-register.md#08-browser-rendering-architecture-brw) | TypeScript core behind a parser interface |
| [BRW-04](decision-register.md#08-browser-rendering-architecture-brw) | Lazy bundle chunks from one release |
| [BRW-05](decision-register.md#08-browser-rendering-architecture-brw) | All interaction in renderer code |
| [BRW-06](decision-register.md#08-browser-rendering-architecture-brw) | Fullscreen deck and presenter window |
| [BRW-07](decision-register.md#08-browser-rendering-architecture-brw) | Five ways in, each one step |
| [BRW-08](decision-register.md#08-browser-rendering-architecture-brw) | Three Browser Viewer profiles, three browser engines |
| [PKG-19](decision-register.md#06-packaging-governance-and-implementation-pkg) | Native renderer in one package |
| [SEC-02](decision-register.md#04-security-and-trust-sec) | Three browser modes, same trust zones |
| [SEC-03](decision-register.md#04-security-and-trust-sec) | Typed DOM, Trusted Types, strict CSP |
| [SEC-12](decision-register.md#04-security-and-trust-sec) | Mermaid in an opaque-origin frame |
| [SEC-13](decision-register.md#04-security-and-trust-sec) | Vega in a sandboxed Worker |
| [C39](conflict-log.md) | Public standalone viewer never fetches in v1 |
| [C40](conflict-log.md) | Origin isolation limits `frame-src` |
| [U45](decision-register.md#owner-decisions-u) | Third-party code runs in a Worker in each frame |

## Why this design

- **Trust stays with the reader.** A browser cannot tell converter HTML from attacker HTML. With native rendering, the reader's own renderer applies the rules to files from anyone.
- **`srcdoc` frames with their own CSP.** They work in third-party pages, offline and from `file:`. The frame CSP blocks each tested channel. Without it, seven channels leak (BRW-02).
- **Third-party code in a Worker.** A frame window can navigate itself, and Chromium preconnects to the target before it applies `frame-src` (U45). A Worker cannot navigate. The host page `frame-src` rule stays as a second check.
- **A pre-render as a cache.** It serves crawlers and readers with JavaScript off, and the source link keeps the source as the authority.

| Id | Option | Who parses the hostile file | Safe for files from anyone | Offline and email | Agents get the source | Crawlers with no JavaScript | Cost |
|---|---|---|---|---|---|---|---|
| BRW-A1 | Converter at build | The publisher's build machine | Only for files that the publisher trusts | No: an HTML attachment | Only if the publisher publishes it | Yes | 10 to 14 person-weeks |
| BRW-A2 | Converter on a server | A shared server | No: hostile files run on the server | No | Not always | Yes | A service to run |
| BRW-H1 | Converter output plus a client script | The publisher, then the browser | No: the HTML is the authority | No | Not always | Yes | Two code paths that can give different output |
| BRW-N1, BRW-N2 | Native rendering only: a renderer library in the page (BRW-N1), or a standalone viewer (BRW-N2) | The reader's browser, in frames | Yes | Yes | Yes | No | 14 to 18 person-weeks |
| BRW-H2 | **Native rendering plus a same-code pre-render (chosen)** | The reader's browser | Yes | Yes | Yes: the page links the source | Yes | Native rendering only, plus 3 to 4 person-weeks |

The [roadmap](roadmap.md#4-native-rendering-check-u3) gives the native rendering check (U3) of this choice.

## Read next

- [Security](security.md): trust boundaries, the safety claim, links, limits, hidden content and signatures.
- [Data policy](data-policy.md): external data, consent and organisation policy in embedded mode.
- [Components](components.md): the blocks, their placeholders and the scene.
- [Renderer interface](../spec/renderer-api.md): `render`, its options and the view object.
- [Pins](pins.md#8-bundle-chunk-budgets): the size budget of each bundle chunk, and the [Mermaid and Vega versions](pins.md#5-drawing-engines).
