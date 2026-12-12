# Views and deck

> **Summary**
> - **What:** how one Tavola file becomes a doc view and a deck view: slide boundaries, placement, view markers, layouts, canvas and overflow.
> - **Who:** renderer and validator implementers, authors, and agents that write decks.
> - **Decision:** a heading at the slide level starts a slide, and paragraphs go to the speaker notes. Block-quote markers mark exceptions. Count budgets in the core fix the slide list, so every implementation makes the same deck.

**Status:** current. **Read next:** [themes and PDF](themes-and-pdf.md), [deck model types](../spec/deck-model.md), [validator](validator.md).

The [glossary](../glossary.md) defines slide level, slide group, part, item, text item, visual, slide cell, slide region, notes, marker token and marker block. In this file, "cell" means a slide cell and "region" means a slide region.

## 1. From one tree to two views

```mermaid
flowchart LR
  accTitle: From one tree to two views
  accDescr: The core turns the tree into a deck model in five steps. The deck model, the doc model and the theme feed the renderer.
  T["Tavola tree"] --> SEG["1 Segment: headings and thematic breaks"]
  SEG --> PL["2 Place: default table and markers"]
  PL --> CE["3 Group items into cells"]
  CE --> LA["4 Choose a layout"]
  LA --> BU{"5 Within budget?"}
  BU -->|"no, can split"| SP["Split between items or rows"]
  SP --> CE
  BU -->|"yes"| DK["Deck model"]
  T --> DM["Doc model"]
  TH["Theme file"] --> TC["Theme compiler"]
  DM --> PC["Page contract"]
  DK --> PC
  TC --> PC
  PC --> RV["Renderer: doc view, deck view, presenter window"]
```

`@tavola/core` runs steps 1 to 5. They are normative, so every implementation makes the same slide list. Step 5 gives the [deck model](../spec/deck-model.md), which the conformance suite compares. The renderer then shrinks text within fixed limits (§6).

## 2. Slide boundaries

Let L be the slide level. The `slide-level` key under `deck` in the front matter sets it ([format](format.md#6-front-matter)). L MUST be 1, 2 or 3. The default is 2.

| # | Source | Deck result |
|---|---|---|
| 1 | Front matter `title` | The title slide, with the layout `title`. With no front matter, a level 1 heading that is the first block gives the title. |
| 2 | The first level 1 heading, if it repeats the title | Joins the title slide. |
| 3 | Blocks before the first heading of level L or less | Join the title group. Paragraphs go to its notes. Items make a continuation part with the document title, and `deck.untitled` warns. |
| 4 | Heading at level L | Starts a content slide. The heading text is the slide title. |
| 5 | Heading above the slide level (level less than L) | Starts a section slide, with the layout `section`, if no item follows it before the next heading. Otherwise it starts a content slide. |
| 6 | Heading at level L + 1 | Starts a cell, and becomes the cell header (§5). |
| 7 | Heading deeper than L + 1 | Becomes a bold text item. |
| 8 | Top-level thematic break: `---`, `***` or `___` | Ends the current part, and starts a continuation part of the same slide group. |
| 9 | A part over its budget | The core splits the part between items, list items or table rows (§6). |

Segmentation rules:

1. Only top-level headings start slide groups. Headings inside block quotes, lists or `doc-only` sections MUST NOT start slides.
2. A part with no items MUST NOT become a slide. Its notes join the previous part of the group. If it is the first part, its notes join the next part.
3. Parts from thematic breaks and parts from splits share one sequence of numbers. Part k of n, with k of 2 or more, has the title "TITLE (k/n)".
4. The deck keys on the thematic break node, in any of its three forms. The canonical writer writes `***`, because `***` cannot become a setext underline.
5. Row 2 comes before row 5. The blocks after a title-joined heading belong to the title group, as row 3 states.
6. The validator reports each setext heading with `syntax.setext-heading` ([format](format.md)).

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
| Thematic break | Rule | Part break: a continuation slide |
| Footnote definition | Footnote list | Notes of each part that cites it |
| Raw HTML block | Text, as [format](format.md) states | Omitted |
| Front matter | Title block, with `description` under the H1 | Title slide, with `description` |

Notes can hold any block except a heading. The presenter window shows notes with full format. v1 has no builds (step reveals).

## 4. View markers

A marker block is a block quote whose first paragraph starts with a marker token. The markers and the five GitHub alerts share one registry of ten names: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`, `slide`, `slide-only`, `notes-only`, `doc-only` and `layout`.

| Marker | Doc view | Deck slide | Deck notes | Section scope |
|---|---|---|---|---|
| None (a paragraph) | Shown | — | Shown | — |
| `> [!slide]` | Shown, with an accent rule | Shown | — | Yes |
| `> [!slide-only]` | Closed disclosure | Shown | — | Yes |
| `> [!notes-only]` | Closed disclosure | — | Shown | No |
| `> [!doc-only]` | Shown | — | — | Yes |
| `> [!layout NAME]` | Not shown | Sets the layout | — | Only form |

The doc view shows `slide-only` and `notes-only` content in a closed disclosure, so no content is invisible. Plain Markdown tools show a marker block as a block quote that starts with "[!slide]", so all text stays visible.

Marker grammar (ABNF, RFC 5234). The strings match without regard to letter case. `ALPHA` and `DIGIT` come from RFC 5234. `EOL` comes from [tavola-grammar §7](../spec/tavola-grammar.md#7-common-rules).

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
| 5 | Section scope: an empty marker block applies to its heading, and to the blocks up to the next heading of that level or higher. | — |
| 6 | An empty marker block MUST directly follow its heading, with only blank lines between. Elsewhere, and for `notes-only`, it has no effect. | `deck.marker-empty`, except for `layout` (rule 7) |
| 7 | A `layout` marker MUST have section scope. A slide has at most one `layout` marker block. | `deck.layout-position`; a second block gives `deck.layout-duplicate` |
| 8 | Marker blocks MUST NOT nest, and MUST NOT contain headings. | `deck.marker-nested`, `deck.marker-heading` |
| 9 | A `[!name]` token with any other name is not a marker, and the block stays a block quote. The five GitHub alert names follow [format](format.md). | `deck.marker-unknown` |
| 10 | A lazy continuation line can join a marker block. Writers SHOULD put the token line alone in the first paragraph: `> [!slide]`, then `>`, then the content. A blank line follows the block. | `deck.marker-lazy` |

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

1. If a part has headers (headings at level L + 1), each header opens a cell. Items before the first header form cells by rule 2.
2. With no header, each run of consecutive text items forms one text cell. Each visual forms one visual cell.
3. A cell that holds a visual has the kind `visual`. Any other cell has the kind `text`.

The core chooses the layout with this table. The first row that matches wins.

| # | Condition | Layout |
|---|---|---|
| 1 | Title slide | `title` |
| 2 | A layout override is present, and the layout holds the cells | The override |
| 3 | A heading above the slide level, and no cells | `section` |
| 4 | No cells | `statement` |
| 5 | One text cell with no list and no header, of 25 words or fewer | `statement` |
| 6 | One cell | `focus` |
| 7 | Two cells | `split` |
| 8 | Three cells | `columns` |
| 9 | Four cells | `grid` |
| 10 | Any other case | Split the part (§6) |

| Layout | Use | Cells it holds | Regions |
|---|---|---|---|
| `title` | Document title slide | None: the title slide only | title, subtitle, meta |
| `section` | Divider for a part of the document | None | title |
| `statement` | One claim, with an optional short line | None, or one text cell as in row 5 | title, line |
| `focus` | One cell fills the body | 1 | title, body |
| `split` | Text 1/3 and visual 2/3, or equal widths for two cells of one kind | 2 | title, left, right |
| `columns` | Three equal cells | 3 | title, col-1, col-2, col-3 |
| `grid` | Four cells in two rows | 4 | title, cell-1 to cell-4 |
| `full` | One visual on almost the whole canvas; override only | 1 visual | title band, body |

The order for screen readers follows the source order, not the region order.

**Layout override (U12).** The automatic layout is the default. `> [!layout NAME]` chooses one of the eight layouts above, and adds no grid block. The override MUST be the first block after the slide heading. The four `deck.layout-*` rules of §7 check the override. If the layout cannot hold the cells, the slide keeps its automatic layout.

## 6. Canvas and overflow

The deck canvas is 1280×720 CSS px (16:9). The page style sheet scales it uniformly to the screen with CSS `transform: scale()`, with letterbox bars. Count budgets in the core decide each split, so the slide list does not depend on font metrics.

Each layout has fixed slide regions on the canvas. The [deck model](../spec/deck-model.md#1-region-geometry) gives the position, size and budget class of each slide region.

The [deck budgets in pins](pins.md#14-deck-budgets) are normative. They give the count budget of each budget class, the slide limits and the text sizes. The renderer measures fit at display and shrinks text only within the shrink steps of that section.

Split rules (normative):

1. Split a part only between items, list items or table rows, never inside an item. The [deck model](../spec/deck-model.md#2-split-algorithm-normative) gives the exact split algorithm.
2. Keep items in source order. Each new part keeps the slide title, with the "(k/n)" suffix of §2.
3. Move each notes block to the part that holds the nearest item before it, or else to part 1.

| Overflow case | Rule |
|---|---|
| Paragraph, code block, image or rich block over its budget | Never split. It stays on its slide, and `deck.over-budget` reports it. |
| Table above the slide table limit in [pins](pins.md#14-deck-budgets) | Never split. The deck view shows the full table, with scroll and sort. `deck.table-truncated` reports it, and suggests `[!doc-only]` or a chart. |
| The same table in deck PDF | The first rows, up to the deck PDF limit in [pins](pins.md#14-deck-budgets), then the localised line "N more rows in the document" |
| A part splits | `deck.split` reports it. If one heading gives more than 3 parts, `deck.long-section` reports it too. |

## 7. Deck diagnostics

Two [validator](validator.md#1-stages) stages report these rules. Stage 2, Structure, always checks the marker and layout syntax. Stage 8, Deck fit, checks the fit, only when the validator stages table says so. [Rules](../spec/rules.md#registry) gives the level, the stage and the fix of each rule.

| Rule id | Trigger |
|---|---|
| `deck.untitled` | Items before the first slide heading |
| `deck.break-empty` | A thematic break starts a part with no slide items |
| `deck.statement-slide` | A slide shows only its title, and its notes hold text |
| `deck.split` | A part split into more parts |
| `deck.long-section` | One heading gives more than 3 parts |
| `deck.over-budget` | An item that cannot split is over the budget of its slide region. A table above the slide table limit gives `deck.table-truncated` instead. |
| `deck.title-long` | A title above the slide title limit |
| `deck.title-duplicate` | Two slides with the same title |
| `deck.notes-long` | Notes above the speaker notes limit |
| `deck.table-truncated` | A table above the slide table limit, on a slide |
| `deck.diagram-size` | A diagram has more than 30 nodes or 40 messages ([components](components.md#5-the-mermaid-block)) |
| `deck.marker-unknown` | `[!name]` that is not a marker or an alert |
| `deck.marker-empty` | An empty marker block, other than `layout`, where it has no effect |
| `deck.marker-duplicate` | Two view markers, or two `layout` markers, in one marker block |
| `deck.marker-nested` | A marker block inside a marker block |
| `deck.marker-heading` | A heading inside a marker block |
| `deck.marker-lazy` | A lazy continuation line inside a marker block |
| `deck.layout-unknown` | `[!layout NAME]` with a name that is not one of the eight |
| `deck.layout-duplicate` | A second layout marker block on one slide. It replaces `deck.layout-position` for that block. |
| `deck.layout-position` | The one layout marker block of a slide does not stand directly after the slide heading |
| `deck.layout-mismatch` | An override that cannot hold the cells |

The [deck budgets in pins](pins.md#14-deck-budgets) give each limit that these triggers name.

## 8. Page contract, doc view and deck view

`@tavola/core` gives a doc model and a [deck model](../spec/deck-model.md). Each view has one page contract: the DOM structure and ARIA roles, one versioned style sheet, and the theme custom properties ([themes and PDF](themes-and-pdf.md)). All interaction is renderer code, and a file never carries a script ([browser](browser.md)). With JavaScript off, a `static` pre-render shows the doc view, with `<details>` for data and notes.

| Doc view rule | Value |
|---|---|
| Column | One column. Measure from `layout.doc-measure`, default `70ch`. Base size 18 px, or 16 px below 600 px of viewport width. |
| Widths | Below 600 px, 600 to 1199 px, and 1200 px or more |
| Contents list | Level 1 to 3 headings of the doc view, with no `slide-only` section. It marks the current section. |
| Contents place | A sticky side panel of 280 px at 1200 px or more; a disclosure at the top below that |
| Wide content | Charts, diagrams and tables use up to 960 px when the screen has space. A wide table scrolls in a container that takes keyboard focus. |
| Chart data | A closed disclosure with the data table |
| Print | Light mode, with no contents panel or controls. The page number prints at the bottom centre. |
| Print breaks and links | No break after a heading or inside a figure or table row. The address prints after each external link. |

| Deck view rule | Value |
|---|---|
| Slide semantics | Each slide has `role="group"`, `aria-roledescription="slide"` and the label "Slide k of n: TITLE". |
| Slide change | A polite ARIA live region announces the change, and focus moves to the slide title. |
| Presenter window | Current slide, next slide, notes with full format and a size control, elapsed time and slide number |
| Second window blocked | If a popup blocker stops the presenter window, the main window shows a split presenter layout. [Browser](browser.md#7-interaction-and-presentation) gives the keys, fullscreen and window control. |
| Narrow screens | Below 600 px of viewport width, slides show as a vertical list, with the notes under each slide. A control opens the doc view. |
| Motion | No slide transitions in v1. This also meets `prefers-reduced-motion`. |
| Position | [Browser](browser.md#7-interaction-and-presentation) gives the URL fragment of each slide, so a citation link opens the right slide. |
| Browser print | One slide on each 1280×720 px page. A notes option prints one slide and its notes on each A4 or Letter page. |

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

- **Level 2 headings make slides.** A Markdown file with `##` sections then gives a usable deck with no extra markup. An automatic slide level is fragile: one new heading can move every break.
- **Paragraphs go to the notes.** Placement then follows the block type alone. A one-word edit never moves a paragraph between the slide and the notes.
- **Block-quote markers.** They stay valid CommonMark, and plain tools show all their text. An HTML comment as a marker would change the deck, but the reader would not see it.
- **Count budgets, not measured fit.** Go and Python validators need no browser, and tests can fix the slide list.

## Read next

- [Themes and PDF](themes-and-pdf.md): theme tokens and the PDF export.
- [Deck model types](../spec/deck-model.md): regions, the split algorithm and the output types.
- [Validator](validator.md): how the `deck.*` rules reach authors and agents.
