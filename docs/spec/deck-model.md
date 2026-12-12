# Deck model

**Status:** current. **Purpose:** the region geometry, the split algorithm and the output types of the deck model. **Owner:** [views and deck](../architecture/views-and-deck.md).

The deck model is the normative output of steps 1 to 5 in [views and deck](../architecture/views-and-deck.md). `@tavola/core` makes it from the Tavola tree. The conformance suite compares it as JSON, so every implementation makes the same slide list. The topic file gives the rules; this file gives the region geometry, the split algorithm and the types.

## 1. Region geometry

All values are CSS px on the canvas in the "Canvas" row of [pins §14](../architecture/pins.md#14-deck-budgets).

| Layout | Region | x | y | w | h | Budget class |
|---|---|---|---|---|---|---|
| `focus`, `split`, `columns`, `grid` | title | 48 | 40 | 1184 | 96 | Title limit |
| `title` | title / subtitle / meta | 96 | 200 / 380 / 480 | 1088 | 160 / 80 / 64 | Title limit / Full / Title limit |
| `section` | title | 96 | 260 | 1088 | 200 | Title limit |
| `statement` | title / line | 96 | 220 / 400 | 1088 | 160 / 120 | Title limit / Full |
| `focus` | body | 48 | 160 | 1184 | 512 | Full |
| `split`, text and visual | left / right | 48 / 464 | 160 | 384 / 768 | 512 | Narrow / Full |
| `split`, two of one kind | left / right | 48 / 656 | 160 | 576 | 512 | Half |
| `columns` | col-1 / col-2 / col-3 | 48 / 452 / 856 | 160 | 376 | 512 | Narrow |
| `grid` | cell-1, cell-2 / cell-3, cell-4 | 48, 656 | 160 / 432 | 576 | 240 | Grid cell |
| `full` | title / body | 48 / 0 | 24 / 96 | 1184 / 1280 | 64 / 576 | Title limit / Full |
| All except `title` | footer (slide number) | 1136 | 680 | 96 | 24 | None |

Each slide region takes the count budget of its budget class. The [deck budgets in pins](../architecture/pins.md#14-deck-budgets) give the Full, Half, Narrow and Grid cell budgets, and list the slide regions of each class. A region of another width, such as the 768 px visual of `split`, takes the budget of its class. "Title limit" means the slide title limit in the same pins section. "None" means no count budget.

The subtitle region shows the front matter `description`. A `description` over the Full budget gives `deck.over-budget`. The meta region shows the `name` of each [`authors`](../architecture/format.md#6-front-matter) entry in order, joined with ", ", then the `date` as written. An absent field leaves its part out. Meta text over the slide title limit also gives `deck.over-budget`. No region overlaps the footer.

## 2. Split algorithm (normative)

"Slide part" and "slide item" have the meanings of the [glossary](../glossary.md). In the algorithm, "part" means a slide part and "item" a slide item. `fits` uses the layout table of the [topic file](../architecture/views-and-deck.md#5-cells-and-layouts) and the [deck budgets in pins](../architecture/pins.md#14-deck-budgets). "The table limit" is the slide table limit of that pins section.

```text
for each part P from segmentation, in order:
  out = [new part(P.title)]
  for each item I of P, in source order:
    cur = last(out)
    if fits(cur + I): add I to cur; continue
    if I is a list, or a table within the table limit:
      while not fits(cur + I):
        X = longest prefix of I (top-level items or body rows) with fits(cur + X)
        if X is empty and cur has items: cur = new part(P.title); append cur to out; continue
        if X is empty: X = first top-level item or row of I
        add X to cur; I = rest of I
        if not fits(cur): report deck.over-budget   # X is one item or row over budget
        if I is empty: break
        cur = new part(P.title); append cur to out
      if I is not empty: add I to cur
      continue
    if cur has items: cur = new part(P.title); append cur to out
    add I to cur          # if it still does not fit: report deck.over-budget,
                          # or deck.table-truncated for a table above the table limit
  move each notes block to the part that holds the nearest item before it (else part 1)
  replace P with out
fits(part) = the layout table does not give "split the part",
             and each region is within its budget
```

A table above the table limit never splits. The [overflow table](../architecture/views-and-deck.md#6-canvas-and-overflow) says how the deck view and deck PDF show it.

## 3. Types (TypeScript)

```ts
export type LayoutName =
  | "title" | "section" | "statement" | "focus"
  | "split" | "columns" | "grid" | "full";

export type RegionName =
  | "title" | "subtitle" | "meta" | "line" | "body" | "left" | "right"
  | "col-1" | "col-2" | "col-3" | "cell-1" | "cell-2" | "cell-3" | "cell-4";

/** A JSON Pointer into the Tavola tree, for example "/children/12". */
export type NodeRef = string;

export interface ItemRef {
  node: NodeRef;
  /** Top-level list items or table body rows, from and to inclusive (0-based). */
  range?: { from: number; to: number };
}

export interface SlideCell {
  kind: "text" | "visual";
  header?: NodeRef;              // the cell heading: the heading at slide level + 1 that opens the cell
  items: ItemRef[];
  region: RegionName;
}

export interface Slide {
  index: number;                 // 1-based position in the deck
  title: string;                 // with " (k/n)" for k >= 2
  anchor: string;                // id of the slide heading, or of the first item
  part: { k: number; n: number };
  layout: LayoutName;
  layoutSource: "auto" | "override";
  cells: SlideCell[];            // in source order
  notes: NodeRef[];
  diagnostics: string[];         // deck.* rule ids that apply to this slide
}

export interface DeckModel {
  tavolaDeck: "1.0";
  canvas: { width: 1280; height: 720; unit: "px" };
  slideLevel: 1 | 2 | 3;
  theme: string;                 // the resolved theme name
  slides: Slide[];
}
```

## 4. Example (JSON)

Slides 3 and 7 of [the example file](../architecture/examples/quarterly-review.tavola.md). Each is a `split` slide with a text cell and a visual cell. On slide 7 the diagram comes first in the source, but the text cell still takes `left` ([views and deck §5](../architecture/views-and-deck.md#5-cells-and-layouts)). Node pointers count the front matter node as `/children/0`.

```json
{
  "tavolaDeck": "1.0",
  "canvas": { "width": 1280, "height": 720, "unit": "px" },
  "slideLevel": 2,
  "theme": "tavola",
  "slides": [
    {
      "index": 3,
      "title": "Revenue grew 12% in Q4",
      "anchor": "revenue",
      "part": { "k": 1, "n": 1 },
      "layout": "split",
      "layoutSource": "auto",
      "cells": [
        { "kind": "text", "items": [{ "node": "/children/6" }], "region": "left" },
        { "kind": "visual", "items": [{ "node": "/children/8" }], "region": "right" }
      ],
      "notes": ["/children/7", "/children/9"],
      "diagnostics": []
    },
    {
      "index": 7,
      "title": "The board approves the 2027 forecast in February",
      "anchor": "approval",
      "part": { "k": 1, "n": 1 },
      "layout": "split",
      "layoutSource": "auto",
      "cells": [
        { "kind": "visual", "items": [{ "node": "/children/21" }], "region": "right" },
        { "kind": "text", "items": [{ "node": "/children/22" }], "region": "left" }
      ],
      "notes": ["/children/23", "/children/24"],
      "diagnostics": []
    }
  ]
}
```

The example shows two slides only. A full deck model lists every slide, from index 1.

## 5. Slide list of the example file

The slide rules of the topic file give this deck for [the example file](../architecture/examples/quarterly-review.tavola.md). The conformance suite holds the full deck model.

| Index | Title | Layout | Cells | Notes | Diagnostics |
|---|---|---|---|---|---|
| 1 | Q4 2026 quarterly review | `title` | None | None | None |
| 2 | Q4 2026 quarterly review (2/2) | `focus` | The logo image | The first paragraph and the `[!NOTE]` alert | None |
| 3 | Revenue grew 12% in Q4 | `split` | The `[!slide]` text and the `revenue-by-region` chart | The paragraph and the `[!notes-only]` block | None |
| 4 | APAC gave almost half of Q4 revenue | `full`, override | The `region-share-q4` chart | The paragraph | None |
| 5 | Closed deals rose in every quarter | `focus` | The `deals-by-quarter` chart | The paragraph | None |
| 6 | Closed deals rose in every quarter (2/2) | `focus` | The `[!slide]` list, after the thematic break | The paragraph | None |
| 7 | The board approves the 2027 forecast in February | `split` | The `approval-flow` diagram (`right`) and the `[!slide-only]` text (`left`) | The paragraph and the `[!IMPORTANT]` alert | None |

The H1 repeats the front matter title, so it joins the title slide. The logo image after it is a slide item of the title group, so it makes slide part 2 with the document title. The H1 stands before the logo, so `deck.untitled` does not apply ([segmentation rule 6](../architecture/views-and-deck.md#2-slide-boundaries)). The deck profile gives no diagnostic for the example file. The section "Data by quarter and region" has a `[!doc-only]` marker, so it gives no slide.
