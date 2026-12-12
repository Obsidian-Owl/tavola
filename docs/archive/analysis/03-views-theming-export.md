# Make doc and deck views from headings and blockquote markers, theme them with one token file, and print to tagged PDF

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


Workstream WS3: views, theming and export. ID prefix: `VIE`.

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| VIE-01 | Start a slide at each heading at the slide level (default 2); higher headings make section slides | High | Hard |
| VIE-02 | Make a thematic break start a continuation slide that keeps the title; flag setext headings | High | Hard |
| VIE-03 | Put headings, lists, quotes, code, tables, rich blocks and images on slides; send paragraphs to speaker notes | Medium | Hard |
| VIE-04 | Mark view exceptions with blockquote markers in GitHub alert form: `[!slide]`, `[!slide-only]`, `[!notes-only]`, `[!doc-only]` | Medium | Hard |
| VIE-05 | Choose one of eight Tavola layouts from the slide cells; override with `[!layout NAME]` | Medium | Easy |
| VIE-06 | Use a 1280×720 px canvas, count budgets, a 24 px text minimum, and splits only at item, row or cell boundaries | Medium | Easy |
| VIE-07 | Specify both views as a view model and a fixed page contract that native browser rendering and a converter can each meet | High | Hard |
| VIE-08 | Show the doc view as one responsive column with a contents list and browser print rules | High | Easy |
| VIE-09 | Present the deck in the browser: keyboard control, fullscreen, presenter window with rich notes, print | High | Easy |
| VIE-10 | Store a theme as one DTCG 2025.10 resolver file with colour roles that the views need | High | Hard |
| VIE-11 | Compile tokens through one fixed table to CSS custom properties, Vega-Lite and Mermaid | High | Easy |
| VIE-12 | Express dark mode as a `mode` modifier, and emit CSS `light-dark()` pairs | High | Easy |
| VIE-13 | Name the theme in front matter; resolve it from embedded, installed or built-in themes, never by fetch | High | Hard |
| VIE-14 | Allow no author CSS; generate all styles from typed tokens; reject themes that fail contrast | High | Hard |
| VIE-15 | Export only PDF: print the browser views in headless Chromium, tagged, for the deck and the doc | Medium | Easy |

Changes to the baseline:

- Confirm "slides from headings, prose as speaker notes", and refine it into exact rules (VIE-01 to VIE-03).
- Refine "two view names" into two views (`doc`, `deck`), two deck regions (slide, notes) and four markers (VIE-04).
- Overturn "themes mapped to the 12 Office colour slots", by user decision. The theme roles come from the needs of the doc and deck views (VIE-10).
- Overturn "exports: static HTML, tagged PDF and native editable PowerPoint", by user decision. The browser is the display surface, PDF is the only export, and Tavola has no PowerPoint export (VIE-07, VIE-15).
- Refine the document PDF pipeline: print the doc view through headless Chromium, not Typst, so that screen and paper share one page contract (VIE-15).

The format must take no shape from an office suite. No decision in this analysis derives from PowerPoint, Word or Google Slides.

## 2. Requirements covered

| Requirement (source: requirements and user decisions) | How WS3 covers it | Decision IDs |
|---|---|---|
| Feature: Doc and deck from one file | Slides from headings, default placement, markers, layouts | VIE-01 to VIE-06 |
| User decision: render in browsers easily and securely | One view model and page contract for both views, no author CSS, no fetch | VIE-07, VIE-13, VIE-14 |
| Feature: Consistent look | One token theme compiled for every renderer | VIE-10 to VIE-13 |
| Feature: Check before sharing | Budget, split, marker and contrast diagnostics | VIE-02, VIE-04, VIE-06, VIE-14 |
| Feature: Markdown at heart | Markers and breaks stay valid CommonMark | VIE-02, VIE-04 |
| Feature: Predictable for agents | Fixed slide level, placement by block type, count budgets | VIE-01, VIE-03, VIE-06 |
| Feature: Charts and data tables; Diagrams | Region sizes, theme bridge to Vega-Lite and Mermaid | VIE-05, VIE-11 |
| Feature: Safe to open from anyone | No author CSS, no hidden view-only content | VIE-04, VIE-14 |
| Feature: Self-contained by default | No theme fetch; PDF export with the network off | VIE-13, VIE-15 |
| User: Authors | A plain Markdown file gives a deck; one marker family | VIE-01 to VIE-05 |
| User: Writing agents | Deterministic rules with exact numbers in diagnostics | VIE-03, VIE-06 |
| User: Retrieval agents | All placements stay in the text, with view labels for the index | VIE-04 |
| User: Readers | Responsive doc view, presenter mode, tagged PDF | VIE-08, VIE-09, VIE-15 |
| User: Security and platform owners | No CSS, offline export engine | VIE-14, VIE-15 |
| User: Extension builders | Region size contract and theme inputs | VIE-05, VIE-11 |
| Principle 1: Safe by construction | Styles only from typed tokens | VIE-14 |
| Principle 2: Plain text first | All view syntax reads well in plain Markdown | VIE-02, VIE-04 |
| Principle 3: Agents are first-class | Structural rules, no font metrics in the slide list | VIE-01, VIE-03, VIE-06 |
| Principle 4: One source, many views | One parse gives the doc, the deck and the PDF | VIE-03, VIE-07, VIE-15 |
| Open question: exports at launch | Tagged PDF of the deck and of the doc | VIE-15 |

## 3. Architecture view

WS8 decides how the browser gets the page: native rendering in the browser or a converter. Both models use the same view resolver and page contract (VIE-07). The view resolver applies the placement rules and the markers to the WS1 typed tree, then builds a doc model and a deck model. The theme compiler turns one token file into CSS custom properties, a Vega-Lite config and Mermaid theme variables. The PDF export prints the same views in headless Chromium.

```mermaid
flowchart LR
  F["Tavola file (.tav.md)"] --> P["Parser and typed tree (WS1)"]
  P --> R["View resolver: placement and markers"]
  R --> DM["Doc model"]
  R --> KM["Deck model: slides, cells, layouts"]
  T["Theme file (.resolver.json)"] --> C["Theme compiler"]
  DM --> B["Page contract: DOM, style sheet, view script"]
  KM --> B
  C --> B
  B --> W{"WS8: native or converter"}
  W --> DV["Doc view"]
  W --> KV["Deck view and presenter view"]
  W --> HC["Headless Chromium print"]
  HC --> PDF["Tagged PDF: deck and doc"]
```

Steps 1 to 5 of the deck model are normative, so all conformant implementations make the same slide list. Step 6 happens at display and has fixed limits.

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

The theme compiler resolves the light context and, if present, the dark context.

```mermaid
flowchart LR
  T["Theme: DTCG 2025.10 resolver file"] --> V["Token check: types and contrast"]
  V --> L["Resolve light context"]
  V --> D["Resolve dark context"]
  L --> CSS["CSS custom properties with light-dark()"]
  D --> CSS
  L --> VL["Vega-Lite config, light"]
  D --> VLD["Vega-Lite config, dark"]
  L --> M["Mermaid themeVariables, light"]
  D --> MD["Mermaid themeVariables, dark"]
```

## 4. Decisions

### VIE-01: Start a slide at each heading at the slide level, which is 2 by default

**Context.** Pandoc, Quarto, Marp `headingDivider` and Deckset `slide-dividers` start slides at headings (Note 03 §1). Pandoc picks "the highest heading level in the hierarchy that is followed immediately by content" (Note 03 §1). Thus one new heading can move every slide break. Agents need one deterministic rule with examples (Note 03, Implications). Slides from headings also give each slide a title, and W3C WAI asks presenters to mark up headings (Note 03 §7).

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
- ✅ Each slide gets a real title, so screen readers and the slide list work.
- ❌ Documents that use `###` for main topics need `slide-level: 3`.
- ❌ A section with many `###` parts can split into continuation slides.

**Confidence:** High. **Reversibility:** Hard, because the rule fixes the deck sense of each file. **Evidence to change it:** experiment X2 shows that more than 20% of sample documents need another level.

### VIE-02: Make a thematic break start a continuation slide, and flag setext headings

**Context.** Most Markdown slide tools split slides at `---` (Note 03 §1). In CommonMark, `---` directly under a paragraph line makes a setext level 2 heading. A local test with commonmark.js 0.31.2 and markdown-it 14.3.3 turned "The pilot limits risk." into `<h2>` in this way. Thus an absent blank line makes a new slide with a paragraph as its title. Quarto makes untitled slides at `---` (Note 03 §1), but untitled slides give screen reader users nothing to navigate by (Note 03 §7).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A break starts a continuation slide with the same title and a "(k/n)" suffix | ✅ No new risk | ✅ CommonMark sense kept | ✅ One rule | ✅ Each slide keeps a title | ✅ Simple | ✅ Easy to test |
| B. A break starts an untitled slide, as in Quarto | ✅ No new risk | ✅ CommonMark sense kept | ✅ One rule | ❌ Untitled slides | ✅ Simple | ✅ Easy to test |
| C. A break has no deck sense | ✅ No new risk | ✅ CommonMark sense kept | ⚠️ Marp authors lose their breaks | ⚠️ No manual split | ✅ Simple | ✅ Easy to test |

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

**Context.** Notes-out tools such as Quarto, Marp and reveal.js put all content on the slide (Note 03 §1). iA Presenter keeps paragraphs as spoken text and puts only marked text on the slide (Note 03 §1). The baseline chose a hybrid: structure on slides, prose in speaker notes (Report: Headings define slides). A rule that also shows short paragraphs would move a paragraph between slide and notes after a one-word edit.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Hybrid: structure on the slide, all paragraphs in the notes | ✅ No new risk | ✅ No markup by default | ✅ Placement follows block type | ✅ The doc reads as prose; slides show exhibits | ✅ Simple | ✅ Stable rule |
| B. Hybrid, plus paragraphs of 15 words or fewer on the slide | ✅ No new risk | ✅ No markup by default | ❌ A small edit changes placement | ⚠️ Surprises authors | ✅ Simple | ⚠️ Arbitrary threshold |
| C. Notes-out: all content on the slide unless marked | ✅ No new risk | ⚠️ Notes need markup in the doc | ✅ One rule | ❌ Prose documents overflow each slide | ✅ Simple | ✅ Stable rule |

**Decision.** Choose option A.

- Apply the default placement table in Specification §5.3.
- A paragraph that holds only one image is an image item.
- Footnote text goes to the notes of the slide that cites it.
- Notes can hold any block except a heading. The presenter view shows them with full format.
- Use the markers of VIE-04 for each exception.
- Do not add builds (step reveals) in v1.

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
| B. HTML comment `<!-- slide -->` | ⚠️ Gives hidden comments a function | ✅ Invisible when rendered | ⚠️ Text after the comment on one line vanishes (local test) | ✅ Clean output | ⚠️ Needs raw HTML nodes | ⚠️ Conflicts with inert raw HTML |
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

### VIE-05: Choose one of eight Tavola layouts from the slide cells, and allow a `[!layout]` override

**Context.** iA Presenter chooses a layout from content cells, and it puts cells side by side on landscape slides (Note 03 §2). The requirements say that authors never write layout code. The deck view needs layouts for the content that Tavola files hold: one exhibit, text beside an exhibit, two to four parallel points, and statements. The user ruled that no layout set may come from office templates.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Eight Tavola layouts from cells, plus a `[!layout NAME]` override | ✅ No new risk | ✅ Rare, readable override | ✅ Deterministic table | ✅ Good default with an escape | ✅ One table, CSS grid | ✅ Tavola owns the names |
| B. Automatic choice only | ✅ No new risk | ✅ No markup | ✅ Deterministic table | ⚠️ No fix for an odd result | ✅ One table | ✅ Stable |
| C. An explicit layout on each slide, as in Slidev | ✅ No new risk | ⚠️ Noise in each section | ⚠️ More to write and get wrong | ⚠️ Layout work for authors | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Use eight layouts: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid` and `full` (Specification §5.5).
- Group the visible items of each slide part into cells. Consecutive text items form one cell, and each visual forms its own cell. A sub-heading starts a new cell and becomes its header.
- Choose the layout with the decision table in Specification §5.5. The first row that matches wins.
- In `split`, give a text cell one third and a visual cell two thirds of the width. Give two cells of one kind equal widths.
- Override with `> [!layout NAME]` directly after the heading. If the override cannot hold the cells, use the automatic layout and report a `warning`.

**Consequences.**

- ✅ The browser and the PDF show the same layout for each slide.
- ✅ The set covers grids of four and uneven splits.
- ❌ Eight layouts give less variety than the 18 layouts of iA Presenter.
- ❌ The names are new, so the Agent Skill must teach them.

**Confidence:** Medium. **Reversibility:** Easy for the rules; Hard for the eight names in files.

### VIE-06: Use a fixed canvas, count budgets, a text minimum and deterministic splits

**Context.** reveal.js scales a fixed stage uniformly in the browser, and Marp uses 1280×720 px for 16:9 (Note 03 §3). Marp scales content only in the horizontal direction, so content can pass the bottom of a slide (Note 03 §2). W3C WAI asks presenters to "limit the amount of text on each slide" (Note 03 §7). Two independent viewers must agree on what a file means (Report: Conclusion), so the slide list must not depend on font metrics.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Count budgets in the core, limited shrink in the renderer, splits at item, row and cell boundaries | ✅ No new risk | ✅ No markup | ✅ Diagnostics give exact numbers | ✅ Little clipped text | ✅ No fonts in the core | ✅ Tests can fix the slide list |
| B. Measured browser layout decides each split | ✅ No new risk | ✅ No markup | ⚠️ Results change with fonts and engines | ✅ Exact fit | ❌ Go and Python validators need a browser | ⚠️ Hard to test |
| C. Responsive slides that grow, as Gamma cards do | ✅ No new risk | ✅ No markup | ✅ Simple | ⚠️ A slide can pass the screen in a talk | ✅ Simple | ⚠️ PDF pages vary |

**Decision.** Choose option A.

- Fix the deck canvas at 1280×720 CSS px (16:9). The page style sheet scales it uniformly to the screen.
- Set the text minimum at 24 px, which is 1/30 of the canvas height. Set the default body size at 32 px and the title size at 48 px.
- Check each region against the count budgets in Specification §5.6.
- Split a slide part only between list items, table rows or cells, with the algorithm in Specification §5.7.
- Never split a paragraph, a code block or a visual. Report an over-budget item as a `warning`, and keep it on its slide.
- Let the view script shrink body text from 32 px to 24 px and titles from 48 px to 36 px.
- For a table with more than 24 body rows, show the first 8 rows and a localised line with the count of the other rows.

**Consequences.**

- ✅ All conformant implementations make the same slide list.
- ✅ An agent can fix overflow from the exact numbers in each diagnostic.
- ❌ Word counts only estimate the space that text needs. Experiment X3 will calibrate them.
- ❌ Very long tables do not fit a deck. The validator suggests `[!doc-only]` or a chart.

**Confidence:** Medium for the numbers; High for the method. **Reversibility:** Easy for the numbers, which the conformance suite versions; Hard for the method.

### VIE-07: Specify both views as a view model and a fixed page contract

**Context.** The user requires that "the format must render in browsers easily and securely", and ruled that HTML is not an export. WS8 decides whether the browser parses the `.tav.md` file itself (native) or shows HTML that a converter made. WS3 must not assume either model. Display safety comes from pages built from a typed tree, with no live HTML, author CSS or author scripts (baseline, WS4). Marp CLI and reveal.js show that one HTML page with a fixed viewer script can present a deck (Note 03 §5).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A normative view model plus a page contract (DOM shape, one style sheet, one view script) that either model can produce | ✅ One contract to audit | ✅ Source stays Markdown | ✅ One behaviour to learn | ✅ Same views in each model | ✅ Shared tests | ✅ Survives the WS8 decision |
| B. Assume native rendering in the browser | ✅ One code path | ✅ Source stays Markdown | ✅ One behaviour | ✅ Instant view switch | ✅ One code base | ❌ Prejudges WS8 |
| C. Assume a converter | ⚠️ Output and source can differ | ✅ Source stays Markdown | ✅ One behaviour | ⚠️ Stale copies | ✅ Simple viewer | ❌ Prejudges WS8 |

**Decision.** Choose option A.

- Define the doc model and the deck model (§5.8) as normative data. Both WS8 models MUST produce them with the same rules.
- Define one page contract for each view: the DOM structure and ARIA roles, one versioned style sheet, and the theme custom properties of §5.12.
- Put all interactive behaviour in one fixed view script that Tavola ships: deck control, presenter window, the current contents entry and the mode switch. Documents never carry scripts.
- Set the theme values only as typed custom properties. The native model sets them through the CSSOM. A converter writes them into a generated style sheet from the same token table. WS4 decides which form each CSP allows.
- Keep the view and the position in the URL fragment, for example `#deck=revenue-grew-12-in-q3`, with WS5 anchors.
- Without the view script, a page MUST still show the full doc view with all content. The deck view then shows as a vertical list of slides with notes.

View rules that depend on the WS8 outcome:

| View rule | Native model | Converter model |
|---|---|---|
| Switch between doc and deck | Both views from one parse, no reload | Both views in one page, or two linked pages |
| Redraw charts and diagrams after a mode change (VIE-12) | Draw again with the new config | Emit light and dark SVG, or light only |
| Presenter window and keyboard control (VIE-09) | View script | Same view script if the host allows it; else the slide list |
| Current entry in the contents list (VIE-08) | View script | Same view script if allowed; else a static list |
| Theme values (VIE-14) | CSSOM `setProperty` | Generated style sheet |
| Text shrink within limits (VIE-06) | Measured at display | Measured at display by the view script; else default sizes |
| Theme resolution (VIE-13) | At display | At conversion; a forced reader theme needs the view script |

**Consequences.**

- ✅ The views, the slide list and the PDF stay the same whatever WS8 decides.
- ✅ The conformance suite can test the view models in TypeScript, Go and Python.
- ❌ Each converter must also ship the view script for presenter mode.
- ❌ The rules in the table above stay open until WS8 decides.

**Confidence:** High. **Reversibility:** Hard, because hosts will depend on the page contract.

### VIE-08: Show the doc view as one responsive column with a contents list and print rules

**Context.** The research recommends a fixed deck canvas and the doc view for phones (Report: Headings define slides). reveal.js changes to a scroll view at phone widths (Note 03 §3). W3C WAI advises an adaptable format next to slides (Note 03 §7). Long documents need page numbers on paper (Report: Generate editable PowerPoint).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Responsive single column, contents list from headings, print CSS | ✅ No new risk | ✅ Plain Markdown structure | ✅ No markup | ✅ Reads on any screen | ✅ Standard CSS | ✅ Stable |
| B. Paged view on screen | ✅ No new risk | ✅ Plain structure | ✅ No markup | ⚠️ Small text on phones | ⚠️ Paged layout engine | ✅ Stable |
| C. The scaled deck canvas as the only view | ✅ No new risk | ✅ Plain structure | ✅ No markup | ❌ Unreadable on phones | ✅ Simple | ✅ Stable |

**Decision.** Choose option A.

- Use one column with a measure of `70ch` and a base size of 18 px, or 16 px below 600 px of viewport width.
- Use three widths: below 600 px, 600 to 1199 px, and 1200 px or more. At 1200 px or more, show the contents list as a sticky side panel of 280 px. At smaller widths, show it as a disclosure at the top.
- Make the contents list from level 1 to 3 headings in the doc view. Mark the current section as the reader scrolls. Do not list `slide-only` sections.
- Let charts, diagrams and tables use a wide column of up to 960 px when the screen has space. Put wide tables in a scroll container that takes keyboard focus.
- Give each chart a closed disclosure with its data table.
- Print rules:
  - Hide the contents panel and controls, and use light mode.
  - Keep headings with the next block. Do not break inside figures or table rows.
  - Print the address after each external link.
  - Put the page number in `@bottom-center` with `counter(page)`.

**Consequences.**

- ✅ Phones get a readable view of each file.
- ✅ Browser print gives a usable paper copy with no export step.
- ❌ Browser print cannot put the section title in the page header. No source confirms named strings in Chromium (Chrome developer blog, checked for this analysis).

**Confidence:** High. **Reversibility:** Easy.

### VIE-09: Present the deck in the browser with keyboard control, fullscreen and a presenter window

**Context.** reveal.js and Marp's bespoke HTML template give keyboard navigation, a presenter view and an overview in the browser (Note 03 §5). iA Presenter shows the script in a teleprompter in "big, bold type" (Note 03 §1). Speaker notes in Tavola are prose paragraphs, so the presenter view must show long, formatted text. A presenter often has a second screen, and a reader on a phone has none.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Deck view plus a presenter window in step through `BroadcastChannel`; one-screen fallback | ✅ Same origin only | ✅ Not relevant | ✅ Not relevant | ✅ Notes, next slide and timer | ✅ Standard web APIs | ✅ Stable APIs |
| B. Deck view only; notes in a side panel | ✅ No new risk | ✅ Not relevant | ✅ Not relevant | ⚠️ The audience sees the notes on a shared screen | ✅ Simple | ✅ Stable |
| C. A separate presenter app | ✅ No new risk | ✅ Not relevant | ✅ Not relevant | ✅ Rich features | ❌ Second app to build | ⚠️ |

**Decision.** Choose option A.

- Give the deck these keys:
  - Right, Space and Page Down: next slide. Left and Page Up: previous slide.
  - Home and End: first and last slide. A number and Enter: that slide.
  - `F`: fullscreen (Fullscreen API). `P`: presenter window. `O`: overview grid.
  - `Esc`: leave a mode. `?`: help.
- Give each slide `role="group"`, `aria-roledescription="slide"` and the label "Slide k of n: TITLE". Announce slide changes in a polite live region, and move focus to the slide title.
- The presenter window shows the current slide and the next slide. It also shows the notes with full format and a size control, the elapsed time and the slide number.
- Without a second window, show the presenter layout in the same window.
- Below 600 px of viewport width, show slides as a vertical list with notes under each slide, plus a control to open the doc view.
- Use no slide transitions in v1. This also meets `prefers-reduced-motion`.
- Print the deck from the browser with one slide on each 1280×720 px page. A notes option prints one slide and its notes on each A4 or Letter page.

**Consequences.**

- ✅ A file presents from any current browser with no install.
- ✅ Rich notes give the presenter the full prose script.
- ❌ Two windows must share one origin, so a host that serves files from many origins needs care (WS6).

**Confidence:** High. **Reversibility:** Easy.

### VIE-10: Store a theme as one DTCG 2025.10 resolver file with the colour roles that the views need

**Context.** The DTCG published its first stable specification, version 2025.10, on 28 October 2025, with Format, Color and Resolver modules (Note 03 §4). The Resolver lets sets and modifier contexts hold inline tokens, and it names files `.resolver.json` (DTCG Resolver 2025.10, checked for this analysis). A colour value has `colorSpace`, `components`, an optional `alpha` and an optional 6-digit `hex` fallback (DTCG Color 2025.10). Host-controlled themes use semantic roles such as accent, good and attention (Note 07 §6). The user ruled that no office colour model may limit the role set.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One DTCG 2025.10 resolver file with inline sets and roles from view needs | ✅ Data only | ✅ No effect on document text | ✅ Small typed set | ✅ One file to share | ✅ Subset only | ✅ Open, stable specification |
| B. Several DTCG token files plus a resolver file | ✅ Data only | ✅ No effect on document text | ⚠️ Files can get out of step | ⚠️ Harder to embed | ✅ Subset only | ✅ Open specification |
| C. A Tavola-only JSON format, like Adaptive Cards Host Config | ✅ Data only | ✅ No effect on document text | ✅ Small set | ✅ One file | ✅ Simple | ⚠️ No tools outside Tavola |

**Decision.** Choose option A.

- Store a theme as one file, `<name>.resolver.json`, in the DTCG 2025.10 Resolver format with inline sets.
- Require these colour roles in the `light` context: `text`, `text-muted`, `background`, `surface`, `border`, `accent`, `link` and `focus`. Each role serves one view need (Specification §5.11).
- Require 8 categorical chart colours, `chart.category-1` to `chart.category-8`, in the `light` context.
- Require `font.heading` and `font.body`.
- Make all other tokens optional, with defaults: `link-visited`, `highlight`, chart ramps, diagram tokens, `font.mono`, sizes and the `dark` context.
- Accept only the token types `color`, `dimension` (px only), `fontFamily`, `fontWeight` and `number`.
- Require `colorSpace: "srgb"`, no `alpha` or an `alpha` of 1, and a `hex` value that equals the rounded components.

**Consequences.**

- ✅ DTCG tools such as Tokens Studio and Terrazzo can edit a Tavola theme.
- ✅ The roles include browser needs: a focus colour and a highlight for cited passages.
- ❌ A theme cannot use wide-gamut colours in v1.
- ❌ Tavola needs its own resolver code, because Style Dictionary 5.8.0 does not fully support 2025.10 (Note 03 §4).

**Confidence:** High. **Reversibility:** Hard, because theme files will circulate.

### VIE-11: Compile tokens through one fixed table to CSS, Vega-Lite and Mermaid

**Context.** Vega-Lite reads `config.range.category` and `config.font`, and Mermaid lets users change only its `base` theme, through `themeVariables` with hex colours (Report: Compile one token file). The Mermaid 11.17.2 base theme sets `useGradient` to true and uses "trebuchet ms" (local source check), so library defaults would change the brand. Vega themes are "not stable yet" and can change in minor versions (Note 02, Theming hooks).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A theme compiler with one fixed table that sets every value | ✅ No new risk | ✅ No effect on text | ✅ Authors write no style | ✅ Same brand in each component | ✅ One table | ✅ Independent of library defaults |
| B. Library default themes plus a palette | ✅ No new risk | ✅ No effect on text | ✅ Authors write no style | ❌ Mermaid gradients and fonts differ | ✅ Less code | ⚠️ Defaults change between versions |
| C. Each component maps tokens in its own way | ✅ No new risk | ✅ No effect on text | ⚠️ Different rules per component | ⚠️ Brand drift | ⚠️ Logic in each component | ⚠️ Hard to test |

**Decision.** Choose option A.

- Use the table in Specification §5.12 for all components.
- Give Vega-Lite a full `config` object with the 8 categorical colours.
- Give Mermaid `theme: "base"`, `useGradient: false` and every colour variable in the table.
- Give extension components (WS2) the resolved tokens as data, never CSS.

**Consequences.**

- ✅ One palette drives text, charts and diagrams.
- ❌ Mermaid variables outside the table keep Mermaid's derived colours.
- ❌ Each Mermaid or Vega upgrade needs a theme test.

**Confidence:** High. **Reversibility:** Easy.

### VIE-12: Express dark mode as a `mode` modifier with `light-dark()` pairs

**Context.** The DTCG Resolver handles light and dark contexts through modifiers (Note 03 §4). CSS `light-dark()` has worked in all major browsers since May 2024 (Note 03 §4). Mermaid's `darkMode` changes its derived colours, and a Vega view needs a new parse to change its theme (Note 03 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. A `mode` modifier with `light` and an optional `dark` context | ✅ No new risk | ✅ No effect on text | ✅ No author work | ✅ Follows the reader's system | ✅ Standard CSS | ✅ DTCG standard |
| B. Two separate theme files | ✅ No new risk | ✅ No effect on text | ⚠️ Names can drift | ✅ Works | ✅ Simple | ⚠️ Two files to keep in step |
| C. Dark colours from a formula | ✅ No new risk | ✅ No effect on text | ✅ No author work | ⚠️ Brand colours can fail contrast | ✅ Simple | ⚠️ Formula becomes part of the format |

**Decision.** Choose option A.

- Give each theme one modifier, `mode`, with the contexts `light` (default) and `dark`.
- If a theme has no `dark` context, use light mode only, with `color-scheme: light`.
- Emit each colour role as a `light-dark()` pair. The page follows `prefers-color-scheme`, and the reader can choose light or dark.
- Draw charts and diagrams again after a mode change, with the Vega-Lite config and Mermaid variables. In the converter model, this rule depends on WS8 (VIE-07).
- Print and PDF use light mode in v1.
- Check contrast in each context.

**Consequences.**

- ✅ Dark mode needs no author work.
- ❌ A mode change redraws each chart and diagram.

**Confidence:** High. **Reversibility:** Easy.

### VIE-13: Name the theme in front matter, and never fetch it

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

- ✅ Brand documents stay self-contained.
- ✅ Hosts keep control of style.
- ❌ An embedded theme adds about 6 KB to a file.
- ❌ Two files can carry two versions of one theme name. The viewer shows the version in each file.

**Confidence:** High. **Reversibility:** Hard, because the key goes into files.

### VIE-14: Allow no author CSS, and generate all styles from typed tokens

**Context.** CSS alone can take data from a page through attribute selectors, background images and chained `@import` rules (Note 04 §1). Inline `style` attributes alone leaked data in Chromium (Note 04 §1). A2UI 1.0, Adaptive Cards and MCP Apps keep style with the host (Note 07 §3). A theme also must not let text match its background (Report: Compile one token file).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. No author CSS; typed token values; one fixed style sheet; contrast gate | ✅ No CSS path | ✅ No CSS in files | ✅ Less to write | ✅ Consistent look | ✅ One style sheet | ✅ Stable |
| B. Author CSS through an allow-list sanitiser | ⚠️ Exfiltration through allowed rules | ⚠️ CSS noise in files | ⚠️ Agents write CSS that the sanitiser cuts | ⚠️ Partial styles | ❌ A sanitiser in three languages | ⚠️ Moving target |
| C. Trusted CSS themes that only an organisation installs | ⚠️ Safe only with a careful installer | ✅ No CSS in files | ✅ Nothing to write | ✅ Full brand control | ⚠️ Charts and diagrams ignore CSS | ⚠️ Two style systems |

**Decision.** Choose option A.

- Accept no CSS in documents or themes: no `<style>` elements, no `style` attributes and no CSS files.
- Style all pages with one versioned style sheet from the page contract (VIE-07). Insert token values only after type checks, as CSS custom properties.
- Restrict font family names to letters, digits, spaces and hyphens, up to 64 characters. Restrict each dimension to the px range in Specification §5.11.
- Reject a theme that fails a contrast rule in any context (Specification §5.11).

**Consequences.**

- ✅ No CSS injection path exists.
- ✅ Text, charts and diagrams share one style source.
- ❌ Brands cannot use gradients, custom shapes or logos in v1.

**Confidence:** High. **Reversibility:** Hard, because each later relaxation weakens the safety claim.

### VIE-15: Export only PDF, printed from the browser views in headless Chromium

**Context.** The user ruled that exports are PDF only, made from the browser views. Puppeteer tags PDF by default, and Playwright does not (Note 03 §5). Chrome 131 added CSS page margin boxes with page counters (Chrome developer blog, checked for this analysis). Typst 0.14 tags PDF by default and checks PDF/UA-1 (Note 03 §5), but it needs a second layout of each document. Quarto's checks found that almost all PDF accessibility errors came from absent titles or absent alt text (Note 03 §5).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Headless Chromium prints the browser views, with tags | ✅ Scripts off in the print page, network off | ✅ Not relevant | ✅ One output to check | ⚠️ Page numbers; no section titles in headers | ✅ One page contract for screen and paper | ✅ Stable engine |
| B. Typst with a template that reads the tree as JSON | ✅ Content stays data | ✅ Not relevant | ✅ One output | ✅ Running heads, contents page numbers, PDF/UA-1 check | ⚠️ A second layout to keep in step | ⚠️ Typst is at 0.x |
| C. WeasyPrint | ✅ No script engine | ✅ Not relevant | ✅ One output | ⚠️ Experimental PDF/UA; own SVG engine | ⚠️ Python only; second layout | ✅ BSD licence |

**Decision.** Choose option A.

- Make the page of the deck view or the doc view with the page contract of VIE-07, in either WS8 model. Then print it in headless Chromium through Puppeteer with `tagged: true`, `outline: true`, `printBackground: true` and `preferCSSPageSize: true`.
- Before print, replace each chart and diagram with its static SVG as an `<img>` with alt text. Then turn off JavaScript and block each request except `data:` and `blob:` URLs.
- Deck PDF: one 1280×720 px page for each slide, or the notes option of VIE-09.
- Doc PDF: A4 or Letter pages with the print rules of VIE-08, and PDF bookmarks from the headings.
- Require the document title and alt text for every image, chart and diagram before export.
- Run the export in the desktop viewer and in the CLI. In the web viewer, offer browser print, which some browsers do not tag.
- Defer other export formats. Each new format needs its own review.

**Consequences.**

- ✅ Paper output matches the screen, from one code path.
- ✅ The PDF has tags and bookmarks.
- ❌ Doc PDF has no section title in page headers and no page numbers in the contents list in v1.
- ❌ Full PDF/UA-1 conformance needs a separate check with veraPDF (X4).

**Confidence:** Medium. **Reversibility:** Easy, because the engine sits behind the export interface.

## 5. Specification sketch

### 5.1 Terms

| Term | Definition |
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
8. Parts from thematic breaks and from splits (§5.7) share one sequence of numbers. Part k of n, with k ≥ 2, has the title "TITLE (k/n)".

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
layout-name   = "title" / "section" / "statement" / "focus"
              / "split" / "columns" / "grid" / "full"
ws            = 1*( SP / HTAB / line-ending )
```

ABNF strings match without regard to case.

1. A marker block MUST be a block quote whose first paragraph text, after backslash-escape processing, starts with a `marker-line`.
2. A marker block MUST hold at most one view marker and at most one `layout` marker.
3. Text after the `marker-line` in the first paragraph is content. Other blocks of the block quote are content.
4. A marker block with no content, directly after a heading, has section scope. It applies to the heading and to all blocks up to the next heading of the same or a higher level.
5. A marker block with no content in any other place is an error (`deck.marker-empty`).
6. A `layout` marker MUST have section scope.
7. `notes-only` MUST NOT have section scope.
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
| 3 | Heading above the slide level and no cells | `section` |
| 4 | No cells | `statement` |
| 5 | One text cell, no list, no header, 25 words or fewer | `statement` |
| 6 | One cell | `focus` |
| 7 | Two cells | `split` |
| 8 | Three cells | `columns` |
| 9 | Four cells | `grid` |
| 10 | Any other case | Split (§5.7) |

| Layout | Use | Regions |
|---|---|---|
| `title` | Document title slide | title, subtitle, meta |
| `section` | Divider for a part of the document | title |
| `statement` | One claim, with an optional short line | title, line |
| `focus` | One cell fills the body | title, body |
| `split` | Two cells; text 1/3 and visual 2/3, or equal widths | title, left, right |
| `columns` | Three equal cells | title, col-1, col-2, col-3 |
| `grid` | Four cells in two rows | title, cell-1 to cell-4 |
| `full` | One visual on almost the whole canvas; override only | title band, body |

The order for screen readers follows the source order, not the region order.

### 5.6 Canvas, regions and budgets

The canvas is 1280×720 CSS px. The page style sheet scales it uniformly with CSS `transform: scale()`.

| Layout | Region | x | y | w | h |
|---|---|---|---|---|---|
| `focus`, `split`, `columns`, `grid` | title | 48 | 40 | 1184 | 96 |
| `title` | title / subtitle / meta | 96 | 200 / 380 / 480 | 1088 | 160 / 80 / 64 |
| `section` | title | 96 | 260 | 1088 | 200 |
| `statement` | title / line | 96 | 220 / 400 | 1088 | 160 / 120 |
| `focus` | body | 48 | 160 | 1184 | 512 |
| `split`, text and visual | left / right | 48 / 464 | 160 | 384 / 768 | 512 |
| `split`, same kinds | left / right | 48 / 656 | 160 | 576 | 512 |
| `columns` | col-1 / col-2 / col-3 | 48 / 452 / 856 | 160 | 376 | 512 |
| `grid` | cell-1, cell-2 / cell-3, cell-4 | 48, 656 | 160 / 432 | 576 | 240 |
| `full` | title band / body | 48 / 0 | 24 / 96 | 1184 / 1280 | 64 / 624 |
| All except `title` | footer (slide number) | 1136 | 680 | 96 | 24 |

| Budget (normative) | Full (1184 px) | Half (576 px) | Narrow (376–384 px) | Grid cell (576×240 px) |
|---|---|---|---|---|
| Words in text items | 60 | 30 | 25 | 20 |
| List items, all levels | 8 | 5 | 4 | 3 |
| List depth | 2 | 2 | 1 | 1 |
| Table body rows | 8 | 6 | 4 | 3 |
| Table columns | 6 | 4 | 3 | 4 |
| Code lines / characters per line | 14 / 70 | 10 / 34 | 10 / 22 | 4 / 34 |
| Visuals | 1 | 1 | 1 | 1 |

Slide limits: 4 cells, a title of 12 words (`warning` above), and 20 title words (`error` above). Notes above 450 words give `info`.

| Text | Default | Shrink steps (at display) | Minimum |
|---|---|---|---|
| Title | 48 px | 48, 42, 36 | 36 px |
| Body | 32 px | 32, 28, 24 | 24 px |
| Tables, code, chart labels | 24 px | None | 24 px |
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
  | "title" | "section" | "statement" | "focus"
  | "split" | "columns" | "grid" | "full";

export type RegionName =
  | "title" | "subtitle" | "meta" | "line" | "body" | "left" | "right"
  | "col-1" | "col-2" | "col-3" | "cell-1" | "cell-2" | "cell-3" | "cell-4";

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
| `deck.layout-mismatch` | `warning` | An override that cannot hold the cells |
| `export.alt-absent` | `error` | PDF export with an image, chart or diagram that has no alt text |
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
4. Each colour MUST use `colorSpace: "srgb"`, MUST have `hex`, and MUST have no `alpha` or an `alpha` of 1. Each component times 255, rounded, MUST equal the related `hex` byte. **[Changed: any DTCG colour space, with a required `hex` fallback (PPT-A02).]**
5. Dimensions MUST use `px`. Ranges: `size.doc-base` 14–24, `size.deck-*` 16–72, `size.space-unit` 4–16.
6. Font names MUST match `^[A-Za-z0-9 -]{1,64}$`, except the generic names `serif`, `sans-serif` and `monospace`.
7. Tavola ignores other `$extensions` keys and reads only `org.tavola.theme`.

| Colour role | View need |
|---|---|
| `text` | Body text in both views |
| `text-muted` | Captions, metadata, axis labels, diagram edges |
| `background` | Page and slide background |
| `surface` | Code blocks, table headers, disclosures, diagram nodes |
| `border` | Table rules, figure frames, control edges |
| `accent` | Key-point rule of `[!slide]` blocks, section slides, current contents entry |
| `link` / `link-visited` | Links |
| `focus` | Keyboard focus ring |
| `highlight` | Background of a cited passage that a retrieval link opens |
| `chart.category-1` to `-8` | Categorical series in charts and pie slices in diagrams |

| Contrast pair, in each context | Minimum | Source |
|---|---|---|
| `text` on `background`, on `surface` and on `highlight` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `text-muted`, `link`, `link-visited` on `background` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `accent`, `focus`, `border` on `background` | 3:1 | WCAG 2.2 SC 1.4.11 (Note 02, Accessibility) |
| `chart.category-1` to `-8` on `background` and on `surface` | 3:1 | WCAG 2.2 SC 1.4.11 (Note 02, Accessibility) |
| `diagram.node-text` on `diagram.node-fill` | 4.5:1 | WCAG 2.2 SC 1.4.3 |

| Optional token | Default |
|---|---|
| `color.link-visited` | `{color.link}` |
| `color.highlight` | 25% `accent` mixed into `background` in sRGB |
| `font.mono` | `["Consolas", "Menlo", "monospace"]` |
| `size.doc-base`, `size.deck-title`, `size.deck-body`, `size.deck-min`, `size.space-unit` | 18, 48, 32, 24, 8 px |
| `layout.doc-measure` (number, in `ch`) | 70 |
| `chart.sequential-low` / `-high` | `{color.surface}` / `{chart.category-1}` |
| `chart.diverging-low` / `-mid` / `-high` | `{chart.category-2}` / `{color.surface}` / `{chart.category-1}` |
| `diagram.node-fill`, `node-stroke`, `node-text` | `{color.surface}`, `{color.accent}`, `{color.text}` |
| `diagram.edge`, `group-fill`, `group-stroke` | `{color.text-muted}`, `{color.background}`, `{color.border}` |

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
          "diagram": {
            "$type": "color",
            "node-fill": { "$value": "{color.surface}" },
            "node-stroke": { "$value": "{color.accent}" },
            "node-text": { "$value": "{color.text}" },
            "edge": { "$value": "{color.text-muted}" },
            "group-fill": { "$value": "{color.background}" },
            "group-stroke": { "$value": "{color.border}" }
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
              "text-muted": { "$value": { "colorSpace": "srgb", "components": [0.2941, 0.3333, 0.3882], "hex": "#4b5563" } },
              "background": { "$value": { "colorSpace": "srgb", "components": [1, 1, 1], "hex": "#ffffff" } },
              "surface": { "$value": { "colorSpace": "srgb", "components": [0.9451, 0.9529, 0.9647], "hex": "#f1f3f6" } },
              "border": { "$value": { "colorSpace": "srgb", "components": [0.549, 0.5765, 0.6157], "hex": "#8c939d" } },
              "accent": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "link": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "link-visited": { "$value": { "colorSpace": "srgb", "components": [0.4196, 0.2471, 0.6275], "hex": "#6b3fa0" } },
              "focus": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "highlight": { "$value": { "colorSpace": "srgb", "components": [1, 0.9451, 0.7216], "hex": "#fff1b8" } }
            },
            "chart": {
              "$type": "color",
              "category-1": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.3725, 0.749], "hex": "#1f5fbf" } },
              "category-2": { "$value": { "colorSpace": "srgb", "components": [0.7608, 0.2549, 0.0471], "hex": "#c2410c" } },
              "category-3": { "$value": { "colorSpace": "srgb", "components": [0.1804, 0.4902, 0.3098], "hex": "#2e7d4f" } },
              "category-4": { "$value": { "colorSpace": "srgb", "components": [0.4941, 0.2471, 0.651], "hex": "#7e3fa6" } },
              "category-5": { "$value": { "colorSpace": "srgb", "components": [0.7059, 0.1373, 0.2275], "hex": "#b4233a" } },
              "category-6": { "$value": { "colorSpace": "srgb", "components": [0.3569, 0.4196, 0.498], "hex": "#5b6b7f" } },
              "category-7": { "$value": { "colorSpace": "srgb", "components": [0.0549, 0.4863, 0.5255], "hex": "#0e7c86" } },
              "category-8": { "$value": { "colorSpace": "srgb", "components": [0.5412, 0.3804, 0], "hex": "#8a6100" } }
            }
          }
        ],
        "dark": [
          {
            "color": {
              "$type": "color",
              "text": { "$value": { "colorSpace": "srgb", "components": [0.902, 0.9176, 0.9412], "hex": "#e6eaf0" } },
              "text-muted": { "$value": { "colorSpace": "srgb", "components": [0.6392, 0.6824, 0.7412], "hex": "#a3aebd" } },
              "background": { "$value": { "colorSpace": "srgb", "components": [0.0784, 0.0902, 0.1098], "hex": "#14171c" } },
              "surface": { "$value": { "colorSpace": "srgb", "components": [0.1216, 0.1412, 0.1725], "hex": "#1f242c" } },
              "border": { "$value": { "colorSpace": "srgb", "components": [0.4196, 0.451, 0.502], "hex": "#6b7380" } },
              "accent": { "$value": { "colorSpace": "srgb", "components": [0.4314, 0.6588, 0.9961], "hex": "#6ea8fe" } },
              "link": { "$value": { "colorSpace": "srgb", "components": [0.5412, 0.7059, 0.9725], "hex": "#8ab4f8" } },
              "link-visited": { "$value": { "colorSpace": "srgb", "components": [0.7647, 0.651, 0.949], "hex": "#c3a6f2" } },
              "focus": { "$value": { "colorSpace": "srgb", "components": [0.5412, 0.7059, 0.9725], "hex": "#8ab4f8" } },
              "highlight": { "$value": { "colorSpace": "srgb", "components": [0.2902, 0.2314, 0], "hex": "#4a3b00" } }
            },
            "chart": {
              "$type": "color",
              "category-1": { "$value": { "colorSpace": "srgb", "components": [0.4314, 0.6588, 0.9961], "hex": "#6ea8fe" } },
              "category-2": { "$value": { "colorSpace": "srgb", "components": [0.9412, 0.5412, 0.3647], "hex": "#f08a5d" } },
              "category-3": { "$value": { "colorSpace": "srgb", "components": [0.3608, 0.7882, 0.5412], "hex": "#5cc98a" } },
              "category-4": { "$value": { "colorSpace": "srgb", "components": [0.7569, 0.5451, 0.902], "hex": "#c18be6" } },
              "category-5": { "$value": { "colorSpace": "srgb", "components": [0.949, 0.4784, 0.5412], "hex": "#f27a8a" } },
              "category-6": { "$value": { "colorSpace": "srgb", "components": [0.6039, 0.6588, 0.7216], "hex": "#9aa8b8" } },
              "category-7": { "$value": { "colorSpace": "srgb", "components": [0.3098, 0.8196, 0.7725], "hex": "#4fd1c5" } },
              "category-8": { "$value": { "colorSpace": "srgb", "components": [0.8902, 0.702, 0.2549], "hex": "#e3b341" } }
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

| Token | CSS custom property | Vega-Lite `config` | Mermaid `themeVariables` |
|---|---|---|---|
| `color.text` | `--tav-color-text` | `title.color`, `axis.titleColor`, `legend.titleColor` | `textColor`, `titleColor` |
| `color.text-muted` | `--tav-color-text-muted` | `axis.labelColor`, `axis.domainColor`, `axis.tickColor`, `legend.labelColor` | via `diagram.edge` |
| `color.background` | `--tav-color-background` | `background` | `background`, `edgeLabelBackground` |
| `color.surface` | `--tav-color-surface` | — | via `diagram.node-fill` |
| `color.border` | `--tav-color-border` | `axis.gridColor` | via `diagram.group-stroke` |
| `color.accent` | `--tav-color-accent` | — | via `diagram.node-stroke` |
| `color.link` / `link-visited` | `--tav-color-link` / `-link-visited` | — | — |
| `color.focus` | `--tav-color-focus` | — | — |
| `color.highlight` | `--tav-color-highlight` | — | — |
| `chart.category-1` to `-8` | `--tav-chart-category-1` to `-8` | `range.category` | `pie1` to `pie8` |
| `chart.sequential-*` | — | `range.ramp`, `range.heatmap` | — |
| `chart.diverging-*` | — | `range.diverging` | — |
| `diagram.node-fill` | — | — | `primaryColor`, `mainBkg`, `actorBkg`, `noteBkgColor` |
| `diagram.node-stroke` | — | — | `primaryBorderColor`, `nodeBorder`, `actorBorder` |
| `diagram.node-text` | — | — | `primaryTextColor`, `nodeTextColor`, `actorTextColor`, `noteTextColor` |
| `diagram.edge` | — | — | `lineColor`, `defaultLinkColor`, `signalColor`, `actorLineColor`, `archEdgeColor` |
| `diagram.group-fill` / `group-stroke` | — | — | `clusterBkg` / `clusterBorder`, `archGroupBorderColor` |
| `font.heading` | `--tav-font-heading` | `title.font` | — |
| `font.body` | `--tav-font-body` | `font` | `fontFamily` |
| `font.mono` | `--tav-font-mono` | — | — |
| Mode | `color-scheme` | Separate config | `darkMode` |

Custom properties for the example theme. The native model sets them through the CSSOM; a converter writes them into a generated style sheet:

```css
:root {
  color-scheme: light dark;
  --tav-color-text: light-dark(#1b1f24, #e6eaf0);
  --tav-color-text-muted: light-dark(#4b5563, #a3aebd);
  --tav-color-background: light-dark(#ffffff, #14171c);
  --tav-color-surface: light-dark(#f1f3f6, #1f242c);
  --tav-color-border: light-dark(#8c939d, #6b7380);
  --tav-color-accent: light-dark(#1f5fbf, #6ea8fe);
  --tav-color-link: light-dark(#1f5fbf, #8ab4f8);
  --tav-color-link-visited: light-dark(#6b3fa0, #c3a6f2);
  --tav-color-focus: light-dark(#1f5fbf, #8ab4f8);
  --tav-color-highlight: light-dark(#fff1b8, #4a3b00);
  --tav-chart-category-1: light-dark(#1f5fbf, #6ea8fe);
  --tav-chart-category-2: light-dark(#c2410c, #f08a5d);
  --tav-chart-category-3: light-dark(#2e7d4f, #5cc98a);
  --tav-chart-category-4: light-dark(#7e3fa6, #c18be6);
  --tav-chart-category-5: light-dark(#b4233a, #f27a8a);
  --tav-chart-category-6: light-dark(#5b6b7f, #9aa8b8);
  --tav-chart-category-7: light-dark(#0e7c86, #4fd1c5);
  --tav-chart-category-8: light-dark(#8a6100, #e3b341);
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
```

Vega-Lite `config` (light context):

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
    "gridColor": "#8c939d"
  },
  "legend": { "labelColor": "#4b5563", "titleColor": "#1b1f24" },
  "range": {
    "category": ["#1f5fbf", "#c2410c", "#2e7d4f", "#7e3fa6", "#b4233a", "#5b6b7f", "#0e7c86", "#8a6100"],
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
    "clusterBorder": "#8c939d",
    "archGroupBorderColor": "#8c939d",
    "pie1": "#1f5fbf",
    "pie2": "#c2410c",
    "pie3": "#2e7d4f",
    "pie4": "#7e3fa6",
    "pie5": "#b4233a",
    "pie6": "#5b6b7f",
    "pie7": "#0e7c86",
    "pie8": "#8a6100"
  }
}
```

### 5.13 PDF export

Steps:

1. Make the page of the chosen view (VIE-07) and load it in headless Chromium.
2. Replace each chart and diagram with its static SVG (WS2) as `<img src="data:image/svg+xml;base64,…" alt="…">`.
3. Turn off JavaScript, and abort every request that is not `data:` or `blob:`.
4. Apply the print style sheet of the view. Deck: `@page { size: 1280px 720px; margin: 0 }`, one slide on each page. Doc: `@page { size: A4; margin: 20mm }` or Letter, with `counter(page)` in `@bottom-center`.
5. Call `page.pdf()` with the options below.

```ts
export interface PdfExportOptions {
  view: "deck" | "doc";
  deckVariant?: "slides" | "notes";   // deck only
  paper?: "a4" | "letter";            // doc, and the deck notes variant
}

export const puppeteerPdfOptions = {
  tagged: true,
  outline: true,
  printBackground: true,
  preferCSSPageSize: true,
} as const;

export interface PdfExporter {
  /** Returns the PDF bytes. Rejects with export.alt-absent if alt text is absent. */
  exportPdf(source: Uint8Array, theme: string, options: PdfExportOptions): Promise<Uint8Array>;
}
```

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
| 2 | Results | `section` | — | — | §5.5 row 3 |
| 3 | Revenue grew 12% in Q3 | `focus` | Chart | Paragraph | §5.3, §5.5 row 6 |
| 4 | Three drivers explain the growth | `focus` | List (3 items) | Paragraph | §5.5 row 6 |
| 5 | Europe and Asia moved in opposite directions | `split`, equal | Two headed text cells | — | §5.5 row 7 |
| 6 | Recommendation | `section` | — | — | §5.5 row 3 |
| 7 | We recommend a pilot in March | `statement` | Key line (8 words) | Paragraph | `[!slide]`, §5.5 row 5 |
| 8 | The pilot limits risk | `statement` | — | Paragraph | §5.5 row 4 |
| 9 | How the pilot works | `focus` | Diagram | "Ask the audience…" | `[!notes-only]` |
| 10 | How the pilot works (2/2) | `focus` | Table (3 rows) | — | Thematic break, §5.2 rule 6 |
| 11 | Questions | `section` | — | — | `[!slide-only]`, `[!layout section]` |
| — | Appendix: method | — | Omitted | — | `[!doc-only]`, section scope |

## 6. Interfaces and assumptions

| Workstream | What WS3 assumes or needs |
|---|---|
| WS1 | The base syntax is CommonMark 0.31.2 plus GFM, so marker blocks need no grammar change. The typed tree exposes the first paragraph text of each block quote after escape processing, with source positions. WS1 keeps one registry for `[!…]` names: GitHub alert types and the five WS3 markers. The front matter schema adds `theme` and `deck.slide-level` (§5.10). The canonical writer emits ATX headings only, blank lines around each block, `---` with blank lines, and marker tokens on their own lines. |
| WS2 | Each component renders into a region of a given width and height in px, with a text minimum of 24 px in the deck. Each component gives a static SVG with no `foreignObject` for print and for the converter model, alt text (title and description) and the layout kind `visual`. Charts give a data table for the doc view. Components take colours only from the compiled theme. The chart vocabulary owes nothing to any office suite. Diagrams use `mermaid` blocks with `accTitle` and `accDescr`. |
| WS4 | No author CSS, as VIE-14 states. WS4 owns the DOM rules, the CSP, the SVG allow-list, link and image rules and the Mermaid sandbox. Theme values arrive only as typed custom properties, through the CSSOM or a generated style sheet; WS4 picks the form that its CSP allows. Documents carry no scripts; only the fixed Tavola view script runs. `slide-only` and `notes-only` content is not hidden content: the doc view shows it in a disclosure. The PDF export runs with scripts off in the print page and the network off. |
| WS5 | WS5 assigns codes to the rules in §5.9 and puts them in SARIF. The search profile indexes all placements and labels each chunk with `doc`, `slide` or `notes`. Slide links use the WS5 anchor of the slide heading. A citation link opens the passage with the `highlight` colour. The Agent Skill shows the marker table and the example in §5.14. X1 shares the LatentMD-style harness with WS1. |
| WS6 and WS8 | A theme travels as one `.resolver.json` asset with a hash. Theme names follow the WS6 naming rule for extensions. The deck model (§5.8) is part of the core conformance tests in TypeScript, Go and Python. WS8 decides between native rendering and a converter; the view rules that depend on it are in VIE-07. WS6 owns distribution. The presenter window needs the same origin as the deck window. Viewers ship the built-in themes `tavola` and `tavola-contrast`. |

## 7. v1 and later

| Area | v1 | Later |
|---|---|---|
| Slides | Slide level 1–3, continuation parts, statement slides | Portrait and square canvases |
| Content | Four view markers, section scope, rich notes | Builds (step reveals), kickers |
| Layouts | Eight layouts, `[!layout]` override | Image backgrounds, more grid shapes |
| Overflow | Count budgets, 24 px minimum, splits | Budgets for CJK text from X3 data |
| Doc view | Responsive column, contents list, browser print | Section titles in printed page headers |
| Deck view | Keyboard control, fullscreen, presenter window, overview, print | Transitions with reduced-motion support, remote control |
| Themes | DTCG resolver file, view roles, 8 chart colours, dark mode | Logos, footer text, wide-gamut colours |
| PDF export | Tagged deck and doc PDF from headless Chromium | PDF/UA-1 conformance, PDF/A, dark mode |
| Other exports | None | Each new format after its own review |

## 8. Risks and validation experiments

| ID | Risk or question | Method | Success criterion | Effort |
|---|---|---|---|---|
| X1 | Agents mark placement wrongly with the chosen marker | LatentMD-style test: 5 or more models from 3 or more providers, 40 tasks, 3 samples each. Compare blockquote markers, HTML comments, fenced `slide` blocks and list-only prose. Score the resolved deck model against gold placements. Round-trip each output through Prettier 3 and remark. | Placement accuracy of 95% or more for blockquote markers; no candidate more than 5 points better; markers survive both formatters | 5 person-days plus model costs |
| X2 | Authors find the default rules surprising | 12 analysts convert 3 of their own documents; record each marker and override that they add, and a 1–5 rating | 80% of slides need no edit; mean rating 4 or more | 4 person-days |
| X3 | Count budgets do not match real text space | Render 200 agent-written decks in Chromium with 3 fonts; compare budget results with measured overflow at 24 px | 2% or fewer in-budget slides overflow; 10% or fewer false warnings | 3 person-days |
| X4 | Chromium tagged PDF is weak for slides and long documents | Export 20 decks and 20 documents; check them with veraPDF against PDF/UA-1; test them with NVDA and VoiceOver | 90% or more pass the veraPDF checks for structure, titles and alt text; screen readers read slides in source order | 3 person-days |
| X5 | Presenter mode fails in real talks | 10 presenters give a 10-minute talk with two screens and with one screen, in Chrome, Firefox and Safari | No lost slide sync; mean rating 4 or more of 5 | 3 person-days |
| X6 | Real brand palettes fail contrast | Make Tavola themes from 20 public brand guidelines; run the compiler and the contrast gate | 80% or more pass, or pass after one colour change | 2 person-days |

Other risks:

- Chromium print does not confirm named strings or `target-counter()`, so long reports lose section headers and contents page numbers on paper. If X4 or user tests show that this matters, review Typst again as a second engine.
- Mermaid and Vega upgrades can change derived colours. Pinned versions and theme snapshot tests limit this risk.

## 9. Open questions

1. Must the v1 doc PDF have page numbers in its contents list? If yes, the PDF engine decision of VIE-15 reopens.
2. Should GitHub alerts be v1 callouts (WS1)? The answer changes the default placement of alerts in §5.3.
3. Native rendering or a converter (WS8)? The answer settles the seven view rules in the VIE-07 table. It does not change the view models, the slide list or the PDF.
