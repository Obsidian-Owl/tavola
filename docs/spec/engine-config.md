# Locked configuration of Mermaid and Vega-Lite

**Status:** current. **Purpose:** the locked settings of the diagram engine (Mermaid) and the locked Vega-Lite profile of the chart engine (Vega). **Owner:** [components](../architecture/components.md).

The renderer sets these values. Nothing in a file can change them. The versions of Mermaid, Vega-Lite and Vega are in [pins](../architecture/pins.md#5-drawing-engines). The frames that run them are in [browser](../architecture/browser.md).

## 1. Mermaid

### 1.1 Configuration

The Diagram frame calls `mermaid.initialize` once, before it draws the first diagram:

```js
mermaid.initialize({
  startOnLoad: false,
  securityLevel: "strict",
  htmlLabels: false,
  flowchart: { htmlLabels: false },
  layout: "elk",
  look: "classic",
  maxTextSize: pinned.maxTextSize,              // pins section 10
  maxEdges: pinned.maxEdges,                    // pins section 10
  suppressErrorRendering: true,
  deterministicIds: true,
  deterministicIDSeed: "tav",
  theme: "base",
  themeVariables: themeVariablesFromTheTheme,   // from the theme compiler
  fontFamily: bodyFontFromTheTheme,             // from the theme compiler
  secure: [
    "secure", "securityLevel", "startOnLoad", "maxTextSize", "maxEdges",
    "suppressErrorRendering", "htmlLabels", "flowchart", "sequence", "layout", "look",
    "theme", "themeVariables", "themeCSS", "darkMode", "fontFamily",
    "dompurifyConfig", "deterministicIds", "deterministicIDSeed",
  ],
});
```

| Key | Rule |
|---|---|
| `securityLevel`, `htmlLabels` | Strict, with no HTML labels. Labels are SVG text. |
| `layout` | `elk`. Dagre has four times the layout defects on grouped flowcharts ([U48](../architecture/decision-register.md#owner-decisions-u)). |
| `maxTextSize`, `maxEdges` | The values of the locked Mermaid configuration row in [pins](../architecture/pins.md#10-resource-limits) |
| `deterministicIDSeed` | A constant value. No string from the file reaches the configuration. |
| `themeVariables`, `fontFamily` | The theme compiler writes them from the design token table in [themes and PDF](../architecture/themes-and-pdf.md). `darkMode` follows the colour scheme of the theme. |
| `secure` | Lists every key above, so that no directive can change it. The subset check also rejects all directives. |

### 1.2 Output

After Mermaid draws, the scene converter in the Diagram frame reads the SVG and writes a scene in the [scene format](scene-format.md). Arrowheads and other markers become paths. In v1 the frame then returns only the scene. [Components §5](../architecture/components.md#5-the-mermaid-block) gives the case in which the frame returns PNG bytes instead. The frame never returns SVG markup.

### 1.3 Version policy

- The specification names a reference version of Mermaid. Each renderer release pins exact versions in `tavola-release.json`.
- A renderer release MUST ship the patched Mermaid version for a HIGH or CRITICAL Mermaid advisory within the time in [pins](../architecture/pins.md#13-release-rules).
- Diagram conformance is structural: nodes, edges, groups, labels and message order. It is not pixel exact.
- A move to a new Mermaid major version needs a Tavola minor version and a diagram suite that passes on the new major.

## 2. Vega-Lite and Vega

### 2.1 The locked Vega-Lite profile

The chart compiler in the renderer writes a Vega-Lite spec that uses only these keys and marks. The renderer checks each spec against the locked Vega-Lite profile before it sends the spec to the Scene frame.

| Section | Allowed |
|---|---|
| Top level | `$schema` (`https://vega.github.io/schema/vega-lite/v6.json`, never fetched), `data.values`, `mark`, `encoding`, `layer`, `width`, `height`, `autosize`, `padding`, `description`, `config` |
| Marks | `bar`, `line`, `area`, `point`, `arc`, `text` and `rule`. Mark keys: `type`, `point`, `filled`, `innerRadius`, `outerRadius`, `padAngle`, `opacity`, `strokeWidth`, `strokeDash`, `size`, `shape`, `align`, `baseline`, `dx`, `dy` and `orient` |
| Channels | `x`, `y`, `xOffset`, `yOffset`, `color`, `shape`, `strokeDash`, `theta`, `radius`, `text`, `order`, `detail` |
| Channel keys | `field` (only `f0` to `f63` and `_row`); `type`; a literal `title`; `sort: null`; `format`; a literal `value` |
| Channel `stack` | `zero`, `normalize` or `null` |
| Channel `scale` | `type` (`linear`, `utc`, `band` or `point`), `zero`, a literal `domain` |
| Channel `axis` | `title`, `format`, `labelAngle`, `grid`, `tickCount`, `labelOverlap` |
| Channel `legend` | `title`, `orient`, `direction`, or `null` |
| Channel `order` | Required in each unit spec, which is the top-level spec or one layer: `{"field": "_row", "type": "quantitative"}` (C66) |
| `config` | The renderer alone writes these keys. `background`, `font`, `title`, `view`, `axis`, `axisX`, `axisY`, `legend`, `range.category`, `range.ramp`, `range.heatmap`, `range.diverging`, `mark`, `bar`, `line`, `area`, `point`, `arc`, `text`, `locale`, `aria: false` (C65). [Themes and PDF](../architecture/themes-and-pdf.md#4-theme-compiler) gives the keys that the theme compiler writes. |

The locked Vega-Lite profile forbids these keys and marks in every position:

| Group | Forbidden |
|---|---|
| Data and code | `url`, named `data`, `datasets`, `transform`, `params`, `selection`, `expr`, `signal`, `labelExpr`, `condition`, `calculate`, `filter` |
| Output and metadata | `tooltip`, `href`, `usermeta`, `$ref`, `formatType`, `customFormatTypes: true` |
| Derived data | `bin`, `aggregate`, `timeUnit`, `impute` |
| Views and marks | `projection`, `repeat`, `facet`, `concat`, and the `image` and `geoshape` marks |

A [conformance](conformance.md#3-browser-cases) test checks that no string from the file appears in a `signal`, `expr`, `update`, `init` or `test` property of a compiled Vega spec. Two profile rules keep file strings out of these properties:

- With `aria: true`, Vega-Lite copies each channel title into the ARIA `description` signal of a mark. Thus the profile sets `aria: false` (C65).
- A unit spec with a literal `color` domain and no `order` channel makes Vega-Lite write that domain into an `expr`. Stacked marks and `xOffset` do this. Thus each unit spec has an `order` channel on `_row` (C66).

### 2.2 Compiler rules

1. Rename each column to `f0`, `f1` and so on. Write the resolved rows in `x` order, then in series order. Add `_row`, the 0-based index of each row in that order.
2. Set a literal `title` on each channel, so that no axis shows `f0`.
3. Do the filter, the fold of a `y` list, the aggregate, the sort and the pie shares in renderer code. Use `sort: null`, so that Vega-Lite never writes a sort array into an expression.
4. Send dates as epoch milliseconds, with `scale.type: utc`.
5. Take `config.range.category` from `chart.category-1` to `chart.category-8`, and set `config.mark.color` to `chart.category-1`.
6. Do not use vega-embed or a tooltip handler.
7. Set `config.aria: false`. `toScene` writes a `details` entry for each data mark, and the renderer writes the `role` and `aria-label` of the mark from it ([scene format §2](scene-format.md#2-scene-types)).
8. Set `order: {"field": "_row", "type": "quantitative"}` in each unit spec. The stack order and the line order then follow the rows, and the colour domain stays out of every expression (C66).

### 2.3 Vega run in the Worker

The Worker in the Scene frame compiles the checked Vega-Lite spec to Vega, then runs it with no expression compiler, no loader and no renderer:

```js
import { expressionInterpreter } from "vega-interpreter";   // vega does not export it

const vegaSpec = vegaLite.compile(lockedSpec).spec;   // lockedSpec holds the theme config
const view = new vega.View(vega.parse(vegaSpec, null, { ast: true }), {
  expr: expressionInterpreter,        // no Function constructor, no 'unsafe-eval'
  loader: rejectAllLoader,            // each load request fails
  renderer: "none",
});
await view.runAsync();                // the View is never stored on globalThis
postMessage({ id, ok: true, scene: JSON.stringify(toScene(view.scenegraph().root)) });
```

A View with no `expr` option falls back to the Vega expression code generator, which uses the Function constructor. A [conformance](conformance.md#3-browser-cases) case runs the Scene frame under a CSP with no `'unsafe-eval'`, so this fallback fails the suite.

`toScene` writes the [scene format](scene-format.md). It writes the scene `key` of each data mark as `r` followed by its `_row` value, such as `r12`. The renderer then draws the detail, focus and "Show data" interactions from those keys.
