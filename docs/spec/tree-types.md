# Tavola tree types

**Status:** current. **Purpose:** the TypeScript types of the Tavola tree and one JSON example. **Owner:** [format](../architecture/format.md).

The Tavola tree is the tree that `@tavola/core` gives for one file (SYN-10). It uses the mdast node types, with UTF-8 byte positions.

## 1. Tree rules

| Rule | Detail |
|---|---|
| Node names | Use the mdast type name where mdast defines the node. Tavola adds `frontmatter`, `richBlock`, `alert`, `container`, `comment`, `subscript`, `superscript` and `keyboard`. |
| Positions | Every node has `position`. `offset` counts UTF-8 bytes from byte 0 of the file. `line` and `column` start at 1, and `column` counts bytes. The `end` point is exclusive. |
| LSP | Tools convert byte positions to the position encoding that the LSP client negotiates ([diagnostic mappings](diagnostic.md#mappings)). |
| Tavola values | Do not use the unist `data` field. Block parameters go in `params`, and front matter values go in `fields`. |
| JSON form | UTF-8 JSON. Writers omit absent optional fields. Tests compare values, not key order. |
| Walkers | A tool that walks the tree MUST visit an alert's `title` before its `children`, as it visits any inline node ([layout blocks §6](layout-blocks.md#6-titled-callouts)). |
| View markers | A `> [!slide]`-style marker stays a `blockquote` node. The deck model reads it ([views and deck](../architecture/views-and-deck.md)). |

## 2. Types

```ts
// Tavola tree 1.0: mdast node types. Offsets count UTF-8 bytes from byte 0.
interface Point { line: number; column: number; offset: number } // line and column start at 1
interface Position { start: Point; end: Point }                   // end is exclusive
interface Node { type: string; position: Position }
interface Parent extends Node { children: Node[] }

interface Root extends Parent {
  type: "root";
  mode: "tavola" | "plain";
  version?: string;                    // from the raw version line, such as "1.0"
  assets?: AssetEntry[];               // entries of a valid asset section; absent if it is invalid
}
interface AssetEntry {
  path: string;                        // "assets/logo.png"
  mediaType: string;
  size: number;                        // decoded octets
  sha256: string;                      // 64 lowercase hex characters
  status: "ok" | "mismatch" | "unused" | "limit"; // mismatch: the magic bytes do not match the media type;
                                       // limit: it or an earlier asset is over a limit (U65)
  position: Position;                  // the header line and its base64 lines
}
interface FrontMatter extends Node {
  type: "frontmatter"; format: "yaml" | "toml";
  value: string;                       // raw text between the delimiters, without the signature line (line 2 only when it matches `signature-candidate`)
  fields?: Record<string, unknown>;    // Tavola YAML result; absent for TOML or on error
}
interface Heading extends Parent {
  type: "heading"; depth: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;                          // explicit id, else the slug
  slug: string;                        // the heading slug, with any format §7 suffix; can be ""
  idSource: "explicit" | "legacy" | "slug";
}
interface RichBlock extends Node {
  type: "richBlock"; name: string;     // "chart" or "acme.waterfall"
  kind: "mapping" | "payload" | "unknown";
  id?: string;
  value: string;                       // raw body text
  params?: Record<string, unknown>;    // the mapping body, or the payload header
  payload?: string;                    // payload kind only
  fence: { char: "`" | "~"; length: number };
  bodyPosition: Position;
  status: "ok" | "invalid" | "unsupported"; // ok: the body parses and matches its schema;
                                       // invalid: it does not; unsupported: no catalogue entry or module.
                                       // components.md §7 and security.md §7 give what the viewer shows.
}
interface Code extends Node { type: "code"; lang?: string; meta?: string; value: string }
interface Alert extends Parent {
  type: "alert"; kind: "note" | "tip" | "important" | "warning" | "caution";
  title?: Node[];                      // inline nodes of an all-bold first content line (layout-blocks.md §6)
}
interface Container extends Parent {
  type: "container"; name: string; label?: string; id?: string;
  attributes: Record<string, string>;
  status?: "ok" | "invalid";           // layout containers in Tavola mode only (layout-blocks.md §1)
}
interface Html extends Node { type: "html"; value: string }       // shown as literal text
interface Comment extends Node { type: "comment"; value: string } // value: the text between <!-- and -->, as written (U54); shown as a closed "Hidden comment" marker
interface Subscript extends Parent { type: "subscript" }
interface Superscript extends Parent { type: "superscript" }
interface Keyboard extends Parent { type: "keyboard" }
// All other nodes and fields follow mdast and mdast-util-gfm: paragraph, thematicBreak,
// blockquote, list, listItem (checked), table (align), tableRow, tableCell, footnoteDefinition,
// footnoteReference, definition, text, emphasis, strong, delete, inlineCode, break, link,
// image, linkReference, imageReference.
```

The asset section and the signature line do not become `comment` nodes. The heading id comment sets `Heading.id` and does not become one either ([U72](../architecture/decision-register.md#owner-decisions-u)). `@tavola/core` reads a valid asset section into `Root.assets`. An invalid section ([asset section §3](assets-section.md#3-asset-section-rules)) becomes one `html` node at the end of the root, which a viewer shows as literal text. [Security §9](../architecture/security.md#9-signature) is the home of the signature line.

## 3. JSON example

This input is 285 bytes long. It shows the tree only. It is not a complete valid file: the chart names the `sales-2026` dataset, which the input does not hold (`ref.dataset-unknown`). The chart body matches its schema, so its `status` is `ok`.

````markdown
---
tavola: "1.0"
title: Q4 review
description: Revenue for Q4 2026.
date: 2026-12-11
---

## Revenue<!-- id: revenue -->

```chart
id: revenue-2026
type: bar
title: Revenue by quarter, 2026
description: Revenue rose in each quarter of 2026.
data: sales-2026
x: quarter
y: revenue
```
````

For ASCII input, line and column values equal byte values.

```json
{
  "type": "root", "mode": "tavola", "version": "1.0",
  "position": { "start": { "line": 1, "column": 1, "offset": 0 }, "end": { "line": 19, "column": 1, "offset": 285 } },
  "children": [
    {
      "type": "frontmatter", "format": "yaml",
      "value": "tavola: \"1.0\"\ntitle: Q4 review\ndescription: Revenue for Q4 2026.\ndate: 2026-12-11",
      "fields": { "tavola": "1.0", "title": "Q4 review", "description": "Revenue for Q4 2026.", "date": "2026-12-11" },
      "position": { "start": { "line": 1, "column": 1, "offset": 0 }, "end": { "line": 6, "column": 4, "offset": 89 } }
    },
    {
      "type": "heading", "depth": 2, "id": "revenue", "slug": "revenue", "idSource": "explicit",
      "position": { "start": { "line": 8, "column": 1, "offset": 91 }, "end": { "line": 8, "column": 31, "offset": 121 } },
      "children": [
        { "type": "text", "value": "Revenue",
          "position": { "start": { "line": 8, "column": 4, "offset": 94 }, "end": { "line": 8, "column": 11, "offset": 101 } } }
      ]
    },
    {
      "type": "richBlock", "name": "chart", "kind": "mapping", "id": "revenue-2026", "status": "ok",
      "value": "id: revenue-2026\ntype: bar\ntitle: Revenue by quarter, 2026\ndescription: Revenue rose in each quarter of 2026.\ndata: sales-2026\nx: quarter\ny: revenue",
      "params": {
        "id": "revenue-2026", "type": "bar", "title": "Revenue by quarter, 2026",
        "description": "Revenue rose in each quarter of 2026.", "data": "sales-2026", "x": "quarter", "y": "revenue"
      },
      "fence": { "char": "`", "length": 3 },
      "bodyPosition": { "start": { "line": 11, "column": 1, "offset": 132 }, "end": { "line": 17, "column": 11, "offset": 280 } },
      "position": { "start": { "line": 10, "column": 1, "offset": 123 }, "end": { "line": 18, "column": 4, "offset": 284 } }
    }
  ]
}
```
