# Vocabulary card

Every v1 block, with a minimal valid example. Use block-style YAML.

## Front matter

```yaml
---
tavola: "1.0"
title: "Quarterly review: revenue"
description: Revenue rose in each quarter, led by Asia.
topics:
  - revenue
audience:
  - board
date: 2026-12-11
---
```

Required: `tavola`, `title`, `description`, `date`. Recommended: `topics`, `audience`. A deck MAY add `deck:` with `slide-level: 1`, `2` (default) or `3`.

## `mermaid`

The id goes in a header of exactly three lines. The diagram needs `accTitle` and `accDescr`. Use `flowchart` or `sequenceDiagram` only.

````markdown
```mermaid
---
id: order-flow
---
flowchart LR
  accTitle: Order flow
  accDescr: An order goes from the shop to the warehouse.
  shop[Shop] --> warehouse[Warehouse]
```
````

Not allowed: `classDef`, `class`, `style`, `linkStyle`, `click`, `:::` and `%%{ }%%` directives.

## `dataset`

````markdown
```dataset
id: sales-2026
title: "Sales by quarter, 2026"
fields:
  quarter: string
  sales:
    type: number
    title: Sales (AUD m)
csv: |
  quarter,sales
  Q1,402.5
  Q2,418.0
```
````

Required: `id`, `title`, `fields`, `csv`. Optional: `description`, `source`, `display` (`table` or `none`). Each `fields` key equals one CSV header name.

## `chart`

````markdown
```chart
id: sales-by-quarter
type: bar
title: "Sales by quarter, 2026"
description: Sales rose in each quarter.
data: sales-2026
x: quarter
y: sales
```
````

Required: `id`, `type`, `title`, `description`, `data`, `x`, and `y` (unless `aggregate: count`). Types: `bar`, `line`, `area`, `scatter`, `pie`, `donut`.

## View markers

A marker block is a block quote whose first line is a marker token.

| Marker | Doc view | Slide | Notes |
|---|---|---|---|
| `> [!slide]` | Yes | Yes | No |
| `> [!slide-only]` | Hidden | Yes | No |
| `> [!notes-only]` | Hidden | No | Yes |
| `> [!doc-only]` | Yes | No | No |
| `> [!layout NAME]` | No | Sets the layout | No |

- **Section scope:** an empty marker block directly under a heading applies to the whole section.
- **Block scope:** a marker block with content applies to its own content only. Write the token alone on the first line, then `>`, then the content.
- Layouts: `title`, `section`, `statement`, `focus`, `split`, `columns`, `grid`, `full`.

## Slides

- With `slide-level: 2`, each `##` heading starts a slide, and each `###` heading starts a cell of that slide.
- Lists, tables, block quotes, code and rich blocks show on the slide. Paragraphs go to the notes.
- A `***` line starts a continuation slide. Use it only to split a slide.
