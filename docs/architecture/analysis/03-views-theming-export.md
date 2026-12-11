# Make decks from headings, mark exceptions with blockquote markers, and compile one token theme for every output

Workstream WS3: views, theming and export. ID prefix: `VIE`.

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| VIE-01 | Start a slide at each heading at the slide level (default 2); higher headings make section slides | High | Hard |
| VIE-02 | Make a thematic break start a continuation slide that keeps the title; flag setext headings | High | Hard |
| VIE-03 | Put headings, lists, quotes, code, tables, rich blocks and images on slides; send paragraphs to speaker notes | Medium | Hard |
| VIE-04 | Mark view exceptions with blockquote markers in GitHub alert form: `[!slide]`, `[!slide-only]`, `[!notes-only]`, `[!doc-only]` | Medium | Hard |
| VIE-05 | Choose one of seven layouts from the slide cells; override with `[!layout NAME]` | Medium | Easy |
| VIE-06 | Use a 1280×720 px canvas, count budgets, shrink to 18 pt at most, and split only at item, row or cell boundaries | Medium | Easy |
| VIE-07 | Show the doc view as one responsive column with a contents list from headings and print rules | High | Easy |
| VIE-08 | Store a theme as one DTCG 2025.10 resolver file: 12 colour roles, fonts, sizes, chart and diagram tokens | High | Hard |
| VIE-09 | Compile tokens through one fixed table to CSS, OOXML, Vega-Lite and Mermaid | High | Easy |
| VIE-10 | Express dark mode as a `mode` modifier, and emit CSS `light-dark()` pairs | High | Easy |
| VIE-11 | Name the theme in front matter; resolve it from embedded, installed or built-in themes, never by fetch | High | Hard |
| VIE-12 | Allow no author CSS; generate all styles from typed tokens; reject themes that fail contrast | High | Hard |
| VIE-13 | Export HTML as one static file: no scripts, SVG as `data:` images, a strict CSP | High | Easy |
| VIE-14 | Export deck PDF through headless Chromium with tags; export document PDF through Typst | Medium | Easy |
| VIE-15 | Export PPTX with PptxGenJS: native text, tables and charts, PNG diagrams, notes, a patched theme | Medium | Easy |
| VIE-16 | Launch HTML, PDF and PPTX together, and run each export on the reader's own device | Medium | Easy |

Changes to the baseline:

- Confirm "slides from headings, prose as speaker notes", and refine it into exact rules (VIE-01 to VIE-03).
- Refine "two view names" into two views (`doc`, `deck`), two deck regions (slide, notes) and four markers (VIE-04).
- Refine the document PDF pipeline: choose Typst, not a print CSS engine (VIE-14).
- Overturn "the seven layouts of the customer's template" for v1. PptxGenJS 4.0.1 cannot open a template, so v1 generates the layouts from the theme. Template import comes later (VIE-15).

## 2. Requirements covered

| Requirement (source: requirements) | How WS3 covers it | Decision IDs |
|---|---|---|
| Feature: Doc and deck from one file | Slides from headings, default placement, markers, layouts | VIE-01 to VIE-06 |
| Feature: Consistent look | One token theme compiled for every output | VIE-08 to VIE-11 |
| Feature: Check before sharing | Budget, split, marker and contrast diagnostics | VIE-02, VIE-04, VIE-06, VIE-12 |
| Feature: Markdown at heart | Markers and breaks stay valid CommonMark | VIE-02, VIE-04 |
| Feature: Predictable for agents | Fixed slide level, placement by block type, count budgets | VIE-01, VIE-03, VIE-06 |
| Feature: Charts and data tables; Diagrams | Region sizes, SVG in HTML, native PPTX charts | VIE-05, VIE-13, VIE-15 |
| Feature: Safe to open from anyone | No author CSS, static HTML, no hidden view-only content | VIE-04, VIE-12, VIE-13 |
| Feature: Self-contained by default | No theme fetch; exports with the network off | VIE-11, VIE-13, VIE-14 |
| User: Authors | A plain Markdown file gives a deck; one marker family | VIE-01 to VIE-05 |
| User: Writing agents | Deterministic rules with exact numbers in diagnostics | VIE-03, VIE-06 |
| User: Retrieval agents | All placements stay in the text, with view labels for the index | VIE-04 |
| User: Readers | Responsive doc view, fixed deck canvas, tagged PDF | VIE-06, VIE-07, VIE-14 |
| User: Security and platform owners | No CSS, CSP in HTML, offline export engines | VIE-12 to VIE-14 |
| User: Extension builders | Region size contract and export fallbacks | VIE-05, VIE-15 |
| Principle 1: Safe by construction | Styles only from typed tokens; static exports | VIE-12, VIE-13 |
| Principle 2: Plain text first | All view syntax reads well in plain Markdown | VIE-02, VIE-04 |
| Principle 3: Agents are first-class | Structural rules, no font metrics in the slide list | VIE-01, VIE-03, VIE-06 |
| Principle 4: One source, many views | One tree gives the doc, the deck and all exports | VIE-03, VIE-09, VIE-16 |
| Open question: exports at launch | HTML, PDF and PPTX with a fixed scope | VIE-13 to VIE-16 |

## 3. Architecture view

The view pipeline starts from the typed tree that WS1 defines. A view resolver applies the placement rules and the markers. It then builds a doc model and a deck model. The theme compiler turns one token file into the style inputs for each renderer and export.

```mermaid
flowchart LR
  F["Tavola file (.tav.md)"] --> P["Parser and typed tree (WS1)"]
  P --> R["View resolver: placement and markers"]
  R --> DM["Doc model"]
  R --> KM["Deck model: slides, cells, layouts"]
  T["Theme file (.resolver.json)"] --> C["Theme compiler"]
  C --> DV["Doc view"]
  C --> KV["Deck view"]
  DM --> DV
  KM --> KV
  DM --> H["Static HTML export"]
  DM --> TY["Typst: document PDF"]
  KM --> CH["Headless Chromium: deck PDF"]
  KM --> X["PptxGenJS: PPTX"]
```

Each export also takes the compiled theme. Steps 1 to 5 of the deck model are normative, so all conformant implementations make the same slide list. Step 6 belongs to each renderer and has fixed limits.

```mermaid
flowchart TD
  A["1 Segment: headings and thematic breaks"] --> B["2 Place: defaults and view markers"]
  B --> C["3 Group items into cells"]
  C --> D["4 Choose layout: table or override"]
  D --> E{"5 Within budget?"}
  E -->|"yes"| G["6 Fit: shrink fonts within limits"]
  E -->|"no, can split"| S["Split at item, row or cell boundary"]
  S --> C
  E -->|"no, cannot split"| W["Report over budget, keep item"]
  W --> G
```

The theme compiler resolves the light context and, if present, the dark context. It then writes one output for each target.

```mermaid
flowchart LR
  T["Theme: DTCG 2025.10 resolver file"] --> V["Token check: types and contrast"]
  V --> L["Resolve light context"]
  V --> D["Resolve dark context"]
  L --> CSS["CSS custom properties with light-dark()"]
  D --> CSS
  L --> O["OOXML clrScheme and fontScheme"]
  L --> VL["Vega-Lite config"]
  D --> VLD["Vega-Lite config, dark"]
  L --> M["Mermaid themeVariables, hex"]
  D --> MD["Mermaid themeVariables, dark"]
  L --> TY["Typst template values"]
```

## 4. Decisions

### VIE-01: Start a slide at each heading at the slide level, which is 2 by default

**Context.** Pandoc, Quarto, Marp `headingDivider` and Deckset `slide-dividers` start slides at headings (Note 03 §1). Pandoc picks "the highest heading level in the hierarchy that is followed immediately by content", so one new heading can move every slide break (Note 03 §1). Agents need one deterministic rule with examples (Note 03, Implications). Slides from headings give each slide a title, which PowerPoint accessibility guidance asks for (Note 03 §7).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Fixed slide level 2, with a front matter override of 1, 2 or 3 | ✅ No new risk | ✅ Plain headings | ✅ One rule, easy to predict | ✅ Suits `#` parts with `##` topics | ✅ Simple | ✅ Easy to test |
| B. Pandoc automatic slide level | ✅ No new risk | ✅ Plain headings | ⚠️ One edit can move all breaks | ✅ No setup | ✅ Simple | ⚠️ Hard to keep stable |
| C. Thematic breaks only, as in iA Presenter and Slidev | ✅ No new risk | ⚠️ Rules show in the doc view | ⚠️ One extra line for each slide | ❌ A plain document gives one slide | ✅ Simple | ✅ Easy to test |

**Decision.** Choose option A.

- Use the front matter key `deck.slide-level` with the values 1, 2 or 3. The default is 2.
- A heading at the slide level starts a content slide. The heading text is the slide title.
- A heading above the slide level starts a section slide if no visible item follows it before the next heading. Otherwise it starts a content slide.
- The document title makes the title slide. It comes from the front matter `title`, or from a level 1 heading that is the first block.
- A first level 1 heading that repeats the front matter title joins the title slide.
- A heading one level below the slide level starts a cell (VIE-05). Deeper headings show as bold text.

**Consequences.**

- ✅ Each Markdown file with `##` sections gives a usable deck with no extra markup.
- ✅ Each slide gets a real title, so screen readers and the PowerPoint outline work.
- ❌ Documents that use `###` for main topics need `slide-level: 3`.
- ❌ A section with many `###` parts can split into continuation slides.

**Confidence:** High. **Reversibility:** Hard, because the rule fixes the deck meaning of each file. **Evidence to change it:** experiment X2 shows that more than 20% of sample documents need another level.

### VIE-02: Make a thematic break start a continuation slide, and flag setext headings

**Context.** Most Markdown slide tools split slides at `---` (Note 03 §1). In CommonMark, `---` directly under a paragraph line makes a setext level 2 heading. A local test with commonmark.js 0.31.2 and markdown-it 14.3.3 turned "The pilot limits risk." into `<h2>` in this way. Thus a missing blank line makes a new slide with a paragraph as its title. Quarto makes untitled slides at `---` (Note 03 §1), but each slide needs a unique title (Note 03 §7).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A break starts a continuation slide with the same title and a "(k/n)" suffix | ✅ No new risk | ✅ CommonMark meaning kept | ✅ One rule | ✅ Each slide keeps a title | ✅ Simple | ✅ Easy to test |
| B. A break starts an untitled slide, as in Quarto | ✅ No new risk | ✅ CommonMark meaning kept | ✅ One rule | ❌ Untitled slides fail accessibility guidance | ✅ Simple | ✅ Easy to test |
| C. A break has no deck meaning | ✅ No new risk | ✅ CommonMark meaning kept | ⚠️ Marp authors lose their breaks | ⚠️ No manual split | ✅ Simple | ✅ Easy to test |

**Decision.** Choose option A.

- In the deck view, a top-level thematic break (`---`, `***` or `___`) ends the current part and starts a continuation part of the same slide. In the doc view, it shows as a rule.
- The first part shows the title. Each later part shows the title and the suffix " (k/n)", for example "How the pilot works (2/2)".
- A part with no visible item makes no slide. Its notes join the previous part.
- Content before the first slide heading belongs to the title slide. Paragraphs go to its notes. Visible items make a continuation part with the document title.
- The validator reports each setext heading with two fixes: a blank line before the underline, or an ATX heading. It does not apply either fix by itself.

**Consequences.**

- ✅ Files from Marp and reveal.js keep their manual breaks.
- ✅ Each slide keeps a unique, descriptive title.
- ❌ The doc view shows a rule at each manual break.
- ❌ Agents must still write a blank line before `---`. The validator catches each miss.

**Confidence:** High. **Reversibility:** Hard. **Evidence to change it:** X2 shows that readers prefer untitled continuation slides.

### VIE-03: Put structure on slides, and send paragraphs to speaker notes

**Context.** Notes-out tools such as Quarto, Marp and reveal.js put all content on the slide (Note 03 §1). iA Presenter keeps paragraphs as spoken text and puts only marked text on the slide (Note 03 §1). The baseline chose a hybrid: structure on slides, prose in speaker notes (Report: Headings define slides). Outline views in Keynote and PowerPoint also define slide text as a title plus bullets (Note 03 §1). A rule that also shows short paragraphs would move a paragraph between slide and notes after a one-word edit.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Hybrid: structure on the slide, all paragraphs in the notes | ✅ No new risk | ✅ No markup by default | ✅ Placement follows block type | ✅ The doc reads as prose; slides show exhibits | ✅ Simple | ✅ Stable rule |
| B. Hybrid, plus paragraphs of 15 words or fewer on the slide | ✅ No new risk | ✅ No markup by default | ❌ A small edit changes placement | ⚠️ Surprises authors | ✅ Simple | ⚠️ Arbitrary threshold |
| C. Notes-out: all content on the slide unless marked | ✅ No new risk | ⚠️ Notes need markup in the doc | ✅ One rule | ❌ Prose documents overflow each slide | ✅ Simple | ✅ Stable rule |

**Decision.** Choose option A.

- Apply the default placement table in Specification §3.
- A paragraph that holds only one image is an image item.
- Footnote text goes to the notes of the slide that cites it.
- Use the markers of VIE-04 for each exception.
- Do not add builds (step reveals) in v1. Exports show the final state of each slide.

**Consequences.**

- ✅ A prose report gives slides with an action title and an exhibit, plus a speaker script.
- ✅ Agents can predict each placement from the block type alone.
- ❌ A section with only paragraphs gives a statement slide with its title only. The validator reports `info`.
- ❌ Authors must mark each key sentence that they want on a slide.

**Confidence:** Medium. **Reversibility:** Hard. **Evidence to change it:** X1 or X2 shows that authors mark more than half of all paragraphs. That result would favour option C.

### VIE-04: Mark view exceptions with blockquote markers in GitHub alert form

**Context.** The research asked for a CommonMark-safe marker and found no test of agent accuracy for one (Report: Fifteen decisions). Hidden HTML comments are the main carrier of prompt injection in documents (Note 05 §7). Attribute text such as `{#id}` leaks into plain output (Note 01 §1.13). Local tests in this workstream gave the results in the option table. They used commonmark.js 0.31.2, markdown-it 14.3.3, remark-stringify 11.0.0 and Prettier 3.10.2.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Block quote marker `> [!slide]` | ✅ All text stays visible | ⚠️ Shows as a quote with "[!slide]" text | ✅ Familiar alert form; clear scope | ✅ Readable in raw text | ✅ Reads one paragraph | ✅ Valid CommonMark |
| B. HTML comment `<!-- slide -->` | ⚠️ Gives hidden comments a meaning | ✅ Invisible when rendered | ⚠️ Text after the comment on one line vanishes (local test) | ✅ Clean output | ⚠️ Needs raw HTML nodes | ⚠️ Conflicts with inert raw HTML |
| C. Attribute `{.slide}` | ✅ No new risk | ❌ Shows as text (local test) | ⚠️ New inline grammar | ⚠️ Noise in text | ⚠️ New parser | ⚠️ No standard |
| D. A list item in place of prose | ✅ No new risk | ✅ Plain list | ✅ No new syntax | ⚠️ Bullets where prose was meant; no doc-only or deck-only | ✅ Nothing to build | ✅ Stable |
| E. Fenced `slide` block | ✅ No new risk | ❌ Prose shows as code with raw `**` (local test) | ⚠️ Nested fences for charts | ⚠️ Prose loses format in plain tools | ⚠️ Markdown body in a data grammar | ✅ Stable |
| F. Tab indentation, as in iA Presenter | ✅ No new risk | ❌ Becomes an indented code block | ❌ Invisible whitespace | ✅ Clean in iA only | ⚠️ Breaks CommonMark | ❌ Not portable |

**Decision.** Choose option A.

- Use a block quote whose first paragraph starts with a marker token, as in `> [!slide]`.
- Define five marker names: `slide`, `slide-only`, `notes-only`, `doc-only` and `layout` (VIE-05). Match them without regard to letter case.
- Block scope: a marker applies to all blocks inside its block quote.
- Section scope: a marker block with no other content, directly after a heading, applies to that heading and its whole section.
- Detect markers in the parsed text after backslash-escape processing. Thus `\[!slide]`, which remark-stringify 11.0.0 writes, still works.
- In the doc view, show `slide` blocks as normal blocks with an accent rule at the left. Show `slide-only` and `notes-only` content as closed disclosures, so that no content is invisible in the doc view.

| Marker | Doc view | Deck: slide body | Deck: notes | Section scope |
|---|---|---|---|---|
| None (a paragraph) | Shown | — | Shown | — |
| `[!slide]` | Shown, with an accent rule | Shown | — | Yes |
| `[!slide-only]` | Closed disclosure | Shown | — | Yes |
| `[!notes-only]` | Closed disclosure | — | Shown | No |
| `[!doc-only]` | Shown | — | — | Yes |
| `[!layout NAME]` | Not shown | Sets the layout | — | Only form |

**Consequences.**

- ✅ Each marked file stays valid CommonMark, and GitHub shows all of its text.
- ✅ One syntax covers slide prose, view-only content and layout overrides.
- ❌ Plain Markdown tools show marked prose as a quotation that starts with "[!slide]".
- ❌ A line directly after a marker block joins it by lazy continuation (local test). The canonical writer adds blank lines, and the validator reports `info` for each lazy line in a marker block.
- ❌ Markers share the `[!…]` form with GitHub alerts, so WS1 must keep one registry for both.

**Confidence:** Medium. **Reversibility:** Hard, because files will hold the markers. **Evidence to change it:** X1 shows placement accuracy below 90%, or 5 points below another candidate.

### VIE-05: Choose one of seven layouts from the slide cells, and allow a `[!layout]` override

**Context.** Pandoc and Quarto fill seven named layouts of a reference template: Title Slide, Title and Content, Section Header, Two Content, Comparison, Content with Caption and Blank (Note 03 §2). iA Presenter chooses a layout from content cells and offers 18 layouts as overrides (Note 03 §2). The requirements say that authors never write layout code.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Automatic choice from cells, plus a `[!layout NAME]` override | ✅ No new risk | ✅ Rare, readable override | ✅ Deterministic table | ✅ Good default with an escape | ✅ One table | ✅ Office layout names |
| B. Automatic choice only | ✅ No new risk | ✅ No markup | ✅ Deterministic table | ⚠️ No fix for an odd result | ✅ One table | ✅ Office layout names |
| C. An explicit layout on each slide, as in Slidev | ✅ No new risk | ⚠️ Noise in each section | ⚠️ More to write and get wrong | ⚠️ Layout work for authors | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Use seven layouts: `title`, `section`, `content`, `two-content`, `comparison`, `caption` and `blank`. Each maps to one Office layout name (Specification §5).
- Group the visible items of each slide part into cells. Consecutive text items form one cell, and each visual forms its own cell. A sub-heading starts a new cell and becomes its header.
- Choose the layout with the decision table in Specification §5. The first row that matches wins.
- Override with `> [!layout NAME]` directly after the heading. If the override cannot hold the cells, use the automatic layout and report a `warning`.
- Give a statement slide the `section` layout. A statement slide has no visible item, or one short text item.

**Consequences.**

- ✅ HTML, PDF and PPTX show the same layout for each slide.
- ✅ A PowerPoint user can change a layout after export, because the names match Office names.
- ❌ Seven layouts give less variety than the 18 layouts of iA Presenter.
- ❌ No layout holds four visuals, so such slides split.

**Confidence:** Medium. **Reversibility:** Easy for the rules; Hard for the seven names in files.

### VIE-06: Use a fixed canvas, count budgets, limited shrink and deterministic splits

**Context.** Marp scales content only in the horizontal direction, so content can pass the bottom of a slide (Note 03 §2). PowerPoint's fit "simply resizes the text", and python-pptx needs the font file to fit text (Note 03 §5). Two independent viewers must agree on what a file means (Report: Conclusion), so the slide list must not depend on font metrics. Microsoft asks for text of 18 pt or larger (Note 03 §7). Deterministic auto-split exists in no current Markdown tool (Note 03 §2).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Count budgets in the core, limited shrink in renderers, splits at item, row and cell boundaries | ✅ No new risk | ✅ No markup | ✅ Diagnostics give exact numbers | ✅ Little clipped text | ✅ No fonts in the core | ✅ Tests can fix the slide list |
| B. Measured browser layout decides each split | ✅ No new risk | ✅ No markup | ⚠️ Results change with fonts and engines | ✅ Exact fit | ❌ Go and Python cores need a browser | ⚠️ Hard to test |
| C. Warnings only, with no shrink and no split | ✅ No new risk | ✅ No markup | ✅ Simple | ❌ Text falls off the slide | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Fix the deck canvas at 1280×720 CSS px. This equals 960×540 pt and the PowerPoint widescreen size of 13.333×7.5 in.
- Check each region against the count budgets in Specification §6.
- Split a slide part only between list items, table rows or cells, with the algorithm in Specification §7.
- Never split a paragraph, a code block or a visual. Report an over-budget item as a `warning`, and keep it on its slide.
- Let a renderer shrink body text from 32 px to 24 px (24 pt to 18 pt) and titles from 48 px to 36 px. Never go below 24 px, except in the footer.
- For a table with more than 24 body rows, show the first 8 rows and a localised line with the count of the other rows.

**Consequences.**

- ✅ All conformant implementations make the same slide list.
- ✅ An agent can fix overflow from the exact numbers in each diagnostic.
- ❌ Word counts only estimate the space that text needs. Experiment X3 will calibrate them.
- ❌ Very long tables do not fit a deck. The validator suggests `[!doc-only]` or a chart.

**Confidence:** Medium for the numbers; High for the method. **Reversibility:** Easy for the numbers, which the conformance suite versions; Hard for the method.

### VIE-07: Show the doc view as one responsive column with a contents list and print rules

**Context.** The research recommends a fixed deck canvas and the doc view for phones (Report: Headings define slides). reveal.js changes to a scroll view at phone widths (Note 03 §3). W3C WAI advises an adaptable format, such as HTML, next to slides (Note 03 §7). Long documents need page headers and page numbers on paper (Report: Generate editable PowerPoint).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Responsive single column, contents list from headings, print CSS | ✅ No new risk | ✅ Plain Markdown structure | ✅ No markup | ✅ Reads on any screen | ✅ Standard CSS | ✅ Stable |
| B. Paged view on screen | ✅ No new risk | ✅ Plain structure | ✅ No markup | ⚠️ Small text on phones | ⚠️ Paged layout engine in the viewer | ✅ Stable |
| C. The scaled deck canvas as the only view | ✅ No new risk | ✅ Plain structure | ✅ No markup | ❌ Unreadable on phones | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Use one column with a measure of `70ch` and a base size of 18 px, or 16 px below 600 px of viewport width.
- Use three widths: below 600 px, 600 to 1199 px, and 1200 px or more. At 1200 px or more, show the contents list as a sticky side panel of 280 px. At smaller widths, show it as a disclosure at the top.
- Make the contents list from level 1 to 3 headings in the doc view. Do not list `slide-only` sections.
- Let charts, diagrams and tables use a wide column of up to 960 px when the screen has space. Put wide tables in a scroll container that takes keyboard focus.
- Give each chart a closed disclosure with its data table.
- In print, hide the contents panel and viewer controls, and use light mode. Keep headings with the next block, and do not break inside figures or table rows. Print the address after each external link.
- In the deck view below 600 px, show slides as a vertical list with notes under each slide, plus a control to open the doc view.

**Consequences.**

- ✅ Phones get a readable view of each file.
- ✅ The doc view is the accessible companion that WAI recommends.
- ❌ The static HTML export has no script, so its contents list cannot mark the current section.

**Confidence:** High. **Reversibility:** Easy.

### VIE-08: Store a theme as one DTCG 2025.10 resolver file

**Context.** The DTCG published its first stable specification, version 2025.10, on 28 October 2025, with Format, Color and Resolver modules (Note 03 §4). The Resolver lets sets and modifier contexts hold inline tokens, and it names files `.resolver.json` (DTCG Resolver 2025.10, checked for this analysis). A colour value has `colorSpace`, `components`, an optional `alpha` and an optional 6-digit `hex` fallback (DTCG Color 2025.10). Style Dictionary 5.8.0 does not yet fully support 2025.10 (Note 03 §4). Office themes and Google Slides share 12 colour slots (Note 03 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One DTCG 2025.10 resolver file with inline sets and a Tavola subset of types | ✅ Data only | ✅ No effect on document text | ✅ Small typed set | ✅ One file to share | ✅ Subset only | ✅ Open, stable specification |
| B. Several DTCG token files plus a resolver file | ✅ Data only | ✅ No effect on document text | ⚠️ Files can get out of step | ⚠️ Harder to embed | ✅ Subset only | ✅ Open specification |
| C. A Tavola-only JSON format, like Adaptive Cards Host Config | ✅ Data only | ✅ No effect on document text | ✅ Small set | ✅ One file | ✅ Simple | ⚠️ No tools outside Tavola |

**Decision.** Choose option A.

- Store a theme as one file, `<name>.resolver.json`, in the DTCG 2025.10 Resolver format with inline sets.
- Require 12 colour roles in the `light` context: `text`, `background`, `text-muted`, `surface`, `accent-1` to `accent-6`, `link` and `link-visited`. Require `font.heading` and `font.body`.
- Make all other tokens optional, with defaults: `font.mono`, sizes, chart tokens, diagram tokens, `color.border` and the `dark` context.
- Accept only the token types `color`, `dimension` (px only), `fontFamily`, `fontWeight` and `number`.
- Require `colorSpace: "srgb"`, no `alpha` or an `alpha` of 1, and a `hex` value that equals the rounded components.

**Consequences.**

- ✅ DTCG tools such as Tokens Studio and Terrazzo can edit a Tavola theme.
- ✅ One file is easy to embed, hash and sign.
- ❌ A theme cannot use wide-gamut colours in v1.
- ❌ Tavola needs its own resolver code, because Style Dictionary 5.8.0 does not fully support 2025.10.

**Confidence:** High. **Reversibility:** Hard, because theme files will circulate.

### VIE-09: Compile tokens through one fixed table to CSS, OOXML, Vega-Lite and Mermaid

**Context.** Vega-Lite reads `config.range.category` and `config.font`, and Mermaid lets users change only its `base` theme, through `themeVariables` with hex colours (Report: Compile one token file). The Mermaid 11.17.2 base theme sets `useGradient` to true and uses "trebuchet ms" (local source check), so library defaults would change the brand. PptxGenJS 4.0.1 writes the default Office colour scheme into `theme1.xml` and lets the caller set only the heading and body fonts (local test). It does write `schemeClr` references for chart colours such as `accent1` (local test).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A theme compiler with one fixed table that sets every value | ✅ No new risk | ✅ No effect on text | ✅ Authors write no style | ✅ Same brand in each output | ✅ One table | ✅ Independent of library defaults |
| B. Library default themes plus accent colours | ✅ No new risk | ✅ No effect on text | ✅ Authors write no style | ❌ Mermaid gradients and fonts differ | ✅ Less code | ⚠️ Defaults change between versions |
| C. Each component maps tokens in its own way | ✅ No new risk | ✅ No effect on text | ⚠️ Different rules per component | ⚠️ Brand drift | ⚠️ Logic in each component | ⚠️ Hard to test |

**Decision.** Choose option A.

- Use the table in Specification §12 for all outputs.
- Write the 12 roles into the PPTX `clrScheme`, and the fonts into `majorFont` and `minorFont`. Patch `ppt/theme/theme1.xml` after PptxGenJS writes the file.
- Refer to theme slots (`tx1`, `accent1`) in PPTX text and chart colours, not to hex values. Then a theme change in PowerPoint restyles the deck.
- Give Vega-Lite a full `config` object. Give Mermaid `theme: "base"`, `useGradient: false` and every colour variable in the table.
- Reach Google Slides through PPTX import. Its 12 theme colour types match the Office slots (Note 03 §4).

**Consequences.**

- ✅ One palette drives all outputs.
- ✅ PowerPoint users can restyle an export with a theme change.
- ❌ The theme XML patch depends on PptxGenJS internals, so each PptxGenJS upgrade needs a test.
- ❌ Mermaid variables outside the table keep Mermaid's derived colours.

**Confidence:** High. **Reversibility:** Easy.

### VIE-10: Express dark mode as a `mode` modifier with `light-dark()` pairs

**Context.** The DTCG Resolver handles light and dark contexts through modifiers (Note 03 §4). CSS `light-dark()` has worked in all major browsers since May 2024 (Note 03 §4). Mermaid's `darkMode` changes its derived colours, and a Vega view needs a new parse to change its theme (Note 03 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A `mode` modifier with `light` and an optional `dark` context | ✅ No new risk | ✅ No effect on text | ✅ No author work | ✅ Follows the reader's system | ✅ Standard CSS | ✅ DTCG standard |
| B. Two separate theme files | ✅ No new risk | ✅ No effect on text | ⚠️ Names can drift | ✅ Works | ✅ Simple | ⚠️ Two files to keep in step |
| C. Dark colours from a formula | ✅ No new risk | ✅ No effect on text | ✅ No author work | ⚠️ Brand colours can fail contrast | ✅ Simple | ⚠️ Formula becomes part of the format |

**Decision.** Choose option A.

- Give each theme one modifier, `mode`, with the contexts `light` (default) and `dark`.
- If a theme has no `dark` context, use light mode only, with `color-scheme: light`.
- Emit each colour role as a `light-dark()` pair. The viewer follows `prefers-color-scheme`, and the reader can choose light or dark.
- Draw charts and diagrams again after a mode change, with the matching Vega-Lite config and Mermaid variables.
- Use light mode for PDF and PPTX in v1. The static HTML export keeps both modes.
- Check contrast in each context.

**Consequences.**

- ✅ Dark mode needs no author work.
- ❌ A mode change redraws each chart and diagram.
- ❌ Dark PDF and PPTX exports come later.

**Confidence:** High. **Reversibility:** Easy.

### VIE-11: Name the theme in front matter, and never fetch it

**Context.** Obsidian Advanced Slides can load a theme "directly from the Internet", which a self-contained format cannot allow (Report: Compile one token file). A2UI 1.0 makes a theme inside a payload invalid, and Adaptive Cards take styles from the host (Note 07 §3). Tavola never fetches extensions at display time (Report: Name extensions with a prefix). A brand theme still has to travel with a document that leaves the organisation.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A theme name in front matter, resolved from an embedded asset, installed themes or built-in themes | ✅ No fetch | ✅ One short key | ✅ One string | ✅ Brand travels with the file | ✅ Simple | ✅ No link rot |
| B. A theme URL, fetched after consent | ❌ Network at display time | ✅ One short key | ✅ One string | ⚠️ A consent prompt for style | ✅ Simple | ❌ Links rot |
| C. Host theme only, as in A2UI 1.0 | ✅ No fetch | ✅ No key | ✅ Nothing to write | ❌ No author brand outside the organisation | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Name the theme with the front matter key `theme`. The value is a theme name, never a URL.
- Use reverse-domain names for organisation themes, for example `com.example.brand`. Built-in names have no dot: `tavola` and `tavola-contrast`.
- Resolve the name in this order:
  1. A theme that the organisation policy or the reader forces.
  2. A theme asset in the file (WS6 asset layout).
  3. An installed theme with that name.
  4. The built-in `tavola` theme, with an `info` diagnostic.
- Let readers choose "always use my theme". The document theme is a request, not a command.

**Consequences.**

- ✅ Brand decks stay self-contained.
- ✅ Hosts keep control of style.
- ❌ An embedded theme adds about 5 KB to a file.
- ❌ Two files can carry two versions of one theme name. The viewer shows the version in each file.

**Confidence:** High. **Reversibility:** Hard, because the key goes into files.

### VIE-12: Allow no author CSS, and generate all styles from typed tokens

**Context.** CSS alone can take data from a page through attribute selectors, background images and chained `@import` rules (Note 04 §1). Inline `style` attributes alone leaked data in Chromium (Note 04 §1). A2UI 1.0, Adaptive Cards and MCP Apps keep style with the host (Note 07 §3). A theme also must not let text match its background (Report: Compile one token file).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. No author CSS; typed token values; one fixed CSS template; contrast gate | ✅ No CSS path | ✅ No CSS in files | ✅ Less to write | ✅ Consistent look | ✅ One template | ✅ Stable |
| B. Author CSS through an allow-list sanitiser | ⚠️ Exfiltration through allowed rules | ⚠️ CSS noise in files | ⚠️ Agents write CSS that the sanitiser cuts | ⚠️ Partial styles | ❌ A sanitiser in three languages | ⚠️ Moving target |
| C. Trusted CSS themes that only an organisation installs | ⚠️ Safe only with a careful installer | ✅ No CSS in files | ✅ Nothing to write | ✅ Full brand control | ⚠️ CSS does not map to PPTX or Typst | ⚠️ Two style systems |

**Decision.** Choose option A.

- Accept no CSS in documents or themes: no `<style>` elements, no `style` attributes and no CSS files.
- Make all CSS from one versioned template in the viewer. Insert token values only after type checks.
- Restrict font family names to letters, digits, spaces and hyphens, up to 64 characters. Restrict each dimension to px values in the range that Specification §11 gives.
- Reject a theme that fails a contrast rule in any context (Specification §11).

**Consequences.**

- ✅ No CSS injection path exists.
- ✅ Every output gets the same style.
- ❌ Brands cannot use gradients, custom shapes or logos in v1.

**Confidence:** High. **Reversibility:** Hard, because each later relaxation weakens the safety claim.

### VIE-13: Export HTML as one static file with no scripts

**Context.** Marp's HTML output allows only known-safe HTML, but its `--allow-local-files` option is a "potential security risk" (Note 03 §5). HTML is the adaptable format that W3C WAI prefers (Note 03 §7). The baseline export is the doc view as one static file with no scripts (Report: Launch static HTML). Mermaid SVG carries its own `<style>` element, and Mermaid had a CSS scoping advisory (Note 07, Implications).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One static file: no scripts, generated CSS, SVG as `data:` images, CSP meta element | ✅ Nothing runs or fetches | ✅ Not relevant | ✅ Not relevant | ✅ Opens anywhere | ✅ Simple | ✅ Plain HTML lasts |
| B. An HTML package with a viewer engine, as in iA Presenter | ⚠️ Scripts need a review | ✅ Not relevant | ✅ Not relevant | ✅ Interactive | ⚠️ Engine to ship | ⚠️ Engine versions |
| C. A folder with HTML and asset files | ✅ No scripts | ✅ Not relevant | ✅ Not relevant | ⚠️ Breaks when moved | ✅ Simple | ✅ Plain HTML |

**Decision.** Choose option A.

- Write the doc view as one `.html` file with no scripts and no external references.
- Put each chart and diagram SVG in an `<img>` element with a `data:` URL and alt text. Browsers run no script in an SVG that an `<img>` element loads. Add the chart data table in a closed `<details>` element.
- Embed images from the file's assets as `data:` URLs. Replace external images with their alt text and address as text (WS4 rules).
- Put the generated CSS in one `<style>` element, and add the CSP in Specification §13.1.
- Add `rel="noopener noreferrer"` and `referrerpolicy="no-referrer"` to each external link.
- Show `slide-only` and `notes-only` content in closed `<details>` elements.

**Consequences.**

- ✅ The file is safe to send by email and works offline.
- ❌ The export has no table sort and no hover detail.
- ❌ Base64 data makes each image about one third larger.

**Confidence:** High. **Reversibility:** Easy.

### VIE-14: Export deck PDF through headless Chromium, and document PDF through Typst

**Context.** Puppeteer tags PDF by default, and Playwright does not (Note 03 §5). Typst 0.14 writes tagged PDF by default, and its PDF/UA-1 mode "will check for accessibility issues during export" (Note 03 §5). Chrome 131 added CSS page margin boxes with page counters, but no source confirmed named strings for running section titles (Chrome developer blog, checked for this analysis). Prince needs a commercial licence, Paged.js had no release after 6 July 2023, and WeasyPrint PDF/UA output is experimental (Note 03 §5).

| Option for the document PDF | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Typst with a fixed template that reads the document tree as JSON | ✅ Content stays data; no package imports | ✅ Not relevant | ✅ Not relevant | ✅ Contents page numbers, running heads, footnotes, PDF/UA-1 check | ⚠️ A second layout template | ⚠️ Typst is at 0.x; pin it |
| B. Headless Chromium with print CSS | ✅ Scripts and network off | ✅ Not relevant | ✅ Not relevant | ⚠️ Page numbers; contents page numbers not confirmed | ✅ One engine for both PDFs | ✅ Stable |
| C. WeasyPrint | ✅ No script engine | ✅ Not relevant | ✅ Not relevant | ⚠️ Experimental PDF/UA; own SVG engine | ⚠️ Python only | ✅ BSD licence |
| D. Prince | ✅ No script by default | ✅ Not relevant | ✅ Not relevant | ✅ PDF/UA-1 profile | ✅ Mature | ❌ Commercial licence |

**Decision.** Choose Chromium for decks and Typst (option A) for documents.

- Deck PDF: render the deck HTML in headless Chromium through Puppeteer with `tagged: true`, `outline: true`, `printBackground: true` and `preferCSSPageSize: true`. Turn off JavaScript, and block each request except `data:` URLs.
- Make one 1280×720 px page for each slide. Offer a `notes` variant with one slide and its notes on each A4 or Letter page.
- Document PDF: pin Typst to one 0.15.x release. Write the doc model as `doc.json`, and compile the fixed template `tavola-doc.typ`, which reads it.
- The template never calls `eval` and imports no packages. Run Typst with `--ignore-system-fonts` and the theme fonts in `--font-path`.
- Make both PDFs tagged, with the document title and alt text for every image, chart and diagram.
- Offer PDF/UA-1 as an opt-in in v1 (`--pdf-standard ua-1`).

**Consequences.**

- ✅ Reports get accessible, well-paged PDF with a contents list.
- ✅ Output is deterministic with pinned fonts.
- ❌ The team keeps two layouts: HTML for screens and Typst for paper.
- ❌ Each Typst upgrade needs a template test.

**Confidence:** Medium. **Reversibility:** Easy, because the engine sits behind the export interface.

### VIE-15: Export PPTX with PptxGenJS into seven generated layouts

**Context.** Editable PowerPoint is the repeated unmet need in Marp, Slidev and iA Presenter (Report: Launch static HTML). PptxGenJS 4.0.1 runs in browsers and Node.js and makes native charts and slide masters (Note 03 §5). A local test put text into real title and body placeholders, gave chart series `schemeClr` accent colours and wrote chart alt text into `descr`. The same test wrote all notes as one paragraph and kept the Office default colours in `theme1.xml`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. PptxGenJS from the deck model, plus two XML patches (theme and notes) | ✅ No new risk | ✅ Not relevant | ✅ Not relevant | ✅ Editable text, tables and charts | ✅ Browser and Node.js | ⚠️ Last release 26 June 2025 |
| B. python-pptx into a customer template | ✅ No new risk | ✅ Not relevant | ✅ Not relevant | ✅ Customer masters | ⚠️ Python only; no browser | ⚠️ Last release 7 August 2024 |
| C. One picture for each slide, as Marp does by default | ✅ No new risk | ✅ Not relevant | ✅ Not relevant | ❌ Not editable | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Map each block to a native object with the table in Specification §13.4.
- Generate the seven layouts from the theme, with Office layout names and placeholders at the region positions.
- Write diagrams as PNG pictures at twice the region size, with alt text from the diagram title and description.
- Write notes with `addNotes`, then split them into one `<a:p>` for each paragraph or list item.
- Patch `theme1.xml` with the theme colours and fonts.
- Defer import of a customer `.potx` template to a later tool. That tool will convert a template into a Tavola theme and layout geometry.

**Consequences.**

- ✅ Recipients can edit text, tables and chart data in PowerPoint.
- ✅ The same code runs in the viewer and in the CLI.
- ❌ Customer masters with logos and backgrounds are not in v1.
- ❌ If PptxGenJS stops, Tavola must keep a fork.

**Confidence:** Medium. **Reversibility:** Easy.

### VIE-16: Launch HTML, PDF and PPTX together, and run exports on the reader's device

**Context.** The research found no survey of export demand (Report: Launch static HTML). Each slide tool exports PDF, editable PowerPoint is the repeated unmet need, and accessibility guidance prefers HTML (Report: Launch static HTML). The research recommends all three at launch and Word in a second wave. A hosted export service would receive each document, which conflicts with "self-contained by default".

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. All three at launch, run in the viewer, desktop app or CLI | ✅ Files stay local | ✅ Not relevant | ✅ Not relevant | ✅ All main formats | ⚠️ Three pipelines at launch | ✅ No service to run |
| B. HTML and PDF at launch, PPTX later | ✅ Files stay local | ✅ Not relevant | ✅ Not relevant | ❌ Misses the main corporate format | ✅ Less work | ✅ No service |
| C. A hosted export service | ⚠️ Documents leave the device | ✅ Not relevant | ✅ Not relevant | ✅ All formats | ✅ One engine set | ⚠️ Service to keep alive |

**Decision.** Choose option A, with this scope and placement.

| Export | Scope at launch | Later |
|---|---|---|
| HTML | Doc view, one static file, both colour modes | HTML with the interactive viewer after a security review; static deck handout |
| Deck PDF | Tagged, one page for each slide, notes variant | Dark mode; PDF/UA-1 by default |
| Document PDF | Tagged, Typst, contents list, A4 or Letter, PDF/UA-1 opt-in | PDF/UA-1 by default; PDF/A |
| PPTX | Native text, tables and charts; PNG diagrams; notes; theme colours and fonts | Native diagram shapes; `.potx` import; logos; builds |
| Word | Not in v1 | Second wave |

| Pipeline | Browser viewer | Desktop viewer | CLI or own server |
|---|---|---|---|
| HTML | Yes | Yes | Yes (Node.js and headless Chromium for Mermaid) |
| Deck PDF | Browser print only, not tagged | Yes (bundled Chromium) | Yes (Puppeteer) |
| Document PDF | Later (Typst in WebAssembly) | Yes (Typst binary) | Yes (Typst CLI or Python bindings) |
| PPTX | Yes (PptxGenJS) | Yes | Yes (Node.js) |

**Consequences.**

- ✅ Each export works with no network and no upload.
- ❌ The browser viewer cannot make a tagged deck PDF in v1.
- ❌ The reference exporters need Node.js, Chromium and Typst. Go and Python implementations call the CLI.

**Confidence:** Medium. **Reversibility:** Easy.

## 5. Specification sketch

### 5.1 Terms

| Term | Meaning |
|---|---|
| Slide level | The heading level that starts content slides; front matter `deck.slide-level`, default 2 |
| Slide group | All parts that one heading makes |
| Part | One slide of a slide group; a thematic break or a split starts a new part |
| Item | A block that shows in the slide body |
| Text item | A list, block quote, code block, marked paragraph or bold minor heading |
| Visual | A rich block, a table or an image |
| Cell | A group of items that a layout places in one region |
| Region | A rectangle of the canvas, such as `body` or `left` |
| Notes | The speaker notes of a part |
| Statement slide | A part with no item, or with one text item of 25 words or fewer and no list |
| Marker token | `[!name]` or `[!layout NAME]` at the start of a block quote |
| Marker block | A block quote whose first paragraph starts with a marker token |

### 5.2 Segmentation (normative)

1. Let L be `deck.slide-level`. It MUST be 1, 2 or 3; the default is 2.
2. The title group holds the title slide. Its title is the front matter `title`. If that is absent, a level 1 heading that is the first block gives the title.
3. Blocks before the first heading of level L or less belong to the title group.
4. Each top-level heading of level L or less starts a new slide group. Headings inside block quotes, lists or `doc-only` sections MUST NOT start slides.
5. A heading of level less than L makes a section slide if no item follows before the next heading. Otherwise it makes a content slide.
6. Each top-level thematic break ends the current part and starts a new part of the same group.
7. A part with no items MUST NOT become a slide. Its notes join the previous part of the group, or the next part if it is the first part.
8. Parts from thematic breaks and from splits (§5.7) share one numbering. Part k of n, with k ≥ 2, has the title "TITLE (k/n)".

### 5.3 Default placement (normative)

| Block (WS1 tree node) | Doc view | Deck view |
|---|---|---|
| Heading, level ≤ slide level | Heading | Slide title |
| Heading, slide level + 1 | Heading | Cell header |
| Heading, deeper | Heading | Bold text item |
| Paragraph | Paragraph | Notes |
| Paragraph with only one image | Figure | Visual |
| List (bullet, ordered, task) | List | Text item |
| Block quote without a marker | Block quote | Text item |
| GitHub alert, if WS1 adopts alerts | Callout | Notes |
| Code block that is not a rich block | Code | Text item |
| GFM table | Table | Visual |
| Rich block (chart, data table, diagram, extension) | Visual | Visual |
| Thematic break | Rule | Part break |
| Footnote definition | Footnote list | Notes of each part that cites it |
| HTML block (inert, WS1) | WS1 placeholder | Omitted |
| Front matter | Title block | Title slide |

### 5.4 Marker grammar (normative)

```abnf
marker-line   = marker-token *( ws marker-token )
marker-token  = "[!" view-name "]" / "[!layout" SP layout-name "]"
view-name     = "slide" / "slide-only" / "notes-only" / "doc-only"
layout-name   = "title" / "section" / "content" / "two-content"
              / "comparison" / "caption" / "blank"
ws            = 1*( SP / HTAB / line-ending )
```

ABNF strings match without regard to case.

1. A marker block MUST be a block quote whose first paragraph text, after backslash-escape processing, starts with a `marker-line`.
2. A marker block MUST hold at most one view marker and at most one `layout` marker.
3. Text after the `marker-line` in the first paragraph is content. Other blocks of the block quote are content.
4. A marker block with no content, directly after a heading, has section scope. It applies to the heading and to all blocks up to the next heading of the same or a higher level.
5. A marker block with no content in any other place is an error (`deck.marker-empty`).
6. A `layout` marker MUST have section scope.
7. `notes-only` MUST NOT have section scope. Its content MUST hold only paragraphs and lists.
8. Marker blocks MUST NOT nest and MUST NOT contain headings.
9. A block-scope marker overrides a section-scope marker for its own blocks.
10. A `[!name]` token with any other name is not a marker. GitHub alert names follow WS1 rules. For other names, the validator reports `deck.marker-unknown`, and the block stays a block quote.
11. Writers SHOULD put each marker token on its own line and SHOULD put a blank line after each marker block.

### 5.5 Cells and layout choice (normative)

Cells:

1. If a part has headers (headings at level L + 1), each header opens a cell. Items before the first header form cells by rule 2.
2. Without headers, each run of consecutive text items forms one text cell, and each visual forms one visual cell.
3. A cell that holds a visual has the kind `visual`; otherwise `text`.

| # | Condition (first match wins) | Layout |
|---|---|---|
| 1 | Title slide | `title` |
| 2 | Override marker present and the layout can hold the cells | Override |
| 3 | No cells | `section` |
| 4 | One text cell, no list, no header, 25 words or fewer | `section` (statement) |
| 5 | One cell | `content` |
| 6 | Two cells, each with a header | `comparison` |
| 7 | Two cells: one text, one visual | `caption` |
| 8 | Two cells | `two-content` |
| 9 | Three cells, at most two of kind `visual` | `content`, three columns |
| 10 | Any other case | Split (§5.7) |

| Tavola layout | Office layout name | Regions |
|---|---|---|
| `title` | Title Slide | title, subtitle, meta |
| `section` | Section Header | title, subtitle |
| `content` | Title and Content | title, body (or col-1 to col-3) |
| `two-content` | Two Content | title, left, right |
| `comparison` | Comparison | title, left-header, right-header, left, right |
| `caption` | Content with Caption | title, caption, body |
| `blank` | Blank | body; the title sits off the canvas for screen readers |

Regions follow the layout. The reading order follows the source order.

### 5.6 Canvas, regions and budgets

The canvas is 1280×720 CSS px. One px equals 9525 EMU in PPTX.

| Layout | Region | x | y | w | h |
|---|---|---|---|---|---|
| All except `title`, `section`, `blank` | title | 48 | 40 | 1184 | 96 |
| `title` | title / subtitle / meta | 96 | 200 / 380 / 480 | 1088 | 160 / 80 / 64 |
| `section` | title / subtitle | 96 | 220 / 400 | 1088 | 160 / 120 |
| `content` | body | 48 | 160 | 1184 | 512 |
| `content`, three columns | col-1 / col-2 / col-3 | 48 / 452 / 856 | 160 | 376 | 512 |
| `two-content` | left / right | 48 / 656 | 160 | 576 | 512 |
| `comparison` | left-header / right-header | 48 / 656 | 160 | 576 | 56 |
| `comparison` | left / right | 48 / 656 | 232 | 576 | 440 |
| `caption` | caption / body | 48 / 464 | 160 | 384 / 768 | 512 |
| `blank` | body | 0 | 0 | 1280 | 720 |
| All except `title`, `blank` | footer (slide number) | 1136 | 680 | 96 | 24 |

| Budget (normative) | Full region (1184 px) | Half or column region (376–576 px) | Caption region (384 px) |
|---|---|---|---|
| Words in text items | 60 | 30 | 25 |
| List items, all levels | 8 | 5 | 4 |
| List depth | 2 | 2 | 1 |
| Table body rows | 8 | 6 | — |
| Table columns | 6 | 4 | — |
| Code lines / characters per line | 14 / 70 | 10 / 34 | — |
| Visuals | 1 | 1 | 0 |

Slide limits: 3 cells, 2 visuals, a title of 12 words (`warning` above), and 20 title words (`error` above). Notes above 450 words give `info`.

| Text | Default | Shrink steps (renderer) | Minimum |
|---|---|---|---|
| Title | 48 px (36 pt) | 48, 42, 36 | 36 px |
| Body | 32 px (24 pt) | 32, 28, 24 | 24 px (18 pt) |
| Tables, code, chart labels | 24 px (18 pt) | None | 24 px |
| Footer | 16 px | None | 16 px |

### 5.7 Split algorithm (normative)

```text
for each part P from §5.2, in order:
  out = [new part(P.title)]
  for each item I of P, in source order:
    cur = last(out)
    if fits(cur + I): add I to cur; continue
    if I is a list or a table with 24 body rows or fewer:
      while not fits(cur + I):
        X = longest prefix of I (top-level items or body rows) with fits(cur + X)
        if X is empty and cur has items: cur = new part(P.title); append cur to out; continue
        if X is empty: X = first top-level item or row of I
        add X to cur; I = rest of I
        if I is empty: break
        cur = new part(P.title); append cur to out
      if I is not empty: add I to cur
      continue
    if cur has items: cur = new part(P.title); append cur to out
    add I to cur          # if it still does not fit: report deck.over-budget
  move each notes block to the part that holds the nearest item before it (else part 1)
  replace P with out
fits(part) = the layout from §5.5 is not "split", and each region is within its budget
```

A table with more than 24 body rows is never split. Its slide shows rows 1 to 8 and the localised line "N more rows in the document".

### 5.8 Deck model (normative JSON, TypeScript types)

```ts
export type LayoutName =
  | "title" | "section" | "content" | "two-content"
  | "comparison" | "caption" | "blank";

export type RegionName =
  | "title" | "subtitle" | "meta" | "body" | "left" | "right"
  | "left-header" | "right-header" | "caption" | "col-1" | "col-2" | "col-3";

/** A path into the WS1 typed tree, for example "/children/12". */
export type NodeRef = string;

export interface ItemRef {
  node: NodeRef;
  /** Top-level list items or table body rows, from and to inclusive (0-based). */
  range?: { from: number; to: number };
}

export interface Cell {
  kind: "text" | "visual";
  header?: NodeRef;
  items: ItemRef[];
  region: RegionName;
}

export interface Slide {
  index: number;                 // 1-based position in the deck
  title: string;                 // with " (k/n)" for k >= 2
  anchor: string;                // WS5 anchor of the heading or of the first item
  part: { k: number; n: number };
  layout: LayoutName;
  layoutSource: "auto" | "override";
  cells: Cell[];
  notes: NodeRef[];
  diagnostics: string[];         // rule names from §5.9
}

export interface DeckModel {
  tavolaDeck: "1.0";
  canvas: { width: 1280; height: 720; unit: "px" };
  slideLevel: 1 | 2 | 3;
  theme: string;                 // resolved theme name
  slides: Slide[];
}
```

### 5.9 Diagnostics (proposed; WS5 assigns codes)

| Rule name | Severity | Trigger |
|---|---|---|
| `deck.setext-heading` | `warning` | A setext heading; it offers two fixes |
| `deck.split` | `info` | A part split into more parts |
| `deck.long-section` | `info` | One heading gives more than 3 parts |
| `deck.over-budget` | `warning` | An item that cannot split exceeds its region budget |
| `deck.title-long` | `warning` / `error` | Title above 12 / 20 words |
| `deck.statement-slide` | `info` | A slide shows only its title, and its notes hold text |
| `deck.untitled` | `warning` | Items before the first slide heading |
| `deck.table-truncated` | `warning` | A table above 24 body rows on a slide |
| `deck.marker-unknown` | `warning` | `[!name]` that is not a marker or alert |
| `deck.marker-empty` | `error` | A marker block with no content, not after a heading |
| `deck.marker-nested` | `error` | A marker block inside a marker block |
| `deck.marker-heading` | `error` | A heading inside a marker block |
| `deck.marker-lazy` | `info` | A lazy continuation line inside a marker block |
| `deck.notes-only-content` | `error` | A visual or code block inside `notes-only` |
| `deck.layout-mismatch` | `warning` | An override that cannot hold the cells |
| `theme.unknown` | `info` | The theme name is not available; the default applies |
| `theme.required-token` | `error` | A required token is absent |
| `theme.value` | `error` | A token value breaks a type or range rule |
| `theme.contrast` | `error` | A contrast pair is below its minimum |

### 5.10 Front matter keys (request to WS1)

```yaml
theme: com.example.brand
deck:
  slide-level: 2
```

```json
{
  "theme": {
    "type": "string",
    "pattern": "^[a-z][a-z0-9-]*(\\.[a-z][a-z0-9-]*)*$",
    "maxLength": 100
  },
  "deck": {
    "type": "object",
    "properties": {
      "slide-level": { "type": "integer", "minimum": 1, "maximum": 3, "default": 2 }
    },
    "additionalProperties": false
  }
}
```

### 5.11 Theme file

Rules:

1. A theme MUST be one DTCG 2025.10 resolver document, named `<theme name>.resolver.json`.
2. It MUST have one set, `base`, and one modifier, `mode`, with the context `light` and optionally `dark`. `resolutionOrder` MUST be the base set, then the modifier.
3. Tavola resolves aliases after it applies the mode context.
4. Each colour MUST use `colorSpace: "srgb"`, MUST have `hex`, and MUST have no `alpha` or an `alpha` of 1. Each component times 255, rounded, MUST equal the matching `hex` byte.
5. Dimensions MUST use `px`. Ranges: `size.doc-base` 14–24, `size.deck-*` 16–72, `size.space-unit` 4–16.
6. Font names MUST match `^[A-Za-z0-9 -]{1,64}$`, except the generic names `serif`, `sans-serif` and `monospace`.
7. Tavola ignores other `$extensions` keys and reads only `org.tavola.theme`.

| Contrast pair, in each context | Minimum | Source |
|---|---|---|
| `text` on `background` and on `surface` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `text-muted`, `link`, `link-visited` on `background` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `accent-1` to `accent-6` on `background` and on `surface` | 3:1 | WCAG 2.2 SC 1.4.11 (Note 02, Accessibility) |
| `diagram.node-text` on `diagram.node-fill` | 4.5:1 | WCAG 2.2 SC 1.4.3 |

| Optional token | Default |
|---|---|
| `font.mono` | `["Consolas", "Menlo", "monospace"]` |
| `size.doc-base`, `size.deck-title`, `size.deck-body`, `size.deck-min`, `size.space-unit` | 18, 48, 32, 24, 8 px |
| `layout.doc-measure` (number, in `ch`) | 70 |
| `color.border` | 40% `text-muted` mixed into `background` in sRGB |
| `chart.category-1` to `chart.category-6` | `{color.accent-1}` to `{color.accent-6}` |
| `chart.sequential-low` / `-high` | `{color.surface}` / `{color.accent-1}` |
| `chart.diverging-low` / `-mid` / `-high` | `{color.accent-2}` / `{color.surface}` / `{color.accent-1}` |
| `diagram.node-fill`, `node-stroke`, `node-text` | `{color.surface}`, `{color.accent-1}`, `{color.text}` |
| `diagram.edge`, `group-fill`, `group-stroke` | `{color.text-muted}`, `{color.background}`, `{color.text-muted}` |

Example theme file `com.example.brand.resolver.json`. All pairs pass the contrast rules (local computation):

```json
{
  "name": "com.example.brand",
  "version": "2025.10",
  "description": "Example brand theme for Tavola 1.0",
  "sets": {
    "base": {
      "$extensions": { "org.tavola.theme": { "themeVersion": "1.0.0" } },
      "sources": [
        {
          "font": {
            "$type": "fontFamily",
            "heading": { "$value": ["Inter", "Arial", "sans-serif"] },
            "body": { "$value": ["Inter", "Arial", "sans-serif"] },
            "mono": { "$value": ["JetBrains Mono", "Consolas", "monospace"] }
          },
          "size": {
            "$type": "dimension",
            "doc-base": { "$value": { "value": 18, "unit": "px" } },
            "deck-title": { "$value": { "value": 48, "unit": "px" } },
            "deck-body": { "$value": { "value": 32, "unit": "px" } },
            "deck-min": { "$value": { "value": 24, "unit": "px" } },
            "space-unit": { "$value": { "value": 8, "unit": "px" } }
          },
          "layout": {
            "$type": "number",
            "doc-measure": { "$value": 70 }
          },
          "chart": {
            "$type": "color",
            "category-1": { "$value": "{color.accent-1}" },
            "category-2": { "$value": "{color.accent-2}" },
            "category-3": { "$value": "{color.accent-3}" },
            "category-4": { "$value": "{color.accent-4}" },
            "category-5": { "$value": "{color.accent-5}" },
            "category-6": { "$value": "{color.accent-6}" },
            "sequential-low": { "$value": "{color.surface}" },
            "sequential-high": { "$value": "{color.accent-1}" },
            "diverging-low": { "$value": "{color.accent-2}" },
            "diverging-mid": { "$value": "{color.surface}" },
            "diverging-high": { "$value": "{color.accent-1}" }
          },
          "diagram": {
            "$type": "color",
            "node-fill": { "$value": "{color.surface}" },
            "node-stroke": { "$value": "{color.accent-1}" },
            "node-text": { "$value": "{color.text}" },
            "edge": { "$value": "{color.text-muted}" },
            "group-fill": { "$value": "{color.background}" },
            "group-stroke": { "$value": "{color.text-muted}" }
          }
        }
      ]
    }
  },
  "modifiers": {
    "mode": {
      "description": "Light and dark colour contexts",
      "default": "light",
      "contexts": {
        "light": [
          {
            "color": {
              "$type": "color",
              "text": { "$value": { "colorSpace": "srgb", "components": [0.1059, 0.1216, 0.1412], "hex": "#1b1f24" } },
              "background": { "$value": { "colorSpace": "srgb", "components": [1, 1, 1], "hex": "#ffffff" } },
              "text-muted": { "$value": { "colorSpace": "srgb", "components": [0.2941, 0.3333, 0.3882], "hex": "#4b5563" } },
              "surface": { "$value": { "colorSpace": "srgb", "components": [0.9451, 0.9529, 0.9647], "hex": "#f1f3f6" } },
              "accent-1": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "accent-2": { "$value": { "colorSpace": "srgb", "components": [0.7608, 0.2549, 0.0471], "hex": "#c2410c" } },
              "accent-3": { "$value": { "colorSpace": "srgb", "components": [0.1804, 0.4902, 0.3098], "hex": "#2e7d4f" } },
              "accent-4": { "$value": { "colorSpace": "srgb", "components": [0.4941, 0.2471, 0.651], "hex": "#7e3fa6" } },
              "accent-5": { "$value": { "colorSpace": "srgb", "components": [0.7059, 0.1373, 0.2275], "hex": "#b4233a" } },
              "accent-6": { "$value": { "colorSpace": "srgb", "components": [0.3569, 0.4196, 0.498], "hex": "#5b6b7f" } },
              "link": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "link-visited": { "$value": { "colorSpace": "srgb", "components": [0.4196, 0.2471, 0.6275], "hex": "#6b3fa0" } }
            }
          }
        ],
        "dark": [
          {
            "color": {
              "$type": "color",
              "text": { "$value": { "colorSpace": "srgb", "components": [0.902, 0.9176, 0.9412], "hex": "#e6eaf0" } },
              "background": { "$value": { "colorSpace": "srgb", "components": [0.0784, 0.0902, 0.1098], "hex": "#14171c" } },
              "text-muted": { "$value": { "colorSpace": "srgb", "components": [0.6392, 0.6824, 0.7412], "hex": "#a3aebd" } },
              "surface": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.1412, 0.1725], "hex": "#1f242c" } },
              "accent-1": { "$value": { "colorSpace": "srgb", "components": [0.4314, 0.6588, 0.9961], "hex": "#6ea8fe" } },
              "accent-2": { "$value": { "colorSpace": "srgb", "components": [0.9412, 0.5412, 0.3647], "hex": "#f08a5d" } },
              "accent-3": { "$value": { "colorSpace": "srgb", "components": [0.3608, 0.7882, 0.5412], "hex": "#5cc98a" } },
              "accent-4": { "$value": { "colorSpace": "srgb", "components": [0.7569, 0.5451, 0.902], "hex": "#c18be6" } },
              "accent-5": { "$value": { "colorSpace": "srgb", "components": [0.949, 0.4784, 0.5412], "hex": "#f27a8a" } },
              "accent-6": { "$value": { "colorSpace": "srgb", "components": [0.6039, 0.6588, 0.7216], "hex": "#9aa8b8" } },
              "link": { "$value": { "colorSpace": "srgb", "components": [0.5412, 0.7059, 0.9725], "hex": "#8ab4f8" } },
              "link-visited": { "$value": { "colorSpace": "srgb", "components": [0.7647, 0.651, 0.949], "hex": "#c3a6f2" } }
            }
          }
        ]
      }
    }
  },
  "resolutionOrder": [
    { "$ref": "#/sets/base" },
    { "$ref": "#/modifiers/mode" }
  ]
}
```

### 5.12 Mapping table and compiled outputs

| Token | CSS custom property | OOXML slot | Vega-Lite `config` | Mermaid `themeVariables` |
|---|---|---|---|---|
| `color.text` | `--tav-color-text` | `dk1` | `title.color`, `axis.titleColor`, `legend.titleColor` | `textColor`, `titleColor` |
| `color.background` | `--tav-color-background` | `lt1` | `background` | `background`, `edgeLabelBackground` |
| `color.text-muted` | `--tav-color-text-muted` | `dk2` | `axis.labelColor`, `axis.domainColor`, `axis.tickColor`, `legend.labelColor` | via `diagram.edge` |
| `color.surface` | `--tav-color-surface` | `lt2` | — | via `diagram.node-fill` |
| `color.accent-1` to `-6` | `--tav-color-accent-1` to `-6` | `accent1` to `accent6` | via `chart.category-*` | via `diagram.node-stroke` |
| `color.link` / `link-visited` | `--tav-color-link` / `-visited` | `hlink` / `folHlink` | — | — |
| `color.border` | `--tav-color-border` | — | `axis.gridColor` | — |
| `chart.category-1` to `-6` | — | Chart series `schemeClr accent1` to `accent6` | `range.category` | `pie1` to `pie6` |
| `chart.sequential-*` | — | — | `range.ramp`, `range.heatmap` | — |
| `chart.diverging-*` | — | — | `range.diverging` | — |
| `diagram.node-fill` | — | — | — | `primaryColor`, `mainBkg`, `actorBkg`, `noteBkgColor` |
| `diagram.node-stroke` | — | — | — | `primaryBorderColor`, `nodeBorder`, `actorBorder` |
| `diagram.node-text` | — | — | — | `primaryTextColor`, `nodeTextColor`, `actorTextColor`, `noteTextColor` |
| `diagram.edge` | — | — | — | `lineColor`, `defaultLinkColor`, `signalColor`, `actorLineColor`, `archEdgeColor` |
| `diagram.group-fill` / `group-stroke` | — | — | — | `clusterBkg` / `clusterBorder`, `archGroupBorderColor` |
| `font.heading` | `--tav-font-heading` | `majorFont` Latin | `title.font` | — |
| `font.body` | `--tav-font-body` | `minorFont` Latin | `font` | `fontFamily` |
| `font.mono` | `--tav-font-mono` | Run font of code | — | — |
| Mode | `color-scheme` | `clrMap` (light only in v1) | Separate config | `darkMode` |

Compiled CSS for the example theme:

```css
:root {
  color-scheme: light dark;
  --tav-color-text: light-dark(#1b1f24, #e6eaf0);
  --tav-color-background: light-dark(#ffffff, #14171c);
  --tav-color-text-muted: light-dark(#4b5563, #a3aebd);
  --tav-color-surface: light-dark(#f1f3f6, #1f242c);
  --tav-color-accent-1: light-dark(#1f5fbf, #6ea8fe);
  --tav-color-accent-2: light-dark(#c2410c, #f08a5d);
  --tav-color-accent-3: light-dark(#2e7d4f, #5cc98a);
  --tav-color-accent-4: light-dark(#7e3fa6, #c18be6);
  --tav-color-accent-5: light-dark(#b4233a, #f27a8a);
  --tav-color-accent-6: light-dark(#5b6b7f, #9aa8b8);
  --tav-color-link: light-dark(#1f5fbf, #8ab4f8);
  --tav-color-link-visited: light-dark(#6b3fa0, #c3a6f2);
  --tav-color-border: light-dark(#b7bbc1, #4d5560);
  --tav-font-heading: "Inter", "Arial", sans-serif;
  --tav-font-body: "Inter", "Arial", sans-serif;
  --tav-font-mono: "JetBrains Mono", "Consolas", monospace;
  --tav-size-doc-base: 18px;
  --tav-size-deck-title: 48px;
  --tav-size-deck-body: 32px;
  --tav-size-deck-min: 24px;
  --tav-space-unit: 8px;
  --tav-layout-doc-measure: 70ch;
}
:root[data-tav-mode="light"] { color-scheme: light; }
:root[data-tav-mode="dark"] { color-scheme: dark; }
body {
  color: var(--tav-color-text);
  background: var(--tav-color-background);
  font-family: var(--tav-font-body);
  font-size: var(--tav-size-doc-base);
}
```

OOXML fragment that replaces `<a:clrScheme>` in `ppt/theme/theme1.xml` (light context):

```xml
<a:clrScheme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="com.example.brand">
  <a:dk1><a:srgbClr val="1B1F24"/></a:dk1>
  <a:lt1><a:srgbClr val="FFFFFF"/></a:lt1>
  <a:dk2><a:srgbClr val="4B5563"/></a:dk2>
  <a:lt2><a:srgbClr val="F1F3F6"/></a:lt2>
  <a:accent1><a:srgbClr val="1F5FBF"/></a:accent1>
  <a:accent2><a:srgbClr val="C2410C"/></a:accent2>
  <a:accent3><a:srgbClr val="2E7D4F"/></a:accent3>
  <a:accent4><a:srgbClr val="7E3FA6"/></a:accent4>
  <a:accent5><a:srgbClr val="B4233A"/></a:accent5>
  <a:accent6><a:srgbClr val="5B6B7F"/></a:accent6>
  <a:hlink><a:srgbClr val="1F5FBF"/></a:hlink>
  <a:folHlink><a:srgbClr val="6B3FA0"/></a:folHlink>
</a:clrScheme>
```

Vega-Lite `config` (light context, doc view):

```json
{
  "background": "#ffffff",
  "font": "Inter, Arial, sans-serif",
  "title": { "color": "#1b1f24", "font": "Inter, Arial, sans-serif" },
  "axis": {
    "labelColor": "#4b5563",
    "titleColor": "#1b1f24",
    "domainColor": "#4b5563",
    "tickColor": "#4b5563",
    "gridColor": "#b7bbc1"
  },
  "legend": { "labelColor": "#4b5563", "titleColor": "#1b1f24" },
  "range": {
    "category": ["#1f5fbf", "#c2410c", "#2e7d4f", "#7e3fa6", "#b4233a", "#5b6b7f"],
    "ramp": ["#f1f3f6", "#1f5fbf"],
    "heatmap": ["#f1f3f6", "#1f5fbf"],
    "diverging": ["#c2410c", "#f1f3f6", "#1f5fbf"]
  }
}
```

Mermaid `initialize` options (light context):

```json
{
  "theme": "base",
  "fontFamily": "Inter, Arial, sans-serif",
  "themeVariables": {
    "darkMode": false,
    "useGradient": false,
    "fontFamily": "Inter, Arial, sans-serif",
    "background": "#ffffff",
    "textColor": "#1b1f24",
    "titleColor": "#1b1f24",
    "edgeLabelBackground": "#ffffff",
    "primaryColor": "#f1f3f6",
    "mainBkg": "#f1f3f6",
    "actorBkg": "#f1f3f6",
    "noteBkgColor": "#f1f3f6",
    "primaryBorderColor": "#1f5fbf",
    "nodeBorder": "#1f5fbf",
    "actorBorder": "#1f5fbf",
    "primaryTextColor": "#1b1f24",
    "nodeTextColor": "#1b1f24",
    "actorTextColor": "#1b1f24",
    "noteTextColor": "#1b1f24",
    "lineColor": "#4b5563",
    "defaultLinkColor": "#4b5563",
    "signalColor": "#4b5563",
    "actorLineColor": "#4b5563",
    "archEdgeColor": "#4b5563",
    "clusterBkg": "#ffffff",
    "clusterBorder": "#4b5563",
    "archGroupBorderColor": "#4b5563",
    "pie1": "#1f5fbf",
    "pie2": "#c2410c",
    "pie3": "#2e7d4f",
    "pie4": "#7e3fa6",
    "pie5": "#b4233a",
    "pie6": "#5b6b7f"
  }
}
```

### 5.13 Export pipelines

#### 5.13.1 Static HTML

1. Resolve the doc model, with `doc-only` content shown and view-only content in `<details>`.
2. Render each chart to SVG with Vega `View.toSVG()` in Node.js, and each diagram in the WS4 Mermaid sandbox with `htmlLabels: false`.
3. Pass each SVG through the WS4 SVG allow-list. Embed it as `<img src="data:image/svg+xml;base64,…" alt="…">`.
4. Generate the CSS from the theme. Hash it with SHA-256.
5. Write one file with this element in `<head>`:

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'sha256-REPLACE_WITH_HASH'; base-uri 'none'; form-action 'none'">
```

#### 5.13.2 Deck PDF

1. Render the deck model to static HTML: one `<section>` of 1280×720 px for each slide, with `@page { size: 1280px 720px; margin: 0 }`.
2. Give each section an `<h2>` title, so the PDF gets tags and bookmarks.
3. Call Puppeteer `page.pdf()` with JavaScript off and every non-`data:` request aborted.

#### 5.13.3 Document PDF (Typst)

The exporter writes `doc.json` and the asset files into a new folder, then runs:

```sh
typst compile --root ./job --font-path ./job/fonts --ignore-system-fonts ./job/tavola-doc.typ ./out.pdf
```

The template part below shows the pattern. All content comes from `json()` as data:

```typst
#let doc = json("doc.json")
#set document(title: doc.title, author: doc.authors)
#set text(lang: doc.lang, font: doc.fonts.body, size: 11pt)
#set page(
  paper: doc.paper,
  margin: (x: 20mm, y: 22mm),
  footer: context align(center, counter(page).display("1 / 1", both: true)),
)
#let inline(nodes) = for n in nodes {
  if n.type == "text" { n.value }
  else if n.type == "strong" { strong(inline(n.children)) }
  else if n.type == "emphasis" { emph(inline(n.children)) }
  else if n.type == "code" { raw(n.value) }
  else if n.type == "link" { link(n.url, inline(n.children)) }
}
#let block-node(b) = {
  if b.type == "heading" { heading(level: b.level, inline(b.children)) }
  else if b.type == "paragraph" { par(inline(b.children)) }
  else if b.type == "figure" { figure(image(b.src, alt: b.alt), caption: b.caption) }
  else if b.type == "list" { list(..b.items.map(i => inline(i.children))) }
  else if b.type == "code" { raw(b.value, lang: b.lang, block: true) }
}
#if doc.toc { outline(depth: 3) }
#for b in doc.blocks { block-node(b) }
```

#### 5.13.4 PPTX block map

| Tavola item | PowerPoint object | PptxGenJS 4.0.1 call |
|---|---|---|
| Slide title | Title placeholder | `addText(title, { placeholder: "title" })` |
| Cell header | Header placeholder (`comparison`) or bold text box | `addText` |
| List, marked paragraph | Body placeholder, bullets with `indentLevel` | `addText(runs, { placeholder: "body" })` |
| Block quote | Text box, italic, `accent1` left line | `addText` |
| Code block | Text box, mono font, `bg2` fill | `addText` |
| GFM table, data table | Native table, header row bold on `bg2` | `addTable` |
| Chart: bar, column, line, area, pie, donut, scatter | Native chart, `chartColors: ["accent1", …]`, alt text | `addChart` |
| Other chart types | PNG picture with alt text | `addImage` |
| Diagram | PNG picture at 2× size, alt text from title and description | `addImage` |
| Image | Picture, `contain` fit, alt text | `addImage` |
| Link | Run hyperlink (`https:` and `mailto:` only) | `hyperlink: { url }` |
| Notes | Notes page, then one `<a:p>` for each paragraph | `addNotes`, then XML patch |
| Theme | `clrScheme`, `majorFont`, `minorFont` | `pptx.theme`, then XML patch |
| Layouts | Seven layouts with Office names | `defineSlideMaster` |
| Document metadata | Core properties | `pptx.title`, `pptx.author` |
| Right-to-left `lang` | RTL text | `pptx.rtlMode = true` |

#### 5.13.5 Export interfaces

```ts
import type { DeckModel } from "./deck-model";

export interface CompiledTheme {
  name: string;
  css: string;
  ooxmlColorScheme: string;
  fonts: { heading: string[]; body: string[]; mono: string[] };
  vegaLite: { light: object; dark?: object };
  mermaid: { light: object; dark?: object };
}

export interface ExportInput {
  docModel: unknown;              // WS1 typed tree after view resolution
  deckModel: DeckModel;
  theme: CompiledTheme;
  assets: Map<string, Uint8Array>; // WS6 hashed assets, by hash
}

export interface HtmlOptions { colorScheme: "auto" | "light" }
export interface DeckPdfOptions { variant: "slides" | "notes"; paper: "a4" | "letter" }
export interface DocPdfOptions { paper: "a4" | "letter"; toc: "auto" | "on" | "off"; standard?: "ua-1" }
export interface PptxOptions { notes: boolean }

export interface Exporters {
  html(input: ExportInput, options: HtmlOptions): Promise<Uint8Array>;
  deckPdf(input: ExportInput, options: DeckPdfOptions): Promise<Uint8Array>;
  docPdf(input: ExportInput, options: DocPdfOptions): Promise<Uint8Array>;
  pptx(input: ExportInput, options: PptxOptions): Promise<Uint8Array>;
}
```

`toc: "auto"` adds a contents list when the document has 8 or more headings at levels 1 to 3.

### 5.14 Complete example

The example uses the baseline block grammar. The `chart` fields are placeholders for the WS2 schema.

````markdown
---
title: Q3 revenue review
subtitle: Results and a recommendation for a pilot
author: Finance analytics team
date: 2026-10-14
lang: en-AU
theme: com.example.brand
deck:
  slide-level: 2
---

This review covers the third quarter of 2026. It compares revenue with the plan and recommends one action.

# Results

## Revenue grew 12% in Q3

Revenue reached 12.3 million dollars. Europe gave most of the growth, and Asia stayed flat.

```chart
type: bar
title: Revenue by quarter (million AUD)
description: Revenue rose from 10.0 in Q1 to 12.3 in Q3.
x: quarter
y: revenue
data:
  - { quarter: Q1, revenue: 10.0 }
  - { quarter: Q2, revenue: 11.0 }
  - { quarter: Q3, revenue: 12.3 }
```

## Three drivers explain the growth

- New enterprise contracts in Europe
- A higher renewal rate (94%)
- Two price changes in July

The renewal rate is the highest since 2023.

## Europe and Asia moved in opposite directions

### Europe

- Revenue up 21%
- Eight new contracts

### Asia

- Revenue flat
- Two contracts moved to Q4

# Recommendation

## We recommend a pilot in March

> [!slide]
> Three teams, eight weeks, one budget line.

The pilot tests the new prices with three teams before a full launch.

## The pilot limits risk

A pilot costs less than a full launch. If the pilot fails, we stop after eight weeks and keep the current prices.

## How the pilot works

```mermaid
flowchart LR
  accTitle: Pilot flow
  accDescr: Three teams try the new prices for eight weeks, then the board decides.
  A["Select 3 teams"] --> B["Run 8 weeks"]
  B --> C["Measure renewals"]
  C --> D{"Board decision"}
```

> [!notes-only]
> Ask the audience which teams they suggest.

---

| Week | Step | Owner |
|---|---|---|
| 1 | Select teams | Sales |
| 2–7 | Run the pilot | Team leads |
| 8 | Report to the board | Finance |

## Questions

> [!slide-only]
> [!layout section]

# Appendix: method

> [!doc-only]

We took revenue from the ledger on 3 October 2026. We converted all currencies to AUD at the average Q3 rate.
````

Doc view outline (contents list at levels 1 to 3):

| Order | Doc view element | Note |
|---|---|---|
| 0 | Title block: "Q3 revenue review", subtitle, author, date | From front matter |
| 0 | Intro paragraph | — |
| 1 | Results | Level 1 |
| 1.1 | Revenue grew 12% in Q3 | Paragraph, chart, closed data table |
| 1.2 | Three drivers explain the growth | List, paragraph |
| 1.3 | Europe and Asia moved in opposite directions | — |
| 1.3.1 | Europe | List |
| 1.3.2 | Asia | List |
| 2 | Recommendation | Level 1 |
| 2.1 | We recommend a pilot in March | Key line with an accent rule, paragraph |
| 2.2 | The pilot limits risk | Paragraph |
| 2.3 | How the pilot works | Diagram, closed "Speaker note" disclosure, rule, table |
| — | Closed disclosure "Slide-only section: Questions" | Not in the contents list |
| 3 | Appendix: method | Doc only |

Deck view slide list:

| Slide | Title | Layout | Slide body | Notes | Rule that applies |
|---|---|---|---|---|---|
| 1 | Q3 revenue review | `title` | Subtitle, author, date | Intro paragraph | §5.2 rules 2–3 |
| 2 | Results | `section` | — | — | §5.2 rule 5 |
| 3 | Revenue grew 12% in Q3 | `content` | Chart | Paragraph | §5.3, §5.5 row 5 |
| 4 | Three drivers explain the growth | `content` | List (3 items) | Paragraph | §5.5 row 5 |
| 5 | Europe and Asia moved in opposite directions | `comparison` | Two headed cells | — | §5.5 row 6 |
| 6 | Recommendation | `section` | — | — | §5.2 rule 5 |
| 7 | We recommend a pilot in March | `section` | Key line (8 words) | Paragraph | `[!slide]`, §5.5 row 4 |
| 8 | The pilot limits risk | `section` | — | Paragraph | Statement slide, §5.5 row 3 |
| 9 | How the pilot works | `content` | Diagram | "Ask the audience…" | `[!notes-only]` |
| 10 | How the pilot works (2/2) | `content` | Table (3 rows) | — | Thematic break, §5.2 rule 6 |
| 11 | Questions | `section` | — | — | `[!slide-only]`, `[!layout section]` |
| — | Appendix: method | — | Omitted | — | `[!doc-only]`, section scope |

## 6. Interfaces and assumptions

| Workstream | What WS3 assumes or needs |
|---|---|
| WS1 | The base syntax is CommonMark 0.31.2 plus GFM, so marker blocks need no grammar change. The typed tree exposes the first paragraph text of each block quote after escape processing, with source positions. WS1 keeps one registry for `[!…]` names: GitHub alert types and the five WS3 markers. The front matter schema adds `theme` and `deck.slide-level` (§5.10). The canonical writer emits ATX headings only, blank lines around each block, `---` with blank lines, and marker tokens on their own lines. |
| WS2 | Each component renders into a region of a given width and height in px, with a minimum text size of 24 px in the deck. Each component gives static SVG with no `foreignObject`, alt text (title and description) and a layout kind (`visual`). Charts give a data table and, for the seven native types, a PPTX series description. Components take colours only from the compiled theme. The example `chart` fields are placeholders. Diagrams use `mermaid` blocks with `accTitle` and `accDescr`. |
| WS4 | No author CSS, as VIE-12 states. WS4 owns the SVG allow-list, link and image rules, and the Mermaid sandbox, which exports reuse. `slide-only` and `notes-only` content is not hidden content: the doc view shows it in a disclosure. Export engines run with scripts off (Chromium page) and the network off, and Typst runs with no package imports. |
| WS5 | WS5 assigns codes to the rules in §5.9 and puts them in SARIF. The search profile indexes all placements and labels each chunk with `doc`, `slide` or `notes`. Slide links use the WS5 anchor of the slide heading. The Agent Skill shows the marker table and the example in §5.14. X1 shares the LatentMD-style harness with WS1. |
| WS6 | A theme travels as one `.resolver.json` asset in the WS6 asset layout, with a hash. Theme names follow the WS6 naming rule for extensions. The deck model (§5.8) is part of core conformance tests in TypeScript, Go and Python. The exporters are a separate conformance level, with TypeScript, Chromium and Typst as the reference toolchain. Viewers ship the built-in themes `tavola` and `tavola-contrast`. |

Disagreement with the research report, within WS3 scope: the report said to fill "the seven standard layouts of the customer's template". PptxGenJS cannot read a template, so v1 generates the layouts (VIE-15).

## 7. v1 and later

| Area | v1 | Later |
|---|---|---|
| Slides | Slide level 1–3, continuation parts, statement slides | 4:3 and portrait canvases |
| Content | Four view markers, section scope | Builds (step reveals), kickers |
| Layouts | Seven layouts, `[!layout]` override | Grid of four, image backgrounds |
| Overflow | Count budgets, shrink to 18 pt, splits | Budgets for CJK text from X3 data |
| Doc view | Responsive column, contents list, print CSS | Section-aware print headers in browser print |
| Themes | DTCG resolver file, 12 roles, fonts, chart and diagram tokens, dark mode | Logos, footer text, wide-gamut colours, `.potx` import |
| HTML export | Static doc view | Interactive viewer export after a security review |
| PDF export | Tagged deck and document PDF; PDF/UA-1 opt-in | PDF/UA-1 by default, PDF/A, dark mode |
| PPTX export | Native text, tables, charts; PNG diagrams; notes | Native diagram shapes, builds, customer masters |
| Other | — | Word export; Typst in WebAssembly for browser PDF |

## 8. Risks and validation experiments

| ID | Risk or question | Method | Success criterion | Effort |
|---|---|---|---|---|
| X1 | Agents mark placement wrongly with the chosen marker | LatentMD-style test: 5 or more models from 3 or more providers, 40 tasks, 3 samples each. Compare blockquote markers, HTML comments, fenced `slide` blocks and list-only prose. Score the resolved deck model against gold placements. Round-trip each output through Prettier 3 and remark. | Placement accuracy of 95% or more for blockquote markers; no candidate more than 5 points better; markers survive both formatters | 5 person-days plus model costs |
| X2 | Authors find the default rules surprising | 12 analysts convert 3 of their own documents; record each marker and override that they add, and a 1–5 rating | 80% of slides need no edit; mean rating 4 or more | 4 person-days |
| X3 | Count budgets do not match real text space | Render 200 agent-written decks in Chromium with 3 fonts; compare budget results with measured overflow at 18 pt | 2% or fewer in-budget slides overflow; 10% or fewer false warnings | 3 person-days |
| X4 | PPTX export breaks in some apps | Open 50 exports in PowerPoint 365 (Windows, macOS), Keynote, LibreOffice and Google Slides import | 100% open with no repair prompt; charts editable in PowerPoint; notes and theme colours correct | 4 person-days |
| X5 | Typst output fails PDF/UA-1, or charts look wrong | Export 30 documents with charts and diagrams; check with veraPDF; compare SVG output with Chromium output | 90% or more pass PDF/UA-1; 2% or fewer differing pixels per chart | 3 person-days |
| X6 | Real brand palettes fail contrast or map badly | Convert 20 corporate `.potx` themes into Tavola themes; run the compiler and contrast gate | 80% or more pass, or pass after one accent change; colours match in all outputs | 2 person-days |

Other risks:

- PptxGenJS had its last release on 26 June 2025. If it stops, Tavola must keep a fork of about 10,000 lines.
- Typst 0.x releases change the language. The pinned version and template tests limit this risk.
- Chromium tagged PDF quality for slide layouts is untested (Note 03 §7). X5 adds 10 deck PDFs to the veraPDF run.

## 9. Open questions

1. Should v1 make PDF/UA-1 the default for document PDF? X5 decides.
2. Does the demand for customer `.potx` templates justify the import tool in v1? Only user data can settle this.
3. Should GitHub alerts be v1 callouts (WS1)? The answer changes the default placement of alerts in §5.3.
