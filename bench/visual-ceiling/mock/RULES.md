# EXP-23 mock renderer: rules and citations

**What:** every style rule and every renderer behaviour of the T1/T2 mock, each with the spec line that allows it (FR-009). An auditor checks each row against the current docs on `main` (0210572). No row cites `docs/archive/`.

**How the mock is built.** It copies the doc view of `packages/view/src/doc` on `main` into `src/doc/`. It changes four files there (`build-block.ts`, `build-context.ts`, `render-document.ts`, plus `read-image-size.ts` moved from `viewer/`). It adds the planned slices in `src/mock/`. The style sheet of `main` (`doc-view.css`) is not used. `src/mock/view.css` replaces it, and each of its rules carries a citation. `build.mjs` bundles one script and one style sheet for all eight briefs. `shoot.cjs` takes the screens. `node rules-table.mjs` regenerates §1 from the comments in `view.css`.

**Words used in the citations.**
- "viewer default": the spec leaves the value open, and the mock picks one value for every document. Most come from `doc-view.css` on `main`.
- "UNSURE": the spec may not allow the rule. §3 lists each one.
- "SPEC CONFLICT": the spec as written cannot draw the case. §4 lists each one.

## 1. Style rules (`src/mock/view.css`)

| # | Rule (selector) | Citation |
|---|---|---|
| 1 | `:root[data-tav-mode="light"]` | themes-and-pdf §4 last row: the mode context sets color-scheme; light-dark() pairs follow it (VIE-12). |
| 2 | `:root[data-tav-mode="dark"]` | themes-and-pdf §4 last row (dark half of the pair above). |
| 3 | `html` | views-and-deck §8 Column: base size from size.doc-base (themes-and-pdf §2 token size.doc-base). |
| 4 | `@media (width < 600px) html` | pins §15 Narrow base size: 16 px below 600 px of viewport width (views-and-deck §8 Column). |
| 5 | `body` | themes-and-pdf §2 roles background (page) and text (body text); token font.body. Line height: viewer default (main doc-view.css). |
| 6 | `.tav-layout` | views-and-deck §8 Contents place: one column below the wide width (pins §15). |
| 7 | `.tav-main` | views-and-deck §8 Column: one column; padding in space units (themes-and-pdf §2 token size.space-unit; viewer default multiples). |
| 8 | `.tav-contents-panel` | views-and-deck §8 Contents place: the side panel shows only on a wide screen. |
| 9 | `@media (width >= 1200px) .tav-layout:has(> .tav-contents-panel:not([hidden]))` | views-and-deck §8: two columns only when the panel shows (pins §15 panel width). |
| 10 | `@media (width >= 1200px) .tav-contents-panel:not([hidden])` | views-and-deck §8 Contents place: sticky side panel; pins §15 panel width 280 px; padding and size viewer default. |
| 11 | `@media (width >= 1200px) .tav-contents-toggle` | views-and-deck §8 Contents place: the top disclosure is for other screens only. |
| 12 | `@media (width >= 1200px) .tav-main` | views-and-deck §8 Column: more top space beside the panel on a wide screen (viewer default). |
| 13 | `.tav-contents-panel ol, .tav-contents-inline ol` | views-and-deck §8 Contents list: a plain list of links (viewer default list style). |
| 14 | `.tav-contents-panel a, .tav-contents-inline a` | views-and-deck §8 Contents list; themes-and-pdf §2 role text-muted (metadata). Spacing viewer default. |
| 15 | `.tav-contents-panel a:hover, .tav-contents-inline a:hover` | views-and-deck §8 Contents list hover; themes-and-pdf §2 role text. |
| 16 | `.tav-contents-panel a[aria-current], .tav-contents-inline a[aria-current]` | views-and-deck §8 Contents list "marks the current section"; themes-and-pdf §2 role accent "current contents entry". |
| 17 | `.tav-contents-level-3 a` | views-and-deck §8 Contents list holds levels 1 to 3; level 3 indents (viewer default). |
| 18 | `.tav-contents-toggle` | views-and-deck §8 Contents place: a disclosure at the top on other screens; themes-and-pdf §2 roles surface (disclosures) and border (control edges). |
| 19 | `.tav-contents-toggle summary` | views-and-deck §8 Contents place (disclosure summary); viewer default spacing. |
| 20 | `.tav-contents-inline` | views-and-deck §8 Contents place (disclosure body); viewer default spacing. |
| 21 | `.tav-doc` | views-and-deck §8 Wide content: the article spans up to the wide content width (pins §15: 960 px). |
| 22 | `.tav-doc > :not(.tav-table-scroll, figure, .tav-code, .tav-grid, section), .tav-footnotes > *` | views-and-deck §8 Column: text keeps the measure from layout.doc-measure (themes-and-pdf §2 token, in ch); wide content is exempt. |
| 23 | `.tav-doc > .tav-footnotes` | format §6 / views-and-deck §3 Footnote list: the notes are text, so they keep the measure. |
| 24 | `.tav-doc > :is(.tav-table-scroll, figure, .tav-code, .tav-grid)` | views-and-deck §8 Wide content: figures, tables and code use the wide width (pins §15). |
| 25 | `.tav-doc :is(h1, h2, h3, h4, h5, h6)` | themes-and-pdf §2 token font.heading (heading type). Line height and balance: viewer default. |
| 26 | `.tav-doc h1` | themes-and-pdf §2 token font.heading; H1 size: viewer default type scale. |
| 27 | `.tav-doc h2` | themes-and-pdf §2 token font.heading; H2 size: viewer default type scale. |
| 28 | `.tav-doc h3` | themes-and-pdf §2 token font.heading; H3 size: viewer default type scale. |
| 29 | `.tav-doc :is(h4, h5, h6)` | themes-and-pdf §2 token font.heading; H4 to H6 sizes: viewer default type scale. |
| 30 | `.tav-doc :is(h5, h6)` | themes-and-pdf §2 role text-muted (metadata) for the lowest heading levels; viewer default. |
| 31 | `.tav-doc :is(p, ul, ol, blockquote)` | Block spacing of the doc view: viewer default (main doc-view.css). |
| 32 | `.tav-doc .tav-description` | format §6 rule 6 / views-and-deck §3 Front matter row: description under the H1; themes-and-pdf §2 role text-muted. Size viewer default. |
| 33 | `.tav-doc a` | themes-and-pdf §2 role link. Underline offset: viewer default. |
| 34 | `.tav-doc a:visited` | themes-and-pdf §2 optional token color.link-visited. |
| 35 | `:is(a, button, summary, [tabindex]:not([tabindex="-1"])):focus-visible` | themes-and-pdf §2 role focus: keyboard focus ring on tab stops (a slide title that takes focus by script, views-and-deck §8, is not a tab stop). Width and offset: viewer default. |
| 36 | `.tav-doc :is(ul, ol)` | Lists: viewer default indent (main doc-view.css). |
| 37 | `.tav-doc li + li` | Lists: viewer default item spacing (main doc-view.css). |
| 38 | `.tav-doc li.tav-task` | Task lists: viewer default (main doc-view.css). |
| 39 | `.tav-doc li.tav-task input` | Task lists: viewer default (main doc-view.css). |
| 40 | `.tav-doc blockquote` | views-and-deck §3: a block quote with no marker is a block quote; themes-and-pdf §2 role border (rule) and text. Size viewer default. |
| 41 | `.tav-slide-marker` | views-and-deck §4: [!slide] content shows in the doc view with an accent rule; themes-and-pdf §2 role accent. |
| 42 | `.tav-doc hr` | views-and-deck §3 Thematic break: a rule; themes-and-pdf §2 role border (rules). |
| 43 | `.tav-doc :is(code, kbd, pre)` | themes-and-pdf §2 token font.mono; size viewer default. |
| 44 | `.tav-doc :not(pre) > code` | themes-and-pdf §2 role surface: code blocks (applied to inline code too); viewer default padding. |
| 45 | `.tav-doc kbd` | Keyboard input: themes-and-pdf §2 roles border (control edges) and surface; viewer default (main doc-view.css). |
| 46 | `.tav-code` | views-and-deck §3 Code block: code; viewer default spacing. |
| 47 | `.tav-code-lang` | Code language label: themes-and-pdf §2 role text-muted (metadata), token font.mono; viewer default (main doc-view.css). |
| 48 | `.tav-doc pre` | themes-and-pdf §2 role surface: code blocks. Padding and radius: viewer default. |
| 49 | `.tav-doc pre.tav-html` | format §8: raw HTML shows as text; viewer default wrapping (main doc-view.css). |
| 50 | `.tav-table-scroll` | views-and-deck §8 Wide content: a wide table scrolls in a scroll container that takes keyboard focus. |
| 51 | `.tav-doc table` | components §3 Display: number columns use digits of equal width; table size viewer default. |
| 52 | `.tav-doc :is(th, td)` | themes-and-pdf §2 role border: table rules. Cell padding: viewer default. |
| 53 | `.tav-doc th` | themes-and-pdf §2 role surface: table headers. |
| 54 | `.tav-doc .tav-align-right` | GFM alignment / components §3 Display: number and integer columns align right. |
| 55 | `.tav-doc .tav-align-center` | GFM alignment: centre. |
| 56 | `.tav-sort` | components §3 Display: each column header is a sort button with aria-sort; viewer default button reset. |
| 57 | `th[aria-sort="ascending"] .tav-sort::after` | components §3 Display: the sort state shows beside the header (aria-sort); themes-and-pdf §2 role text-muted. |
| 58 | `th[aria-sort="descending"] .tav-sort::after` | components §3 Display (descending state). |
| 59 | `.tav-doc caption` | components §3 caption: the title, the description, then "Source"; table caption at the top (viewer default). |
| 60 | `.tav-alert` | views-and-deck §3 GitHub alert: callout; layout-blocks §6 titled callout. themes-and-pdf §2 roles accent (rule) and surface. UNSURE: no role names callouts. |
| 61 | `.tav-alert > :last-child` | Callout content spacing: viewer default. |
| 62 | `.tav-alert-label` | layout-blocks §7 Colour: the alert kind name states the tone in text; themes-and-pdf §2 role text-muted. |
| 63 | `.tav-alert-title` | layout-blocks §6: a titled callout shows its title; token font.heading. |
| 64 | `.tav-container-label` | format §9 / R-LAY-103: an invalid container shows its label as a paragraph. |
| 65 | `.tav-container` | format §9: an invalid container keeps its children in place; viewer default spacing. |
| 66 | `.tav-doc img` | views-and-deck §3: a paragraph with one image is a figure; viewer default sizing. |
| 67 | `.tav-figure` | views-and-deck §3 Figure; spacing viewer default. |
| 68 | `.tav-image-missing` | FR-008 on main: an absent image shows its alt text; themes-and-pdf §2 roles border and text-muted. |
| 69 | `.tav-rich-block` | components §7 placeholder; themes-and-pdf §2 roles border (frame) and surface. |
| 70 | `figure > figcaption, .tav-caption` | components §4 title and description: the visible caption of each rich block; viewer default stack. |
| 71 | `.tav-rich-block-title` | components §4 title: the visible title; token font.heading. Weight viewer default. |
| 72 | `.tav-rich-block-description, .tav-rich-block-note` | components §4 description: the visible caption; themes-and-pdf §2 role text-muted (captions). |
| 73 | `.tav-rich-block-note` | components §7 placeholder status line; viewer default spacing. |
| 74 | `.tav-rich-block-source pre` | components §7 "Show source" disclosure; themes-and-pdf §2 role surface (disclosures). |
| 75 | `.tav-comment` | U54 hidden comment disclosure; themes-and-pdf §2 role border; viewer default (main doc-view.css). |
| 76 | `.tav-link-text` | security §3: a link that may not open shows as text; themes-and-pdf §2 role text-muted. |
| 77 | `.tav-footnote-ref a` | Footnote references: viewer default (main doc-view.css). |
| 78 | `.tav-footnotes` | Footnote list at the end (views-and-deck §3 Footnote definition); themes-and-pdf §2 role text-muted; border role for its rule. |
| 79 | `.tav-doc h2.tav-footnotes-title` | Footnote heading size: viewer default. |
| 80 | `.tav-footnote-back` | Footnote back link: viewer default. |
| 81 | `:is(.tav-chart, .tav-diagram, .tav-extension, .tav-dataset, .tav-kpi)` | views-and-deck §8 Wide content: charts, diagrams and tables use up to 960 px. Spacing viewer default. |
| 82 | `.tav-plot` | components §6: before the engine loads, each block shows its title and description at a set size; plot spacing viewer default. |
| 83 | `.tav-scene` | scene-format §4 SVG output; it scales down to the column (viewer default). |
| 84 | `.tav-scene svg` | scene-format §4 SVG output scales to its column width (viewer default). |
| 85 | `.tav-detail` | components §4 Hover or focus: a plain-text panel; themes-and-pdf §2 roles background, border (control edges) and text. |
| 86 | `.tav-detail-title` | components §4 detail panel: its first line is the x value (viewer default weight). |
| 87 | `.tav-live` | components §4 Screen reader: a polite ARIA live region, not shown on screen. |
| 88 | `.tav-show` | components §4 "Show data" / §9 "Show text"; views-and-deck §8 Chart data: a closed disclosure. Viewer default size. |
| 89 | `.tav-show > summary` | components §4 "Show data" control; themes-and-pdf §2 role text-muted. |
| 90 | `.tav-show > .tav-table-scroll, .tav-show > .tav-outline` | components §4 "Show data" table spacing: viewer default. |
| 91 | `.tav-outline` | mermaid-subset §4 outline as a list; viewer default. |
| 92 | `.tav-controls` | components §3 "Show all" and "Copy as CSV" controls; viewer default layout. |
| 93 | `.tav-button` | components §3 controls; themes-and-pdf §2 role border (control edges), text, background. Size viewer default. |
| 94 | `.tav-doc .tav-kpi-tiles, .tav-kpi-tiles` | layout-blocks §5: a kpi block is one row of tiles; it wraps on a narrow screen (viewer default track size). |
| 95 | `.tav-kpi-tile` | layout-blocks §5 tile; themes-and-pdf §2 role surface. UNSURE: no role names tiles; surface is the nearest panel role. |
| 96 | `.tav-kpi-label` | layout-blocks §5 tile label; themes-and-pdf §2 role text-muted. |
| 97 | `.tav-kpi-value` | layout-blocks §5 tile value: "the large figure"; token font.heading; size viewer default. |
| 98 | `.tav-kpi-change` | layout-blocks §5 change text: carries the direction in text; themes-and-pdf §2 role text. |
| 99 | `.tav-kpi-change[data-tone]::before` | kpi.schema tone: "It sets a colour beside the change text". UNSURE: no theme token for tones; dot drawn in a viewer default colour pair. |
| 100 | `.tav-kpi-change[data-tone="good"]::before` | kpi.schema tone good: a colour beside the change (viewer default colour pair, as main's tip colour). UNSURE. |
| 101 | `.tav-kpi-change[data-tone="bad"]::before` | kpi.schema tone bad: a colour beside the change (viewer default colour pair, as main's caution colour). UNSURE. |
| 102 | `.tav-grid` | layout-blocks §2: a grid sets its content side by side; with no columns, the viewer picks a count from cards and width (viewer default 15rem tracks). |
| 103 | `@media (width >= 600px) .tav-grid[data-columns="2"]` | layout-blocks §2 columns attribute asks for 2 columns (views-and-deck §8 widths: medium and wide). |
| 104 | `@media (width >= 600px) and (width < 1200px) .tav-grid:is([data-columns="3"], [data-columns="4"])` | layout-blocks §2 columns asks for 3; on a medium width (pins §15) the viewer gives 2 (viewer default). UNSURE whether the viewer may lower an asked count. |
| 105 | `@media (width >= 1200px) .tav-grid[data-columns="3"]` | layout-blocks §2 columns=3. |
| 106 | `@media (width >= 1200px) .tav-grid[data-columns="4"]` | layout-blocks §2 columns=4. |
| 107 | `.tav-grid[data-columns="1"]` | layout-blocks §2 columns=1. |
| 108 | `.tav-grid-lead` | layout-blocks §2: content before the first card is the grid's lead, which spans the full width. |
| 109 | `.tav-card` | layout-blocks §2 card: a heading and the blocks after it; themes-and-pdf §2 role surface. UNSURE: no role names cards. Padding viewer default. |
| 110 | `.tav-card > :is(h2, h3, h4, h5, h6):first-child` | layout-blocks §2 card heading sits at the top of its card (viewer default spacing). |
| 111 | `.tav-card > :last-child` | layout-blocks §2 card content spacing: viewer default. |
| 112 | `.tav-card :is(.tav-chart, .tav-kpi, .tav-dataset)` | layout-blocks §2: a rich block in a card keeps its figure spacing tight (viewer default). |
| 113 | `.tav-section-details` | layout-blocks §3: a details section; themes-and-pdf §2 role border (rules). Spacing viewer default. |
| 114 | `.tav-section-details + .tav-section-details` | layout-blocks §3: adjacent details sections share one rule (viewer default). |
| 115 | `.tav-section-details > summary` | layout-blocks §3: the label shows as a summary line. Weight and padding viewer default. |
| 116 | `.tav-details-body` | layout-blocks §3 body spacing: viewer default. |
| 117 | `.tav-toc` | layout-blocks §4 contents list in the flow; themes-and-pdf §2 role border (rule) for its edge. Spacing viewer default. |
| 118 | `.tav-toc-label` | layout-blocks §4: a label gives the list a title; themes-and-pdf §2 role text-muted (metadata). |
| 119 | `.tav-toc ol` | layout-blocks §4 list of links; viewer default list style. |
| 120 | `.tav-toc li` | layout-blocks §4 list of links; spacing viewer default. |
| 121 | `.tav-toc :is(.tav-toc-level-3, .tav-toc-level-4, .tav-toc-level-5, .tav-toc-level-6)` | layout-blocks §4: headings to the depth; deeper levels indent (viewer default). |
| 122 | `:root[data-view="deck"] body` | views-and-deck §8 page contract: the deck view fills the screen; themes-and-pdf §2 role background (slide background). |
| 123 | `@media (width < 600px) :root[data-view="deck"] body` | views-and-deck §8 Narrow screens: slides show as a vertical list, so the page scrolls. |
| 124 | `.tav-doc-control` | views-and-deck §8 Narrow screens: "A control opens the doc view" — shown on narrow screens only (viewer default placement). |
| 125 | `.tav-slide-frame` | views-and-deck §6: the canvas frame fills the screen; empty bands where the screen is not 16:9. |
| 126 | `.tav-canvas` | views-and-deck §6 / pins §14 Canvas: 1280×720 CSS px, scaled uniformly with transform: scale(). |
| 127 | `.tav-region` | deck-model §1 region geometry: each region is fixed on the canvas (positions set from the table). |
| 128 | `.tav-region-title` | pins §14 Title text: size.deck-title (themes-and-pdf §2 token); token font.heading. |
| 129 | `.tav-slide-title` | deck-model §1 title region; heading reset (viewer default). |
| 130 | `.tav-region-subtitle` | deck-model §1 `title` layout: subtitle region shows the description; pins §14 Body size; themes-and-pdf §2 role text-muted. |
| 131 | `.tav-region-meta` | deck-model §1 `title` layout meta region; pins §14 text minimum 24 px; themes-and-pdf §2 role text-muted (metadata). |
| 132 | `.tav-region p` | deck-model §1 regions: paragraphs inside regions (viewer default reset). |
| 133 | `.tav-layout-section .tav-region-title` | themes-and-pdf §2 role accent: "section slides"; deck-model §1 `section` title region (accent rule; viewer default width). |
| 134 | `.tav-layout-statement .tav-region-title` | deck-model §1 `statement` layout: title and line are centred in their regions (viewer default). |
| 135 | `.tav-region-footer` | deck-model §1 footer region: the slide number; pins §14 Footer 16 px; themes-and-pdf §2 role text-muted. |
| 136 | `.tav-cell-text` | pins §14 Body text in text cells: size.deck-body, shrinking only within the steps (deck.ts). |
| 137 | `.tav-cell-heading` | views-and-deck §2 row 6: a cell heading at level L + 1; token font.heading; weight viewer default. |
| 138 | `.tav-region :is(ul, ol)` | views-and-deck §3: lists are text items; viewer default indent. |
| 139 | `.tav-region li + li` | views-and-deck §3 list item spacing on a slide: viewer default. |
| 140 | `:is(.tav-layout-columns, .tav-layout-grid) .tav-cell-text` | views-and-deck §5: a text cell in a `columns` or `grid` layout; themes-and-pdf §2 role surface. UNSURE: no role names slide cells. |
| 141 | `:is(.tav-layout-columns, .tav-layout-grid) .tav-cell-text` | deck-model §1: the region is the most space a cell gets; a short text cell sits at its top and ends with its content (viewer default). |
| 142 | `.tav-region :is(table, pre, code)` | pins §14 Tables, code, chart labels: 24 px on a slide. |
| 143 | `.tav-cell-visual` | deck-model §1: a visual fills its region (viewer default centring). |
| 144 | `.tav-cell-visual img` | deck-model §1: an image visual fits its region (viewer default). |
| 145 | `.tav-cell-visual figure` | deck-model §1: a figure visual fills the region (viewer default reset). |
| 146 | `.tav-region .tav-rich-block-description` | pins §14: chart and diagram captions on a slide at the 24 px minimum; themes-and-pdf §2 role text-muted. |
| 147 | `.tav-region .tav-rich-block-title` | pins §14: block titles on a slide at the 24 px minimum (viewer default weight). |
| 148 | `.tav-region .tav-kpi-tiles, .tav-region ul.tav-kpi-tiles` | layout-blocks §5 kpi as one visual cell on a slide; tiles share the row (viewer default gap). |
| 149 | `.tav-region .tav-kpi-tile` | layout-blocks §5 tile on a slide; themes-and-pdf §2 role surface (UNSURE as above). Padding viewer default. |
| 150 | `.tav-region .tav-kpi-value` | layout-blocks §5 the large figure on a slide: viewer default 2× size.deck-title (no pins maximum for visuals). |
| 151 | `.tav-region :is(.tav-kpi-label, .tav-kpi-change)` | pins §14 text minimum: tile label and change at 24 px. |
| 152 | `@media (width < 600px) .tav-doc-control` | views-and-deck §8: a control opens the doc view (narrow screens). Viewer default spacing. |
| 153 | `@media (width < 600px) .tav-deck-list .tav-stage` | views-and-deck §8 Narrow screens: vertical list (viewer default spacing). |
| 154 | `@media (width < 600px) .tav-deck-list .tav-slide-frame` | views-and-deck §6: each canvas scales uniformly to the list width (16:9 frame); themes-and-pdf §2 role border (frames). |
| 155 | `@media (width < 600px) .tav-slide-notes` | views-and-deck §8 Narrow screens: notes under each slide; notes are body text (themes-and-pdf §2 role text). Size viewer default. |
| 156 | `@media (width >= 600px) .tav-slide-notes` | views-and-deck §8: notes show only in the narrow list (and the presenter window, not mocked). |
| 157 | `.tav-notes-label` | views-and-deck §8 Narrow screens: the notes label; themes-and-pdf §2 role text-muted (metadata). |
| 158 | `@page` | views-and-deck §8 Print: the page number prints at the bottom centre; doc PDF 20 mm margin (themes-and-pdf §5). |
| 159 | `@media print :root` | themes-and-pdf §4: print and PDF use the light colour scheme in v1. |
| 160 | `@media print .tav-contents-panel, .tav-contents-toggle, .tav-controls, .tav-show, .tav-doc-control` | views-and-deck §8 Print: no contents panel or controls. |
| 161 | `@media print .tav-layout` | views-and-deck §8 Print: one column. |
| 162 | `@media print .tav-doc :is(h1, h2, h3, h4, h5, h6)` | views-and-deck §8 Print breaks: no break after a heading. |
| 163 | `@media print .tav-doc :is(figure, tr)` | views-and-deck §8 Print breaks: no break inside a figure or table row. |
| 164 | `@media print .tav-doc :is(a.tav-link-web, a.tav-link-mail)::after` | views-and-deck §8 Print links: the address prints after each external link. |

The theme is not in this table, because the theme is data. `theme.ts` writes the `--tav-*` custom properties through the CSSOM (`style.setProperty`), from the fixed table of themes-and-pdf §4. No CSS text from a file reaches the page (VIE-14).

## 2. Renderer behaviours

| # | Behaviour | Where | Citation |
|---|---|---|---|
| B1 | The file is parsed by `@tavola/core` on `main` (`parse`). Layout block status, titled alerts and kpi params come from the core. | `main.ts` | SL-21 viewer; layout-blocks §1 to §6 (SL-62, done) |
| B2 | The theme name is resolved: forced and installed themes are absent, so the order is an `x-` asset in the file, then the built-in `tavola` theme. | `theme.ts resolveTheme` | themes-and-pdf §3 steps 3 and 4 |
| B3 | Theme checks: one base set and one `mode` modifier in order, token types, 6-digit hex with no alpha, sRGB channels equal to the hex, px dimensions in range, font names, required tokens, and the contrast gate. Any failure uses the built-in theme. All eight themes passed. | `theme.ts` | themes-and-pdf §2 rules 2 and 5 to 11, contrast table; VIE-14 |
| B4 | Aliases resolve after the mode context. Optional tokens take their defaults, such as `highlight` as 25% accent in background, and the sequential, diverging and diagram defaults. | `theme.ts resolveContext, colourTokens` | themes-and-pdf §2 rule 4, optional token table |
| B5 | Compiler, CSS column: each colour role becomes `light-dark(light, dark)`, set through the CSSOM. Fonts, sizes and the measure are custom properties. `color-scheme` is `light dark`, or `light` with no dark context. | `theme.ts applyCss` | themes-and-pdf §4 table, compiler rules 1 and 2, "No author CSS" |
| B6 | The measure is written as `<n>rch` (ch of the root font), not `<n>ch`, so headings and body text share one column edge. UNSURE (§3). | `theme.ts applyCss` | themes-and-pdf §2 `layout.doc-measure` (number, in ch); views-and-deck §8 Column |
| B7 | Fonts are named only, and no font file is loaded. The reader's installed fonts serve, with the theme's own fallback list. In the screen container, IBM Plex, Source Serif 4 and the other brand fonts are absent. The fallbacks drawn are Inter or Liberation Sans for the sans stacks, and Liberation Serif or DejaVu Serif for the serif stacks. | `theme.ts cssFontList` | themes-and-pdf §2 Fonts (SEC-03); O32 option 1 (installed fonts with a generic fallback) |
| B8 | Compiler, Vega-Lite column: `background`, `font`, `title`, `axis.*Color`, `legend.*Color`, `range.category` (8 colours), `range.ramp/heatmap/diverging`, `mark.color` = category-1, `aria: false`. There is one config for each context. | `theme.ts vegaConfig` | themes-and-pdf §4 table; engine-config §2.1 `config` row; §2.2 rules 5 and 7 |
| B9 | Vega-Lite config keys the table leaves open take viewer defaults: grid opacity 0.35, no x grid, no y domain or ticks, label size 12.5 px (11 px narrow, 22 px deck), title weight 600, line width 2.5, point size 48, `arc.stroke` = background width 1, circle legend symbols. | `theme.ts vegaConfig` | engine-config §2.1 `config` keys `axis`, `axisX`, `axisY`, `legend`, `line`, `point`, `arc`; components §8 Boundaries (1 px background stroke between slices); viewer default |
| B10 | Compiler, Mermaid column: every colour variable in the table, `theme: "base"`, `useGradient: false`, `darkMode` and `fontFamily`. | `theme.ts mermaidVariables`, `diagram.ts` | themes-and-pdf §4 table and compiler rules; engine-config §1.1 |
| B11 | The page follows `prefers-color-scheme`. On a change, every chart and diagram is drawn again with the config of the new context. | `main.ts draw` | themes-and-pdf §4 compiler rules 2 and 3 |
| B12 | Datasets resolve to typed tables (RFC 4180 CSV, nine types), shared by id. | `data.ts`, `main.ts` | components §3 CSV and types; dataset-csv §1, §3; CMP-10 |
| B13 | A dataset shows as a table. Its caption is the title, the description, then "Source: …". | `rich.ts buildDataset` | components §3 Display |
| B14 | Each dataset column header is a sort button with `aria-sort`. Presses cycle up, down and file order. The sort is stable, and absent values go last. Numbers, dates, booleans, the `categories` order and `Intl.Collator` in the document language. | `rich.ts addSort`, `data.ts compareValues` | components §3 Display bullets 2 and 3 |
| B15 | Number columns align right with tabular digits. `number-format` adds grouping in the document language, and `percent` multiplies by 100. | `data.ts formatCell` | components §3 Display bullet 4; dataset-csv §3 |
| B16 | Hover or focus on a cell shows "first value — column title: value". A header shows its title, type and description. | `rich.ts buildDataset` | components §3 Display bullet 5 |
| B17 | The first 25 rows show, then "Show all N rows". "Copy as CSV" quotes each field and guards formula starters. | `rich.ts buildDataset` | components §3 Display bullets 6 to 8; pins §10 rows in the doc view |
| B18 | The chart compiler: all data work in renderer code. Columns are renamed f0 and up, rows are in x then series order, and `_row` is added. The `y` list is folded, then aggregate, sort by value (bar, pie and donut only) and pie shares. `sort: null`, literal titles, and dates as epoch ms with `scale.type: utc`. No vega-embed or tooltip handler. | `chart.ts compileChart, buildSpec` | components §4 Compile; engine-config §2.2 rules 1 to 6 |
| B19 | Each unit spec has `order: {field: "_row"}`, except the area layer (§4 conflict 1). Only profile keys are used: marks bar, line, area, point, arc, text; channels x, y, xOffset, yOffset, color, shape, theta, radius, text, order, detail. | `chart.ts buildSpec` | engine-config §2.1 tables, §2.2 rule 8 (C66) |
| B20 | Chart forms. Bar is vertical, or horizontal when asked; series are grouped by `xOffset` with no stack by default; value labels on request. Line has a point on each value, direct end labels when there are 2 or more series, and value labels on request. Area is stacked when there are 2 or more series, with a line on top. Scatter has one shape for each group. Pie and donut have shares and direct labels outside the ring. | `chart.ts buildSpec` | components §4 type table and key table (`stack`, `horizontal`, `sort`, `labels`, `zero`); §8 Not colour alone |
| B21 | Legend: a text legend at the top for 2 or more colour groups. Pie and donut use direct labels instead. | `chart.ts buildSpec` | components §8 Not colour alone |
| B22 | Scatter shapes are circle, square, triangle, diamond, cross and triangle-down, by group order. Groups 7 and 8 reuse the circle (O1 is open). | `chart.ts SHAPES`, `toScene` | components §8 Scatter shapes; open item O1 |
| B23 | Vega runs with `expressionInterpreter`, a loader that rejects every load, and `renderer: "none"`. `toScene` writes the scenegraph as a scene, and keys each data mark `r<_row>` with its detail and focus order. | `chart.ts runChart, toScene` | engine-config §2.3 |
| B24 | Mermaid runs with the locked config (strict, no HTML labels, ELK, deterministic ids, `secure` list). Its SVG is read off-screen and converted to a scene of paths and text. Arrowheads, circles and crosses become paths. The live SVG is removed. | `diagram.ts` | engine-config §1.1, §1.2; components §5 Output |
| B25 | The diagram outline (groups, then edges, or numbered messages) shows under "Show text". | `diagram.ts diagramOutline` | mermaid-subset §4; components §8 Long alternative |
| B26 | Scene check: known keys, a tree that starts at a group, details, numeric ranges, stroke and text limits. A failure shows the placeholder. | `scene.ts checkScene` | scene-format §2 table, §3 |
| B27 | SVG output uses `createElementNS`. Only the six shapes and `clipPath` are drawn, with the attribute allow-list. `d` comes from structured commands, `transform` only translates and rotates, role paints resolve to theme colours, and text is clipped at `maxWidth`. | `scene.ts drawScene` | scene-format §4 |
| B28 | ARIA: the root is `graphics-document` with an `aria-roledescription` such as "bar chart". Groups are `graphics-object`, and marks are `graphics-symbol` with an `aria-label` from the detail. | `scene.ts drawScene` | scene-format §2 Accessibility; components §8 Structure (C65) |
| B29 | Hover or focus on a mark shows a plain-text panel (x, series, y, share, "Sum of N rows"). A focus ring in the `focus` colour marks the mark. | `scene.ts addInteraction` | components §4 Interactions rows 1 and 2 |
| B30 | Pointer over a line or area draws a vertical guide at the nearest x, with all series values there, largest first. | `scene.ts addInteraction` | components §4 Interactions row 3 |
| B31 | One tab stop for each chart. Arrow keys move through marks in x then series order, and Home and End go to the ends. A tap focuses the nearest mark. A polite live region reads the panel. | `scene.ts addInteraction` | components §4 Interactions rows 4 to 7 |
| B32 | "Show data" is a closed disclosure under each chart, with the resolved table. | `rich.ts buildChart` | components §4 "Show data"; views-and-deck §8 Chart data |
| B33 | Title and description show at once. The scene is drawn after, and no animation runs. | `rich.ts`, `main.ts` | components §6 rule 2; §4 "no animation"; §8 Motion |
| B34 | Charts, diagrams and tables use up to 960 px. Text keeps the measure. | `view.css` | views-and-deck §8 Wide content; pins §15 |
| B35 | The kpi block is one row of tiles, with label, value and change. `tone` adds a dot beside the change text, and never replaces the text. | `rich.ts buildKpi` | layout-blocks §5, §7 Colour; kpi.schema `tone` |
| B36 | Grid: the card level is the highest direct child heading. Each heading at that level starts a card, content before the first card is the lead, and with no heading each child is a cell. `columns` sets the count at the wide width. | `build-block.ts #buildGrid` | layout-blocks §2 |
| B37 | Details: a `<details>` with the label as its summary, closed unless `open=true`. | `build-block.ts #buildDetails` | layout-blocks §3 |
| B38 | toc: links to headings of level 2 to `depth` (default 2), in order, with the label as the list title. The H1 is never listed. | `build-block.ts #buildToc` | layout-blocks §4 |
| B39 | An invalid layout block shows its label as a paragraph, then its children. An invalid or unknown rich block shows the placeholder with status, title, description and "Show source". | `build-block.ts` (from `main`) | layout-blocks §7 Fallback, R-LAY-103; components §7 |
| B40 | A titled callout shows its kind name, then its title, then its body. | `build-block.ts #buildAlert` (from `main`) | layout-blocks §6; §7 Colour |
| B41 | Marker blocks in the doc view: `[!slide]` shows with an accent rule, `[!slide-only]` and `[!notes-only]` show in a closed disclosure, `[!doc-only]` shows, and `[!layout]` is hidden. | `build-block.ts readMarker` | views-and-deck §4 marker table |
| B42 | A paragraph with only one image is a figure. | `build-block.ts` | views-and-deck §3 placement table |
| B43 | The contents panel lists levels 1 to 3, marks the current section, and is sticky at 1200 px or more. Below that it is a "Contents" disclosure at the top. | `build-contents.ts` (from `main`) | views-and-deck §8 Contents list and place; pins §15 |
| B44 | Deck segmentation. `slide-level` defaults to 2. The front matter title gives the title slide, and an H1 that repeats it joins it. A heading at L starts a slide, and a heading above L starts a section slide if no item follows. L+1 is a cell heading, and L+2 or more is a bold text item. A thematic break starts a continuation. | `deck.ts segment` | views-and-deck §2 rows 1 to 8 |
| B45 | Deck placement. Paragraphs and alerts go to the notes. Lists, block quotes and code are text items. Tables, rich blocks and single-image paragraphs are visuals. A toc is left out, and each grid card is a cell. | `deck.ts placeOf, segment` | views-and-deck §3 table; §5 Layout blocks |
| B46 | Cells form by rules 1 to 3, and the layout comes from the first matching row (title, override, section, statement, focus, split, columns, grid). In a text-and-visual split, the text takes the left. | `deck.ts formCells, chooseLayout` | views-and-deck §5 cell rules and layout table |
| B47 | Regions sit at the deck-model positions on a 1280×720 canvas, scaled with `transform: scale()`, with empty bands. The footer shows the slide number. | `deck.ts REGIONS, fit` | deck-model §1; views-and-deck §6; pins §14 Canvas |
| B48 | Text shrinks only within the steps: title 56, 49 and 42 (theme `size.deck-title` 56), and body 32, 28 and 24. The title slide starts one step higher, at 70 px (UNSURE, §3). | `deck.ts shrink` | pins §14 text table; views-and-deck §6 |
| B49 | Each slide has `role="group"`, `aria-roledescription="slide"` and "Slide k of n: TITLE". On a change, a polite live region announces it and focus moves to the slide title. | `deck.ts` | views-and-deck §8 deck table rows 1 and 2 |
| B50 | Keys: Arrow keys, PageUp, PageDown and Space page through the slides, and Home and End go to the ends. There are no transitions. | `deck.ts onKey` | views-and-deck §8 Motion; browser §7 Presentation ("the keys"); B4 needs N01 |
| B51 | Below 600 px, the slides show as a vertical list with the notes under each slide, and a control opens the doc view. | `deck.ts fit`, `view.css` | views-and-deck §8 Narrow screens |
| B52 | The deck brief (B4) is drawn with `view: "deck"`, and the other seven with `view: "doc"`. This is a host option, not a style. | `build.mjs` | renderer-api §3 `view`; EXP-23 spec §5 edge case "B4 is a deck" |
| B53 | T2 only: a mocked extension gets a request with the body, the named or inline dataset, the theme colours as RGBA, font metrics (95 advances measured from the theme fonts), the base size and the view. It returns a scene, an `accessible` output and `indexText`. The renderer draws the scene and shows "Show data" and "Show text". | `extension.ts`, `rich.ts buildExtension` | scene-format §6.2, §6.3, §5 `render.interactions`; components §10 |
| B54 | T2 `acme.map`: one tile for each place, in reading order. Fill is an sRGB ramp from `color.surface` to `chart.category-1`, and ink is the `text` or `background` role with the higher contrast. A stepped 7-swatch legend shows min and max. Tiles are keyed for detail and focus. | `extension.ts renderMap` | scene-format §2 (rect, text, color paint; no gradients); themes-and-pdf §2 sequential defaults |
| B55 | T2 `acme.math`: a TeX subset (`\frac`, `\sum` with limits, `^`, `_`, `\mathrm`, `\log`, Greek and spacing) laid out from the font metrics as text nodes and one line for each fraction bar. | `extension.ts renderMath` | scene-format §2 (text, line); §6.2 FontMetrics |
| B56 | Print: the light scheme, with no panel or controls, no break after headings or inside figures and rows, link addresses printed, and a page number at the bottom centre. | `view.css @media print` | views-and-deck §8 Print rows; themes-and-pdf §4, §5 |

## 3. Rules the spec may not allow (UNSURE)

1. **Callout colours** (`.tav-alert`). No colour role names callouts. The mock uses `accent` for the left rule and `surface` for the fill, the same for all five kinds. The kind shows as text. `main` uses five fixed kind colours that no theme token sets.
2. **KPI tone colours** (`.tav-kpi-change[data-tone]::before`). kpi.schema says a tone "sets a colour beside the change text", but the theme has no good or bad token. The mock uses fixed `light-dark()` pairs taken from `main`'s tip and caution colours. These do not pass through the contrast gate.
3. **Tile, card and slide-cell fills** use `surface`. The surface role names "code blocks, table headers, disclosures, diagram nodes", but not tiles or cards.
4. **Grid column count lowered at medium width** (600 to 1199 px: 3 or 4 columns become 2, and below 600 px every grid has 1 column). The spec says `columns` "asks for" a count. It does not say whether the viewer may lower it on a narrow screen.
5. **`rch` for the measure** (B6). The spec writes `70ch`. With `ch`, each heading gets a different column edge.
6. **Title slide title one step larger** (70 px = 1.25 × 56). pins §14 gives one Title size. The mock caps it at the 72 px top of the theme range.
7. **Vega-Lite viewer defaults** (B9), such as grid opacity, hidden y domain and label sizes. They sit under allowed `config` keys, but the theme compiler table does not list them.
8. **Focus ring left off elements that take focus only by script** (slide titles, `tabindex="-1"`).
9. **The 1.25 rem pull-quote size for block quotes** in the heading font. The spec says only "Block quote".

## 4. Spec conflicts found

1. **The C66 `order` channel breaks area charts.** engine-config §2.1 and §2.2 rule 8 require `order: {field: "_row"}` in each unit spec. With Vega-Lite 6.5.0, an `area` mark with that channel draws one piece for each row. When stacked, each row becomes its own stack layer. The mock leaves `order` out of the area layer only. It also sends no stack for a single-series area, where a stack changes nothing. A multi-series stacked area under the profile as written is untested here. No brief has one.
2. **Extensions do not get the sequential tokens.** scene-format §6.2 passes only the 14 colour roles. So `acme.map` cannot use a theme's `chart.sequential-low` and `chart.sequential-high`, such as B3's `#fde2cf` to `#9a3412`. It uses the documented defaults instead: `surface` to `category-1`.
3. **Scene text has no italic.** TextShape weights are regular, semibold and bold only. So `acme.math` sets variables upright.

## 5. Mock differences from the planned renderer (not visual)

- Vega and Mermaid run in the page, not in Workers in sandboxed frames. The scene path is the same.
- There is no presenter window, no fullscreen and no deck split by count budgets (deck-model §2). The B4 slides are within budget.
- The page parses on the main thread, with no parse Worker or time limit.
- The page has no consent or policy UI, and no signature display.
- There is no Mermaid subset check: core on `main` has none yet. The B2 and B4 diagrams are in the subset by reading.
- The CSP uses `'unsafe-inline'` with `default-src 'none'`. It proves there is no network at run time, but it is not the release hash policy.
