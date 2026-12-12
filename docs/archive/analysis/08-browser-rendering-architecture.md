# WS8: Send the source file to the browser, render it on the client, and use the same renderer for a static pre-render

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


Workstream WS8, "Browser rendering architecture". ID prefix `BRW`. Date: 11 December 2026. Inputs: the requirements, the research report and the WS1 to WS6 analyses. Other inputs: the PowerPoint review draft, two web lookups and local experiments (section 9.1).

**Terms in this analysis**

| Term | Meaning |
|---|---|
| Source file | The `.tavola.md` file (PKG-04). The brief and older analyses write `.tav.md`. |
| Converter | Software that turns a source file into HTML ahead of time. The browser then gets only the HTML. |
| Native rendering | The browser gets the source file, and code on the client turns it into the doc view or the deck view. |
| Renderer | The Tavola browser code (`@tavola/view`) that does native rendering. In the research report, "renderer" means Vega or Mermaid. This analysis calls those "engines". |
| Engine | A third-party library that draws one kind of visual: Vega, Vega-Lite or Mermaid. |
| Pre-render | Static HTML that the Tavola renderer itself writes at build time, from the same code that runs in the browser. |
| Enhancer | The renderer, loaded by a pre-rendered page, that replaces the static base with the interactive view. |
| Host page | A web page that a third party controls and that shows a Tavola file. |
| Frame | An `<iframe>` with the `sandbox` attribute and no `allow-same-origin`, so that it has an opaque origin. |
| M1, M2, M3 | The three host modes of SEC-02: embedded, standalone, pre-rendered. |

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| BRW-01 | Use native rendering as the architecture. The source file is the thing that people share, and the reader's browser renders it. Do not build a separate converter. Let publishers pre-render with the same renderer, as a cache for first paint, no-JavaScript readers and crawlers. | High | Hard |
| BRW-02 | Put the document in the host DOM, in an open shadow root for style only. Run every engine in a sandboxed `srcdoc` frame that carries its own CSP. Offer a whole-document frame and a separate renderer origin as options. | Medium | Easy |
| BRW-03 | Keep the TypeScript core (PKG-18) in the browser. Put the parser behind an interface, so that a WebAssembly parser can replace it if parse time misses the budget. | Medium | Easy |
| BRW-04 | Ship engines as separate chunks of the same release, from the renderer's own base URL, loaded lazily. Never fetch an engine from a URL that a file names. Budgets: core 120 KB, charts 300 KB, diagrams 300 KB gzip. | High | Easy |
| BRW-05 | Put all interaction in renderer code, keyed by block type. Give a useful static base with JavaScript off: native SVG tooltips, `<details>` data tables and a scroll-snap deck. | High | Easy |
| BRW-06 | Present the deck in the Fullscreen API. Make the presenter view a second window that the main window opens and controls. Print from a print-ready state. | Medium | Easy |
| BRW-07 | Offer five ways in: one script tag, an npm package, a standalone viewer file, an installable viewer web app, and a publish action for static sites. | High | Easy |
| BRW-08 | Refine the PKG-15 Browser Viewer class into three host profiles. Test in three engines for display, leaks, host CSPs, size, speed, accessibility and JavaScript off. | High | Easy |

Changes to the baseline and to other analyses:

- Baseline "Exports: Static HTML" (report) and VIE-13: HTML is not an export. Static HTML exists only as a pre-render that the same renderer writes (BRW-01).
- SEC-02 "Never use `srcdoc`": refined. A `srcdoc` frame with its own `<meta>` CSP blocked every tested channel under a host page with no CSP (section 9.1, P1). It is the only frame form that works offline and from `file:` (BRW-02).
- CMP-19 display frames for Mermaid: overturned in favour of SEC-12. Mermaid SVG goes to the page only as an `<img>` from a `blob:` URL (measured, section 9.1).
- PKG-21 and CMP-19 budgets: replaced by measured budgets (BRW-04).

## 2. Requirements covered

| Requirement, user or principle | Decisions |
|---|---|
| Key requirement: render in browsers easily | BRW-01, BRW-04, BRW-07 |
| Key requirement: render in browsers securely | BRW-01, BRW-02, BRW-08 |
| Feature: Safe to open from anyone | BRW-01 (the reader's renderer, not the sender's HTML), BRW-02 |
| Feature: Self-contained by default | BRW-02 (frame CSP), BRW-04 (no fetch at display time) |
| Feature: Charts and data tables with sorting and hover detail | BRW-05 |
| Feature: Diagrams drawn by the viewer | BRW-02, BRW-04 |
| Feature: Doc and deck from one file | BRW-05, BRW-06 |
| Feature: Consistent look | BRW-02 (shadow root for theme styles) |
| Feature: Precise citations | BRW-01 (anchors resolve against the source), BRW-07 |
| Feature: Searchable by meaning | BRW-01 (source and pre-render for crawlers and agents) |
| Feature: Graceful fallback | BRW-04 (placeholder until an engine loads), BRW-05 |
| User: Readers | BRW-06, BRW-07 (local files, email) |
| User: Security and platform owners | BRW-02, BRW-08 |
| User: Retrieval agents | BRW-01 |
| User: Extension builders | BRW-02 (scene frame), BRW-04 |
| Principle 2: Plain text first | BRW-01 (the shared object stays Markdown) |
| Principle 4: One source, many views | BRW-01, BRW-06 |

## 3. Architecture view

```mermaid
flowchart LR
  F["Source file (.tavola.md)"] --> C["@tavola/core: parse, tree, validate"]
  C --> V["@tavola/view: doc and deck DOM"]
  V --> E1["ES module and tavola-view element"]
  V --> E2["Standalone viewer file"]
  V --> E3["Viewer web app with file handler"]
  V --> E4["Pre-render in headless Chromium"]
  E4 --> H["Static HTML plus source link"]
  H -.->|"optional enhancer"| E1
  V --> FR1["Mermaid frame (srcdoc, own CSP)"]
  V --> FR2["Scene frame with Worker: Vega, extensions"]
  FR1 -->|"SVG as img"| V
  FR2 -->|"inert scene"| V
```

The diagram shows one renderer with four entry points. All four use the same core and the same frames. The pre-render runs the renderer in a headless browser and keeps the result. It is not a second implementation.

## 4. Decisions

Ratings: ✅ good, ⚠️ partial, ❌ poor. C1 to C6 are the brief criteria. The browser criteria are:

| ID | Browser criterion |
|---|---|
| B1 | Security in each host mode (M1 embedded, M2 standalone, M3 pre-rendered) |
| B2 | Bundle size and time to first render |
| B3 | Offline use, local files and email attachments |
| B4 | Ease of use inside a third-party page |
| B5 | Use on a static host with no server code |
| B6 | Accessibility |
| B7 | Behaviour with JavaScript off |
| B8 | Agent and crawler access to the content |

### BRW-01: Use native rendering, and pre-render with the same renderer only as a cache

**Context.** The user requires that Tavola renders in browsers easily and securely. The user asks for a deep comparison of a converter and native rendering, with nothing decided. The requirements say that HTML "can carry scripts, trackers and phishing", and that a Tavola file is "safe to open from anyone". Major AI crawlers fetch HTML but do not run JavaScript; Googlebot and Applebot do (web lookup: Vercel, "The rise of the AI crawler", December 2024). No browser renders Markdown natively, and the Firefox request for it has been open since 2019 (web lookup: Mozilla Bugzilla 1550904).

#### The architectures

**A. Converter.** A program turns the source file into HTML ahead of time. The browser shows only that HTML. Three variants differ in where the program runs:

- A1, at build time, as a static site generator.
- A2, on a server, for each request (server-side rendering).
- A3, on the reader's computer, as a command such as `tavola open report.tavola.md`, which writes a temporary HTML file.

```mermaid
flowchart LR
  S["Source file"] --> CV["Converter (build, server or local CLI)"]
  CV --> HL["Headless Chromium for Mermaid and text metrics"]
  HL --> CV
  CV --> H["Derived HTML, CSS and SVG"]
  H --> B["Reader's browser"]
  H --> CR["Crawler or agent"]
  subgraph tb["Trust boundary: the converter operator"]
    CV
    HL
  end
```

The converter operator parses the hostile file. A3 moves that risk to the reader's computer but outside the browser sandbox. The reader receives HTML and must trust the operator, because a browser cannot tell converter HTML from attacker HTML.

**N. Native rendering.** The browser receives the source file. Tavola code in the browser renders it. Six variants:

- N1, a renderer library in the page: an ES module or the `<tavola-view>` element.
- N2, a standalone viewer page: a hosted page or one local HTML file that opens files with no server and no network.
- N3, a browser extension or protocol handler that renders `.tavola.md` URLs and local files.
- N4, built-in browser support, as a long-term standards path.
- N5, a Service Worker that answers requests for `.tavola.md` URLs on one site with a viewer page.
- N6, a self-rendering polyglot in the Markdeep style: a file that is also HTML, with a `<script>` that renders the file.

```mermaid
flowchart LR
  S["Source file"] --> B["Reader's browser"]
  subgraph rb["Trust boundary: the reader's browser"]
    B --> R["Tavola renderer (N1, N2, N3)"]
    R --> D["Doc or deck DOM from the typed tree"]
    R --> FR["Sandboxed engine frames"]
    FR -->|"checked output"| D
  end
  S --> AG["Agent reads the source"]
  P["Publisher site"] -->|"serves file and renderer"| B
```

The reader's browser parses the hostile file inside the Tavola rules and the browser sandbox. Who sent the file does not matter. Agents read the same bytes that people see.

```mermaid
flowchart TB
  U["Reader double-clicks report.tavola.md"] --> Q{"Viewer installed?"}
  Q -->|"Web app with file handler (N2)"| W["Viewer window, offline"]
  Q -->|"Extension (N3)"| X["Extension page renders the file"]
  Q -->|"No"| T["Text editor shows readable Markdown"]
  T --> O["Reader drags the file onto the viewer page"]
  O --> W
```

The diagram shows the local-file path for N2 and N3. Each path ends in Tavola code on the reader's device. The plain Markdown stays readable when no viewer exists.

**H. Hybrids.**

- H1, a converter for a static base and a client renderer for interaction. The HTML is the main deliverable. The client renderer adds sort, hover and the deck view.
- H2, native rendering with a pre-render fallback. The source file is the main deliverable. A pre-render from the same renderer serves first paint, readers with JavaScript off and crawlers. The client renderer then renders from the source.

```mermaid
flowchart LR
  S["Source file in a repository"] --> PR["Pre-render: same renderer in headless Chromium"]
  PR --> H["report.html: static DOM, source hash, link to source"]
  S --> SF["report.tavola.md on the same site"]
  H --> B["Browser: first paint, no script needed"]
  B -->|"if JavaScript runs"| EN["Enhancer loads the source and re-renders"]
  SF --> EN
  SF --> AG["Agents fetch the source"]
  H --> CR["Crawlers read the static HTML"]
```

The H2 diagram shows two outputs from one source. H1 has the same shape, but its converter is separate code, and the HTML is the authority.

#### Analysis by question

**Trust boundary, and who parses hostile files.**

| Architecture | Who parses the hostile file | Who runs Mermaid and Vega | What the reader must trust |
|---|---|---|---|
| A1 build | The publisher's build machine | Headless Chromium at build | The publisher and its converter version |
| A2 server | A shared server for many tenants | Headless Chromium on the server | The service operator, who also sees each document (TM-15) |
| A3 local CLI | The reader's computer, outside the browser sandbox | Headless Chromium on the reader's computer | The CLI, which has full file access |
| N1, N2 | The reader's browser, in the page | Sandboxed frames in the reader's browser | The renderer release and the browser |
| N3 | The reader's browser, in an extension page | Sandboxed frames | The extension and its store |
| H1 | As A1 for the base, as N1 for interaction | Both | The publisher for the base |
| H2 | As N1; the pre-render is the publisher's own cache | As N1 | The renderer release; the publisher only for its own site |

The central point is the email case. A reader who gets `report.html` from a stranger cannot know whether a conforming converter wrote it. HTML smuggling attacks use exactly this file type (Report: File format features that fetch data, run code or restyle content became attack paths). Thus a converter can keep the safety promise only when the publisher and the reader are in one trust domain, such as one organisation's site. Native rendering keeps the promise for files from anyone, because the safety comes from the reader's own renderer.

A2 adds risks of its own. Each hostile file runs Mermaid in a headless browser on a server that holds other tenants' documents. Kroki needed a SECURE mode for this reason (Report: Use Mermaid for diagrams only in a sandbox with a pinned version).

**What the reader, agents and crawlers receive.**

| Architecture | Reader gets | Agents get | Crawlers with no JavaScript get |
|---|---|---|---|
| A | Derived HTML | Derived HTML; the source only if published | Full HTML text |
| N1 | Source file plus renderer | The source file: exact bytes, ids and metadata | An empty element, unless the page links the source |
| N2, N3 | Source file | Source file | Not applicable (local) |
| N5 | Source file, after the worker installs | Source file | The source file as Markdown, because crawlers do not run the worker |
| H1 | HTML, then interaction | HTML; source optional | Full HTML text |
| H2 | HTML for first paint, then the source | Source file through `<link rel="alternate">` | Full HTML text, and the source link |

Agents are first-class readers (Principle 3). The source file gives them the front matter, block ids and typed data that the HTML loses or flattens. H2 serves both audiences from one site.

**Citations and anchors.** WS5 cites with `#id` fragments, quote selectors and a hash of the target (AGT-10, AGT-11). Under native rendering, the renderer resolves each anchor against the tree of the exact source bytes. 

Under a converter, an HTML page must carry the source hash and the ids, or a citation cannot go back to the source. H2 writes `<meta name="tavola-source-sha256">` and the same ids, so that a citation on the HTML page maps to source bytes. SEC-03 prefixes DOM ids with `tav-`, which breaks a plain `#revenue` link in a page with no script. BRW-02 resolves this with an id mode.

**Interaction, offline use, email and local files.**

| Need | A (converter) | N1 | N2 or N3 | H2 |
|---|---|---|---|---|
| Sort, hover, "Show data" | Static only (BRW-05) | Full | Full | Static, then full |
| Deck with presenter view | Needs script, so not in pure A | Full | Full | Full after the enhancer loads |
| Offline | ✅ after the build | ⚠️ needs the renderer files | ✅ one local file or an installed web app | ✅ once cached |
| Email attachment | ❌ an HTML attachment, which mail filters treat as a threat | Not applicable | ✅ the reader opens the `.tavola.md` | Not applicable |
| Local file | ⚠️ the reader must run a CLI (A3) | ❌ `file:` pages cannot `fetch` local files | ✅ file picker, drag and drop, file handler | Not applicable |

**Static hosts and third-party pages.** A1 and H2 work on any static host, such as GitHub Pages, which cannot set HTTP headers. The CSP then goes in a `<meta>` element. N1 needs only two static files, the renderer and the source. A third-party page that wants converter output must paste foreign HTML into its own DOM, which is the sanitiser problem that SEC-03 avoids. N1 gives such a page one element and no foreign HTML.

**Fidelity drift.** Two implementations of one format drift, and an attacker can use a parser difference to pass a check and still deceive the reader (PKG-18 context). A separate converter, for example in Go with goldmark, will differ from the browser renderer in slide splits, table output and diagram layout. Mermaid layout depends on text measurement in a real browser, so a converter without a browser cannot match it. H2 has no drift by construction: the pre-render is the browser renderer, run in headless Chromium, with its DOM saved. A small drift stays between font stacks on the build machine and on the reader's device.

**Version pins.** A converter freezes the output at build time. That gives stable layout, but old pages never receive renderer fixes. Because converter output holds only inert SVG and HTML, old output carries little risk. 

Native rendering uses the renderer version that the site or the reader has. A Mermaid upgrade can then move a diagram (SEC-12 pins one Mermaid version for each Tavola minor version). H2 records the renderer version in the pre-render, and the enhancer re-renders only if its major and minor versions match. Otherwise the static base stays, with a note.

**Effort.** Estimates in person-weeks (pw) for one experienced developer, after the WS6 core exists.

| Architecture | TypeScript | Go | Python |
|---|---|---|---|
| N1 and N2: renderer, frames, doc and deck views | 14–18 pw | 0: Go needs no display code | 0 |
| N3 extension for Chromium and Firefox | 3–4 pw; Safari 2 pw more | 0 | 0 |
| H2 pre-render: Playwright runner, DOM save, publish action | 3–4 pw | 1 pw: `tavola build` calls the Node runner or a container | 1 pw: same |
| A as a separate converter | 10–14 pw, and drift tests | 12–16 pw, plus a browser for Mermaid and Vega text metrics | 12–16 pw, same |
| N4 built-in support | Standards work over years | 0 | 0 |

Native rendering puts all display code in one TypeScript package. Go and Python keep the parse, validate and index work that PKG-18 gives them. A converter in Go or Python must still run JavaScript engines and a browser, so it is the most expensive path.

#### Ratings

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A1 Converter at build | ⚠️ safe only inside one trust domain | ✅ source unchanged | ⚠️ agents get HTML | ⚠️ no interaction without script | ⚠️ second code path unless it reuses the renderer | ⚠️ HTML outlives renderer fixes |
| A2 Converter on a server | ❌ shared server parses hostile files; sees all documents | ✅ | ⚠️ | ⚠️ | ❌ service to run | ❌ depends on an operator |
| A3 Converter on the reader's computer | ⚠️ outside the browser sandbox | ✅ | ⚠️ | ❌ a CLI for each file | ⚠️ | ⚠️ |
| N1 Library in the page | ✅ reader-side rules and frames | ✅ the shared object is Markdown | ✅ agents read the source | ✅ full interaction | ✅ one TypeScript renderer | ✅ |
| N2 Standalone viewer | ✅ strictest CSP; no network | ✅ | ✅ | ✅ | ✅ same code | ✅ one archivable file |
| N3 Extension or protocol handler | ✅ if the extension holds no broad permissions | ✅ | ✅ | ✅ opens links and files | ⚠️ three stores | ⚠️ store rules change |
| N4 Built-in support | ✅ | ✅ | ✅ | ✅ | ❌ not in Tavola's control | ✅ if it happens |
| N5 Service Worker | ✅ same as N1 | ✅ | ✅ | ⚠️ not on first visit | ⚠️ cache and scope rules | ⚠️ |
| N6 Self-rendering polyglot | ❌ the file carries a script | ❌ HTML noise in Markdown tools | ❌ | ⚠️ | ✅ | ❌ |
| H1 Converter base plus client | ⚠️ as A1 | ✅ | ⚠️ HTML is the authority | ✅ | ⚠️ two code paths | ⚠️ drift |
| H2 Native plus same-code pre-render | ✅ source is the authority | ✅ | ✅ source and HTML both | ✅ | ✅ one renderer, one runner | ✅ |

| Option | B1 | B2 | B3 | B4 | B5 | B6 | B7 | B8 |
|---|---|---|---|---|---|---|---|---|
| A1 | ⚠️ M3 only; trust the publisher | ✅ no script | ❌ HTML attachments | ❌ foreign HTML in the host | ✅ | ✅ static semantic HTML | ✅ | ✅ crawlers; ⚠️ agents |
| A2 | ❌ server attack surface | ✅ | ❌ needs the server | ⚠️ iframe to the service | ❌ server | ✅ | ✅ | ✅ |
| A3 | ⚠️ | ✅ | ⚠️ CLI | ❌ | ❌ | ✅ | ✅ | ⚠️ |
| N1 | ✅ M1 with frames | ⚠️ 120 KB core first | ❌ `file:` cannot fetch | ✅ one element | ✅ | ✅ live DOM | ❌ blank | ❌ crawlers; ✅ agents if linked |
| N2 | ✅ M2 | ⚠️ one large file | ✅ | ❌ not for embeds | ✅ | ✅ | ❌ | ✅ agents read the file |
| N3 | ✅ | ✅ installed once | ✅ | ❌ | ✅ | ✅ | ❌ | ✅ |
| N4 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ | ✅ |
| N5 | ✅ | ⚠️ install cost | ⚠️ site scope only; no `file:` | ❌ | ✅ HTTPS only | ✅ | ❌ | ✅ source to crawlers |
| N6 | ❌ remote script with `file:` access | ✅ | ❌ an HTML attachment again | ❌ | ✅ | ⚠️ | ❌ | ⚠️ |
| H1 | ⚠️ | ✅ | ❌ | ⚠️ | ✅ | ✅ | ✅ | ✅ crawlers; ⚠️ agents |
| H2 | ✅ M1, M2, M3 | ✅ static first paint | ✅ through N2 | ✅ through N1 | ✅ | ✅ | ✅ static base | ✅ both |

**Notes on the rejected variants.**

- N6 polyglot: a Markdeep-style file ends with `<script src="…">`. Opened as `.html`, it runs a remote script with the page privileges, and it is an HTML attachment. This breaks "nothing in the file can run". A conforming viewer shows that line as text (SEC-04), so the validator MUST report `<script>` as an error, not only the `syntax.raw-html` warning.
- N5 Service Worker: a worker cannot answer the first visit, `file:` URLs or crawlers. It adds a cache that can keep an old renderer. Use plain links to pre-rendered pages instead. Keep N5 as an option for a site that wants `.tavola.md` links to open as views.
- N4 built-in support: no browser vendor works on it (web lookup). Track it, and design the media type and the conformance suite so that a browser can adopt them later.
- A2 server: a hosted viewer may convert only the documents that its own users upload, and only in a sandboxed container. It is not part of the reference architecture.

#### Decision

Choose **native rendering (N1, N2, later N3) as the architecture, with H2 for published sites.**

- The source file is the interchange object. People send, store, sign and cite `.tavola.md` files, never HTML.
- The Tavola renderer in the reader's browser is the only code that turns a file into a view. It is the reference implementation.
- A publisher MAY pre-render with `tavola build`. The pre-render MUST come from the same renderer release, run in headless Chromium. It MUST link the source and record its SHA-256 and the renderer version.
- Do not build or specify a separate converter. Do not specify server-side rendering.
- Reject the polyglot (N6). Defer the extension (N3) to v1.1. Track built-in support (N4).

**Consequences.**

- Positive: one safety argument covers every file from anyone. One renderer gives no drift.
- Positive: agents always have the source. Go and Python need no display code.
- Positive: published sites still serve crawlers and readers with JavaScript off, through H2.
- Negative: a reader with no viewer and a `.tavola.md` attachment sees Markdown text until the reader opens a viewer. BRW-07 makes that one step.
- Negative: an N1 page with no pre-render shows nothing to crawlers. The publish action pre-renders by default.
- Negative: the pre-render needs headless Chromium in CI, as the Mermaid CLI does.

**Confidence:** High. **Reversibility:** Hard, because hosts and links will depend on the source file as the shared object.

**Evidence that would change the decision:**

- Experiment 3 (SEC-19) or E-BRW-1 finds a leak from engine frames that no browser option closes. Then published sites SHOULD serve A1 output with no engine at display time, and N2 shows diagrams as source.
- E-BRW-3 shows first render above 1 s for a 50 KB file on a 2024 mid-range phone. Then H2 becomes the default for all hosted pages.
- Search engines or AI crawlers fail to index H2 pages in E-BRW-6. Then make the static base the canonical page for crawlers.
- A browser vendor ships safe built-in Markdown display with an extension point. Then add N4 as a conformance target.

### BRW-02: Put the document in the host DOM, and run each engine in a sandboxed frame with its own CSP

**Context.** BRW-01 puts the renderer in pages that Tavola does not control (M1). The host page sets the CSP, so the renderer cannot depend on it (SEC-02). Shadow DOM is not a security boundary (Report: Build pages from a typed tree). A frame from a separate renderer origin needs a server, so it cannot work offline or from `file:`. The local tests in section 9.1 settle the frame question for Chromium.

**Options.**

```mermaid
flowchart LR
  subgraph host["Host page (any CSP)"]
    T["tavola-view element"] --> SR["Open shadow root: theme CSS, typed DOM"]
  end
  subgraph f1["Mermaid frame: srcdoc, sandbox allow-scripts"]
    M["Mermaid 12.4.1 with meta CSP default-src none"]
  end
  subgraph f2["Scene frame: srcdoc, sandbox allow-scripts"]
    WK["Worker from blob: Vega or extension"]
  end
  SR -->|"postMessage: checked text"| M
  M -->|"SVG string"| SR
  SR -->|"locked spec or request"| WK
  WK -->|"scene data"| SR
```

The diagram shows option B, the decision. The document DOM lives in the host page. Each engine lives in an opaque-origin frame whose own CSP blocks the network.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Document and engines in the host DOM | ❌ engine defects reach the host page | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| B. Document in an open shadow root; engines in `srcdoc` frames with own CSP | ✅ no third-party code in the page | ✅ | ✅ | ✅ | ✅ | ✅ |
| C. Whole document in one sandboxed frame | ✅ second wall for the core too | ✅ | ⚠️ text is in another document | ⚠️ height, find, anchors | ⚠️ size messages | ✅ |
| D. Engines in frames from a separate renderer origin | ✅ HTTP headers, Permissions-Policy | ✅ | ✅ | ⚠️ server needed | ❌ breaks offline and `file:` | ⚠️ an origin to run |

| Option | B1 M1 | B1 M2 | B1 M3 | B2 | B3 | B4 | B6 |
|---|---|---|---|---|---|---|---|
| A | ❌ | ⚠️ | ❌ | ✅ | ✅ | ✅ | ✅ |
| B | ✅ frame CSP holds under a lax host (P1) | ✅ | ✅ | ✅ | ✅ works from `file:` (P6) | ✅ | ✅ |
| C | ✅ | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ find in page and anchors cross a frame |
| D | ✅ | ✅ hosted only | ✅ | ⚠️ extra round trips | ❌ | ⚠️ `frame-src` change | ✅ |

**Decision.** Option B by default, with C and D as options.

- The `<tavola-view>` element renders into an **open** shadow root. The shadow root only keeps host styles and theme styles apart. It is not a security control, so "closed" (PKG-21) gives no protection and blocks test tools.
- Each engine runs in a frame with `sandbox="allow-scripts"` and a `srcdoc` document. The first element of that document is a `<meta>` CSP: `default-src 'none'` plus the hashes of its own scripts.
- The renderer assigns `srcdoc` only through the Trusted Types policy `tavola-frame` (SEC-03). The frame documents are build artefacts, never file content.
- Mermaid output goes to the page only as `<img src="blob:…">` (SEC-12). Vega and extension output is a scene that the core checks and draws (SEC-13, CMP-15).
- Option C: `<tavola-view isolation="frame">` puts the whole view in one sandboxed frame. Use it on platforms that show files from many untrusted users next to their own interface.
- Option D: `isolation="origin"` with `renderer-origin="https://…"`. Use it for a hosted standalone viewer that can set HTTP headers.

**What the renderer enforces itself, in every mode:**

| Rule | How |
|---|---|
| No HTML sink for file content | DOM built with `createElement` and `textContent` only (SEC-03) |
| No fetch that the file names | The core has no code path from a URL in the file to `fetch`, except approved sources (SEC-07) |
| No engine in the page | Engines exist only inside frames and Workers |
| Frame network blocked | The frame's own `<meta>` CSP; tested in CI under a host with no CSP |
| No navigation without a click | Link handler (SEC-05); frames have no `allow-top-navigation` or `allow-popups` |
| No DOM clobbering | Id mode (below); no named-property lookups in renderer code (lint rule) |
| Limits | SEC-17 limits in the core before any engine sees data |

**What the host page must set.** A host with no CSP needs nothing. A host with a strict CSP adds the values that each renderer release publishes in `tavola-csp.json` (section 5.3):

- `script-src`: the renderer files, and the hashes of the frame scripts. Test P3 showed that a `srcdoc` frame inherits the host policy, so the host must allow the frame scripts too.
- `worker-src blob:` and `img-src blob:`.
- `trusted-types tavola-frame`, if the host enforces Trusted Types.
- `allowfullscreen` on any `<iframe>` that holds the view, for the deck (BRW-06).

**Id mode.** SEC-03 prefixes DOM ids with `tav-` to stop DOM clobbering. A DOM clobbering attack needs a script that reads a named property, such as `window.revenue`. In M1, the host page has unknown scripts, so keep the prefix, and let the renderer map `#revenue` to `#tav-revenue`. 

In M2 and M3, Tavola controls every script, and the renderer has no named lookups. There, write the author id unchanged, so that `report.html#revenue` works with JavaScript off. WS1 id syntax already limits the characters.

**Consequences.** Positive: a host gets engine isolation with no server and no header change, and the standalone viewer gets it offline. Negative: strict hosts must copy hashes for each release; the core still runs in the host page, so a host script can read the document.

**Confidence:** Medium, because the tests covered only Chromium. **Reversibility:** Easy. **Change if:** E-BRW-1 finds one of these faults in Firefox or WebKit:

- The frame's `<meta>` CSP does not apply to its Workers.
- WebRTC leaves the frame.

Then use option D in hosted modes, and restricted mode (rich blocks as source) elsewhere.

### BRW-03: Keep a TypeScript core in the browser, behind a parser interface

**Context.** PKG-18 chose one TypeScript core, compiled to Wasm with Javy for Go and Python. WS5 measured micromark at about 0.8 MB/s. The local test in section 9.1 confirms 0.79 MB/s for prose, but finds 0.28 MB/s for a file with many GFM tables. PKG-21 asks for a first render of a 50 KB file in 150 ms on a 2024 laptop.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. TypeScript core (micromark, PKG-18) | ✅ no eval; memory-safe | ✅ | ✅ exact positions | ⚠️ 0.28–0.8 MB/s | ✅ team language; one core | ✅ |
| B. Rust core compiled to Wasm (pulldown-cmark or comrak) | ✅ | ✅ | ✅ byte offsets native | ✅ md4c in Wasm ran 41.7 MB/s | ❌ new language; tree must cross into JavaScript | ✅ reusable by Go and Python |
| C. Go core compiled to Wasm | ✅ | ✅ | ✅ | ❌ Go runtime in each download | ⚠️ | ⚠️ |
| D. markdown-it tokens as the base | ⚠️ HTML-first design | ✅ | ⚠️ weaker positions | ✅ 4.26 MB/s | ✅ | ⚠️ |

| Option | B2 size (gzip) | B2 speed, 100 KB | Debug | Reuse in Go and Python |
|---|---|---|---|---|
| A | micromark with GFM 17 KB; `yaml` 32 KB | 124 ms prose; 344 ms tables | ✅ source maps | ✅ through Javy (PKG-18) |
| B | md4c: 26 KB Wasm plus 4 KB JavaScript, HTML output only | 2.3 ms | ⚠️ Wasm stack traces | ✅ direct |
| C | Not measured; the Go runtime is large | Not measured | ⚠️ | ✅ |
| D | 42 KB | 23 ms | ✅ | ⚠️ |

**Decision.** Option A, as PKG-18 says, with three browser rules:

- Put the parser behind the interface `parse(bytes): Tree`, so that a Wasm parser that passes the WS6 suite can replace it.
- Parse in the page for files up to 256 KB. Parse larger files in a Worker, and show a progress line.
- Replace the general `yaml` library with a parser for the Tavola YAML subset (SYN-05). The subset has no anchors, tags or multi-line flow forms. Target 8 KB gzip.

**Consequences.** Positive: no second language, and normal browser debug tools. Negative: table-heavy files parse 3 times slower than prose. A 50 KB table-heavy file takes about 170 ms in Node on the test machine, which misses the PKG-21 laptop budget.

**Confidence:** Medium. **Reversibility:** Easy, behind the interface. **Change if:** E-BRW-3 finds first render above budget after a GFM table fix. Then fund option B as a v1.1 parser, with the tree passed as a compact array.

### BRW-04: Ship engines as lazy chunks of the same release, from the renderer's own base URL

**Context.** The measured gzip sizes are in section 9.1. Mermaid 12 uses the ELK layout by default. With ELK, the flowchart and sequence subset loads 717 KB. With dagre, it loads 261 KB. The full Mermaid file is 1.60 MB.

Vega with Vega-Lite and the interpreter is 284 KB. A fetch at display time from a URL in the file breaks "self-contained by default".

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One bundle with all engines | ✅ | ✅ | ✅ | ❌ 2 MB before the first word | ✅ | ✅ |
| B. Separate chunks of the same release, same base URL, lazy, hashed | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| C. Engines from a public CDN at display time | ❌ third-party request for each view | ✅ | ✅ | ✅ | ✅ | ❌ CDN must stay |
| D. Engines installed by the reader, as extensions | ✅ | ✅ | ✅ | ⚠️ install step | ⚠️ | ⚠️ |

**Decision.** Option B.

- The release folder holds `view.js` and its chunks. The renderer imports chunks relative to `import.meta.url`. A file can never name a chunk.
- A Mermaid chunk is a JavaScript module that exports the frame document as a string. The page imports it as a script, so the host needs no `connect-src` for it. The renderer puts the string into the frame.
- Pin the engines in the release: Mermaid 12.4.1, Vega 6.4.2, Vega-Lite 6.5.0, vega-interpreter 2.3.2. Publish the list in `tavola-release.json`.
- Set `layout: "dagre"` in the locked Mermaid configuration for v1. This makes the diagram chunk 2.7 times smaller, and it fixes the layout engine (issue for WS2 and WS4).
- Show each rich block first as its placeholder (CMP-16) at a fixed size. Load an engine when its first block comes within one viewport height.
- The standalone viewer inlines all chunks, so it makes no request.

**Budgets (gzip, checked in CI):**

| Chunk | Contents | Budget | Measured parts |
|---|---|---|---|
| `view.js` | Core, typed tree, validator stages 1 to 6, doc and deck views, tables, scene drawer, themes | 120 KB; target 90 KB | micromark with GFM 17 KB; YAML subset target 8 KB |
| `chart.js` | Chart compiler, Vega-Lite, Vega, interpreter, scene converter, frame | 300 KB | 284 KB with Vega-Lite; 201 KB without |
| `diagram.js` | Mermaid subset with dagre, frame | 300 KB | 261 KB |
| `exthost.js` | Extension host (SEC-10) | 40 KB | Not measured |
| `tavola-viewer.html` | All of the above, inlined | 900 KB | Sum of the above |

**Consequences.** Positive: a text-only file loads one chunk. Negative: the renderer depends on its base URL, so a host must copy the whole folder.

**Confidence:** High. **Reversibility:** Easy. **Change if:** E3 of WS2 shows that dagre draws grouped flowcharts badly. Then accept the ELK chunk and a 750 KB diagram budget.

### BRW-05: Put all interaction in renderer code, and give a useful static base

**Context.** The file holds data, never code (Principle 1). The requirements ask for sort and hover detail. CMP-05 puts chart interaction in the host, keyed by row. The pre-render (BRW-01) must give a useful page with JavaScript off.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Renderer code keyed by block type; static base from HTML and CSS | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. Interaction declared in the file (Vega-Lite `params`, Mermaid `click`) | ❌ expressions and callbacks | ⚠️ | ⚠️ | ✅ | ⚠️ | ⚠️ |
| C. Static base only, no client interaction | ✅ | ✅ | ✅ | ❌ no sort, no presenter | ✅ | ✅ |

**Decision.** Option A.

| Feature | JavaScript on | JavaScript off (pre-render) |
|---|---|---|
| Table sort | Header buttons with `aria-sort` (CMP-08) | Source order; no sort |
| Chart hover detail | Focus and pointer detail from the core's data copy | An SVG `<title>` on each mark, which browsers show as a native tooltip |
| Show data | Button that opens the table | `<details>` with the data table |
| Diagram text | "Show text" outline | `<details>` with the outline |
| Contents list | Panel with current-section mark | Plain list of links |
| Deck | Slides, keyboard, presenter view | Doc view; `?view=deck` gives full-height sections with CSS scroll snap |
| Speaker notes | Presenter window | `<details>` under each slide |
| Links | Destination shown; one click to go (SEC-05) | Plain links with `rel="noopener noreferrer"`; destination printed after the text |
| External data | Consent flow (SEC-08) | Static fallback only |

**Consequences.** Positive: no file can add behaviour. Negative: authors cannot add custom interaction; new interaction comes only with renderer releases.

**Confidence:** High. **Reversibility:** Easy.

### BRW-06: Present with the Fullscreen API, and control a presenter window from the main window

**Context.** WS3 defines the deck model and a 1280×720 canvas (VIE-06). The PowerPoint review draft asks for a responsive deck instead (PPT-A03). The deck must work from a local file with no server. `BroadcastChannel` needs two documents of one origin, and `file:` origins differ between browsers. The Presentation API and the Window Management API exist only in Chromium.

| Option | C1 | C3 | C4 | C5 | B3 offline and `file:` |
|---|---|---|---|---|---|
| A. Main window opens a second window and draws into it | ✅ no new channel | ✅ | ✅ | ✅ | ✅ the popup shares the opener's origin |
| B. Two tabs linked by `BroadcastChannel` | ✅ | ✅ | ✅ reload-safe | ✅ | ⚠️ not reliable on `file:` |
| C. Presentation API | ✅ | ✅ | ⚠️ Chromium only | ⚠️ | ⚠️ |
| D. One window with a split presenter layout | ✅ | ✅ | ⚠️ needs screen mirror off | ✅ | ✅ |

**Decision.** Option A, with D as the fallback when a popup blocker stops A. Use the Window Management API, where it exists, only to place the audience window on the second screen.

- **Fullscreen:** the `f` key or a button calls `requestFullscreen()` on the deck element. An embed inside an `<iframe>` needs `allowfullscreen`.
- **Scale:** keep the WS3 logical canvas, and scale it to fit the viewport with letterbox bars. A responsive deck (PPT-A03) changes only the scale rule.
- **Keys:** the deck reacts only while it has focus.

  | Key | Action |
  |---|---|
  | Right, Down, Page Down, Space | Next slide |
  | Left, Up, Page Up | Previous slide |
  | Home, End | First or last slide |
  | A number, then Enter | That slide |
  | `p`, `n`, `b` | Presenter window, notes, blank screen |
  | Escape | Leave fullscreen or the blank screen |

- **Touch:** a horizontal swipe of 50 px or more changes the slide. A tap in the right or left third changes the slide.
- **Presenter window:** current slide, next slide, rich speaker notes (VIE-03), a timer and the slide count. The main window holds the state. The renderer draws both windows. The audience window shows slides only.
- **URL state:** `#id` of the slide heading, so a citation link opens on the right slide.
- **Print:** `@page { size: 1280px 720px; margin: 0 }`, one slide for each page, notes off by default. The Print button first loads every engine and waits for all blocks, then calls `window.print()`. `beforeprint` cannot wait, so a keyboard print shows placeholders for blocks that did not load. WS3 owns tagged PDF export (VIE-14); browser print is a convenience, not an export.

**Consequences.** Positive: the presenter view works from a local file and offline. Negative: if the reader closes the main window, the presenter window loses its state.

**Confidence:** Medium. **Reversibility:** Easy.

### BRW-07: Offer five ways in, each one step

**Context.** The brief defines "easily" as a small, defined way to show a file in a page, and a standalone viewer page that opens local files. The local-file and email paths decide whether readers can use the source file at all (BRW-01).

| Option | B3 | B4 | B5 | C4 | Who uses it |
|---|---|---|---|---|---|
| Script tag and element | ❌ | ✅ | ✅ | ✅ | Page authors |
| npm package | ❌ | ✅ | ✅ | ✅ | Application developers |
| Standalone viewer file `tavola-viewer.html` | ✅ | ❌ | ✅ | ✅ | Readers with a local file |
| Installable viewer web app with a file handler | ✅ | ❌ | ✅ | ✅ | Readers who get files often |
| Publish action for static sites | ❌ | ❌ | ✅ | ✅ | Teams that publish a folder |

**Decision.** Ship all five in v1, from one release. Section 5.4 gives the exact code.

- **Script tag:** copy the release folder to the site. Then use one `<script type="module">` and one `<tavola-view>` element. Use a CDN only with an exact version and `integrity`.
- **npm:** `npm install @tavola/view`, then `render(element, source, options)`.
- **Standalone viewer:** one HTML file with all chunks inline and CSP `default-src 'none'`. It opens files through a file picker or drag and drop. It sends nothing.
- **Viewer web app:** the hosted viewer page is also an installable web app. On Chromium desktop, its manifest `file_handlers` entry offers "Open with Tavola Viewer" for `.md` files. The operating system reads only the last suffix (PKG-04). Thus the handler offers itself for all `.md` files. It shows a plain Markdown view for a file with no version line.
- **Publish action:** `tavola/publish-action` validates a folder, pre-renders each file (H2), copies the sources and the renderer, and writes an index and a sitemap.

**Email story.** A reader gets `report.tavola.md`:

1. Any text editor shows readable Markdown (C2).
2. If the reader installed the viewer web app, a double-click opens the views offline.
3. Otherwise the reader drags the file onto the hosted viewer page. The page reads the file locally and sends nothing.
4. The sender can also attach a PDF export (VIE-14), never an HTML file.

**Consequences.** Positive: each user has a path of one step. Negative: five channels to test and document.

**Confidence:** High. **Reversibility:** Easy.

### BRW-08: Define three Browser Viewer profiles, and test each in three engines

**Context.** PKG-15 defines a Browser Viewer class for current Chromium, Firefox and Safari and their previous majors. SEC-19 gives the safety claim to a browser only after the leak test passes. BRW-01 adds a pre-render, and BRW-02 adds host CSP cases.

| Option | C1 | C5 | C6 |
|---|---|---|---|
| A. One Browser Viewer class, as in PKG-15 | ⚠️ pre-render untested | ✅ | ⚠️ |
| B. One class with three profiles: Embedded, Standalone, Pre-render | ✅ each mode has its own tests | ✅ shared harness | ✅ |
| C. Separate classes for each entry point | ✅ | ❌ five suites | ⚠️ |

**Decision.** Option B.

| Profile | Required tests |
|---|---|
| Embedded (M1) | Display plan, DOM snapshot, leak matrix under host CSPs "none", "lax" (`default-src *`) and "strict" (from `tavola-csp.json`); Trusted Types with zero violations; id mode `prefixed` |
| Standalone (M2) | As Embedded, from `https:` and from `file:`; zero requests of any kind |
| Pre-render (M3) | Output checks: no script except the pinned enhancer; `<meta>` CSP present; source link and SHA-256 present; HTML that passes the Nu validator; JavaScript-off display; crawler text check |

**Test plan:**

| Test | Method | Pass criterion |
|---|---|---|
| Display | Each WS6 viewer case through the display plan JSON hook; DOM snapshot in three engines | Same display plan as the reference |
| Visual | Screenshot of each scene and diagram case | Pixel difference under 0.5% against the reference for that engine |
| Leaks | WS4 experiment 3 matrix (L1–L17) for the core, each frame and each host CSP | No DNS query or connection to a canary host |
| Sinks | Trusted Types enforced in the harness; a lint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` and named lookups | Zero violations |
| Size | Gzip size of each chunk in CI | Each chunk at or under its BRW-04 budget; a pull request fails at 1 KB over |
| Speed | Lighthouse-style trace for a 50 KB prose file and a 50 KB table file, on a 2024 laptop profile and a mid-range phone profile | PKG-21 targets |
| Accessibility | axe-core with zero serious issues; a manual pass with NVDA, VoiceOver and TalkBack each release | Zero serious issues; WS2 E5 criteria |
| JavaScript off | Playwright with `javaScriptEnabled: false` on each pre-render | Headings, text, tables, chart titles and data present |
| Crawler | Fetch each pre-render with no JavaScript; extract text | All WS2 index text (CMP-18) appears |
| Agents | Fetch the source through the `rel="alternate"` link | Bytes equal the hash in the page |

**Confidence:** High. **Reversibility:** Easy.

## 5. Specification sketch

### 5.1 Module interface (TypeScript)

```ts
export type ViewName = "doc" | "deck";
export type Isolation = "frames" | "frame" | "origin";

export interface RenderOptions {
  view?: ViewName;                       // default "doc"
  theme?: string | ThemeTokens;          // built-in or installed theme; never a URL
  policy?: ViewerPolicy;                 // WS4 external data policy; default: deny
  isolation?: Isolation;                 // default "frames" (BRW-02 option B)
  rendererOrigin?: string;               // required when isolation is "origin"
  idMode?: "prefixed" | "plain";         // default "prefixed" in M1, "plain" in M2 and M3
  slide?: string;                        // heading id to open in the deck view
  onDiagnostics?: (d: Diagnostic[]) => void;   // WS5 AGT-02 objects
  onLink?: (link: ClassifiedLink, e: MouseEvent) => boolean; // return false to cancel
}

export interface TavolaView {
  readonly tree: TavolaRoot;             // WS1 SYN-10 tree
  readonly diagnostics: readonly Diagnostic[];
  readonly sourceSha256: string;
  setView(view: ViewName): void;
  goTo(fragment: string): boolean;       // "#id" or "#:~:text=..." (AGT-10)
  present(options?: { presenter?: boolean }): Promise<void>;
  printReady(): Promise<void>;           // loads all engines and draws every block
  destroy(): void;
}

export function render(
  target: Element,
  source: string | Uint8Array | Blob,
  options?: RenderOptions,
): Promise<TavolaView>;
```

### 5.2 The element

```html
<tavola-view src="reports/q4.tavola.md" view="doc"></tavola-view>
```

| Attribute | Values | Rule |
|---|---|---|
| `src` | A URL | Same origin, or a CORS response. Fetched once with `credentials: "same-origin"`. |
| `view` | `doc`, `deck` | Default `doc` |
| `slide` | A heading id | Deck only |
| `theme` | A built-in or installed theme name | Never a URL |
| `isolation` | `frames`, `frame`, `origin` | Default `frames` |
| `renderer-origin` | An HTTPS origin | Only with `isolation="origin"` |

Events: `tavola-ready`, `tavola-diagnostics`, `tavola-navigate` (cancellable), `tavola-error`.

### 5.3 Policies for each mode

Frame document head, written at build time (the hashes come from the release):

```html
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'sha256-BUNDLE' 'sha256-BOOT'; style-src 'unsafe-inline'; img-src data:; font-src data:; worker-src blob:; base-uri 'none'; form-action 'none'">
```

The `charset` line is mandatory. In test P7, a frame document decoded as windows-1252 changed the non-ASCII bytes in the Mermaid bundle, so its hash failed.

Additions for a strict host page (from `tavola-csp.json`):

```json
{
  "release": "1.0.0",
  "script-src": ["'self'", "'sha256-BOOT-MERMAID'", "'sha256-BUNDLE-MERMAID'", "'sha256-BOOT-SCENE'"],
  "worker-src": ["blob:"],
  "img-src": ["blob:"],
  "trusted-types": ["tavola-frame"],
  "iframe-attributes": ["allowfullscreen"]
}
```

Standalone viewer (`tavola-viewer.html`), as a `<meta>` CSP:

```text
default-src 'none'; script-src 'sha256-…'; style-src 'sha256-…'; img-src blob: data:; font-src data:; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types tavola-frame
```

Pre-render page head (M3, static host that cannot set headers):

```html
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy"
      content="default-src 'none'; script-src 'self' 'sha256-BOOT-MERMAID' 'sha256-BUNDLE-MERMAID' 'sha256-BOOT-SCENE'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src blob:; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types tavola-frame">
<meta name="referrer" content="no-referrer">
<meta name="tavola-source-sha256" content="9f2c…">
<meta name="tavola-renderer" content="@tavola/view 1.0.0">
<link rel="alternate" type="text/markdown; variant=tavola" href="q4.tavola.md">
<script type="module" src="_tavola/1.0.0/enhance.js"></script>
```

The `static` pre-render profile omits the `<script>` element and `script-src` entries.

### 5.4 Distribution examples

One script tag. First copy the release folder to `/_tavola/1.0.0/`:

```html
<script type="module" src="/_tavola/1.0.0/view.js"></script>
<tavola-view src="/reports/q4.tavola.md"></tavola-view>
```

npm:

```ts
import { render } from "@tavola/view";

const response = await fetch("/reports/q4.tavola.md");
const view = await render(document.querySelector("#report")!, await response.text(), { view: "doc" });
view.goTo("#revenue");
```

Web app manifest entry of the hosted viewer:

```json
{
  "name": "Tavola Viewer",
  "start_url": "/",
  "display": "standalone",
  "file_handlers": [
    { "action": "/open", "accept": { "text/markdown": [".md"] } }
  ]
}
```

Publish action: **[Changed: use `Obsidian-Owl/tavola/publish-action` with `profile: static` (REV-11), and pin each action by full SHA (ENG-15); see [README §4.4.3](../../architecture/README.md#443-browser-modes).]**

```yaml
name: Publish Tavola site
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  publish:
    runs-on: ubuntu-24.04
    steps:
      - uses: actions/checkout@v4
      - uses: tavola/publish-action@v1
        with:
          input: docs
          output: _site
          profile: enhanced
          fail-on: error
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
      - uses: actions/deploy-pages@v4
```

Output for each source file `docs/q4.tavola.md`: `_site/q4.html` (pre-render), `_site/q4.tavola.md` (source, byte for byte), `_site/_tavola/1.0.0/` (renderer), `_site/index.html` and `_site/sitemap.xml`.

### 5.5 Conformance case for the Pre-render profile

```json
{
  "id": "brw.prerender.static-base.001",
  "class": "Browser Viewer",
  "profile": "Pre-render",
  "input": "cases/brw/q4.tavola.md",
  "javascript": false,
  "expect": {
    "scripts": ["_tavola/1.0.0/enhance.js"],
    "meta": { "tavola-source-sha256": "sha256-of-input" },
    "alternateType": "text/markdown; variant=tavola",
    "text": ["Revenue by quarter", "Q3 revenue grew 12%", "EU", "APAC"],
    "ids": ["revenue", "data"],
    "requests": []
  }
}
```

## 6. Interfaces and assumptions

| Workstream | Assumption or conflict | Proposal |
|---|---|---|
| Brief §3.2 | The brief calls pre-rendered HTML a deployment mode. The user now leaves the question open. | BRW-01 keeps a pre-render only as a same-code cache under H2. |
| WS3 | **Conflict:** VIE-13 keeps an HTML export, and VIE-16 launches HTML and PPTX exports. | Remove VIE-13 as an export; its rules move to the Pre-render profile. PPTX follows the PowerPoint review. |
| WS3 | **Conflict:** VIE-06 fixes a 1280×720 canvas; PPT-A03 asks for a responsive deck. | BRW-06 scales either model; WS3 decides the model. |
| WS3 | WS3 has no presenter view decision. | Adopt BRW-06 for browsers. |
| WS4 | **Conflict:** SEC-02 says "never use `srcdoc`" and puts frames on a renderer origin in M2. An offline standalone viewer cannot reach an origin. | Accept `srcdoc` frames with their own `<meta>` CSP (P1, P6); keep the renderer origin as an option. |
| WS4 | **Conflict:** SEC-03 prefixes all DOM ids, which breaks `#id` links in a pre-render with JavaScript off. | Id mode: prefix in M1 only. |
| WS4 | SEC-10 asks whether a Worker runs in an opaque-origin frame. | Yes in Chromium 158; the Worker inherits the frame CSP (P1, P8). Test Firefox and WebKit. |
| WS4 | Section 6.6 locked Mermaid configuration has no `layout` key. | Add `layout: "dagre"` (BRW-04). |
| WS4 | **Conflict:** SEC-02 names the element `<tavola-doc>`; PKG-21 names it `<tavola-view>`. | Use `<tavola-view>`. |
| WS2 | **Conflict:** CMP-19 shows Mermaid SVG in `srcdoc` display frames; SEC-12 shows it as `<img>`. | Use `<img>` from `blob:` (P7 measured it). |
| WS2 | **Conflict:** CMP-19 runs Vega in a Worker from the page; SEC-13 runs it in a sandboxed Worker. | Worker inside the scene frame (P8). |
| WS2 | **Conflict:** budgets: CMP-19 60 KB core and under 700 KB Mermaid; PKG-21 120, 350 and 900 KB. | BRW-04 measured budgets: 120, 300 and 300 KB. |
| WS2 | E3 compares ELK and dagre. | BRW-04 needs the result; dagre is 2.7 times smaller. |
| WS5 | **Conflict risk:** a schema validator that compiles code at run time, such as ajv, needs `'unsafe-eval'`. | Precompile all schemas at build time (ajv standalone output) for the viewer. |
| WS5 | The viewer runs AGT-01 stages 1 to 6 for fallback decisions. | Stages 7 and 8 run only when the reader opens the problem panel. |
| WS6 | **Conflict:** PKG-21 says pre-render output "MUST contain no script" and also "MAY load the web component later". | Two Pre-render profiles: `static` (no script) and `enhanced` (one pinned enhancer). |
| WS6 | **Conflict:** PKG-21 uses a closed shadow root. | Use an open shadow root (BRW-02). |
| WS6 | **Conflict:** the brief, WS1 and WS4 examples use `.tav.md`; PKG-04 chose `.tavola.md`. | This analysis follows PKG-04. |
| WS6 | Parse speed: micromark ran 0.28 MB/s on a table-heavy file. | PKG-21 speed budget needs E-BRW-3. |

## 7. v1 and later

| In v1 | Later |
|---|---|
| ES module, `<tavola-view>`, standalone viewer file, viewer web app, publish action | Browser extension for Chromium and Firefox (v1.1), Safari later |
| `srcdoc` engine frames; `frame` and `origin` options | Process-isolated frames if browsers expose a control for them |
| Pre-render profiles `static` and `enhanced` | Partial re-render in place of full replacement |
| TypeScript parser | Wasm parser behind the same interface, if E-BRW-3 needs it |
| Mermaid subset with dagre | ELK chunk, if WS2 E3 shows a need |
| Fullscreen, presenter window, print | Presentation API on Chromium; remote control from a phone |
| Three Browser Viewer profiles | A "Built-in" profile if a browser vendor adopts Tavola |

## 8. Risks and validation experiments

| ID | Risk | Method | Success criterion | Effort |
|---|---|---|---|---|
| E-BRW-1 | Firefox or WebKit treats `srcdoc` frame CSP, Workers or WebRTC differently | Run section 9.1 tests P1 to P8 and WS4 channels L1–L17 in Playwright Firefox and WebKit and on Safari for macOS and iOS | No canary hit in any engine | 4 days, within WS4 experiment 3 |
| E-BRW-2 | Engine frames make a long report slow | WS2 E7 report (20 charts, 10 diagrams) with one Mermaid frame and one scene frame | First screen under 2 s on a mid-range phone | 3 days |
| E-BRW-3 | Parse time misses the first-render budget | Profile micromark GFM tables; test a table fix; compare a Rust Wasm parser on the WS6 corpus | 50 KB file in 150 ms on a 2024 laptop | 5 days |
| E-BRW-4 | Pre-render and live render differ | Render the WS6 corpus both ways; compare DOM and display plans | Identical display plans; DOM differences only in enhancer attributes | 3 days |
| E-BRW-5 | Text directives and find in page fail inside the shadow root | Open `#:~:text=` links and use find in page in three engines | The quote is found and marked in each engine | 1 day |
| E-BRW-6 | Crawlers ignore H2 pages | Publish 20 H2 pages on a test site; check search engine indexes and AI crawler logs after 30 days | All pages indexed with chart titles and table text | 2 days plus wait |
| E-BRW-7 | Readers cannot open an emailed file | 10 readers get a `.tavola.md` by email, with the BRW-07 instructions | 8 of 10 open the deck view within 2 minutes | 3 days |

## 9. Experiments run for this analysis

### 9.1 Local results

Environment: Google Chrome for Testing 158.0.8127.88, headless, through Playwright 1.63.0; Node 22.23.5. Files are in `/tmp/claude-0/s/101418833155/scratchpad/ws8/`. Firefox and WebKit were not available.

**Isolation tests** (`exp/iso.mjs`, `exp/mm.mjs`, `exp/vg.mjs`). The attacker script in each frame tried `fetch`, an image, `prefetch`, `sendBeacon`, WebSocket, CSS `url()`, a blob Worker that fetches, `localStorage`, top navigation and `window.open`. A canary server logged each request.

| Test | Set-up | Result |
|---|---|---|
| P1 | Host page with no CSP; `srcdoc` frame, `sandbox="allow-scripts"`, own `<meta>` CSP | 0 canary hits; Worker created, its fetch blocked; storage and navigation threw `SecurityError`; origin `null` |
| P2 | Same, with no `<meta>` CSP (control) | 7 canary hits: fetch, prefetch, beacon, WebSocket, image, CSS, Worker |
| P3 | Strict host CSP that does not list the frame script hash | Frame script blocked: the frame inherits the host policy |
| P3b | Strict host CSP that lists the hash | Frame ran; 0 canary hits |
| P4 | `sandbox=""` `srcdoc` frame, `default-src 'none'`, inline SVG with an external image and `@import` | SVG drawn (200×80, red fill); both external loads blocked |
| P5 | SVG with an external image and `@import`, shown as `<img>` from `blob:`, host `img-src blob:` | Drawn; 0 canary hits; no CSP errors |
| P6 | Standalone viewer from `file:` with a `<meta>` CSP; `srcdoc` frame with Worker | Frame and Worker ran; 0 canary hits |
| P7 | Mermaid 12.4.1 full bundle (5.6 MB) inline in a `srcdoc` frame; CSP with no `'unsafe-eval'`; SVG back as `<img>` | Frame ready in 361 ms; flowchart drawn in 66 ms; 14.9 KB SVG with no `<script>` and no `foreignObject`. First run failed on a charset error (section 5.3). |
| P8 | Vega-Lite 6.5.0 compile and Vega 6.4.2 headless with the interpreter, in a blob Worker inside a `srcdoc` frame, CSP with no `'unsafe-eval'` | Scene graph with 57 items in 50 ms |

WebRTC (L2) was not tested, because the canary listened only for TCP.

**Sizes** (esbuild 0.28.2, minified, gzip level 9):

| Item | Minified bytes | Gzip bytes |
|---|---|---|
| micromark 4.0.3 with GFM, parse only | 61,316 | 17,197 |
| `yaml` 2.9.1 | 103,405 | 32,006 |
| markdown-it 15.0.3 | 99,590 | 41,631 |
| markdown-wasm 1.2.0 (md4c): Wasm and JavaScript | 66,224 | 30,104 |
| Vega 6.4.2 and vega-interpreter 2.3.2 | 562,890 | 200,733 |
| The same, with Vega-Lite 6.5.0 | 819,393 | 283,540 |
| Mermaid 12.4.1, one file | 5,601,601 | 1,603,967 |
| Mermaid flowchart and sequence, dagre, split (33 files loaded) | 954,327 | 260,792 |
| Mermaid flowchart and sequence, ELK, split (34 files loaded) | 2,459,990 | 717,480 |

**Parse speed** (Node 22, 100 KB input, mean of 10 to 20 runs):

| Parser | Prose file | Table-heavy file |
|---|---|---|
| micromark with GFM, events | 124 ms (0.79 MB/s) | 344 ms (0.28 MB/s) |
| micromark, no GFM | 91 ms (1.07 MB/s) | Not run |
| markdown-it, tokens | Not run | 23 ms (4.26 MB/s) |
| md4c in Wasm, HTML out | Not run | 2.3 ms (41.7 MB/s) |

## 10. Open questions

1. Do Firefox and WebKit apply a `srcdoc` frame's own `<meta>` CSP to its Workers and block WebRTC? E-BRW-1 must answer this before the safety claim covers M1.
2. Will WS2 accept dagre as the v1 Mermaid layout? The answer sets the diagram budget at 300 KB or 750 KB.
3. Does the WS3 deck use a fixed canvas or a responsive layout after the PowerPoint review? BRW-06 supports both, but print size depends on it.
4. Should the hosted viewer accept a `?src=` URL? It would fetch the document from a host that the reader names. This needs a WS4 decision on what the viewer shows before the fetch.
