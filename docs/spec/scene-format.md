# Tavola scene 1.0 and the extension contract

**Status:** current. **Purpose:** the scene format, the scene check, the SVG output, the catalogue entry and the extension contract. **Owner:** [components](../architecture/components.md).

A scene is the only form in which drawn output reaches the page. It is a flat list of shapes and text, with no code, URLs, CSS, fonts or images.

## 1. Scene sources

| Scene source | Where it runs | Input |
|---|---|---|
| Chart | Vega in a Worker in the Scene frame | A locked Vega-Lite spec ([locked configuration](engine-config.md)) |
| Diagram | Mermaid and the scene converter in the Diagram frame | Diagram text that passed the [subset check](mermaid-subset.md) |
| Extension | A Wasm core module in a Worker in the Scene frame | A render request (§6) |

The renderer applies the same checks to each scene, and draws each scene in the same way. One check therefore protects the page, the pre-render and the PDF.

## 2. Scene types

The JSON form follows these TypeScript types:

```ts
interface Scene { width: number; height: number; nodes: SceneNode[]; details: Detail[] }

interface SceneNode {
  parent?: number;        // index of an earlier group node; absent only on node 0
  shape: Shape;
  fill: Paint;
  stroke?: Stroke;
  opacity: number;        // 0 to 1
  translate?: Point;      // group nodes only
  clip?: Rect;            // group nodes only
  role: "none" | "object" | "symbol";
  key?: string;           // data key of a mark: "r", then the 0-based row index, such as "r12"
  detail?: number;        // index into Scene.details
  focusOrder?: number;
}

type Shape =
  | { kind: "group" }
  | ({ kind: "rect" } & Rect)
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "path"; commands: PathCommand[] }
  | ({ kind: "text" } & TextShape);

interface Point { x: number; y: number }
interface Rect { x: number; y: number; width: number; height: number; radius: number }

type PathCommand =
  | { op: "moveTo"; to: Point }
  | { op: "lineTo"; to: Point }
  | { op: "cubicTo"; c1: Point; c2: Point; to: Point }
  | { op: "quadTo"; c: Point; to: Point }
  | { op: "arcTo"; rx: number; ry: number; rotation: number; large: boolean; sweep: boolean; to: Point }
  | { op: "close" };

interface TextShape {
  x: number; y: number; content: string;
  font: "body" | "heading" | "mono"; size: number;
  weight: "regular" | "semibold" | "bold";
  anchor: "start" | "middle" | "end";
  baseline: "top" | "middle" | "alphabetic" | "bottom";
  angle: number; maxWidth?: number;
}

type Paint =
  | { kind: "none" }
  | { kind: "role"; role: ColorRole }
  | { kind: "color"; rgba: [number, number, number, number] };   // integers 0 to 255

type ColorRole =
  | "color.text" | "color.text-muted" | "color.background" | "color.surface"
  | "color.border" | "color.accent"
  | "chart.category-1" | "chart.category-2" | "chart.category-3" | "chart.category-4"
  | "chart.category-5" | "chart.category-6" | "chart.category-7" | "chart.category-8";

interface Stroke { paint: Paint; width: number; dash: number[] }
interface Detail { title: string; lines: { label: string; value: string }[] }
```

| Entry | Rule |
|---|---|
| Tree | Node 0 is a `group` with no `parent`. Each other node has a `parent` that is the index of an earlier `group` node. Thus the list is always a tree. The depth limit in pins applies to this tree as well as to the JSON. |
| Colour roles | The design token names in [themes and PDF](../architecture/themes-and-pdf.md). Colour groups use `chart.category-1` to `chart.category-8` in order. |
| Numbers | Finite. Coordinates are from −100,000 to 100,000. |
| Stroke | Width 0–20. A dash pattern has 4 numbers or fewer. |
| Text | `content` has 500 characters or fewer. `size` is 6–96 px. `angle` is −90° to 90°. The renderer clips text at `maxWidth`. |
| Counts | [Pins](../architecture/pins.md#10-resource-limits) gives the limits on nodes, path commands, text characters, bytes and depth. |
| Interaction | `key` names the data row of a mark. `detail` points to the hover text. `focusOrder` sets the keyboard order. |
| Accessibility | `object` marks a group, and `symbol` marks a data mark. The root is a `graphics-document`. The renderer writes the ARIA `role` from `role`. It writes the `aria-label` of a mark from its `detail` entry: the title, then each label and value (C65). |
| Not in a scene | Gradients, patterns, images, fonts, filters, CSS, URLs, links and scripts |

A minimal scene with one keyed bar:

```json
{
  "width": 120, "height": 80,
  "nodes": [
    { "shape": { "kind": "group" }, "fill": { "kind": "none" }, "opacity": 1, "role": "object" },
    { "parent": 0, "shape": { "kind": "rect", "x": 10, "y": 20, "width": 30, "height": 60, "radius": 0 },
      "fill": { "kind": "role", "role": "chart.category-1" }, "opacity": 1, "role": "symbol",
      "key": "r0", "detail": 0, "focusOrder": 0 }
  ],
  "details": [ { "title": "Q1", "lines": [ { "label": "Revenue (AUD m)", "value": "120.0" } ] } ]
}
```

## 3. Scene check

The renderer checks each scene before it draws anything:

1. Parse the JSON within the byte and depth limits in [pins](../architecture/pins.md#10-resource-limits).
2. Reject a key that the types do not define, and a value of the wrong type.
3. Check the tree, each `detail` index, the counts and each numeric range. One `detail` entry serves one node only.
4. On a failure, show the block placeholder with the reason.

The indexer runs the pinned module of an extension block, and adds each `content` string of its scene to the index text of the block. Validators never run a module. [Search and citations](../architecture/search-and-citations.md#23-index-text-of-an-extension-block) gives the full rule (C48). Thus a reader and an agent see the same words.

## 4. SVG output

The renderer builds SVG with `createElementNS`, and sets text only with `textContent`. It creates only the elements for the six shapes, plus `clipPath` for a group clip. It sets only these attributes:

| Group | Attributes |
|---|---|
| Geometry | `x`, `y`, `width`, `height`, `rx`, `cx`, `cy`, `r`, `x1`, `y1`, `x2`, `y2`, `d`, `transform` (`translate` and `rotate` only) |
| Paint and text | `fill`, `fill-opacity`, `stroke`, `stroke-width`, `stroke-dasharray`, `opacity`, `font-family` (theme fonts only), `font-size`, `font-weight`, `text-anchor`, `dominant-baseline` |
| Semantics | `role`, `aria-label`, `aria-roledescription`, `aria-describedby` (on the root: the renderer-made id of the chart description), `tabindex`, `clip-path` (a local id that the renderer made) |
| Frame | `viewBox` on the `svg` element, from the scene width and height; `id` on a `clipPath`, which the renderer makes |

- The renderer makes each `d` value from structured path commands, never from a string in the scene.
- The renderer makes each `transform` value from numbers.
- A role paint becomes the resolved theme colour.
- No `href`, `style`, `on*` attribute or URL value reaches the DOM.

## 5. Catalogue entry

Each block type has one catalogue entry. This section is the one home of its fields. Built-in entries ship with the renderer. An extension carries its entry in the `catalogue` object of its extension manifest, and its body schema in the `tavola-schema` section ([packaging](../architecture/packaging.md#63-module-manifest-and-installation)). The schema of the extension entry is in [extension-manifest.schema.json](schemas/extension-manifest.schema.json).

```ts
interface CatalogueEntry {
  name: string;            // "chart", "dataset", "mermaid", or "acme.waterfall"
  version: string;         // built-in: the Tavola minor, such as "1.0"; extension: SemVer, such as "2.1.0"
  status: "built-in" | "extension";
  body: { syntax: "yaml" | "payload" | "mermaid-subset"; schema?: string; grammar?: string };
                           // yaml: a Tavola YAML mapping or a JSON object; payload: an optional header, then the payload
                           // schema: built-in only, such as "https://obsidian-owl.github.io/tavola/schemas/1.0/chart.schema.json"
  datasetRefs: string[];   // JSON Pointers to dataset ids, such as ["/data"]
  render: {
    output: "scene" | "table";
    interactions: Array<"detail" | "focus" | "show-data" | "show-text" | "sort">;
  };
  accessible: { name: string; description: string; long: "resolved-table" | "outline" | "extension" };
  index: string;           // name of the index text rule
  fallback: { title: string; description: string; data?: string };  // JSON Pointers, or Mermaid keywords
  limits: Record<string, number>;
  export: { pdf: "vector" | "tagged-table" };
  hints: string[];         // presentation keys that a viewer can ignore; empty in 1.0
}
```

| Field | Extension entry |
|---|---|
| `name`, `version` | Equal to the extension manifest `name` and `version`. `tavola ext install` checks them. |
| `status` | `extension` |
| `body.syntax` | `yaml` when the extension manifest `bodyKind` is `mapping`, and `payload` when it is `payload`. No `schema` or `grammar`: the `tavola-schema` section holds the body schema. |
| `datasetRefs` | The JSON Pointers of the body values that name datasets. The request holds only these datasets (§6.2). |
| `render`, `accessible`, `index`, `export` | `output: "scene"`, `long: "extension"`, `index: "extension"` and `pdf: "vector"` |
| `fallback` | JSON Pointers into the body, such as `/title`. The placeholder reads them. |

## 6. Extension contract

### 6.1 WIT world and WebAssembly core module

An extension is a [WebAssembly](../architecture/pins.md#3-standards) core module with zero imports. It exports the low-level functions that the canonical ABI lifts to this world:

```wit
package tavola:extension@1.0.0;

/// The world has no imports. The installer rejects a module that imports anything.
world block-renderer {
  /// request: UTF-8 canonical JSON, a RenderRequest.
  /// ok: UTF-8 JSON, a RenderResult. err: UTF-8 JSON, a RenderError.
  export render: func(request: string) -> result<string, string>;
}
```

| Module export | Signature |
|---|---|
| `memory` | One memory |
| `cabi_realloc` | `(i32, i32, i32, i32) -> i32` |
| `render` | `(i32, i32) -> i32`: the request pointer and length in; a pointer to the tag, pointer and length out |
| `cabi_post_render` | `(i32)`, optional |

[Security](../architecture/security.md) gives the install checks and the runtime limits for each call.

### 6.2 Request

The renderer writes the request as canonical JSON (RFC 8785):

```ts
interface RenderRequest {
  formatVersion: string;   // "1.0"
  blockName: string;       // "acme.waterfall"
  bodySource: string;      // the exact body text
  body: unknown;           // the body as a JSON value
  datasets: Table[];       // only the datasets at the entry's datasetRefs
  theme: Theme;
  view: View;
}
interface Table { id: string; title: string; columns: Column[]; rows: Cell[][] }
interface Column { name: string; title: string; type: FieldType }
type FieldType = "string" | "number" | "integer" | "boolean" | "date"
  | "datetime" | "time" | "year" | "yearmonth";   // the nine dataset types
type Cell = null | string | number | boolean;   // null: absent; dates and times in their lexical form
interface Theme {
  scheme: "light" | "dark";
  colors: Record<ColorRole, [number, number, number, number]>;
  fonts: FontMetrics[];    // body, heading and mono
  baseSize: number;        // CSS px
}
interface FontMetrics {
  font: "body" | "heading" | "mono";
  unitsPerEm: number; ascent: number; descent: number; defaultAdvance: number;
  advances: number[];      // 95 advance widths, U+0020 to U+007E
}
interface View { kind: "doc" | "deck" | "print" | "thumbnail"; width: number; height: number; locale: string }
```

An extension estimates text width from the font metrics. The renderer clips text at `maxWidth`.

### 6.3 Result and error

```ts
interface RenderResult {
  scene: Scene;
  accessible: {
    title: string; description: string;
    tables: Table[]; outline: { level: number; text: string }[];
  };
  indexText?: string;
}
interface RenderError {
  code: "invalid-body" | "missing-field" | "wrong-type" | "unknown-dataset"
      | "unsupported-version" | "limit-exceeded" | "internal";
  message: string;         // 500 characters or fewer, for the reader
  path?: string;           // JSON Pointer into the body
  hint?: string;
}
```

- `accessible` MUST hold at least one table or one outline entry. It is the long text alternative of the block.
- The renderer shows a `RenderError` message in the placeholder status line: "The block has an error: …".
- The viewer shows `indexText` in the "Text" panel of the block, so search sees nothing that a reader cannot see.
- [Components](../architecture/components.md#10-extensions) gives the rule on the same result bytes for the same request.
