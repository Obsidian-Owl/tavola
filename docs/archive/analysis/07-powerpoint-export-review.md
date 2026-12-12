# Remove PowerPoint export from v1 and from the requirements

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


This record reviews one question: does PowerPoint export constrain the Tavola format? The audit found that PowerPoint shaped at least ten decisions in the research baseline and in the workstream analyses. Under the decision rule, one such decision is enough to remove PowerPoint export. The user then decided: "PowerPoint is irrelevant." This record gives the audit, the evidence, the options, the decision and the exact changes.

**Decision rule (from the user).** Keep PowerPoint export only if it imposes zero constraints on the format, the doc view, the deck view, the theme model and the component vocabulary. If any capability, decision or design effort exists only to serve PowerPoint, remove PowerPoint export from v1 and from the requirements.

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| PPT-01 | Remove PowerPoint export from v1, from the requirements and from the baseline (option A) | High | Easy: a later converter needs no format change |
| PPT-02 | Make the browser renderer the surface to read, present and share a Tavola file | High | Hard |
| PPT-03 | Make PDF, printed from the browser renderer, the only v1 export | Medium | Easy |
| PPT-04 | Replace each PowerPoint-derived decision with the replacement in the audit table (section 3) | High | Hard for theme roles and layout names, which appear in files |
| PPT-05 | Add a principle: no format feature exists only to serve an export target | High | Hard |
| PPT-06 | Build no PowerPoint converter in v1. Do not forbid third-party converters outside the specification | High | Easy |

## 2. Architecture view

The first diagram shows how PowerPoint reached into the core before this review. Each red edge is a constraint that flowed back from the export into the format.

```mermaid
flowchart LR
  P["PowerPoint export (PptxGenJS)"]
  T["Theme: 12 Office colour slots"]
  L["Layouts: 7 Office layout names in files"]
  C["Charts: 6 types, 6 colour groups"]
  K["Component contract: export.pptx field"]
  O["Overflow: fit without font metrics"]
  V["Canvas: PowerPoint widescreen size"]
  S["Security: OOXML rules"]
  P -->|"shaped"| T
  P -->|"shaped"| L
  P -->|"shaped"| C
  P -->|"shaped"| K
  P -->|"shaped"| O
  P -->|"shaped"| V
  P -->|"added"| S
  linkStyle 0,1,2,3,4,5,6 stroke:#c0392b
```

The second diagram shows the presentation and share story after the decision. Nothing flows back into the format.

```mermaid
flowchart LR
  F["Tavola file (.tav.md)"] --> R["Browser renderer"]
  R --> D["Doc view"]
  R --> K["Deck view"]
  K --> PV["Presenter view with speaker notes"]
  R --> PR["Browser print"]
  PR --> P1["Tagged PDF: document"]
  PR --> P2["Tagged PDF: deck, optional notes pages"]
  R --> H["Hosting: converter or native rendering (WS8 decides)"]
  F --> SH["Share: send the file or a link"]
  F --> AG["Agent on request, outside the specification"]
  AG --> X["PPTX, Word or other formats"]
```

## 3. Audit: decisions that PowerPoint shaped

The table lists each decision, proposal or claim in the inputs that PowerPoint shaped. The column "Without PowerPoint" gives the replacement. The owner workstream specifies the exact values.

| ID | Decision and source | PowerPoint link | Cost to the format | Without PowerPoint | Owner |
|---|---|---|---|---|---|
| PPT-A01 | Theme of 12 colour roles: `text`, `background`, `text-muted`, `surface`, `accent-1`–`accent-6`, `link`, `link-visited`; 2 required fonts (Report: Compile one token file; VIE-08) | The roles copy the Office slots `dk1`, `lt1`, `dk2`, `lt2`, `accent1`–`accent6`, `hlink`, `folHlink` and the major and minor fonts | Only 6 accents. No sequential or diverging ramps. No status colours. A `link-visited` role that a private viewer does not need. | Semantic roles from renderer needs: text, surface, border, accent, link, focus and status colours. Chart palettes: categorical (8–12), sequential, diverging. Fonts: heading, body, mono. | WS3 |
| PPT-A02 | Colours in sRGB hex only; no wide gamut in v1 (VIE-08) | OOXML `srgbClr` and Mermaid both need hex | No Display P3 or OKLCH tokens | Allow DTCG colour spaces. The compiler computes an sRGB hex value only for the Mermaid bridge. | WS3 |
| PPT-A03 | At most 6 colour groups in a chart, from `accent1`–`accent6` (CMP-17; CMP open question 3) | The six Office accents | The validator rejects charts with 7 or more series | Take the group limit from the categorical palette and from perception tests (E5), not from Office | WS2, WS3 |
| PPT-A04 | Token compiler writes OOXML `clrScheme` and fonts, patches `theme1.xml`, and maps to Google Slides colours (VIE-09; Report table) | PowerPoint theme, and PPTX as the route into Google Slides | One compile target and an XML patch that depends on PptxGenJS internals | Compile tokens to CSS, Vega-Lite `config` and Mermaid `themeVariables` only | WS3 |
| PPT-A05 | Seven layouts with Office names: `title`, `section`, `content`, `two-content`, `comparison`, `caption`, `blank`; `[!layout NAME]` in files (VIE-05; Note 03 synthesis item 4) | Pandoc's seven PowerPoint layout names | Office names enter file syntax, which is hard to reverse. No full-bleed visual, statement or grid layouts. | Derive the layout set from the slide cells and reader tests. Choose Tavola names. Stack cells on portrait screens, as iA Presenter does. | WS3, WS1 registry |
| PPT-A06 | Canvas 1280×720 px, justified as "the PowerPoint widescreen size"; "keeps PDF and PPTX faithful" (VIE-06; Report canvas row; Note 03 §3) | PPTX stores one fixed slide size | A deck that does not adapt to the screen | Decide the canvas on presenter, projector and PDF needs only. Assess an adaptive deck, as iA Presenter does. Delete the EMU line. | WS3, WS8 |
| PPT-A07 | Overflow: count budgets, shrink to 24 px at most, tables cut to 8 of 24 rows; pixel fit "later, in the exporter" (VIE-06; AGT deck rules) | python-pptx `fit_text()` needs the font file; a PPTX writer cannot measure text | Long tables lose rows on slides. Fit waits for an exporter. | Keep count budgets as validator warnings. Measure fit in the browser renderer, which has font metrics. Let a deck table scroll and sort; cut rows only in PDF. | WS3, WS5 |
| PPT-A08 | Six chart types, with "native in PowerPoint" as a C5 reason; `x` and `y` rule "across … the PowerPoint export"; OOXML number formats; "PPTX series description" for native types (CMP-02, CMP-03, CMP §5.1, WS3 interfaces) | PptxGenJS supports area, bar, bar3d, bubble, bubble3d, doughnut, line, pie, radar and scatter | Chart types outside that list (histogram, box plot, heatmap, small multiples, reference bands) lose a reason to exist | Choose chart types on reader needs and the Vega-Lite profile only. Delete the native-chart mapping. | WS2 |
| PPT-A09 | Component contract field `export: { html, pdf, pptx }` and the export hints paragraph (CMP §5.1) | One key for each export target | Each component must plan a PowerPoint form | Delete `pptx`. HTML is not an export, so delete `html` too. Keep `pdf`. | WS2 |
| PPT-A10 | Speaker notes written as one `<a:p>` for each paragraph, through `addNotes` and an XML patch (VIE-15) | PPTX notes hold plain paragraphs | Notes limited to plain text in the export | Keep the notes model of VIE-03. Let the presenter view show notes with links, lists and small tables. | WS3 |
| PPT-A11 | PPTX pipeline: PptxGenJS, two XML patches, a fork of about 10,000 lines, experiment X4, `@tavola/export-pptx`, an export conformance level (VIE-15, VIE-16, WS6 §§ on packages) | The export itself | About 4 person-days for X4 alone, and a stale dependency | Delete all of them | WS3, WS6 |
| PPT-A12 | Security rules for PPTX: no macros, OLE, ActiveX or remote templates; formula guard in chart workbooks (SEC-18 §6.10) | OOXML attack surface | Rules and tests for a format that Tavola does not need | Delete the PowerPoint row | WS4 |
| PPT-A13 | Light mode only "for PDF and PPTX" (VIE-10) | Export scope | None of note | Light mode for PDF only | WS3 |
| PPT-A14 | Builds: "omit in v1, or collapse them in exports", from Slidev's one PPTX slide for each click (Report: deck problems table) | Export behaviour | None in v1 | Decide builds as a viewer feature. PDF collapses them. | WS3 |
| PPT-A15 | Claims: "PowerPoint is the one export where Tavola's structure gives a clear advantage"; "difficult PowerPoint export" as a main risk; "Native PowerPoint, made from rich blocks" (Report: summary, results table, open-question answer) | Advocacy | Design effort pulled toward PowerPoint | Tavola's advantage is the renderer: live charts, sort, hover, doc and deck from one file, and safe display | Report owner |
| PPT-A16 | Open question "Which exports matter at launch: PDF, PowerPoint, HTML?" and WS3's rating "misses the main corporate format" (Requirements; VIE-16 option B) | Requirement | Keeps PowerPoint as a candidate goal | Close the question: PDF only; the browser renderer presents and shares | Requirements owner |
| PPT-A17 | Slide titles from headings, justified in part by Microsoft's PowerPoint accessibility guidance (Report: Headings define slides; VIE-01) | Citation only | None | Keep the rule. Cite WCAG 2.2 SC 2.4.6 and W3C WAI guidance instead. | WS3 |

This review checked two more items. PowerPoint did not shape them:

- The speaker notes model (prose goes to notes) comes from iA Presenter and Pandoc. It stays.
- The PDF pipeline choice (Chromium for decks, Typst for documents) comes from tagged PDF needs. Section 6 still proposes a change, because of the browser-first decision, not because of PowerPoint.

## 4. Evidence

### 4.1 PowerPoint's native limits against Tavola's needs

| Need in the requirements | PowerPoint and its generators | Tavola browser renderer |
|---|---|---|
| Charts | PptxGenJS 4.0.1 lists 10 chart types plus combo charts ([PptxGenJS](https://gitbrent.github.io/PptxGenJS/docs/api-charts/)). Histogram, box and whisker, waterfall, treemap and funnel use the separate Office 2016 chartEx family. Other generators reject chartEx: jsreport throws an error, and Apryse lists them as unsupported ([Apryse](https://fluent.apryse.com/documentation/designer-guide/Reference/ChartTagLimitations)). | Any type in the locked Vega-Lite profile |
| Chart interaction ("hover detail") | The PptxGenJS chart API documents no tooltip or interaction option | Hover detail, focus and "show data" (CMP §5.1) |
| Sortable tables | Static PPTX tables; WS3 cut deck tables to 8 rows | Sort with `aria-sort`, and scroll |
| Any device | PPTX fixes the slide size in the presentation part (Note 03 §3). iA: "PowerPoint still forces us to obey strict resolutions and aspect ratios" (Note 03 §3). | Doc view on phones; deck view that can adapt |
| Diagrams | Every HTML-based exporter turns SVG diagrams into pictures; native shapes need a DrawingML layout engine (Note 03 §5) | Mermaid in a sandbox, drawn as SVG |
| Design tokens | 12 colour slots with 6 accents, and 2 fonts (Note 03 §4) | DTCG 2025.10 with light and dark contexts |
| Fonts | "A .pptx names fonts, it does not embed them" (Note 03 §5, Slidev). iA warns that custom fonts can fail, and Google Slides has no custom fonts. | Fonts as hashed assets in the package (WS6) |
| Accessibility | Chart alt text is manual; reading order follows insertion order (Note 03 §7) | Required descriptions, a data table for each chart, source order |

### 4.2 Generator cost and maintenance

- PptxGenJS: last release 4.0.1 on 26 June 2025, 18 months before this review (npm registry, checked 11 December 2026).
- python-pptx: last release 1.0.2 on 7 August 2024, 16 months before this review (PyPI, checked 11 December 2026).
- Pandoc pptx writer: seven layouts only; column widths and pauses do not work (Note 03 §5).
- WS3 needed two XML patches on PptxGenJS internals and planned a fork of about 10,000 lines if the library stops (VIE-15).
- Marp took from 2019 to 2025 to ship an experimental editable mode, and it needs LibreOffice (Report: Generate editable PowerPoint).
- WS6 targets TypeScript, Go and Python. A native exporter in each language triples the cost.

### 4.3 Audience need in 2026

The need for PPTX files is real, but agents now meet it outside any document format:

- Claude creates and edits PowerPoint files since September 2025, generally available on 21 October 2025 ([Anthropic](https://claude.com/blog/create-files)).
- ChatGPT Slides exports PPTX, and a ChatGPT add-in runs inside PowerPoint ([OpenAI Help](https://help.openai.com/en/articles/20001605-creating-and-collaborating-on-slides-in-chatgpt); [OpenAI Help](https://help.openai.com/en/articles/20001242-chatgpt-for-powerpoint)).
- NotebookLM added PowerPoint export on 20 March 2026 (Report: Launch static HTML).
- Microsoft 365 Copilot had more than 30 million paid seats on 29 July 2026 ([Microsoft](https://news.microsoft.com/source/2026/07/29/microsoft-cloud-and-ai-strength-fuels-fourth-quarter-results-4)).

Web-first deck tools show the other side:

- Gamma, with more than 100 million users, recommends the web link for digital share. Its engagement analytics work only on links, not on PDF or PPTX ([Gamma](https://gamma.app/explore/content/guides/how-to-create-web-native-presentations-that-outperform-static-file-exports)). Its own guide says that PPTX export often needs "some manual cleanup" (Report).
- Tome closed its slide product on 30 April 2025 and moved to sales software ([ClickUp summary](https://clickup.com/p/ai-slides/tome-alternative)).
- Pitch cut two-thirds of its staff and moved toward sales rooms ([TechCrunch](https://techcrunch.com/2024/01/08/pitch-christian-reber-venture-funding/); Sacra, lower confidence).
- iA Presenter offers web share, and its PPTX export is still in beta (Note 03 §6).

Interpretation: a reader who must edit in PowerPoint can ask an agent to convert the file. A Tavola file is Markdown, which agents read well. This path needs no Tavola code and no format constraint.

### 4.4 A lossy converter can live outside the specification

- Slidev's `pptx-editable` mode measures the rendered page and rebuilds shapes. It uses a picture for each slide that it cannot rebuild (Note 03 §5). It reads the renderer output, not the source format.
- Marp writes one picture for each slide by default (Note 03 §5).
- Gamma converts fluid cards to fixed slides at export time (Note 03 §2).

Thus a one-way converter needs nothing from the format. The baseline did not take this path. It pulled PowerPoint into the theme, the layouts, the charts and the component contract.

## 5. Options

| Option | C1 Safety | C2 Markdown | C3 Agents | C4 Experience | C5 Cost | C6 Durability | Zero constraints? |
|---|---|---|---|---|---|---|---|
| A. Remove PowerPoint export from v1 and from the requirements | ✅ No OOXML rules or attack surface | ✅ No Office names in files | ✅ Smaller vocabulary; agents convert on request | ⚠️ No one-click editable file; richer charts, themes and layouts | ✅ No third pipeline, patches or fork | ✅ No Office names or slot themes in circulation | ✅ Yes |
| B. Optional, non-normative converter outside the core | ⚠️ The converter writes OOXML | ✅ No effect | ✅ No effect | ✅ A lossy file for those who ask | ⚠️ Someone maintains it | ⚠️ Pressure to add format hooks | ✅ Only with a governance guard |
| C. Launch export with native editable objects (old baseline) | ⚠️ Needs SEC-18 OOXML rules | ⚠️ Office layout names in files | ⚠️ Rules shaped by the PPTX map | ⚠️ Editable file, but 6 chart types and 6 colour groups | ❌ Third pipeline at launch on stale libraries | ❌ VIE-05 and VIE-08 rate the names Hard to reverse | ❌ No: at least 10 constraints |

## 6. Decision

**Choose option A.** The audit found at least ten decisions that exist only to serve PowerPoint (PPT-A01 to PPT-A12). The decision rule then requires removal. The user confirmed: "PowerPoint is irrelevant."

Option B stays possible after v1, under these conditions:

- A converter reads the rendered output of the browser renderer, not special fields in the file.
- A converter requests no change to the specification.
- The Tavola project does not build or maintain it in v1.

**What replaces PowerPoint:**

| Need | v1 answer | Owner |
|---|---|---|
| Read on any device | The browser renderer shows the doc view and the deck view directly from the `.tav.md` file | WS3, WS8 |
| Present | Full-screen deck view, keyboard and clicker control, and a presenter view with speaker notes, next slide and timer. It works offline, because the file is self-contained. | WS3, WS8 |
| Present in a video call | Share the browser tab or window | WS8 |
| Share | Send the file, or a link to a hosted page. The standalone viewer page opens local files with no server and no network. | WS6, WS8 |
| Host on a site | Open decision: an HTML converter or native rendering in the browser. WS8 (`08-browser-rendering-architecture.md`) decides. | WS8 |
| Print, attach, archive | Tagged PDF from the browser renderer's print output: one page for each slide, an optional notes variant, and the document with a contents list | WS3 |
| Edit in PowerPoint or Word | Ask an agent to convert the file. The result is outside the specification and is not a Tavola feature. | None |

PDF from the browser lets one renderer draw every chart and diagram in each output. WS3 chose Typst for document PDF (VIE-14). WS3 and WS8 should test whether browser print with tags meets the page header, page number and contents needs. Keep Typst only if browser print fails that test.

## 7. Required changes

### 7.1 Requirements (`docs/requirements.md`)

| Place | Change |
|---|---|
| Open questions | Replace "Which exports matter at launch: PDF, PowerPoint, HTML?" with a closed item: "[x] Exports at launch: tagged PDF only. The browser renderer reads, presents and shares Tavola files. PowerPoint and Word export are not requirements." |
| v1 scope, "In v1" | Add: "present from the browser renderer, with speaker notes; tagged PDF of the doc and the deck". |
| v1 scope | Add: "Out of scope: PowerPoint and Word export. Agents can convert a file on request, outside the format." |
| Principles | Add principle 5: "Browser first: the browser renders Tavola directly. No format feature exists only to serve an export target." |
| Feature "Doc and deck from one file" | Add: "Present the deck from the viewer, with speaker notes, on any screen." |
| Problem bullet "Word and PowerPoint" | Keep. It states the problem, not a target. |

### 7.2 Brief baseline (`00-brief.md`)

| Place | Change |
|---|---|
| §3 Themes and Exports rows, and §3.1 | Already changed by the coordinator. No further change. |
| §4, WS3 row | Replace "the HTML, PDF and PowerPoint export pipelines and their scope" with "the presenter view, and the PDF export pipeline and its scope". |

### 7.3 Research report (`reports/Tavola file format design research.md`)

Keep the research as a record. Add a note "Superseded by 07-powerpoint-export-review (PPT-01)" at each place below:

- Summary paragraph (line 3): "difficult PowerPoint export" as a main risk, and "editable PowerPoint exports".
- Results table, Exports row (line 17).
- First architecture diagram, node "Exports: PDF and PowerPoint" (line 35).
- Chart diagram node "Native PowerPoint chart" (line 253), and "four outputs" of a dataset (line 295).
- Deck problems table: Layout and Canvas rows (lines 411 and 414).
- Section "Compile one token file into CSS, PowerPoint and chart themes" (lines 416–443): the PowerPoint and Google Slides columns and bullets.
- Section "Generate editable PowerPoint from rich blocks" (lines 445–463) and the PPTX nodes of its diagram (lines 489–490).
- Section "Launch static HTML, tagged PDF and native editable PowerPoint" (lines 1140–1160).
- Fifteen decisions table: Themes and Exports rows (lines 1200–1201).

### 7.4 WS3 (`03-views-theming-export.md`)

- VIE-05 and §5.5: delete the "Office layout name" column. Choose Tavola layout names from the cell rules and reader tests. Add full-bleed visual and statement layouts if tests support them.
- VIE-06 and §5.6: delete "the PowerPoint widescreen size" and "One px equals 9525 EMU in PPTX". Justify the canvas on presenter and PDF needs. Let deck tables scroll and sort in the renderer.
- VIE-08: replace the 12 roles with semantic roles and chart palettes (PPT-A01). Allow wide-gamut tokens (PPT-A02).
- VIE-09: compile to CSS, Vega-Lite and Mermaid only. Delete OOXML, `theme1.xml`, `tx1` references and Google Slides.
- VIE-10: "light mode for PDF" only.
- VIE-13: re-scope to hosting in the browser, under the WS8 decision on converter versus native rendering.
- VIE-14: test PDF from browser print for both outputs (section 6).
- VIE-15: delete. VIE-16: PDF only, with "Later: none planned for PowerPoint".
- Add a decision for the presenter view.
- Delete §5.13.4 (PPTX block map), `ooxmlColorScheme`, `PptxOptions`, `pptx()`, experiment X4, the PptxGenJS fork risk and the "Disagreement" note about templates.
- WS2 interface row: delete "a PPTX series description".

### 7.5 WS2 (`02-components.md`)

- CMP-02: delete "and the PowerPoint export" from the `x` and `y` rationale.
- CMP-03: delete "native in PowerPoint" from the C5 cell. Re-assess chart types on reader needs only.
- §5.1 contract: delete `export.pptx` and `export.html`; keep `pdf`. Delete the "Export hints for WS3" paragraph.
- CMP-17: take colour groups from the theme's categorical palette, not `accent1`–`accent6`.
- Mermaid theme map: delete the Office slot names in brackets.
- Interfaces (lines 1085–1086): delete the Office slot map and the PowerPoint export row.
- Open question 3: decide the palette length with no reference to PowerPoint.

### 7.6 WS4, WS5, WS6 and WS1

| Workstream | Change |
|---|---|
| WS4 (`04-security-and-trust.md`) | SEC-18 §6.10: delete the PowerPoint row. Keep the rules for PDF and the HTML converter. |
| WS5 (`05-agent-authoring-validation-retrieval.md`) | §6.6 and §8: change "Text fits a slide in pixels: later, in the exporter" to "in the browser renderer". Key `deck.text-budget` and `deck.blocks-per-slide` to the new Tavola layouts. Re-scope the static HTML id issue (lines 1262, 1295) to the HTML converter. |
| WS6 (`06-packaging-governance-implementation.md`) | Line 469: the exporter writes PDF only. Line 552: keep `@tavola/export-pdf`; delete `-html` and `-pptx`. The exporter conformance level covers PDF only. |
| WS1 (`01-syntax-and-document-model.md`) | No PowerPoint text found. Update the `[!layout NAME]` registry when WS3 renames the layouts. |

## 8. Risks

| Risk | Effect | Mitigation | Check |
|---|---|---|---|
| Corporate readers must edit in PowerPoint | No one-click editable file | PDF; agent conversion on request; a post-v1 converter under the section 6 conditions | Count PowerPoint requests in the first 6 months of feedback |
| Converter authors ask for format hooks | Constraints return through governance | Principle 5; reject a specification change whose only reason is an export target | Governance review of each change request |
| Brand teams keep themes in `.potx` or `.thmx` files | Manual brand set-up | An import tool reads an Office theme into Tavola roles. Import from 12 slots into richer roles loses nothing, so it adds no format constraint. | Import 10 real brand themes; pass if contrast checks pass with no manual edit |
| The browser presenter view fails in real meetings | Authors return to PowerPoint | Presenter view, offline operation, clicker keys | Present 10 real decks on a projector and in Teams, Zoom and Meet; pass if no talk needs a fallback; effort 3 person-days |
| PDF is not an adaptable format (W3C WAI) | Accessibility gap in handouts | The file and the doc view are the adaptable form; PDF stays tagged | veraPDF check on 20 exports |
| Evidence on Tome and Pitch comes from secondary sources | Weak market inference | The decision rests on the audit and the decision rule, not on market data | None needed |
