# Layout blocks

**Status:** current. **Purpose:** the syntax, tree, limits, fallback and requirements of the six layout blocks of U68. **Owner:** [format](../architecture/format.md).

v1 has six layout blocks (U68): `grid`, cards inside a `grid`, `kpi` tiles, titled callouts, collapsible sections and `toc`. U74 records their forms. Three are reserved containers ([tavola-grammar §6](tavola-grammar.md#6-reserved-containers)), one is a rich block, and two need no new form. The keywords MUST, SHOULD and MAY are normative.

| Block | Form | Tree |
|---|---|---|
| Grid | `:::grid` container | `container` with `name: "grid"` and `status` |
| Card | A heading inside a `grid` | The heading and the blocks after it, read by §2 |
| KPI tiles | `kpi` fence | `richBlock` with `name: "kpi"` |
| Titled callout | An alert whose first content line is all bold | `alert` with `title` |
| Collapsible section | `:::details[Summary]` container | `container` with `name: "details"` and `status` |
| Contents list | `:::toc` container | `container` with `name: "toc"` and `status` |

The examples in this file are conformance cases ([conformance §1](conformance.md#1-specification-example)). Their file name is `case.tavola.md`, so they are in Tavola mode, unless the info string names a `file`.

## 1. Layout containers

A writer puts a blank line after the opening fence line and before the closing one. GitHub and other Markdown tools then show the content as Markdown, with each fence line as a line of text.

```markdown
:::grid{columns=3}

### Fast

Ships in two weeks.

### Safe

Needs a review board.

:::
```

| Id | Requirement |
|---|---|
| R-LAY-101 | In Tavola mode, a `container` named `grid`, `details` or `toc` MUST have `status`. It is `ok` when the block meets its rules, and `invalid` when it does not. |
| R-LAY-102 | Every other `container`, and every `container` in plain mode, MUST have no `status`. |
| R-LAY-103 | A layout container with `status` `invalid` MUST keep all its children. A viewer shows it by [format §9](../architecture/format.md#9-reserved-containers): the label as a paragraph, then the children in place. |
| R-LAY-104 | An attribute that a block's rules do not name MUST NOT change its `status`. |

Attribute values are text, not YAML. So `open=yes` is not `open=true`. The validator reports each layout container with `status` `invalid` as `syntax.layout-invalid`.

````example id=lay-mode-001 requirement=R-LAY-101
:::grid

Lead.

:::

:::details[More]

Body.

:::

:::toc
:::
.
{"type": "root", "mode": "tavola", "children": [
  {"type": "container", "name": "grid", "status": "ok", "children": [{"type": "paragraph"}]},
  {"type": "container", "name": "details", "label": "More", "status": "ok", "children": [{"type": "paragraph"}]},
  {"type": "container", "name": "toc", "status": "ok", "children": []}
]}
.
[]
````

````example id=lay-mode-002 requirement=R-LAY-102 file=case.md
:::grid{columns=9}

Text.

:::
.
{"type": "root", "mode": "plain", "children": [
  {"type": "container", "name": "grid", "attributes": {"columns": "9"}, "children": [{"type": "paragraph"}]}
]}
.
[]
````

````example id=lay-mode-003 requirement=R-LAY-103
:::grid{columns=7}

### One

Text.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid", "children": [
    {"type": "heading", "depth": 3}, {"type": "paragraph"}
  ]}
]}
.
[]
````

````example id=lay-mode-004 requirement=R-LAY-104
:::details[Notes]{#notes .wide tone=calm}

Body.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "id": "notes", "attributes": {"tone": "calm"}, "status": "ok"}
]}
.
[]
````

## 2. Grid and cards

A `grid` sets its content side by side. The card heading level is the level of the highest heading among the grid's direct children. Each heading at that level starts a card, which holds the heading and the blocks up to the next such heading. Content before the first card is the grid's lead, which spans the full width. With no direct child heading, each direct child is one cell.

A `card` container is not a form, so the validator reports it as `syntax.card-container`. The `columns` attribute asks for a column count. With no `columns`, the viewer picks one from the card count and the width. The `highlight` attribute names one card by its number, counted from 1, or one cell when the grid has no card. The viewer marks that card, and the card's own text says why (U83). The [pins §10](../architecture/pins.md#10-resource-limits) row "Layout blocks" gives the most cards or cells in one grid.

| Id | Requirement |
|---|---|
| R-LAY-201 | A `grid` with one or more children, no other faults and no `columns` MUST have `status` `ok`. |
| R-LAY-202 | A `grid` whose `columns` is `1`, `2`, `3` or `4`, with no other faults, MUST have `status` `ok`. Any other `columns` value MUST give `status` `invalid`. |
| R-LAY-203 | A `grid` with no children MUST have `status` `invalid`. |
| R-LAY-204 | A `grid` inside another `grid` MUST have `status` `invalid`. The outer `grid` keeps its own status. |
| R-LAY-205 | A `grid` with more cards or cells than the pins limit MUST have `status` `invalid`. Headings below the card heading level do not count. |
| R-LAY-206 | A `grid` MAY stand in a list item, a block quote, an alert or a `details` section. |
| R-LAY-207 | A `grid` with no other faults MUST have `status` `ok` when its `highlight` value is a decimal number from 1 to its count of cards or cells, with no leading zero. Any other `highlight` value MUST give `status` `invalid`. |

````example id=lay-grid-001 requirement=R-LAY-201
:::grid

Two options.

### Fast

Ships soon.

#### Cost

Low.

### Safe

Needs review.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "ok", "children": [
    {"type": "paragraph"},
    {"type": "heading", "depth": 3}, {"type": "paragraph"},
    {"type": "heading", "depth": 4}, {"type": "paragraph"},
    {"type": "heading", "depth": 3}, {"type": "paragraph"}
  ]}
]}
.
[]
````

````example id=lay-grid-002 requirement=R-LAY-202
:::grid{columns=1}

A.

:::

:::grid{columns=4}

B.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "attributes": {"columns": "1"}, "status": "ok"},
  {"type": "container", "name": "grid", "attributes": {"columns": "4"}, "status": "ok"}
]}
.
[]
````

````example id=lay-grid-003 requirement=R-LAY-202
:::grid{columns=0}

A.

:::

:::grid{columns=5}

B.

:::

:::grid{columns=two}

C.

:::

:::grid{columns="03"}

D.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"}
]}
.
[]
````

````example id=lay-grid-009 requirement=R-LAY-202
:::grid{columns=2}
:::

::::grid

:::grid{columns=2}

A.

:::

::::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "ok", "children": [
    {"type": "container", "name": "grid", "status": "invalid"}
  ]}
]}
.
[]
````

````example id=lay-grid-004 requirement=R-LAY-203
:::grid
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid", "children": []}
]}
.
[]
````

````example id=lay-grid-005 requirement=R-LAY-204
::::grid

### Outer card

:::grid

Inner.

:::

::::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "ok", "children": [
    {"type": "heading"},
    {"type": "container", "name": "grid", "status": "invalid"}
  ]}
]}
.
[]
````

````example id=lay-grid-006 requirement=R-LAY-205
:::grid
### 1
### 2
### 3
### 4
### 5
### 6
### 7
### 8
### 9
### 10
### 11
### 12
### 13
### 14
### 15
### 16
### 17
### 18
### 19
### 20
### 21
### 22
### 23
### 24
### 25
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid"}
]}
.
[]
````

````example id=lay-grid-007 requirement=R-LAY-205
:::grid
### 1
#### 1a
### 2
### 3
### 4
### 5
### 6
### 7
### 8
### 9
### 10
### 11
### 12
### 13
### 14
### 15
### 16
### 17
### 18
### 19
### 20
### 21
### 22
### 23
### 24
#### 24a
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "ok"}
]}
.
[]
````

````example id=lay-grid-008 requirement=R-LAY-206
- Item.

  :::grid

  ### A

  :::

> :::grid
>
> ### B
>
> :::

::::details[Options]

:::grid

### C

:::

::::

> [!NOTE]
> :::grid
>
> ### D
>
> :::
.
{"type": "root", "children": [
  {"type": "list", "children": [{"type": "listItem", "children": [
    {"type": "paragraph"},
    {"type": "container", "name": "grid", "status": "ok"}
  ]}]},
  {"type": "blockquote", "children": [{"type": "container", "name": "grid", "status": "ok"}]},
  {"type": "container", "name": "details", "status": "ok", "children": [
    {"type": "container", "name": "grid", "status": "ok"}
  ]},
  {"type": "alert", "children": [{"type": "container", "name": "grid", "status": "ok"}]}
]}
.
[]
````

````example id=lay-highlight-001 requirement=R-LAY-207
:::grid{highlight=2}

### Basic

### Pro

Recommended.

### Team

:::

:::grid{highlight=1}

One cell.

Two cells.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "attributes": {"highlight": "2"}, "status": "ok"},
  {"type": "container", "name": "grid", "attributes": {"highlight": "1"}, "status": "ok"}
]}
.
[]
````

````example id=lay-highlight-002 requirement=R-LAY-207
:::grid{highlight=0}

### A

:::

:::grid{highlight=3}

### A

### B

:::

:::grid{highlight=two}

### A

:::

:::grid{highlight="01"}

### A

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"},
  {"type": "container", "name": "grid", "status": "invalid"}
]}
.
[]
````

The outer `details` has four colons. With equal colons, the first `:::` line would close the outer container (R-SYN-601). The last `:::` line would then be a paragraph. So a writer gives an outer container more colons than any container inside it.

## 3. Collapsible sections

A `details` section shows its label as a summary line. The reader opens and closes it. It starts closed, unless its `open` attribute is `true`. [Security §8](../architecture/security.md#8-hidden-content-and-agent-input) says why a closed section is not hidden content.

| Id | Requirement |
|---|---|
| R-LAY-301 | A `details` with a label that is not empty, no `open` attribute and no other faults MUST have `status` `ok`. |
| R-LAY-302 | A `details` whose `open` is `true` or `false`, with no other faults, MUST have `status` `ok`. Any other `open` value MUST give `status` `invalid`. |
| R-LAY-303 | A `details` with no label, or with a label that draws blank, MUST have `status` `invalid`. A label draws blank when it holds only white space, `Default_Ignorable_Code_Point` and `Cf` code points, and U+2800. |
| R-LAY-304 | A `details` MAY hold any block, a `grid` and another `details` included. |

````example id=lay-details-001 requirement=R-LAY-301
:::details[Method \[draft\]]

We sampled **30** pages.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "label": "Method [draft]", "status": "ok", "children": [{"type": "paragraph"}]}
]}
.
[]
````

````example id=lay-details-002 requirement=R-LAY-302
:::details[A]{open=true}

One.

:::

:::details[B]{open=false}

Two.

:::

:::details[C]{open=yes}

Three.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "attributes": {"open": "true"}, "status": "ok"},
  {"type": "container", "name": "details", "attributes": {"open": "false"}, "status": "ok"},
  {"type": "container", "name": "details", "attributes": {"open": "yes"}, "status": "invalid"}
]}
.
[]
````

````example id=lay-details-005 requirement=R-LAY-302
:::details{open=false}

No summary.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "status": "invalid"}
]}
.
[]
````

````example id=lay-details-003 requirement=R-LAY-303
:::details

No summary.

:::

:::details[]

Empty summary.

:::

:::details[ ]

Blank summary.

:::

:::details[⠀​ㅤ]

Invisible summary.

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "status": "invalid"},
  {"type": "container", "name": "details", "status": "invalid"},
  {"type": "container", "name": "details", "status": "invalid"},
  {"type": "container", "name": "details", "status": "invalid"}
]}
.
[]
````

````example id=lay-details-004 requirement=R-LAY-304
::::details[Appendix]

:::grid

### A

:::

:::details[Inner]

Deep.

:::

::::
.
{"type": "root", "children": [
  {"type": "container", "name": "details", "status": "ok", "children": [
    {"type": "container", "name": "grid", "status": "ok"},
    {"type": "container", "name": "details", "status": "ok"}
  ]}
]}
.
[]
````

## 4. Contents list

A `toc` asks the viewer for a list of links to the headings of the document. The list holds each heading with a level from 2 to the `depth`, in document order, linked by its id ([format §7](../architecture/format.md#7-ids)). The default `depth` is 2. A label gives the list a title. The H1 title of the document is never in the list.

| Id | Requirement |
|---|---|
| R-LAY-401 | A `toc` with no children and no other faults, with or without a label, MUST have `status` `ok`. |
| R-LAY-402 | A `toc` whose `depth` is `2` to `6`, with no other faults, MUST have `status` `ok`. Any other `depth` value MUST give `status` `invalid`. |
| R-LAY-403 | A `toc` with children MUST have `status` `invalid`. |
| R-LAY-404 | Each `toc` after the file's limit in [pins §10](../architecture/pins.md#10-resource-limits), in document order, MUST have `status` `invalid`. |

````example id=lay-toc-001 requirement=R-LAY-401
:::toc
:::

:::toc[Contents]
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "toc", "status": "ok", "children": []},
  {"type": "container", "name": "toc", "label": "Contents", "status": "ok", "children": []}
]}
.
[]
````

````example id=lay-toc-002 requirement=R-LAY-402
:::toc{depth=2}
:::

:::toc{depth=6}
:::

:::toc{depth=1}
:::

:::toc{depth=7}
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "invalid"},
  {"type": "container", "name": "toc", "status": "invalid"}
]}
.
[]
````

````example id=lay-toc-003 requirement=R-LAY-403
:::toc

- [Intro](#intro)

:::
.
{"type": "root", "children": [
  {"type": "container", "name": "toc", "status": "invalid", "children": [{"type": "list"}]}
]}
.
[]
````

````example id=lay-toc-004 requirement=R-LAY-404
:::toc{depth=6}
:::

:::toc{depth=6}
:::

:::toc{depth=6}
:::

:::toc{depth=6}
:::

:::toc{depth=6}
:::
.
{"type": "root", "children": [
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "ok"},
  {"type": "container", "name": "toc", "status": "invalid"}
]}
.
[]
````

## 5. KPI tiles

A `kpi` block is one row of tiles. Its body is a mapping, checked against [kpi.schema.json](schemas/kpi.schema.json). Each tile has a `label` and a `value`, and MAY have a `change`, a `tone` and a `trend`. The `change` text carries the direction. `tone` only adds a colour beside it. A `trend` is a list of numbers, oldest first, which the viewer draws as a trend line (U83). The [pins §10](../architecture/pins.md#10-resource-limits) KPI row gives its length.

```kpi
id: q4-headlines
tiles:
  - label: Revenue
    value: $4.2M
    change: +12% on Q3
    tone: good
  - label: Customers
    value: "1,240"
```

| Id | Requirement |
|---|---|
| R-LAY-501 | In Tavola mode, a `kpi` fence MUST become a `richBlock` with `kind` `mapping`. A body that matches the schema MUST give `status` `ok`. |
| R-LAY-502 | Every tile `label`, `value` and `change` MUST be a string. A plain scalar keeps its source text ([tavola-grammar §8](tavola-grammar.md#8-tavola-yaml)). |
| R-LAY-503 | A body with no `tiles`, with more tiles than the schema allows, or with a `tone` outside the schema MUST give `status` `invalid`. |
| R-LAY-504 | In plain mode, a `kpi` fence MUST stay a `code` node. |
| R-LAY-505 | A tile `trend` MUST be a list of numbers within the pins length to give `status` `ok`. A shorter or longer list, a string item or a mapping MUST give `status` `invalid`. |

````example id=lay-kpi-001 requirement=R-LAY-501
```kpi
id: q4
title: Q4 at a glance
description: Revenue and churn for the quarter.
tiles:
  - label: Revenue
    value: $4.2M
    change: +12% on Q3
    tone: good
  - label: Churn
    value: 2.1%
    tone: bad
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "kind": "mapping", "id": "q4", "status": "ok", "params": {
    "id": "q4", "title": "Q4 at a glance", "description": "Revenue and churn for the quarter.", "tiles": [
      {"label": "Revenue", "value": "$4.2M", "change": "+12% on Q3", "tone": "good"},
      {"label": "Churn", "value": "2.1%", "tone": "bad"}
    ]
  }}
]}
.
[]
````

````example id=lay-kpi-002 requirement=R-LAY-502
```kpi
id: totals
tiles:
  - label: 2026
    value: 4.20
    change: -5
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "kind": "mapping", "status": "ok", "params": {
    "id": "totals", "tiles": [{"label": "2026", "value": "4.20", "change": "-5"}]
  }}
]}
.
[]
````

````example id=lay-kpi-003 requirement=R-LAY-503
```kpi
id: empty
```

```kpi
id: many
tiles:
  - {label: a, value: "1"}
  - {label: b, value: "2"}
  - {label: c, value: "3"}
  - {label: d, value: "4"}
  - {label: e, value: "5"}
  - {label: f, value: "6"}
  - {label: g, value: "7"}
  - {label: h, value: "8"}
  - {label: i, value: "9"}
```

```kpi
id: toned
tiles:
  - label: Revenue
    value: $4.2M
    tone: up
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "kind": "mapping", "status": "invalid"},
  {"type": "richBlock", "name": "kpi", "kind": "mapping", "status": "invalid"},
  {"type": "richBlock", "name": "kpi", "kind": "mapping", "status": "invalid"}
]}
.
[]
````

````example id=lay-kpi-004 requirement=R-LAY-504 file=case.md
```kpi
id: q4
tiles:
  - label: Revenue
    value: $4.2M
```
.
{"type": "root", "mode": "plain", "children": [{"type": "code", "lang": "kpi"}]}
.
[]
````

````example id=lay-trend-001 requirement=R-LAY-505
```kpi
id: revenue
tiles:
  - label: Revenue
    value: $4.2M
    trend:
      - 3.1
      - 3.4
      - 4.2
  - label: Churn
    value: 2.1%
    trend:
      - 2
      - 2
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "status": "ok", "params": {
    "id": "revenue", "tiles": [
      {"label": "Revenue", "value": "$4.2M", "trend": [3.1, 3.4, 4.2]},
      {"label": "Churn", "value": "2.1%", "trend": [2, 2]}
    ]
  }}
]}
.
[]
````

````example id=lay-trend-002 requirement=R-LAY-505
```kpi
id: one
tiles:
  - label: A
    value: "1"
    trend:
      - 1
```

```kpi
id: text
tiles:
  - label: A
    value: "1"
    trend:
      - 1
      - "2"
```

```kpi
id: shape
tiles:
  - label: A
    value: "1"
    trend:
      first: 1
      last: 2
```

```kpi
id: long
tiles:
  - label: A
    value: "1"
    trend: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53]
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "status": "invalid"},
  {"type": "richBlock", "name": "kpi", "status": "invalid"},
  {"type": "richBlock", "name": "kpi", "status": "invalid"},
  {"type": "richBlock", "name": "kpi", "status": "invalid"}
]}
.
[]
````

````example id=lay-trend-003 requirement=R-LAY-505
```kpi
id: full
tiles:
  - label: A
    value: "1"
    trend: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52]
```
.
{"type": "root", "children": [
  {"type": "richBlock", "name": "kpi", "status": "ok"}
]}
.
[]
````

## 6. Titled callouts

A titled callout is a GitHub alert whose first content line, after the `[!KIND]` marker, is all bold. The five alert kinds are its tones. Every tool that walks the tree visits `title` ([tree rules](tree-types.md#1-tree-rules)). An untitled alert stays an alert, as [format §2](../architecture/format.md#2-base-syntax) states. GitHub draws both forms as alerts. A title on the marker line, such as `> [!WARNING] Risk`, breaks the alert on GitHub, so it is not a form.

```markdown
> [!WARNING]
> **Migration risk**
> The cut-over needs a weekend.
```

| Id | Requirement |
|---|---|
| R-LAY-601 | An alert MUST get `title` when the first line of its first child paragraph holds one `strong` node and nothing else. `title` holds that node's children. |
| R-LAY-602 | The paragraph MUST then lose the `strong` node and the line end after it, a soft or a hard break. An empty paragraph MUST go. |
| R-LAY-603 | An alert MUST get no `title` when the first line of its first child paragraph holds other text, a second `strong` node or a line end inside the `strong` node. It MUST get none when its first child is not a paragraph. |
| R-LAY-604 | The title rule MUST apply in both modes. |

````example id=lay-alert-001 requirement=R-LAY-601
> [!WARNING]
> **Migration *risk* in `prod`**
>
> The cut-over needs a weekend.
.
{"type": "root", "children": [
  {"type": "alert", "kind": "warning",
    "title": [
      {"type": "text", "value": "Migration "},
      {"type": "emphasis", "children": [{"type": "text", "value": "risk"}]},
      {"type": "text", "value": " in "},
      {"type": "inlineCode", "value": "prod"}
    ],
    "children": [
      {"type": "paragraph", "children": [{"type": "text", "value": "The cut-over needs a weekend."}]}
    ]
  }
]}
.
[]
````

````example id=lay-alert-002 requirement=R-LAY-602
> [!NOTE]
> **Scope**
> Two teams only.

> [!TIP]
> **Hint**\
> Read the plan first.
.
{"type": "root", "children": [
  {"type": "alert", "kind": "note", "title": [{"type": "text", "value": "Scope"}], "children": [
    {"type": "paragraph", "children": [{"type": "text", "value": "Two teams only."}]}
  ]},
  {"type": "alert", "kind": "tip", "title": [{"type": "text", "value": "Hint"}], "children": [
    {"type": "paragraph", "children": [{"type": "text", "value": "Read the plan first."}]}
  ]}
]}
.
[]
````

````example id=lay-alert-003 requirement=R-LAY-603
> [!NOTE]
> **Scope** for Q1.

> [!NOTE]
> **Scope** **again**

> [!CAUTION]
> - **Not a title**
.
{"type": "root", "children": [
  {"type": "alert", "kind": "note", "children": [
    {"type": "paragraph", "children": [{"type": "strong"}, {"type": "text", "value": " for Q1."}]}
  ]},
  {"type": "alert", "kind": "note", "children": [
    {"type": "paragraph", "children": [{"type": "strong"}, {"type": "text"}, {"type": "strong"}]}
  ]},
  {"type": "alert", "kind": "caution", "children": [{"type": "list"}]}
]}
.
[]
````

````example id=lay-alert-004 requirement=R-LAY-604 file=case.md
> [!IMPORTANT]
> **Read this**
.
{"type": "root", "mode": "plain", "children": [
  {"type": "alert", "kind": "important", "title": [{"type": "text", "value": "Read this"}], "children": []}
]}
.
[]
````

The scenario tests of SL-62 also check that no `title` key exists on the alerts of `lay-alert-003`, and that plain-mode layout containers, as in `lay-mode-002`, have no `status` key. A subset match cannot check an absent key.

## 7. Viewer rules

These rules bind SL-63, SL-33 and each viewer. No parser case tests them.

- **Fallback.** A layout block with `status` `invalid` shows by R-LAY-103. A `kpi` block with `status` `invalid` shows by [packaging §5](../architecture/packaging.md#5-unknown-content-and-fallback).
- **Document text.** A title, label, summary or tile text is document text, in the document's type. [Security §8](../architecture/security.md#8-hidden-content-and-agent-input) keeps notices about the whole document out of layout blocks, and keeps its hidden-carrier markers in place inside them.
- **Deck.** [Views-and-deck §5](../architecture/views-and-deck.md#5-cells-and-layouts) says how each layout block forms slide cells.
- **Colour.** A `tone` or a `highlight` never carries meaning alone. The `change` text, the alert kind name, the title or the card's text states it.
- **Trend line.** A viewer draws a `trend` as a line with a text alternative that names the point count and the first and last values.
