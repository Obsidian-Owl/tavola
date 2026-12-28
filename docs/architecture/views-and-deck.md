# Views and deck

> **Summary**
> - **What:** how one Tavola file becomes a doc view and a deck view: slide boundaries, placement, view markers, layouts, canvas and overflow.
> - **Who:** renderer and validator implementers, authors, and agents that write decks.
> - **Decision:** a heading at the slide level starts a slide; paragraphs go to the speaker notes. Block-quote markers mark exceptions. Count budgets in `@tavola/core` give every implementation the same slide list.

**Status:** current. **Read next:** [themes and PDF](themes-and-pdf.md), [deck model types](../spec/deck-model.md), [validator](validator.md).

The [glossary](../glossary.md#22-views-and-themes) defines the deck terms: slide level, slide group, slide part, slide item, text item, visual and notes. It also defines slide cell, slide region, budget class, marker token and marker block. In this file, "cell" means a slide cell and "region" means a slide region.

## 1. From one tree to two views

```mermaid
flowchart LR
  accTitle: From one tree to two views
  accDescr: The core turns the tree into a deck model in five steps. The doc model, the deck model and the compiled theme form the page contract, which the renderer uses.
  T["Tavola tree"] --> SEG["1 Segment: headings and thematic breaks"]
  SEG --> PL["2 Place: default table and markers"]
  PL --> CE["3 Group slide items into cells"]
  CE --> LA["4 Choose a layout"]
  LA --> BU{"5 Within budget?"}
  BU -->|"no, can split"| SP["Split between slide items or rows"]
  SP --> CE
  BU -->|"yes"| DK["Deck model"]
  T --> DM["Doc model"]
  TH["Theme file"] --> TC["Theme compiler"]
  DM --> PC["Page contract"]
  DK --> PC
  TC --> PC
  PC --> RV["Renderer: doc view, deck view, presenter window"]
```

`@tavola/core` runs steps 1 to 5. They are normative, so every implementation makes the same slide list. Step 5 gives the [deck model](../spec/deck-model.md#3-types-typescript), which the conformance suite compares. The renderer then shrinks text within fixed limits (§6).

## 2. Slide boundaries

Let L be the slide level. The `slide-level` key under `deck` in the front matter sets it ([format](format.md#6-front-matter)). L MUST be 1, 2 or 3. The default is 2.

| # | File content | Deck result |
|---|---|---|
| 1 | Front matter `title` | The title slide, with the layout `title`. With no front matter `title`, a level 1 heading that is the first block gives the title. |
| 2 | The first level 1 heading, if it repeats the title | Joins the title slide. |
| 3 | Blocks before the first heading of heading level L or less | Join the title group. Paragraphs go to its notes. Slide items make a continuation slide part with the document title, and `deck.untitled` reports them. |
| 4 | Heading at level L | Starts a content slide. The heading text is the slide title. |
| 5 | Heading above the slide level (heading level less than L) | Starts a section slide, with the layout `section`, if no slide item follows it before the next heading. Otherwise it starts a content slide. |
| 6 | Heading at level L + 1 | Starts a slide cell, and becomes its cell heading (§5). |
| 7 | Heading at level L + 2 or more | Becomes a bold text item. |
| 8 | Top-level thematic break: `---`, `***` or `___` | Ends the current slide part, and starts a continuation slide part of the same slide group. |
| 9 | A slide part over its budget | The core splits the slide part between slide items, list items or table rows (§6). |

Segmentation rules:

1. Only top-level headings start slide groups. Headings inside block quotes, lists or `doc-only` sections MUST NOT start slides.
2. A continuation slide part, after a thematic break or a split, with no slide items MUST NOT become a slide. Its notes join the previous slide part of the group, and `deck.break-empty` reports a thematic break that starts it. Notes before the first slide item of a slide group go to its first slide part.
3. Slide parts from thematic breaks and from splits share one sequence of numbers. Slide part k of n, with k of 2 or more, has the title "TITLE (k/n)".
4. The deck uses the thematic break node, in any of its three forms. The canonical writer writes `***`, because `***` cannot become a setext underline.
5. Two slides with the same title give `deck.title-duplicate`.
6. Row 2 of the table above applies before row 5, so a level 1 heading that repeats the title starts no section slide. The blocks after it join the title group, and their slide items make a continuation slide part with the document title. A heading stands before them, so `deck.untitled` does not report them.
7. The validator reports each setext heading with `syntax.setext-heading` ([format](format.md#11-canonical-writer-rules)).

The [deck model](../spec/deck-model.md#5-slide-list-of-the-example-file) gives the slide list of the example file.

## 3. Default placement

Placement follows the block type alone, so an agent can predict it.

| Block | Doc view | Deck view |
|---|---|---|
| Heading | Heading | As §2 states |
| Paragraph | Paragraph | Notes |
| Paragraph with only one image | Figure | Visual |
| List: bullet, ordered or task | List | Text item |
| Block quote with no marker | Block quote | Text item |
| GitHub alert | Callout | Notes |
| Code block that is not a rich block | Code | Text item |
| GFM table | Table | Visual |
| Rich block | Visual | Visual |
| Thematic break | Rule | A new slide part: a continuation slide |
| Footnote definition | Footnote list | Notes of each slide part that cites it |
| Raw HTML block | Text, as [format](format.md#8-raw-html-and-comments) states | None |
| Front matter | Title block, with `description` under the H1 | Title slide, with `description` and the meta region of the [deck model](../spec/deck-model.md#1-region-geometry) |

Notes can hold any block except a heading. The presenter window shows notes with full format. v1 has no step reveals, which show slide items one at a time.

## 4. View markers

A marker block is a block quote whose first paragraph starts with a marker token. The markers and the five GitHub alerts share one registry of ten names: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, `slide`, `slide-only`, `notes-only`, `doc-only` and `layout`.

| Marker | In the doc view | On the deck slide | In the deck notes | Section scope |
|---|---|---|---|---|
| None (a paragraph) | Yes | No | Yes | — |
| `> [!slide]` | Yes, with an accent rule | Yes | No | Yes |
| `> [!slide-only]` | In a closed disclosure | Yes | No | Yes |
| `> [!notes-only]` | In a closed disclosure | No | Yes | No |
| `> [!doc-only]` | Yes | No | No | Yes |
| `> [!layout NAME]` | No | Sets the layout | No | Applies to its slide (rule 7) |

The doc view shows `slide-only` and `notes-only` content in a closed disclosure, so no content is invisible. Plain Markdown tools show a marker block as a block quote that starts with "[!slide]", so all text stays visible.

Marker grammar (ABNF, RFC 5234). The strings match without regard to letter case. `ALPHA`, `DIGIT`, `SP` and `HTAB` come from RFC 5234. `EOL` comes from [tavola-grammar §7](../spec/tavola-grammar.md#7-common-rules).

```abnf
marker-line   = marker-token *( ws marker-token )
marker-token  = "[!" view-name "]" / "[!layout" SP layout-name "]"
view-name     = "slide" / "slide-only" / "notes-only" / "doc-only"
layout-name   = 1*( ALPHA / DIGIT / "-" )
              ; any name parses; not one of the eight layouts of section 5 gives deck.layout-unknown (C54)
ws            = 1*( SP / HTAB / EOL )
```

| # | Rule | Diagnostic |
|---|---|---|
| 1 | A marker block MUST be a block quote whose first paragraph text starts with a `marker-line`, after the parser removes backslash escapes. So `\[!slide]` also works. | — |
| 2 | A marker block MUST hold at most one view marker and at most one `layout` marker. | `deck.marker-duplicate` |
| 3 | Text after the `marker-line` in the first paragraph is content. The other blocks of the block quote are content. | — |
| 4 | Block scope: a marker with content applies to all the content of its block quote. It wins over a section-scope marker for its own blocks. | — |
| 5 | Section scope: an empty marker block applies to its heading. It also applies to the blocks up to the next heading whose heading level is at most that level. | — |
| 6 | An empty marker block SHOULD directly follow its heading, with only blank lines between. Elsewhere, and for `notes-only`, it has no effect. | `deck.marker-empty`, except for `layout` (rule 7) |
| 7 | A `layout` marker SHOULD have section scope: an empty marker block directly after the slide heading. A slide MUST have at most one `layout` marker block. | `deck.layout-position`; a second block gives `deck.layout-duplicate` |
| 8 | Marker blocks MUST NOT nest, and MUST NOT contain headings. | `deck.marker-nested`, `deck.marker-heading` |
| 9 | A `[!name]` token with any other name is not a marker, and the block stays a block quote. The five GitHub alert names follow [format](format.md#2-base-syntax). | `deck.marker-unknown` |
| 10 | A lazy continuation line can join a marker block. Writers SHOULD put the marker token line alone in the first paragraph: `> [!slide]`, then `>`, then the content. A blank line follows the block. | `deck.marker-lazy` |

Example of section scope, block scope and the layout override:

````markdown
## Three drivers explain the growth

> [!layout columns]

### Price

- Up 4% in all regions

### Volume

- Up 6%, led by Asia

### Mix

- Premium share up 2 points

The three drivers give the 12% growth. This paragraph goes to the notes.

> [!notes-only]
>
> Mention the board vote on 3 March.
````

## 5. Cells and layouts

Cell rules:

1. If a slide part has cell headings (headings at heading level L + 1), each cell heading opens a cell. Slide items before the first cell heading form cells by rule 2.
2. With no cell heading, each run of consecutive text items forms one cell. Each visual forms its own cell.
3. A cell that holds a visual has the kind `visual`. Any other cell has the kind `text`.

The core chooses the layout with this table. The first row that matches wins.

| # | Condition | Layout |
|---|---|---|
| 1 | Title slide | `title` |
| 2 | A layout override is present, and the layout holds the cells | The override |
| 3 | A heading above the slide level, and no cells | `section` |
| 4 | No cells | `statement` |
| 5 | One cell of the kind `text`, with no list and no cell heading, within the statement word limit in [pins](pins.md#14-deck-budgets) | `statement` |
| 6 | One cell | `focus` |
| 7 | Two cells | `split` |
| 8 | Three cells | `columns` |
| 9 | Four cells | `grid` |
| 10 | Any other case | Split the slide part (§6) |

| Layout | Use | Cells it holds | Regions |
|---|---|---|---|
| `title` | Document title slide | None: the title slide only | title, subtitle, meta |
| `section` | Divider for a section of the document | None | title |
| `statement` | One claim, with an optional short line | None, or one cell as in row 5 | title, line |
| `focus` | One cell fills the body | 1 | title, body |
| `split` | Text 1/3 and visual 2/3, or equal widths for two cells of one kind | 2 | title, left, right |
| `columns` | Three equal cells | 3 | title, col-1, col-2, col-3 |
| `grid` | Four cells in two rows | 4 | title, cell-1 to cell-4 |
| `full` | One visual in a body of the full canvas width ([deck model](../spec/deck-model.md#1-region-geometry)); override only | 1 visual | title, body |

In a text-and-visual `split`, the text cell takes `left` and the visual takes `right`, whatever the source order. The order for screen readers follows the source order, not the region order. A slide that shows only its title, because all its prose went to the notes, gives `deck.statement-slide`.

**Layout override (U12).** The automatic layout is the default. `> [!layout NAME]` chooses one of the eight layouts above. Another name gives `deck.layout-unknown`. The override SHOULD be the first block after the slide heading (§4, rule 7). If the layout cannot hold the cells, the slide keeps its automatic layout, and `deck.layout-mismatch` reports it.

**Layout blocks (U68).** Each [layout block](../spec/layout-blocks.md) forms cells in one way:

- A `grid` forms its own slide part. Each card or grid cell becomes one slide cell, and rows 6 to 10 choose the layout by the slide cell count. The `grid` layout is only the layout for four cells. The `grid` block does not imply it.
- A `kpi` block is one visual cell.
- A titled callout is a text cell, as any alert is.
- A `details` section shows open, with its label as a bold first line.
- The deck leaves out a `toc`.

## 6. Canvas and overflow

The deck canvas has a fixed size in CSS px and a 16:9 ratio ([deck model](../spec/deck-model.md#1-region-geometry)). The page style sheet scales it uniformly to the screen with CSS `transform: scale()`, and leaves empty bands where the screen is not 16:9. Count budgets in the core decide each split, so the slide list does not depend on font metrics.

Each layout has fixed slide regions on the canvas. The [deck model](../spec/deck-model.md#1-region-geometry) gives the position, size and budget class of each slide region.

The [deck budgets in pins](pins.md#14-deck-budgets) are normative. They give the count budget of each budget class, the slide limits and the text sizes. The renderer measures fit at display and shrinks text only within the shrink steps of that section.

Split rules (normative):

1. Split a slide part only between slide items, list items or table rows, never inside a slide item. The [deck model](../spec/deck-model.md#2-split-algorithm-normative) gives the exact split algorithm.
2. Keep slide items in source order. Each new slide part keeps the slide title, with the "(k/n)" suffix of §2.
3. Move each notes block to the slide part of the nearest slide item before it. With no such slide item, move it to slide part 1.

| Overflow case | Rule |
|---|---|
| Paragraph, code block, image or rich block over its budget | The core never splits it. It stays on its slide, and `deck.over-budget` reports it. |
| Table above the slide table limit in [pins](pins.md#14-deck-budgets) | The core never splits it. The deck view shows the full table, with scroll and sort. `deck.table-truncated` reports it, and suggests `[!doc-only]` or a chart. |
| The same table in deck PDF | The first rows, up to the deck PDF limit in [pins](pins.md#14-deck-budgets), then the localised line "N more rows in the document" |
| A slide part splits | `deck.split` reports it. `deck.long-section` also reports one heading that gives more slide parts than the limit in [pins](pins.md#14-deck-budgets). |
| Slide title or speaker notes over the limit in [pins](pins.md#14-deck-budgets) | `deck.title-long` or `deck.notes-long` reports it. |

## 7. Deck diagnostics

Two [validator](validator.md#1-stages) stages report the [`deck` rules](../spec/rules.md#deck-rules). The registry gives the trigger, severity and fix of each rule.

- Stage 2, Structure, always checks the marker and layout syntax: `deck.marker-unknown`, `deck.marker-empty`, `deck.marker-duplicate`, `deck.marker-nested`, `deck.marker-heading`, `deck.marker-lazy`, `deck.layout-unknown`, `deck.layout-duplicate` and `deck.layout-position`.
- Stage 8, Deck fit, runs only as [validator §1](validator.md#1-stages) gives. It checks `deck.layout-mismatch`, `deck.untitled`, `deck.break-empty`, `deck.title-long`, `deck.title-duplicate`, `deck.over-budget`, `deck.split`, `deck.long-section`, `deck.table-truncated`, `deck.notes-long`, `deck.diagram-size` and `deck.statement-slide`.

## 8. Page contract, doc view and deck view

`@tavola/core` gives a doc model and a [deck model](../spec/deck-model.md#3-types-typescript). Each view has one page contract: the DOM structure and ARIA roles, one versioned style sheet, and the [CSS custom properties](themes-and-pdf.md#4-theme-compiler) of the theme. All interaction is renderer code, and a file never carries a script ([browser §3](browser.md#3-rules-that-the-renderer-applies)). With JavaScript off, a `static` pre-render shows the doc view, with `<details>` for data and notes.

| Doc view rule | Value |
|---|---|
| Column | One column. Measure from `layout.doc-measure`. Base size from `size.doc-base` ([themes and PDF](themes-and-pdf.md#2-theme-file)), or the narrow base size in [pins §15](pins.md#15-view-and-theme-sizes) on a narrow screen. |
| Widths | Narrow, medium and wide, at the doc view widths in [pins §15](pins.md#15-view-and-theme-sizes) |
| Contents list | Level 1 to 3 headings of the doc view, with no `slide-only` section. It marks the current section. |
| Contents place | A sticky side panel on a wide screen; a disclosure at the top on other screens. [Pins §15](pins.md#15-view-and-theme-sizes) gives the panel width. |
| Wide content | Charts, diagrams and tables use up to the wide content width in [pins §15](pins.md#15-view-and-theme-sizes) when the screen has space. A wide table scrolls in a scroll container that takes keyboard focus. |
| Chart data | A closed disclosure with the data table |
| Print | The light colour scheme, with no contents panel or controls. The page number prints at the bottom centre. |
| Print breaks and links | No break after a heading or inside a figure or table row. The address prints after each external link. |

| Deck view rule | Value |
|---|---|
| Slide semantics | Each slide has `role="group"`, `aria-roledescription="slide"` and the label "Slide k of n: TITLE". |
| Slide change | A polite ARIA live region announces the change, and focus moves to the slide title. |
| Presenter window | Current slide, next slide, notes with full format and a size control, elapsed time and slide number |
| Second window blocked | [Browser](browser.md#7-interaction-and-presentation) gives the one-window fallback, the keys, fullscreen and window control. |
| Narrow screens | On a narrow screen ([pins §15](pins.md#15-view-and-theme-sizes)), slides show as a vertical list, with the notes under each slide. A control opens the doc view. |
| Motion | No slide transitions in v1. The absence of transitions also meets `prefers-reduced-motion`. |
| Position | [Browser](browser.md#7-interaction-and-presentation) gives the URL fragment of each slide, so a citation link opens the right slide. |
| Browser print | One slide on each page of the canvas size. A notes option prints one slide and its notes on each A4 or Letter page. |

## Decisions

| Id | Title |
|---|---|
| [VIE-01](decision-register.md#03-views-theming-and-export-vie) | Slides start at the slide level |
| [VIE-02](decision-register.md#03-views-theming-and-export-vie) | A thematic break starts a continuation slide |
| [VIE-03](decision-register.md#03-views-theming-and-export-vie) | Structure on slides, paragraphs in notes |
| [VIE-04](decision-register.md#03-views-theming-and-export-vie) | Four view markers, one registry with alerts |
| [VIE-05](decision-register.md#03-views-theming-and-export-vie) | Eight layouts from the cells, with override |
| [VIE-06](decision-register.md#03-views-theming-and-export-vie) | Fixed canvas, count budgets, fixed splits |
| [VIE-07](decision-register.md#03-views-theming-and-export-vie) | One page contract for each view |
| [VIE-08](decision-register.md#03-views-theming-and-export-vie) | Responsive doc view with a contents list |
| [VIE-09](decision-register.md#03-views-theming-and-export-vie) | The deck presents in the browser |
| [BRW-06](decision-register.md#08-browser-rendering-architecture-brw) | Fullscreen deck and presenter window |
| [U12](decision-register.md#owner-decisions-u) | Layout override in v1, no grid block |

## Why this design

- **Level 2 headings make slides.** A Markdown file with `##` sections then gives a usable deck with no extra markup. An automatic slide level changes with the headings: one new heading can move every break.
- **Paragraphs go to the notes.** Placement then follows the block type alone. A one-word edit never moves a paragraph between the slide and the notes.
- **Block-quote markers.** They stay valid CommonMark, and plain tools show all their text. An HTML comment as a marker would change the deck, but the reader would not see it.
- **Count budgets, not measured fit.** Go and Python validators need no browser, and tests can compare an exact slide list.

## Read next

- [Themes and PDF](themes-and-pdf.md): design tokens and the PDF export.
- [Deck model types](../spec/deck-model.md): regions, the split algorithm and the output types.
- [Validator](validator.md): how the `deck.*` rules reach authors and agents.
