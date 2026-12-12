# Deck model

**Status:** current. **Owner:** [views and deck](../architecture/views-and-deck.md).

The deck model is the normative output of steps 1 to 5 in [views and deck](../architecture/views-and-deck.md). The core makes it from the Tavola tree. The conformance suite compares it as JSON, so every implementation makes the same slide list. The topic file gives the rules; this file gives the region geometry, the split algorithm and the types.

## 1. Region geometry

All values are CSS px on the 1280×720 canvas. The page style sheet scales the canvas uniformly.

| Layout | Region | x | y | w | h |
|---|---|---|---|---|---|
| `focus`, `split`, `columns`, `grid` | title | 48 | 40 | 1184 | 96 |
| `title` | title / subtitle / meta | 96 | 200 / 380 / 480 | 1088 | 160 / 80 / 64 |
| `section` | title | 96 | 260 | 1088 | 200 |
| `statement` | title / line | 96 | 220 / 400 | 1088 | 160 / 120 |
| `focus` | body | 48 | 160 | 1184 | 512 |
| `split`, text and visual | left / right | 48 / 464 | 160 | 384 / 768 | 512 |
| `split`, two of one kind | left / right | 48 / 656 | 160 | 576 | 512 |
| `columns` | col-1 / col-2 / col-3 | 48 / 452 / 856 | 160 | 376 | 512 |
| `grid` | cell-1, cell-2 / cell-3, cell-4 | 48, 656 | 160 / 432 | 576 | 240 |
| `full` | title band / body | 48 / 0 | 24 / 96 | 1184 / 1280 | 64 / 624 |
| All except `title` | footer (slide number) | 1136 | 680 | 96 | 24 |

A region takes the count budget of its width class. The classes are full (1184 px), half (576 px), narrow (376 to 384 px) and grid cell (576×240 px). The budget table is in the topic file.

## 2. Split algorithm (normative)

"Part" and "item" have the meanings of the [glossary](../glossary.md). `fits` uses the layout table and the count budgets of the topic file.

```text
for each part P from segmentation, in order:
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
fits(part) = the layout table does not give "split the part",
             and each region is within its budget
```

A table with more than 24 body rows never splits. The deck view shows it in full, with scroll and sort. Deck PDF shows rows 1 to 8 and the localised line "N more rows in the document".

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

export interface Cell {
  kind: "text" | "visual";
  header?: NodeRef;              // the heading at slide level + 1 that opens the cell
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
  cells: Cell[];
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

One content slide with a text cell and a chart, after a section slide.

```json
{
  "tavolaDeck": "1.0",
  "canvas": { "width": 1280, "height": 720, "unit": "px" },
  "slideLevel": 2,
  "theme": "tavola",
  "slides": [
    {
      "index": 2,
      "title": "Revenue grew 12% in Q4",
      "anchor": "revenue",
      "part": { "k": 1, "n": 1 },
      "layout": "split",
      "layoutSource": "auto",
      "cells": [
        { "kind": "text", "items": [{ "node": "/children/6" }], "region": "left" },
        { "kind": "visual", "items": [{ "node": "/children/7" }], "region": "right" }
      ],
      "notes": ["/children/8"],
      "diagnostics": []
    }
  ]
}
```

The example shows one slide only. A full deck model lists every slide, from index 1.
