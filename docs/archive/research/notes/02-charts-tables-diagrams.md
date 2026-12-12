# Charts, data tables and diagrams as text: a comparative fact base for Tavola v1 (state as of 10 December 2026)

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


Method note: Versions, release dates and licences come from the npm registry (`time` and `license` fields), read on 2026-12-10. Bundle sizes were measured by this researcher. I downloaded each project's distributed browser build from jsDelivr on 2026-12-10 and recorded the raw bytes and the `gzip -9` bytes. Vulnerability data comes from OSV.dev, which aggregates GitHub Security Advisories, and from NVD. I could not call the GitHub global advisory API from this session.

## Chart specification grammars: which are pure data, which are schema-described, how they handle expressions, functions and HTML, and their footprint

### Takeaway
None of the mainstream chart grammars is both expressive and truly "pure data".
- **Vega-Lite/Vega** has the best structure: it is JSON, versioned by `$schema`, and described by JSON Schema. However, it embeds a string expression language. That language has produced a steady run of XSS CVEs from 2020 to January 2026, including bypasses of the CSP-safe interpreter.
- **Plotly figure JSON** is function-free but heavy, and it allows an HTML subset in text.
- **ECharts, Chart.js, Highcharts and AntV G2** accept JavaScript functions in their options, and ECharts and Highcharts also accept HTML strings.
- **Observable Plot** is a JavaScript API, not a data format.
- **Google Charts** cannot be self-hosted.
- **Highcharts** needs a commercial licence for business use.

### Cited Findings
**Vega-Lite / Vega: versions, schema and data model**
- Current releases are Vega-Lite 6.5.0 (2026-10-08), Vega 6.4.0 (2026-08-14), vega-embed 7.5.0 (2026-12-09) and vega-interpreter 2.3.2 (2026-08-14), all BSD-3-Clause. — [npm registry: vega-lite](https://registry.npmjs.org/vega-lite); [vega](https://registry.npmjs.org/vega); [vega-embed](https://registry.npmjs.org/vega-embed); [vega-interpreter](https://registry.npmjs.org/vega-interpreter)
- Major versions are infrequent. Vega-Lite 5.0.0 shipped on 2021-02-24 and 6.0.0 on 2025-03-28; Vega 5.0.0 shipped on 2019-03-05 and 6.0.0 on 2025-03-27. — [npm registry: vega-lite](https://registry.npmjs.org/vega-lite); [vega](https://registry.npmjs.org/vega)
- Versioning is by URL. The docs say "use https://vega.github.io/schema/vega-lite/v6.json … Setting the $schema property allows automatic validation and autocomplete in editors that support JSON schema." — [Vega-Lite: Specification](https://vega.github.io/vega-lite/docs/spec.html)
- A minimal Vega-Lite bar chart in the documented shape. All of it is data; nothing in it is evaluated:
  ```json
  {"$schema": "https://vega.github.io/schema/vega-lite/v6.json",
   "description": "Revenue by quarter",
   "data": {"values": [{"q": "Q1", "rev": 12}, {"q": "Q2", "rev": 15}]},
   "mark": "bar",
   "encoding": {"x": {"field": "q", "type": "nominal"},
                "y": {"field": "rev", "type": "quantitative"}}}
  ```
  — [Vega-Lite: Specification](https://vega.github.io/vega-lite/docs/spec.html); [Vega-Lite: Data](https://vega.github.io/vega-lite/docs/data.html)
- A Vega-Lite data source can be:
  - inline `values`;
  - a `url` to load from;
  - an empty named source, filled at runtime or from top-level `datasets`.

  This lets several views share one dataset. — [Vega-Lite: Data](https://vega.github.io/vega-lite/docs/data.html)

**Vega expression language and the CSP-safe interpreter**
- The expression language is "a restricted subset of JavaScript". It forbids:
  - assignment;
  - `++`;
  - `new`;
  - most control flow;
  - nested-property calls such as `foo.bar()`.

  The stated aim is to keep it "simple, secure and free of unwanted side effects". — [Vega: Expressions](https://vega.github.io/vega/docs/expressions/)
- By default the Vega parser generates code, and the runtime "uses the Function constructor to create JavaScript functions from the generated code". This violates a CSP that lacks `unsafe-eval`.
- Vega 5.13.0+ adds `vega-interpreter`, which evaluates the AST instead. Using it takes three steps:
  1. import the interpreter;
  2. parse with `{ast: true}`;
  3. pass the interpreter as the View's `expr` option.

  — [Vega: Expression Interpreter](https://vega.github.io/vega/usage/interpreter/); [Vega View API](https://vega.github.io/vega/docs/api/view/)
- The interpreter is not a complete sandbox:
  - CVE-2025-59840 (HIGH, 2025-11-13) allowed arbitrary JS "even if 'safe mode' expressionInterpreter is used" when a View is attached to a global variable. — [OSV GHSA-7f2v-3qq3-vvjf](https://osv.dev/vulnerability/GHSA-7f2v-3qq3-vvjf)
  - CVE-2025-65110 (HIGH, 2026-01-05) did the same via `vlSelectionTuples` with "function gadgets in the global scope". — [OSV GHSA-829q-m3qg-ph8r](https://osv.dev/vulnerability/GHSA-829q-m3qg-ph8r)
  - CVE-2025-66648 (HIGH, 2026-01-05), via the internal `setdata`/`modify` functions: "Using vega.expressionInterpreter … does not prevent this issue". — [OSV GHSA-m9rg-mr6g-75gm](https://osv.dev/vulnerability/GHSA-m9rg-mr6g-75gm)
  - By contrast, CVE-2025-26619 (event-filter XSS) did not affect interpreter users. — [OSV GHSA-rcw3-wmx7-cphr](https://osv.dev/vulnerability/GHSA-rcw3-wmx7-cphr)
- Earlier Vega expression XSS CVEs:
  - CVE-2020-26296;
  - CVE-2023-26486 (`scale`);
  - CVE-2023-26487 (`lassoAppend`);
  - CVE-2025-25304 (`vlSelectionTuples`);
  - CVE-2025-27793 (`RegExp.prototype[@@replace]`);
  - a 2023 advisory titled "arbitrary code execution when clicking href links" (fixed in 5.4.1).

  — [OSV query results for npm vega / vega-functions](https://osv.dev/list?ecosystem=npm&q=vega)

**Vega data loading and embedding controls**
- The View's `loader` option sets the loader "for data files and images". "If a Vega View loads data from an external URL, the load request is made immediately upon view construction." — [Vega View API](https://vega.github.io/vega/docs/api/view/)
- `vega-loader` options:
  - `baseURL`;
  - `mode` (`'file'` server-side or `'http'`);
  - `defaultProtocol` (default `'http'`);
  - `http` (fetch `RequestInit`);
  - `crossOrigin`.

  `loader.sanitize` is the internal URL-validation hook, and `loader.http` "may be overwritten" to customise request handling. — [vega-loader README (5.x)](https://cdn.jsdelivr.net/npm/vega-loader@5/README.md)
- vega-embed 7.5.0 sorts its options into four kinds:
  - "Chart options", which may be set inside the spec via `usermeta.embedOptions`;
  - "Host options", which are ignored there;
  - "Host-default options" such as `loader`, which are read from the spec "only … when the host page has not set them";
  - "Constrained options" (`actions`, `ast`), which a spec can tighten but "cannot weaken".

  — [vega-embed 7.5.0 README](https://cdn.jsdelivr.net/npm/vega-embed@7.5.0/README.md)

**Observable Plot and Mosaic**
- Observable Plot 0.6.19 (2026-11-05, ISC) is "a free, open-source, JavaScript library for visualizing tabular data". It is a JS API, not a data format. — [npm registry: @observablehq/plot](https://registry.npmjs.org/@observablehq%2Fplot); [Plot README](https://cdn.jsdelivr.net/npm/@observablehq/plot@0.6.19/README.md)
- Mosaic's `mosaic-spec` package specifies Mosaic/vgplot applications declaratively as JSON or YAML. It is a research-grade alternative to Vega-Lite. — [Mosaic Declarative Specifications](https://idl.uw.edu/mosaic/spec/)

**Apache ECharts**
- Current release is 6.1.0 (2026-05-19, Apache-2.0); 6.0.0 shipped 2025-07-30 and 5.0.0 on 2020-12-02. — [npm registry: echarts](https://registry.npmjs.org/echarts)
- The ECharts security guide says the library "generally assumes that inputs originate from trusted sources and does not perform automatic sanitization". It "renders using Canvas or SVG, except for several special components that allow HTML rendering (e.g., tooltip, dataView)".
- "JS-function inputs are intended to be executed."
- `tooltip.formatter` "allows HTML string or DOM elements input". However, a plain string formatter is treated as an internal template, and `tooltip.renderMode: 'richText'` is "internally implemented and safe from injection".
- Link options accept raw URLs, and the `filter` transform's `reg` can cause ReDoS. — [ECharts Handbook: Security](https://echarts.apache.org/handbook/en/best-practices/security/)
- ECharts `rich` text styles fragments of labels and has existed since v3.7. — [ECharts Handbook: Rich Text](https://echarts.apache.org/handbook/en/how-to/label/rich-text/)
- CVE-2026-45249 (2026-05-26, fixed in 6.1.0): Lines-series tooltips rendered a raw-HTML `series.data[i].name` "through innerHTML sink". This broke the convention that built-in formatters escape HTML. — [OSV GHSA-fgmj-fm8m-jvvx](https://osv.dev/vulnerability/GHSA-fgmj-fm8m-jvvx)

**Chart.js**
- Chart.js 4.6.3 (2026-12-06, MIT) has "scriptable options" that "accept a function which is called for each of the underlying data values". Its configuration is therefore JavaScript, not data. — [npm registry: chart.js](https://registry.npmjs.org/chart.js); [Chart.js: Options](https://www.chartjs.org/docs/latest/general/options.html)
- CVE-2020-7746 was prototype pollution in chart.js, fixed in 2.9.4. — [OSV GHSA-h68q-55jf-x68w](https://osv.dev/vulnerability/GHSA-h68q-55jf-x68w)

**Plotly**
- plotly.js 4.3.1 (2026-11-27, MIT); 3.0.0 shipped 2025-01-27 and 4.0.0 on 2026-08-24, so there were two majors in 19 months. — [npm registry: plotly.js](https://registry.npmjs.org/plotly.js)
- plotly.js ships a machine-readable attribute schema, `dist/plot-schema.json` (3.88 MB). — [jsDelivr file listing for plotly.js@4.3.1](https://data.jsdelivr.com/v1/packages/npm/plotly.js@4.3.1?structure=flat)
- Plotly text accepts an HTML subset: `sup`, `sub`, `s`, `u`, `b`, `i`, `a`, `span`, `em`, and `br`. URLs are limited by a protocol allow-list (`http:`, `https:`, `mailto:` and relative), and MathJax link hrefs are sanitized. — [plotly.js source, src/lib/svg_text_utils.js](https://cdn.jsdelivr.net/npm/plotly.js@4.3.1/src/lib/svg_text_utils.js)
- Plotly CVEs:
  - CVE-2017-1000006, XSS fixed in 1.16.0;
  - CVE-2023-46308, a CRITICAL prototype pollution fixed in 2.25.2.

  — [OSV GHSA-2fqv-h3r5-m4vf](https://osv.dev/vulnerability/GHSA-2fqv-h3r5-m4vf); [OSV GHSA-wjc4-73q6-gv3m](https://osv.dev/vulnerability/GHSA-wjc4-73q6-gv3m)

**Highcharts**
- Current release is 13.1.1 (2026-09-20); 12.0.0 shipped 2024-11-27 and 13.0.0 on 2026-06-11. The npm licence field points to highcharts.com/license. — [npm registry: highcharts](https://registry.npmjs.org/highcharts)
- Since v9, Highcharts parses option strings with DOMParser into an AST and checks them against tag, attribute and reference allow-lists. There is a `bypassHTMLFiltering` escape hatch, and Trusted Types have been supported since v9.3.2. "Function callbacks and event handlers … [are] not covered by our scope." — [Highcharts docs: Security](https://www.highcharts.com/docs/chart-concepts/security)
- On 2026-10-28 six HIGH advisories were published, fixed in 11.4.9, 12.6.1/12.6.2 and 13.1.0/13.1.1:
  - `breadcrumbs.style` keys becoming SVG event-handler attributes;
  - `javascript:` URLs in `credits.href` and in `xlink:href`;
  - HTML parsing falling back to unfiltered `innerHTML` during printing;
  - two prototype-pollution paths.

  — [OSV GHSA-35rr-xwfh-x789](https://osv.dev/vulnerability/GHSA-35rr-xwfh-x789); [OSV GHSA-65hg-cf3f-5m39](https://osv.dev/vulnerability/GHSA-65hg-cf3f-5m39); [OSV GHSA-5793-x2q3-c3q7](https://osv.dev/vulnerability/GHSA-5793-x2q3-c3q7)
- CVE-2021-29489: in v8 and earlier the options structure "was not systematically filtered for XSS vectors". — [OSV GHSA-8j65-4pcq-xq95](https://osv.dev/vulnerability/GHSA-8j65-4pcq-xq95)
- Licence:
  - a Personal Use License is granted automatically only for non-commercial, personal use;
  - commercial use, including internal business tools per a February 2026 EULA update, requires a paid Commercial License.

  — [Highcharts EULA](https://shop.highcharts.com/license-eula); [Highcharts for Education](https://www.highcharts.com/education/) (both via search summary; the EULA itself was not fetched)

**Google Charts, Datawrapper, AntV G2 and Adaptive Cards**
- Google Charts: "our terms of service do not allow you to download the google.charts.load or google.visualization code to use offline". Users' computers must reach `https://www.gstatic.com/charts/loader.js`. — [Google Charts FAQ](https://developers.google.com/chart/interactive/faq)
- Datawrapper is a hosted service. Its docs cover sharing/embedding and an API. — [Datawrapper docs](https://www.datawrapper.de/docs/)
- AntV G2:
  - G2 5.4.9 (2026-12-01, MIT) offers "functional-style, declarative APIs" via `chart.options({...})`. — [npm registry: @antv/g2](https://registry.npmjs.org/@antv%2Fg2); [What is G2](https://g2.antv.antgroup.com/en/manual/introduction/what-is-g2)
  - Encodings may be functions, for example `y: (datum) => datum.endTime - datum.startTime`. — [G2 encode docs](https://g2.antv.antgroup.com/en/manual/core/encode)
  - @antv/g2 was hit by the "Mini Shai-Hulud" npm supply-chain attack. On 2026-05-19 a compromised `atool` account published "631 malicious versions across 314 npm packages in an automated 22-minute burst" with credential-stealing `preinstall` hooks. — [OSV MAL-2026-3973](https://osv.dev/vulnerability/MAL-2026-3973)
- Microsoft Adaptive Cards (Teams) offers these chart elements in cards with `"version": "1.5"`:
  - Chart.Donut;
  - Chart.Gauge;
  - grouped vertical bar;
  - horizontal bar;
  - line;
  - pie;
  - stacked horizontal bar;
  - vertical bar.

  "Charts in Adaptive Cards are not supported in Developer Portal." — [Microsoft Learn: Charts in Adaptive Cards](https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/charts-in-adaptive-cards)
- The `adaptivecards` JS renderer is at 3.0.6 (2026-04-07, MIT). — [npm registry: adaptivecards](https://registry.npmjs.org/adaptivecards)

**Measured bundle sizes (raw bytes / gzip -9 bytes)**

All files were downloaded from jsDelivr on 2026-12-10.

| Renderer | Raw | Gzip |
|---|---|---|
| vega.min.js 6.4.0 | 521,123 | 179,588 |
| vega-core.min.js | 359,595 | 125,884 |
| vega-lite.min.js 6.5.0 | 257,954 | 81,781 |
| vega-embed.min.js 7.5.0 | 67,111 | 22,726 |
| vega-interpreter.js 2.3.2 | 9,132 | 2,960 |
| echarts.min.js 6.1.0 | 1,121,883 | 367,906 |
| echarts.simple.min.js | 500,315 | 168,853 |
| Plotly plotly.min.js 4.3.1 (full) | 4,821,291 | 1,480,652 |
| Plotly plotly-basic.min.js | 1,193,750 | 399,468 |
| chart.umd.min.js 4.6.3 | 222,343 | 74,950 |
| highcharts.js 13.1.1 | 280,199 | 102,053 |
| Highcharts accessibility module | 138,949 | 39,557 |
| plot.umd.min.js 0.6.19 | 211,860 | 69,444 |
| d3.min.js 7.9.0 (needed by Plot) | 279,706 | 92,366 |
| g2.min.js 5.4.9 | 1,088,631 | 329,851 |
| adaptivecards.min.js 3.0.6 | 334,964 | 82,721 |
| charts.min.css 1.2.0 | 60,113 | 5,835 |

— [jsDelivr: vega](https://cdn.jsdelivr.net/npm/vega@6.4.0/build/vega.min.js); [vega-lite](https://cdn.jsdelivr.net/npm/vega-lite@6.5.0/build/vega-lite.min.js); [echarts](https://cdn.jsdelivr.net/npm/echarts@6.1.0/dist/echarts.min.js); [plotly](https://cdn.jsdelivr.net/npm/plotly.js-dist-min@4.3.1/plotly.min.js); [chart.js](https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js); [highcharts](https://cdn.jsdelivr.net/npm/highcharts@13.1.1/highcharts.js); [plot](https://cdn.jsdelivr.net/npm/@observablehq/plot@0.6.19/dist/plot.umd.min.js); [g2](https://cdn.jsdelivr.net/npm/@antv/g2@5.4.9/dist/g2.min.js)

### Inferences
**Pure data vs code**
- **Function-free JSON:** Plotly figure JSON, Adaptive Cards chart elements and Mermaid's xychart/pie (see next section).
- **JSON with an embedded expression language:** Vega-Lite and Vega. They are "data" only if expression-bearing properties are excluded. Those properties include `expr`, `params` with expressions, `calculate`/`filter` transforms and `signal` references.
- **JavaScript configs with function hooks:** ECharts, Chart.js, Highcharts and G2. Highcharts and ECharts also accept HTML strings.
- **Code:** Observable Plot.

**Schemas**
- **Published JSON Schema:** Vega-Lite and Vega.
- **Proprietary machine-readable schema:** Plotly.
- **No official JSON Schema found:** ECharts, Chart.js and G2 (see Gaps).

**Viewer cost**
- Vega + Vega-Lite + vega-embed is about 846 KB raw and about 284 KB gzip; adding the interpreter costs about 3 KB gzip.
- Chart.js and Highcharts are about 75–140 KB gzip.
- ECharts full is about 368 KB gzip.
- Plotly full is about 1.48 MB gzip.

**Security**
- The Vega CVE pattern shows that a string expression language is a persistent attack surface. Six of its advisories landed in 2025 to January 2026, and three of them defeated the CSP-safe interpreter under certain conditions.
- A safe viewer would need to disallow expressions entirely at validation time, not rely on the interpreter alone. It would also need to keep Vega objects off `window`.
- vega-embed's `usermeta.embedOptions` mechanism lets a spec influence embedding options. A host must set `loader` and `ast` explicitly so that a document cannot.
- Licensing removes Highcharts (commercial EULA) and Google Charts (no self-hosting, external loader) as candidates for an open, offline-capable format viewer.

### Gaps
- I did not find an official JSON Schema for ECharts options, Chart.js configuration or G2 specs.
- I did not fetch Datawrapper's embed or format docs in detail. It appears to be a hosted tool, not a document-embeddable spec.
- I did not verify whether the open-source `adaptivecards` renderer, as opposed to Teams, renders Chart.* elements.
- I did not review vega-tooltip's HTML handling (it renders hover tooltips for Vega-Lite) for sanitization defaults.
- The Highcharts licence terms come from a search summary of the EULA, not from a direct fetch of the EULA text.

## Plain-text chart formats and "chart from table" conventions (Mermaid xychart/pie, Markdown plugins, Quarto, CSS charts)

### Takeaway
Mermaid's `xychart` (bar and line only) and `pie` are the only widely deployed plain-text chart syntaxes. They render wherever Mermaid renders, including on GitHub and GitLab. They are limited, and the 2026 Mermaid CVEs included denial-of-service bugs in the XY chart and radar renderers.

"Chart from table" in other ecosystems means one of three things:
- CSS styling of an HTML `<table>` (Charts.css);
- a code cell that runs code (Quarto);
- a plugin that embeds a JSON/YAML spec (Markdown Preview Enhanced).

### Cited Findings
- Mermaid XY chart example:
  ```
  xychart
      x-axis [jan, feb, mar, apr, may, jun, jul, aug, sep, oct, nov, dec]
      y-axis "Revenue (in $)" 4000 --> 11000
      bar [5000, 6000, 7500, 8200, 9500, 10500, 11000, 10200, 9200, 8500, 7000, 6000]
      line [5000, 6000, 7500, 8200, 9500, 10500, 11000, 10200, 9200, 8500, 7000, 6000]
  ```
  It "Presently … includes two fundamental chart types: the bar chart and the line chart". It supports `horizontal` orientation, a categorical or numeric x-axis, a legend (v11.17.0+), value labels on bars (v11.14.0+) and per-point labels (v11.16.0+). Some examples on the page still use the older `xychart-beta` keyword. — [Mermaid: XY Chart](https://mermaid.js.org/syntax/xyChart.html)
- Mermaid pie example:
  ```
  pie title Pets adopted by volunteers
      "Dogs" : 386
      "Cats" : 85
  ```
  `showData` is optional, and values "must be positive numbers greater than zero". — [Mermaid: Pie](https://mermaid.js.org/syntax/pie.html)
- Mermaid's diagram list (December 2026) also includes chart-like types: quadrantChart, sankey, radar, treemap, venn, packet, gantt, timeline and kanban. — [Mermaid: Diagram syntax navigation](https://mermaid.js.org/intro/syntax-reference.html)
- Mermaid denial-of-service advisories in the chart renderers, fixed in 11.16.1/10.9.8 (2026-08-06):
  - CVE-2026-71436, "XY Charts are vulnerable to an infinite loop DoS";
  - CVE-2026-71439, radar-diagram DoS.

  — [OSV GHSA-2v8p-3f2j-5mp7](https://osv.dev/vulnerability/GHSA-2v8p-3f2j-5mp7); [OSV GHSA-rhh3-jpg6-66xh](https://osv.dev/vulnerability/GHSA-rhh3-jpg6-66xh)
- Charts.css "is a modern CSS framework. It uses CSS utility classes to style HTML elements as charts". Data stays in semantic HTML table markup, and no script is needed. — [Charts.css](https://chartscss.org/)
- Charts.css 1.2.0 (2025-07-21, MIT) is 60,113 B raw / 5,835 B gzip. Its last release was July 2025, so it is slow-moving. — [npm registry: charts.css](https://registry.npmjs.org/charts.css); [jsDelivr file](https://cdn.jsdelivr.net/npm/charts.css@1.2.0/dist/charts.min.css)
- Quarto has native Mermaid and Graphviz support via `{mermaid}` and `{dot}` "executable cells". For PDF/DOCX output, "diagram rendering makes use of the Chrome or Edge web browser to create a high-quality PNG". — [Quarto: Diagrams](https://quarto.org/docs/authoring/diagrams.html)
- Markdown Preview Enhanced (VS Code):
  - renders Mermaid, Graphviz, Vega, WaveDrom, D2 and TikZ "locally using bundled or system-installed tools";
  - renders PlantUML via a user-configured server or local jar;
  - "Unless explicitly configured to use kroki.io, no diagram data is sent to any remote service";
  - also has "Run Code Chunk" features.

  — [Markdown Preview Enhanced README](https://cdn.jsdelivr.net/gh/shd101wyy/vscode-markdown-preview-enhanced@master/README.md)
- GitHub renders committed `.csv`/`.tsv` files as an interactive table, with the first row assumed to be the header and search filtering. It does not chart them. — [GitHub Docs: Working with non-code files](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files)

### Inferences
- A Markdown-compatible "chart from table" convention has precedent in two forms:
  - Charts.css, which styles the table itself (zero script, accessible by construction because the data is a real table);
  - spec-in-fence plugins, which carry JSON or YAML.

  No cross-tool standard exists. Each plugin (Obsidian, MPE, Quarto) uses its own fence language and keys.
- Mermaid xychart/pie are attractive for LLM writing because they share one language with diagrams. However, they lack scatter, area, stacking controls, multiple y-axes and documented hover behaviour. They would cover only the simplest v1 chart needs.

### Gaps
- I could not retrieve the obsidian-charts plugin README or docs (the site was unreachable and the GitHub mirror path failed). Its YAML keys and table-to-chart behaviour are unverified here.
- I did not find documentation on whether Mermaid xychart provides hover tooltips. Tavola's "hover detail" requirement is unverified for it.
- No cross-platform "Markdown table → chart" standard was found.

## Data tables and data embedding (GFM tables, CSV/TSV, Frictionless, CSVW, JSON rows, Arrow/Parquet, shared datasets, type inference, size limits, interactive table libraries)

### Takeaway
- GFM pipe tables carry inline text only: no block content, no types, and a strict header/delimiter rule.
- CSV is an informational RFC with no types.
- Two mature standards add types and constraints as JSON metadata: Frictionless Table Schema (v2, June 2024) and W3C CSVW (Recommendation, 2015).
- Type inference is a known source of silent data corruption, most famously Excel turning gene names into dates.
- Among interactive table libraries, TanStack is headless and tiny. Tabulator and DataTables escape text by default but offer HTML render paths. AG Grid is large and injects styles (with CSP caveats).

### Cited Findings
**Text formats and standards**
- GFM tables:
  - "Block-level elements cannot be inserted in a table";
  - "The header row must match the delimiter row in the number of cells. If not, a table will not be recognized";
  - a pipe in a cell must be escaped;
  - the table ends at the first empty line or another block-level structure.

  — [GitHub Flavored Markdown Spec, 4.10 Tables (extension)](https://github.github.com/gfm/)
- RFC 4180, "Common Format and MIME Type for Comma-Separated Values (CSV) Files", is Informational (October 2005) and registers `text/csv`. — [RFC 4180](https://www.rfc-editor.org/rfc/rfc4180)
- Frictionless Data Package v2.0 was released on June 26, 2024 (v1.0 on September 5, 2017). — [datapackage.org changelog](https://datapackage.org/overview/changelog/)
- Table Schema is "expressible in JSON", with:
  - `fields` (`type`, `format`);
  - `missingValues`;
  - `primaryKey`;
  - `foreignKeys`;
  - an optional `$schema` profile;
  - `fieldsMatch`, whose default "exact" requires data fields to match "both in number and order".

  It is designed for "handling and validating tabular data in text formats such as CSV". — [Frictionless Table Schema (v2)](https://datapackage.org/standard/table-schema/)
- CSVW's "Model for Tabular Data and Metadata on the Web" is a W3C Recommendation of 17 December 2015. The primer covers where metadata files live, conversion to RDF/JSON and per-cell annotation. — [W3C Tabular Data Model](https://www.w3.org/TR/tabular-data-model/); [W3C CSV on the Web Primer](https://www.w3.org/TR/tabular-data-primer/)
- In Vega-Lite inline data, "Arrays of primitive values are ingested as objects with a data property. Strings are parsed according to the specified format type". Named sources plus top-level `datasets` let several charts reference one dataset. — [Vega-Lite: Data](https://vega.github.io/vega-lite/docs/data.html)

**Type inference pitfalls and size limits**
- Excel "when used with default settings, is known to convert gene names to dates and floating-point numbers". About one-fifth of papers with supplementary Excel gene lists contained such errors (Ziemann et al., Genome Biology, 23 August 2016). — [Genome Biology 17:177](https://genomebiology.biomedcentral.com/articles/10.1186/s13059-016-1044-7)
- Platform size limits:
  - GitHub's CSV/TSV rendering "only works for files up to 512KB". It fails on mismatched column counts and unsupported delimiters such as semicolons. — [GitHub Docs: Rendering CSV and TSV data](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files)
  - Mermaid caps input at `maxTextSize` (default 50,000 characters) and `maxEdges` (default 500). — [Mermaid Config Schema](https://mermaid.js.org/config/schema-docs/config.html)
  - GitLab renders at most 50 Mermaid blocks per page (`MAX_MERMAID_BLOCK_LIMIT = 50`). — [GitLab source: render_sandboxed_mermaid.js](https://gitlab.com/gitlab-org/gitlab/-/raw/master/app/assets/javascripts/behaviors/markdown/render_sandboxed_mermaid.js)

**Parsers for large or binary data**
- apache-arrow 21.2.0 (2026-07-21, Apache-2.0): Arrow.es2015.min.js is 192,563 B raw / 51,465 B gzip.
- parquet-wasm 0.9.0 (2026-09-25, MIT OR Apache-2.0).
- PapaParse 5.7.1 (CSV parser): 19,012 B raw / 6,887 B gzip.

— [npm registry: apache-arrow](https://registry.npmjs.org/apache-arrow); [parquet-wasm](https://registry.npmjs.org/parquet-wasm); [papaparse](https://registry.npmjs.org/papaparse); [jsDelivr Arrow build](https://cdn.jsdelivr.net/npm/apache-arrow@21.2.0/Arrow.es2015.min.js)

**Interactive table libraries**
- TanStack Table core 9.3.1 (2026-10-12, MIT) describes itself as "Headless UI for building powerful tables & datagrids for TS/JS". v9.0.0 shipped 2026-08-04. — [npm registry: @tanstack/table-core](https://registry.npmjs.org/@tanstack%2Ftable-core)
- Tabulator 6.7.1 (2026-10-22, MIT):
  - text formatters (plaintext, textarea, money, email, link) "have the data sanitized first to escape any potentially harmful HTML";
  - an `html` formatter exists;
  - tabulator.min.js is 455,489 B raw / 103,514 B gzip.

  — [Tabulator: Formatters](https://tabulator.info/docs/6.3/format); [npm registry](https://registry.npmjs.org/tabulator-tables)
- DataTables 3.1.7 (2026-12-09, MIT):
  - recommends `DataTable.render.text()` / `render.number()` to prevent XSS;
  - had CVE-2021-23445 (XSS) and CVE-2020-28458 (prototype pollution);
  - dataTables.min.js is 124,118 B raw / 42,417 B gzip.

  — [DataTables: Security](https://datatables.net/manual/security); [OSV GHSA-h73q-5wmj-q8pj](https://osv.dev/vulnerability/GHSA-h73q-5wmj-q8pj)
- AG Grid Community 37.0.0 (2026-12-09, MIT) ships a major version roughly every six months (35.0.0 on 2025-12-10, 36.0.0 on 2026-06-24).
  - Its themes inject CSS that "by default … requires a style-src 'unsafe-inline'" unless a `styleNonce` or static CSS is used.
  - It had CVE-2024-38996 and CVE-2024-39001 (prototype pollution).
  - The no-style bundle is 1,646,017 B raw / 450,871 B gzip.

  — [AG Grid: Security](https://www.ag-grid.com/javascript-data-grid/security/); [npm registry](https://registry.npmjs.org/ag-grid-community); [OSV GHSA-876p-c77m-x2hc](https://osv.dev/vulnerability/GHSA-876p-c77m-x2hc)
- The WAI-ARIA sortable table example puts `aria-sort` on the currently sorted column header, wraps sortable header text in a `<button>`, and appends an off-screen description of sorting to the caption. — [W3C APG: Sortable Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)

### Inferences
- A CSV (or TSV) fenced block with a header row, plus an optional small type declaration, would cover "data in the document" for charts. The type declaration could be a subset of Frictionless Table Schema: field name, type, format and missing values.
- Explicit types avoid both GFM's typelessness and the Excel-style inference trap. Frictionless is lighter and JSON-native, while CSVW is RDF-oriented.
- GFM pipe tables suit display tables but cannot hold multi-line cells or block content. A typed CSV block is the natural single source for "a dataset charted several times". This mirrors Vega-Lite's named `datasets`.
- Arrow and Parquet are binary. They are not plain-text or diffable, so they fit only an optional, declared external-data path, which the requirements already put behind reader approval.
- Sorting and hover for v1 tables need little code. A headless core (TanStack, about 7 KB entry file measured) or a small in-house component that renders text-only cells and follows the APG pattern avoids the HTML-formatter and CSP-style issues of the bigger grids.

### Gaps
- I did not verify Vega-Lite's exact `format.parse` type-inference defaults or other libraries' CSV type-inference rules.
- I measured only the TanStack entry file (7,250 B). The full core size was not measured.
- No primary source was retrieved on practical size limits for inline data in Vega-Lite or other renderers, beyond the platform caps above.

## Diagram-as-text languages (Mermaid, D2, Graphviz, PlantUML, Structurizr, Pikchr, nomnoml, BPMN, Excalidraw/tldraw, Kroki): expressiveness, stability, rendering and footprint

### Takeaway
Mermaid has the broadest diagram vocabulary and platform reach (GitHub and GitLab). However:
- it changes defaults across majors: v12 (2026-09-10) switched default layout to ELK and restyled diagrams;
- architecture diagrams are still `-beta`;
- the single-file build is about 1.66 MB gzip.

The alternatives compare as follows:
- **D2:** clean, but pre-1.0 and very heavy in the browser (about 4.9 MB gzip of WASM).
- **Graphviz (WASM):** mature but low-level.
- **PlantUML:** now has an in-browser JS build, but its server mode keeps producing file-access CVEs.
- **Structurizr DSL:** can run scripts.
- **Pikchr:** explicitly safe but niche.
- **Kroki:** a server, which conflicts with offline viewing.

### Cited Findings
**Mermaid**
- Current release is 12.4.1 (2026-12-01, MIT), with 13.0.0-beta.5 published 2026-12-04. Major-version dates:
  - 9.0.0: 2022-04-07;
  - 10.0.0: 2023-02-21;
  - 11.0.0: 2024-08-23;
  - 12.0.0: 2026-09-10.

  — [npm registry: mermaid](https://registry.npmjs.org/mermaid)
- Mermaid 12.0.0 is a breaking release:
  - "ships ELK as the bundled default layout engine, a new redux-color / neo default appearance";
  - "Existing flowcharts, state and class diagrams will re-lay out and recolour; add layout: dagre, theme: default and look: classic … to keep the old look";
  - requires ES2024, Safari 17.4+ and Node 22.12+;
  - the IIFE build "grows by roughly 500 kB gzipped".

  — [Mermaid 12.0.0 release notes (newreleases.io mirror of the GitHub release)](https://newreleases.io/project/github/mermaid-js/mermaid/release/mermaid@12.0.0); [Mermaid: Flowchart, "Default theme, look and layout (v12.0.0+)"](https://mermaid.js.org/syntax/flowchart.html)
- Mermaid's 34 syntax pages (December 2026) are:
  - agentflow (new in v12), architecture, block, c4, classDiagram, cynefin;
  - entityRelationshipDiagram, eventmodeling, flowchart, gantt, gitgraph, grid-layout;
  - ishikawa, kanban, mindmap, packet, pie, quadrantChart;
  - radar, requirementDiagram, sankey, sequenceDiagram, stateDiagram, swimlanes;
  - timeline, treeView, treemap, usecase, userJourney, venn;
  - wardley, xyChart, zenuml (plus an all-examples page).

  — [Mermaid docs navigation](https://mermaid.js.org/intro/syntax-reference.html); [Agentflow (v12.0.0+)](https://mermaid.js.org/syntax/agentflow.html)
- Mermaid architecture diagram example:
  ```
  architecture-beta
      group api(cloud)[API]
      service db(database)[Database] in api
  ```
  "Architecture diagrams are in beta … the syntax may still change in a backwards-incompatible way". They have been available since v11.1.0 and use icon names. — [Mermaid: Architecture](https://mermaid.js.org/syntax/architecture.html)
- Block diagrams now use the `block` keyword. C4 diagram wrapping defaults changed in v11.17.1. — [Mermaid: Block](https://mermaid.js.org/syntax/block.html); [Mermaid: C4](https://mermaid.js.org/syntax/c4.html)
- Syntax fragility: "Unknown words and misspellings will break a diagram, while parameters silently fail". The word `end` can break flowcharts and sequence diagrams. Frontmatter YAML and `%%{ }%%` directives can reconfigure a diagram before rendering. — [Mermaid: Diagram Syntax](https://mermaid.js.org/intro/syntax-reference.html)
- Mermaid's dependencies include:
  - dompurify, @braintree/sanitize-url, katex, marked;
  - elkjs, cytoscape (+ cose-bilkent, fcose), d3, dagre-d3-es;
  - roughjs and others.

  — [npm registry: mermaid@12.4.1](https://registry.npmjs.org/mermaid/12.4.1)
- Measured size: dist/mermaid.min.js (all diagrams plus ELK) is 5,757,583 B raw / 1,659,473 B gzip. The ESM entry (mermaid.esm.min.mjs) is 31,088 B and lazy-loads from 218 chunks (25.9 MB raw in total across all chunks). — [jsDelivr mermaid@12.4.1](https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.min.js); [jsDelivr file listing](https://data.jsdelivr.com/v1/packages/npm/mermaid@12.4.1?structure=flat)
- Headless rendering: mermaid-cli 12.2.0 (2026-11-02) has a `puppeteer ^25` peer dependency, so it drives a headless browser. Docker images are provided. — [npm registry: @mermaid-js/mermaid-cli@12.2.0](https://registry.npmjs.org/@mermaid-js%2Fmermaid-cli/12.2.0); [mermaid-cli README](https://cdn.jsdelivr.net/npm/@mermaid-js/mermaid-cli@12.2.0/README.md)
- Mermaid has a `deterministicIds` / `deterministicIDSeed` config option. — [Mermaid Config Schema](https://mermaid.js.org/config/schema-docs/config.html)
- A minimal Mermaid flowchart with accessibility metadata, in the form used in GitLab's docs:
  ```mermaid
  graph TD
      accTitle: Basic Mermaid diagram example
      accDescr: Simple flowchart showing nodes A, B, C, and D with connections between them.
    A-->B;
    A-->C;
    B-->D;
    C-->D;
  ```
  — [GitLab Docs: Markdown, Mermaid](https://docs.gitlab.com/user/markdown/)

**D2**
- Versions:
  - the language's latest tag is v0.11.0, after 0.10.1 and 0.10.0, so it is pre-1.0;
  - the npm package @terrastruct/d2 is 0.3.0 (2026-11-30, MPL-2.0), first published 2025-01-12.

  — [jsDelivr GitHub tags for terrastruct/d2](https://data.jsdelivr.com/v1/packages/gh/terrastruct/d2); [npm registry: @terrastruct/d2](https://registry.npmjs.org/@terrastruct%2Fd2)
- Measured browser footprint: d2.wasm is 11,585,917 B raw / 4,943,935 B gzip; dist/browser/index.js is 5,422,867 B raw / 4,038,177 B gzip. — [jsDelivr d2.wasm](https://cdn.jsdelivr.net/npm/@terrastruct/d2@0.3.0/dist/wasm/d2.wasm)
- D2 layout engines:
  - dagre (default, "Based on Graphviz's DOT algorithm");
  - ELK;
  - TALA, "designed specifically for software architecture diagrams".

  Some keywords work only in TALA: `top`/`left` position locking, per-container `direction`, and `near` set to another object. — [D2: Layouts](https://d2lang.com/tour/layouts)
- The TALA page now calls TALA "D2's built-in layout and edge-routing engine". TALA "evaluates deterministic seeds ([1,2,3] by default)". — [D2: TALA](https://d2lang.com/tour/tala)
- D2 themes are selected by name or numeric ID (for example `theme: Terminal` = 300) since v0.10.0, with a separate dark theme. — [D2: Themes](https://d2lang.com/tour/themes)
- D2 tooltips "are implemented with HTML title tags", and links are clickable. — [D2: Interactive](https://d2lang.com/tour/interactive)
- Illustrative D2 snippet, using documented features such as `direction` and the shapes in the D2 tour:
  ```d2
  direction: right
  web: Web app
  api: API
  db: Database {shape: cylinder}
  web -> api: HTTPS
  api -> db: SQL
  ```
  — [D2: Layouts](https://d2lang.com/tour/layouts)

**Graphviz**
- The latest stable Graphviz is 16.1.2. — [Graphviz downloads](https://graphviz.org/download/)
- The `URL`/`href` attributes produce hyperlinks in svg, cmap, imap and ps2 output. — [Graphviz: URL attribute](https://graphviz.org/docs/attrs/URL/)
- `image` "Gives the name of a file containing an image to be displayed inside a node", so it reads files. — [Graphviz: image attribute](https://graphviz.org/docs/attrs/image/)
- WASM builds:
  - @viz-js/viz 3.32.0 (2026-12-09, MIT), dist/viz.js 1,190,849 B raw / 468,700 B gzip, with API `viz.renderSVGElement("digraph { a -> b }")`;
  - @hpcc-js/wasm-graphviz 1.32.1 (Apache-2.0), 831,007 B raw / 643,851 B gzip.

  — [Viz.js API](https://viz-js.com/api/); [npm registry: @viz-js/viz](https://registry.npmjs.org/@viz-js%2Fviz); [npm registry: @hpcc-js/wasm-graphviz](https://registry.npmjs.org/@hpcc-js%2Fwasm-graphviz)

**PlantUML**
- In 2026 PlantUML gained a browser build. @plantuml/core is "PlantUML diagram rendering engine compiled to JavaScript with TeaVM. Renders … entirely in the browser, with no server and no Java", with an experimental Wasm GC build.
  - Licence is MIT, first published 2026-05-22, latest 1.2026.10 (2026-11-11).
  - plantuml.js is 3,238,458 B, plus viz-global.js at 1,445,436 B; plantuml.wasm is 4,450,251 B.

  — [npm registry: @plantuml/core](https://registry.npmjs.org/@plantuml%2Fcore); [@plantuml/core README](https://cdn.jsdelivr.net/npm/@plantuml/core@1.2026.10/README.md)
- PlantUML security profiles (since 1.2020.11):
  - UNSECURE;
  - LEGACY, the default, with "full access to local files and full access to URL";
  - INTERNET, with no local files but any URL on ports 80/443;
  - ALLOWLIST;
  - SANDBOX, with no file or URL access and allowlists ignored.

  Allowlists use `plantuml.allowlist.path`, `plantuml.include.path` and `plantuml.allowlist.url`. — [PlantUML: Security](https://plantuml.com/security)

**Structurizr DSL**
- `!script` runs inline or file scripts in Groovy, Kotlin, Ruby or JavaScript. `!include <file|directory|url>` and `workspace extends <file|url>` pull remote DSL. — [Structurizr: Scripts](https://docs.structurizr.com/dsl/scripts); [Structurizr: Includes](https://docs.structurizr.com/dsl/includes); [Structurizr: Language reference](https://docs.structurizr.com/dsl/language)
- In the browser-based DSL editor (playground and server):
  - `!script`, `!plugin`, `!docs` and `!adrs` are unavailable;
  - `!include` and `extends` are limited to "HTTP(S) URLs only";
  - images and icons are limited to HTTP(S) URLs with CORS headers or data URIs.

  — [Structurizr: DSL parser](https://docs.structurizr.com/dsl/parser)

**Pikchr, nomnoml, BPMN, Excalidraw and tldraw**
- Pikchr: "safe for use in internet-facing applications. Hostile Pikchr scripts cause no harm (apart from generating ugly diagrams)". It is a PIC-like language under a 0-clause BSD licence. — [Pikchr home](https://pikchr.org/home/doc/trunk/homepage.md)
- nomnoml 1.7.0 (2024-12-14, MIT) has had no release in about two years, so it is possibly stale. It renders SVG or Canvas, attaches `data-name` to SVG nodes, and is 71,815 B raw / 13,514 B gzip. — [npm registry: nomnoml](https://registry.npmjs.org/nomnoml); [nomnoml README](https://cdn.jsdelivr.net/npm/nomnoml@1.7.0/README.md)
- BPMN: bpmn-js 18.33.1 (2026-11-20) uses an MIT-style licence with a condition: the bpmn.io watermark "MUST NOT be removed or changed … must stay fully visible". The viewer is 186,368 B raw / 51,837 B gzip. — [bpmn-js LICENSE](https://cdn.jsdelivr.net/npm/bpmn-js@18.33.1/LICENSE)
- Excalidraw files are plaintext JSON with `type: "excalidraw"`, `version`, `source`, `elements`, `appState` and `files`. @excalidraw/excalidraw is 0.18.1 (2026-04-20, MIT). — [Excalidraw JSON schema](https://docs.excalidraw.com/docs/codebase/json-schema); [npm registry](https://registry.npmjs.org/@excalidraw%2Fexcalidraw)
- tldraw 5.7.0 (2026-12-02): "The SDK will work in production only when provided with a valid and active license key". The options are a 100-day trial, a commercial licence, or a hobby licence for non-commercial projects. — [tldraw license](https://tldraw.dev/community/license); [npm registry: tldraw](https://registry.npmjs.org/tldraw)

**Kroki**
- Kroki offers "a unified API to create diagrams" for:
  - BlockDiag (and SeqDiag, ActDiag, NwDiag, PacketDiag, RackDiag), BPMN, Bytefield;
  - C4 (PlantUML), D2, DBML, Ditaa, Erd, Excalidraw;
  - GoAT, GraphViz, Lini, Mermaid, Nomnoml, Pikchr;
  - PlantUML, Structurizr, Svgbob, Symbolator, TikZ, UMlet;
  - Vega, Vega-Lite, WaveDrom and WireViz.

  — [kroki.io](https://kroki.io/)
- Kroki safe modes are UNSAFE, SAFE and SECURE. "By default, Kroki is running in SECURE mode", which "prevents attempts to read files from the file system or from the network" and blocks PlantUML `!include`/`!includeurl`. — [Kroki: Configuration](https://docs.kroki.io/kroki/setup/configuration/)

### Inferences
**Expressiveness for Tavola's three v1 diagram kinds**
- Flow: Mermaid flowchart, D2, Graphviz, PlantUML activity and Pikchr all cover it.
- Sequence: Mermaid sequenceDiagram and PlantUML (D2 also has sequence diagrams, not verified here).
- Architecture: Mermaid `architecture-beta` (unstable syntax) or C4, D2 (strongest here, especially with TALA), and Structurizr. Structurizr should be excluded because of `!script`.

**Layout determinism**
- Layout is not stable across renderer majors. Mermaid 12 re-lays out and recolours existing diagrams by default, and further majors are coming (13.0.0-beta).
- A viewer must pin the renderer version per document-format version, or accept that the same file renders differently over time. TALA's deterministic seeds and Mermaid's `deterministicIds` help within a version, not across versions.

**Footprint ranking (gzip)**
- Pikchr and nomnoml: tens of KB at most (Pikchr's WASM size was not measured).
- Graphviz WASM: about 470–640 KB.
- Mermaid: about 1.66 MB as a single file, less with lazy ESM chunks.
- PlantUML JS: about 4.7 MB raw before compression.
- D2: about 4.9 MB of WASM.

**Headless rendering**
- Mermaid needs a browser (puppeteer).
- D2, Graphviz and Pikchr are native binaries or WASM.
- PlantUML runs on Java, or now TeaVM JS.

**Diffability**
- All text DSLs (Mermaid, D2, DOT, PlantUML, Pikchr, nomnoml) are line-oriented and diff well.
- BPMN XML and Excalidraw/tldraw JSON carry coordinates and machine IDs, so they diff poorly and are not "written as text" in the authoring sense.

### Gaps
- I could not confirm TALA's current licensing or pricing in December 2026. Historically it was a separately licensed proprietary engine, and the docs now call it "built-in". Whether TALA ships in the open-source D2 WASM is unverified.
- I found no published study of Graphviz or D2 layout stability across versions.
- Pikchr's WASM or JS bundle size was not measured. Pikchr release activity was not checked.
- The release date of D2 v0.11.0 was not retrieved.

## Renderer vulnerabilities, incidents and platform mitigations (Mermaid, Vega, Plotly, ECharts, PlantUML, Graphviz, Highcharts; GitHub, GitLab, others)

### Takeaway
Every widely used renderer that turns text into SVG/HTML has a steady CVE stream, and 2026 was especially active:
- Mermaid: nine advisories in 2026;
- Highcharts: six HIGH advisories on one day;
- DOMPurify, which Mermaid depends on: 27 advisories in 2026;
- PlantUML: a sandbox-profile bypass in November 2026;
- Vega: interpreter bypasses.

The proven platform mitigation is the one GitHub and GitLab use: render untrusted diagram source in an isolated iframe and delegate link navigation to the host after validation. GitLab documents its controls in code: `sandbox="allow-scripts"` only, plus caps on block count and link chaining.

### Cited Findings
**Mermaid advisories (OSV)**
- CVE-2021-35513, CVE-2021-43861 and CVE-2022-31108 (CSS injection).
- A 2024 advisory for prototype pollution in Mermaid's bundled DOMPurify (fixed 10.9.3).
- CVE-2025-54880: XSS via architecture-diagram `iconText` passed to d3 `html()` "in the default configuration".
- CVE-2025-54881: sequence-diagram labels with KaTeX passed to `innerHTML`.
- 2026-05-11 (fixed 11.15.0/10.9.6):
  - CVE-2026-41148 and CVE-2026-41149 (classDef CSS/HTML injection escaping the SVG);
  - CVE-2026-41159 (config CSS injection);
  - CVE-2026-41150 (Gantt infinite-loop DoS).
- 2026-08-06 (fixed 11.16.1/10.9.8):
  - CVE-2026-50159 (CSS injection affecting sibling elements);
  - CVE-2026-71437 and CVE-2026-71438 (prototype pollution);
  - CVE-2026-71436 and CVE-2026-71439 (XY and radar DoS).

— [OSV: GHSA-8gwm-58g9-j8pw](https://osv.dev/vulnerability/GHSA-8gwm-58g9-j8pw); [GHSA-7rqq-prvp-x9jh](https://osv.dev/vulnerability/GHSA-7rqq-prvp-x9jh); [GHSA-ghcm-xqfw-q4vr](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr); [OSV npm mermaid list](https://osv.dev/list?ecosystem=npm&q=mermaid)

**Mermaid's own controls**
- `securityLevel` levels:
  - `strict` (default): "HTML tags in the text are encoded and click functionality is disabled";
  - `antiscript`: HTML allowed, scripts removed, clicks enabled;
  - `loose`: HTML and clicks allowed;
  - `sandbox`: "all rendering takes place in a sandboxed iframe".

  — [Mermaid: Usage, securityLevel](https://mermaid.js.org/config/usage.html)
- Flowchart `click` "can lead to either a javascript callback or to a link". It is "disabled when using securityLevel='strict'". Sequence diagrams support actor `links` popup menus with JSON link maps. — [Mermaid: Flowchart](https://mermaid.js.org/syntax/flowchart.html); [Mermaid: Sequence diagrams](https://mermaid.js.org/syntax/sequenceDiagram.html)
- The `secure` config default is `["secure", "securityLevel", "startOnLoad", "maxTextSize", "suppressErrorRendering", "maxEdges"]`. These keys "can only be changed via call to mermaid.initialize", which "prevents malicious graph directives from overriding a site's default security". — [Mermaid Config Schema](https://mermaid.js.org/config/schema-docs/config.html)

**Dependencies and downstream renderers**
- DOMPurify, latest 3.5.1 (2026-12-02), had 27 advisories published between 2026-03-03 and 2026-12-03, two of them HIGH. Examples:
  - GHSA-87xg-pxx2-7hvx, "XSS via selectedcontent re-clone";
  - GHSA-hrxw-jjj6-2g2j, a SAFE_FOR_TEMPLATES bypass.

  Many concern the IN_PLACE and SAFE_FOR_TEMPLATES modes. — [OSV npm dompurify list](https://osv.dev/list?ecosystem=npm&q=dompurify); [npm registry: dompurify](https://registry.npmjs.org/dompurify)
- Downstream inheritance: Excalidraw 0.18.0 was vulnerable to XSS via Mermaid sequence-diagram KaTeX labels, through its Mermaid conversion dependency, and was fixed in 0.18.1. — [OSV GHSA-39h7-pwv7-rc3x](https://osv.dev/vulnerability/GHSA-39h7-pwv7-rc3x)
- KaTeX, which Mermaid uses, had 2024 advisories for URL-protocol and `\includegraphics` escaping and a 2025 advisory for `\htmlData` attribute validation. — [OSV npm katex list](https://osv.dev/list?ecosystem=npm&q=katex)

**PlantUML, Graphviz and server-side renderers**
- PlantUML CVEs (NVD):
  - CVE-2022-1231: XSS via embedded SVG;
  - CVE-2022-1379: URL restriction bypass;
  - CVE-2023-3431: improper access control;
  - CVE-2023-3432: SSRF;
  - CVE-2026-0858: stored XSS via Graphviz interactive attributes in SVG output, fixed 1.2026.0.
- CVE-2026-137955 (2026-11-27) affects "PlantUML through 1.2026.10, including PlantUML Server". It "allows unauthenticated attackers to bypass SANDBOX and INTERNET security profiles via Graphviz node attributes" such as `image`/`shapefile` in `@startdot` diagrams, enabling local file read.

— [NVD CVE-2026-137955](https://nvd.nist.gov/vuln/detail/CVE-2026-137955); [NVD CVE-2022-1231](https://nvd.nist.gov/vuln/detail/CVE-2022-1231); [OSV GHSA-hrvf-g648-rf3m](https://osv.dev/vulnerability/GHSA-hrvf-g648-rf3m)
- GitLab CVE-2023-3500: "A reflected XSS was possible when creating specific PlantUML diagrams". Discourse CVE-2026-33395: the discourse-graphviz plugin allowed stored XSS "through DOT graph definitions … For instances with CSP disabled only". — [NVD CVE-2023-3500](https://nvd.nist.gov/vuln/detail/CVE-2023-3500); [NVD CVE-2026-33395](https://nvd.nist.gov/vuln/detail/CVE-2026-33395)
- Graphviz memory-safety CVEs include CVE-2023-46045 (out-of-bounds read via a crafted config file) and CVE-2020-18032 (buffer overflow). — [NVD CVE-2023-46045](https://nvd.nist.gov/vuln/detail/CVE-2023-46045); [NVD CVE-2020-18032](https://nvd.nist.gov/vuln/detail/CVE-2020-18032)

**GitHub**
- When GitHub's pipeline finds code blocks marked as mermaid, "we generate an iframe that takes the raw Mermaid syntax and passes it to Mermaid.js". The work is split between "GitHub's HTML pipeline and Viewscreen, our internal file rendering service".
- Non-JavaScript clients, such as API requests, "will see the original Markdown code".
- The iframe's `src` points to Viewscreen, and "User-supplied content is locked away in an iframe, where it has less potential to cause mischief".

— [GitHub Blog: Include diagrams in your Markdown files with Mermaid (Feb 2022)](https://github.blog/developer-skills/github/include-diagrams-markdown-files-mermaid/)
- GitHub renders `mermaid`, `geojson`, `topojson` and ASCII `stl` code blocks in issues, discussions, PRs, wikis and Markdown files. Its docs say how to check which Mermaid version GitHub uses. — [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)
- On whether the iframe uses a separate origin: GitHub's blog says only "iframe … Viewscreen service". A PlantUML-project integration proof of concept states that GitHub "executes untrusted renderers inside an isolated <iframe> on a separate origin. Communication happens via postMessage", naming `render.githubusercontent.com`. I found no official GitHub statement of the exact hostname. — [PlantUML × GitHub Integration PoC](https://cdn.jsdelivr.net/npm/@plantuml/core@1.2026.6/github-integration-poc.html)

**GitLab**
GitLab's Mermaid renderer source sets:
- `SANDBOX_ATTRIBUTES = 'allow-scripts'`, so there is no `allow-same-origin` and the frame has an opaque origin;
- `MAX_MERMAID_BLOCK_LIMIT = 50` per page;
- `MAX_CHAR_LIMIT = 2000`;
- a 30-`&` "Chaining of links" threshold that diverts a block to a lazy path.

It also handles links and theming:
- "Link clicks inside the sandboxed iframe are delegated to the parent because links can't open from within the sandbox. Validate the URL here, outside the reach of the diagram source".
- The iframe points to a versioned sandbox route (`sandboxMermaidV12Path`) with a dark-mode variant.

— [GitLab source: render_sandboxed_mermaid.js](https://gitlab.com/gitlab-org/gitlab/-/raw/master/app/assets/javascripts/behaviors/markdown/render_sandboxed_mermaid.js); [GitLab MR 74414 "Render GFM Mermaid diagrams in a sandboxed iframe"](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/74414)
- "GitLab supports Mermaid version 12". On self-managed instances, a `Cross-Origin-Resource-Policy` of `same-site`/`same-origin` makes "Mermaid diagrams silently fail to render". GitLab also supports PlantUML and Kroki. — [GitLab Docs: Markdown](https://docs.gitlab.com/user/markdown/)

**Other Markdown apps**
- Joplin, an Electron Markdown app, had remote-code-execution CVEs, including CVE-2024-49362, "Remote Code Execution on click of <a> Link in markdown preview". — [OSV GHSA-hff8-hjwv-j9q7](https://osv.dev/vulnerability/GHSA-hff8-hjwv-j9q7)

### Inferences
- Under the default `strict` level, Mermaid's 2025–2026 issues still produced XSS, HTML/CSS injection that escapes the SVG, prototype pollution and DoS. Sanitization-in-library is therefore not a sufficient boundary.
- The GitHub/GitLab pattern of sandboxed iframes is the evidence-backed baseline for a viewer. In GitLab's version the iframe has no same-origin, the host keeps a postMessage size protocol, and links open only via host-side validation.
- A Tavola viewer could add:
  - a CSP inside the frame with no network (`default-src 'none'`, no `connect-src`);
  - caps on input size, block count and edges;
  - render timeouts to bound DoS.
- Server-side rendering (Kroki, PlantUML server) moves the risk to SSRF and local-file-read. CVE-2026-137955 shows that even the SANDBOX profile was bypassable in November 2026. Client-side WASM or JS renderers in a network-less sandbox avoid that class entirely.
- Renderer dependencies are part of the attack surface. The Excalidraw-via-Mermaid case and the @antv/g2 supply-chain compromise both show this, so pinning versions and reviewing updates matters.

### Gaps
- I found no primary documentation on how Notion or Obsidian isolate Mermaid rendering (sandboxing, securityLevel). Their mitigations remain unverified.
- GitHub's exact Viewscreen origin and iframe `sandbox` attributes are not officially documented in the sources found.
- The meaning of GitLab's `MAX_CHAR_LIMIT = 2000` (lazy-load threshold or hard cap) was not fully traced in the code excerpt.

## Accessibility: text alternatives, ARIA, data-table fallbacks, colour and WCAG guidance for SVG charts and diagrams

### Takeaway
Each renderer exposes a different text-alternative hook:
- Mermaid: `accTitle`/`accDescr`, which become `<title>`/`<desc>` plus `aria-labelledby`/`aria-describedby`;
- Vega/Vega-Lite: `description`, which becomes `aria-label`, plus automatic ARIA roles;
- Highcharts: a full accessibility module with keyboard navigation and a data-table export.

W3C guidance for charts and diagrams calls for a short text alternative plus a long description. Data tables are the canonical long description for charts. WCAG requires 3:1 contrast for graphical objects and no colour-only encoding.

### Cited Findings
- Mermaid:
  - sets `aria-roledescription` to the diagram type;
  - turns `accTitle` (single line) and `accDescr` into `<title>`/`<desc>` elements with `aria-labelledby`/`aria-describedby` on the SVG.

  — [Mermaid: Accessibility Options](https://mermaid.js.org/config/accessibility.html)
- Vega:
  - config `description` "determines the aria-label attribute for the container element of a Vega view" (≥ 5.10);
  - for marks, "Vega will automatically generate ARIA 'role' and 'roleDescription' attributes for container SVG <g> elements";
  - `aria: false` sets `aria-hidden`.

  — [Vega: Config](https://vega.github.io/vega/docs/config/); [Vega: Marks](https://vega.github.io/vega/docs/marks/)
- Vega-Lite marks have `aria` (boolean) and `description`, which sets `aria-label` (SVG output only). — [Vega-Lite: Mark](https://vega.github.io/vega-lite/docs/mark.html)
- Highcharts: "Every Highcharts license includes our Accessibility module". It uses "the WCAG 2.2 standard as our guideline" and provides:
  - text descriptions, keyboard navigation and ARIA roles;
  - `linkedDescription` / `caption`;
  - export-data for "viewing the chart as a data table".

  — [Highcharts: Accessibility module](https://www.highcharts.com/docs/accessibility/accessibility-module)
- W3C WAI complex images: graphs, charts, flow charts and org charts need "a two-part text alternative": a short description plus a long description that is "a textual representation of the essential information". It recommends making long descriptions available to everyone. — [W3C WAI Images Tutorial: Complex Images](https://www.w3.org/WAI/tutorials/images/complex/)
- WCAG 2.2 SC 1.4.11 (Non-text Contrast): "Graphical Objects: Parts of graphics required to understand the content" need "a contrast ratio of at least 3:1 against adjacent color(s)". — [Understanding SC 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- WCAG 2.2 SC 1.4.1 (Use of Color) lists technique G111, "Using color and pattern". It lists failure F13: "a chart that conveys information by color … and a text alternative that does not include information that is conveyed by color differences". — [Understanding SC 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)
- Sortable data tables should expose `aria-sort` on the sorted header and use buttons for sort controls (APG). — [W3C APG: Sortable Table](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)
- GitLab's documented Mermaid example includes `accTitle` and `accDescr`, so platforms already promote these keywords. — [GitLab Docs: Markdown](https://docs.gitlab.com/user/markdown/)
- D2 tooltips use HTML `title` tags with "basic support for text formatting". — [D2: Interactive](https://d2lang.com/tour/interactive)

### Inferences
- A format-level contract of required `title` + `description` on every chart and diagram maps cleanly onto both major renderers: Mermaid `accTitle`/`accDescr` and Vega-Lite `description`/`title`. The viewer can also auto-generate the WAI "long description" for charts as a data table from the same embedded dataset, which Highcharts' export-data shows is expected practice.
- A validator can enforce several WCAG-relevant checks at authoring time:
  - title and description present;
  - palette contrast of at least 3:1 against the background;
  - a pattern or direct labelling whenever series are distinguished by colour (G111/F13).

### Gaps
- I did not retrieve a primary source on specific colour-vision-deficiency-safe palettes (for example Okabe–Ito or viridis). I also did not retrieve the default palettes of Vega-Lite, Mermaid or ECharts and their CVD safety.
- No source was found on screen-reader navigation of Mermaid diagram internals (nodes and edges) beyond the title and description.
- Observable Plot, ECharts and D2 accessibility features beyond the above were not researched.

## Theming hooks: how a document-level brand theme could style charts and diagrams without per-block styling

### Takeaway
All major renderers take a theme object, but their models differ:
- Vega/Vega-Lite: a JSON `config`, the cleanest fit;
- Mermaid: only the `base` theme is customisable, via `themeVariables`, which accept hex colours only;
- ECharts: a registered theme object;
- Plotly: a `template`;
- D2: themes chosen by name or ID.

A Tavola theme would need a small token set, such as palette, fonts, background and foreground, mapped into each renderer's config by the viewer.

### Cited Findings
- Vega: "A config object defines default visual values to set a visualization's theme … Different configuration files can be used to 'theme' charts". It also supports `locale` for number and date formatting (≥ 5.12). — [Vega: Config](https://vega.github.io/vega/docs/config/)
- Vega-Lite `config` groups axis, header, legend, mark, style and other settings. — [Vega-Lite: Config](https://vega.github.io/vega-lite/docs/config.html)
- vega-embed bundles Vega Themes, but these are "Experimental: themes are not stable yet … we may update themes with minor version updates". — [vega-embed README](https://cdn.jsdelivr.net/npm/vega-embed@7.5.0/README.md)
- Mermaid:
  - "base - This is the only theme that can be modified";
  - customisation is via `themeVariables` (for example `primaryColor`, `primaryTextColor`, `lineColor`) in frontmatter or `initialize`;
  - "The theming engine will only recognize hex colors and not color names";
  - `darkMode` changes derived colours.

  — [Mermaid: Theming](https://mermaid.js.org/config/theming.html)
- Mermaid 12 changed defaults to the redux-color theme and neo look. The neo look paints gradients when `useGradient` is set, and a custom `nodeBorder` on `base` disables it. An unrecognised theme name now resolves to the default theme. — [Mermaid 12.0.0 release notes (mirror)](https://newreleases.io/project/github/mermaid-js/mermaid/release/mermaid@12.0.0); [Mermaid: Diagram syntax, Layout and look](https://mermaid.js.org/intro/syntax-reference.html)
- ECharts: `echarts.init(dom, 'dark')`; `echarts.registerTheme('vintage', theme)`; themes can be made in the theme builder. — [ECharts Handbook: Style](https://echarts.apache.org/handbook/en/concepts/style/)
- Plotly templates have `layout` and `data` parts that act as defaults. Built-ins include `plotly_white`, `plotly_dark`, `ggplot2`, `seaborn` and `simple_white`. — [Plotly: Theming and templates](https://plotly.com/python/templates/)
- D2 accepts `theme` and `dark-theme` by name or numeric ID (since v0.10.0), via the CLI or in-diagram config. — [D2: Themes](https://d2lang.com/tour/themes)
- AG Grid themes inject CSS at runtime, which needs `unsafe-inline` styles or a nonce, or else static CSS files. — [AG Grid: Security](https://www.ag-grid.com/javascript-data-grid/security/)
- PlantUML's browser build ships a themes module (themes.js, 326,408 B). — [jsDelivr listing @plantuml/core](https://data.jsdelivr.com/v1/packages/npm/@plantuml/core@1.2026.10?structure=flat)

### Inferences
- A viewer-side mapping layer is feasible:
  - Tavola tokens → Vega-Lite `config` (range.category palette, font, axis and title colours);
  - Tavola tokens → Mermaid `base` + `themeVariables`, after converting colours to hex;
  - Tavola tokens → a D2 theme ID, or overrides if D2 supports them (not verified).
- Documents should not carry per-block theme overrides that could re-enable risky options. For example, Mermaid frontmatter can change config, though `secure` keys block the security-relevant ones.
- Renderer-default changes, such as Mermaid 12's neo look and vega-themes being "experimental", are a reason to have the viewer always supply an explicit theme rather than inherit library defaults.

### Gaps
- I did not verify whether D2 supports arbitrary custom theme colours (as opposed to the built-in catalogue).
- Highcharts theme mechanics (`setOptions`) were not fetched.
- I found no source comparing how faithfully one brand palette renders across these libraries.

## LLM generation reliability: NL-to-visualisation and text-to-diagram evidence, failure modes and validation

### Takeaway
VisPlotBench (ICLR 2026) is the only benchmark found that compares Vega-Lite and Mermaid directly.
- GPT-4.1's first-pass execution success was 84.5% for Vega-Lite, 68.7% for Mermaid and 64.3% for Python plotting code.
- With three rounds of error-message self-debugging, these rose to 96.1%, 93.9% and 84.2%.
- Mermaid failures are mostly syntax errors; Vega-Lite failures are mostly type and parse errors.

Newer end-to-end benchmarks (VisCodeBench, Nov 2026) find that execution is "near-solved" for strong systems. The open problem is now data fidelity: the right data and the right chart.

### Cited Findings
**VisPlotBench (VisCoder2, ICLR 2026)**
- VisPlotBench has 888 tasks across eight languages: Python, Vega-Lite (129 tasks), LilyPond, Mermaid (131), SVG, LaTeX, Asymptote and HTML. The metric is execution pass rate. "GPT-4.1 achieves 63.4% overall … strongly on … Vega-Lite, SVG, and HTML, all above 84%". "Vega-Lite and HTML are close to saturation for most models". — [VisCoder2 (arXiv 2510.23642v2, ICLR 2026)](https://arxiv.org/html/2510.23642v2)
- Execution pass rates, normal → after self-debug round 3, from Tables 25 and 26:

  | Model | Vega-Lite | Mermaid | Python | SVG | LaTeX |
  |---|---|---|---|---|---|
  | GPT-4.1 | 84.5 → 96.1 | 68.7 → 93.9 | 64.3 → 84.2 | 92.3 → 95.4 | 31.3 → 66.1 |
  | GPT-4.1-mini | 84.5 → 96.9 | 51.9 → 94.7 | — | — | — |
  | Qwen2.5-Coder-32B | 83.0 → 89.9 | — | — | — | — |
  | VisCoder2-32B | 94.6 → 96.1 | — | — | — | — |

  — [VisCoder2 appendix D, Tables 25–26](https://arxiv.org/html/2510.23642v2)
- Error taxonomy for GPT-4.1:
  - Mermaid initial failures: SyntaxError 32, UnknownDiagramError 4, StructureError 2, TypeError 2, YAMLException 1;
  - Vega-Lite initial failures: TypeError 9, ParseError 8, JSONDecodeError 1, RenderingError 1.

  Self-debug fixes "shallow errors such as missing tokens or invalid arguments". However, "renderer failures such as Vega-Lite rendering errors (2 to 2) … often persist". — [VisCoder2 Tables 16 and 18, §6.3](https://arxiv.org/html/2510.23642v2)
- The paper's cross-language view: "In declarative languages like Vega-Lite and HTML, clear structural rules and diagnostics allow most models to reach near-saturated execution within one or two rounds. In execution-driven languages such as Python and Mermaid, rich runtime diagnostics provide actionable signals". — [VisCoder2 appendix](https://arxiv.org/html/2510.23642v2)

**Other NL-to-visualisation benchmarks**
- VisCodeBench (arXiv, 2026-11-02) has 2,672 samples and evaluates Codex, Claude Code and LIDA. "While basic execution is near-solved for strong systems, no system comes close to reproducing the reference data, with the best displayed data similarity reaching only 0.81 and falling to 0.69 on our hardest subset". "ClaudeCode-Opus-4.7 improv[es] chart correctness by around 5 points over Codex-GPT-5". — [VisCodeBench (arXiv 2611.02353)](https://arxiv.org/abs/2611.02353)
- VisEval (Microsoft; IEEE VIS 2024, Best Paper per search summary) has 2,524 queries over 146 databases. It evaluates Python visualisation code on validity, legality and readability, with a GPT-4V readability judge validated against experts. Reported failures include code execution failures, incorrect data transformations, illegal sorting and text overflowing the canvas. — [VisEval (arXiv 2407.00981)](https://arxiv.org/abs/2407.00981); [IEEE VIS 2024 program entry](https://aa.ieeevis.org/year/2024/program/paper_v-full-1332.html); [microsoft/VisEval](https://github.com/microsoft/viseval)
- Text2Vis (EMNLP 2025) has 1,985 samples, 20+ chart types and 11 models. Its actor–critic refinement raised GPT-4o's pass rate "from 26% to 42%". — [Text2Vis (arXiv 2507.19969)](https://arxiv.org/abs/2507.19969); [ACL Anthology 2025.emnlp-main.1622](https://aclanthology.org/2025.emnlp-main.1622)
- nvBench 2.0 (2025) targets ambiguous queries: 7,878 queries, 24,076 visualisations, 780 tables and 153 domains. — [nvBench 2.0 (arXiv 2503.12880)](https://arxiv.org/abs/2503.12880)
- An exploratory NL2Vis study found that "transforming structured tabular data into programs is effective, and it is essential to consider the table schema when formulating prompts". — [Wu et al. (arXiv 2404.17136)](https://arxiv.org/abs/2404.17136)
- PandasPlotBench (175 tasks): LLMs do well with Matplotlib and Seaborn, but "challenges persist with Plotly". — [Drawing Pandas (arXiv 2412.02764)](https://arxiv.org/abs/2412.02764)
- Earlier systems:
  - LIDA (2023): a grammar-agnostic pipeline with summarizer, goal explorer, visualization generator and infographer. Its paper evaluates reliability with a "visualization error rate" metric. — [LIDA (arXiv 2303.02927)](https://arxiv.org/abs/2303.02927); [LIDA README](https://cdn.jsdelivr.net/gh/microsoft/lida@main/README.md)
  - ChartGPT (2023): step-by-step reasoning for abstract NL. — [ChartGPT (arXiv 2311.01920)](https://arxiv.org/abs/2311.01920)
  - Chat2VIS (2023). — [Chat2VIS (arXiv 2302.02094)](https://arxiv.org/abs/2302.02094)

**Text-to-diagram benchmarks**
- MermaidSeqBench (IBM, arXiv 2511.14967, NeurIPS 2025 listing) has 132 samples. An LLM judge scores six criteria, including syntax, logic, completeness, activation handling and error tracking. The judges "differ … with gaps of up to 24 percentage points on individual criteria", so "scores should be used to compare models relative to one another … rather than as absolute measures". — [MermaidSeqBench (arXiv 2511.14967v3)](https://arxiv.org/html/2511.14967v3); [NeurIPS 2025 listing](https://neurips.cc/virtual/2025/122389)
- DiagramGenBenchmark/DiagramAgent (2024) covers eight diagram categories (flowcharts, model architecture, mind maps and more). It reports Pass@1 for diagram code and uses a "Check Agent" that debugs and verifies code before rendering. — [From Words to Structured Visuals (arXiv 2411.11916)](https://arxiv.org/abs/2411.11916)

**Validators and silent failures**
- Vega-Lite's `$schema` enables "automatic validation and autocomplete in editors that support JSON schema". — [Vega-Lite: Specification](https://vega.github.io/vega-lite/docs/spec.html)
- Mermaid: "Unknown words and misspellings will break a diagram, while parameters silently fail". Some mistakes therefore yield no error for a validator to report. — [Mermaid: Diagram Syntax](https://mermaid.js.org/intro/syntax-reference.html)

### Inferences
- **Syntax reliability:** for first-pass syntactic and execution reliability, the evidence favours JSON-schema'd declarative specs (Vega-Lite at about 85–95%) over Mermaid (about 52–69%) and over plotting code (Python at about 64%).
- **Validator loops:** Mermaid's error messages are actionable enough that a validate-then-repair loop gets it to about 94%. An authoring-time validator with precise, plain-language errors, which Tavola's "Check before sharing" feature already implies, is the single biggest reliability lever.
- **Data fidelity:** the residual and growing problem is semantic: wrong data, wrong transformations, wrong encodings. A Tavola validator could check things a renderer would not:
  - that every chart references existing dataset columns;
  - that declared types match the data;
  - that aggregations are allowed;
  - that titles and descriptions are present.

  Keeping data in the document as typed tables, rather than computed by expressions, also narrows what an LLM can get wrong.
- **Vocabulary breadth:** benchmarks measure broad languages. A smaller Tavola vocabulary is likely to score higher on syntax, but no direct evidence was found for custom constrained vocabularies.

### Gaps
- I found no benchmark results for D2, Graphviz DOT, PlantUML or Pikchr generation by recent frontier models. DiagramGenBenchmark's per-language breakdown was not extracted.
- LIDA's exact visualization error rate figure was not retrieved.
- No evaluation of LLM-written Frictionless Table Schema or CSVW metadata was found.
- VisPlotBench evaluated GPT-4.1-era models. No December 2026 frontier-model (for example GPT-5 or Claude Opus 4.x) per-language numbers for Vega-Lite vs Mermaid were found.

## Implications for Tavola (evidence and trade-offs for the architecture phase; no decisions taken here)

### Takeaway
The evidence points to one pattern used across the industry:
1. a declarative, schema-validated block whose data lives in the document;
2. a trusted renderer that runs in an isolated, network-less sandbox;
3. renderer versions pinned per Tavola spec version.

No single third-party renderer can be trusted alone. Vega, Mermaid, Highcharts, ECharts, PlantUML and DOMPurify all had injection or bypass CVEs in 2025–2026.

### Cited Findings
- String expression languages and HTML-in-options are the recurring vulnerability classes, as shown by the Vega expression CVEs, the Highcharts 2026 advisories and the ECharts tooltip CVE-2026-45249. — [OSV Vega list](https://osv.dev/list?ecosystem=npm&q=vega); [OSV GHSA-65hg-cf3f-5m39](https://osv.dev/vulnerability/GHSA-65hg-cf3f-5m39); [OSV GHSA-fgmj-fm8m-jvvx](https://osv.dev/vulnerability/GHSA-fgmj-fm8m-jvvx)
- The GitHub and GitLab mitigation is iframe isolation of the diagram renderer, plus host-side link validation, block caps and size caps. — [GitHub Blog](https://github.blog/developer-skills/github/include-diagrams-markdown-files-mermaid/); [GitLab render_sandboxed_mermaid.js](https://gitlab.com/gitlab-org/gitlab/-/raw/master/app/assets/javascripts/behaviors/markdown/render_sandboxed_mermaid.js)
- Mermaid 12 re-laid out and recoloured existing diagrams by default. — [Mermaid 12.0.0 notes](https://newreleases.io/project/github/mermaid-js/mermaid/release/mermaid@12.0.0)
- Vega-Lite reached about 96% execution success with self-repair, versus about 94% for Mermaid. Strong systems now fail mainly on data fidelity. — [VisCoder2](https://arxiv.org/html/2510.23642v2); [VisCodeBench](https://arxiv.org/abs/2611.02353)
- Pikchr is explicitly hostile-input-safe. Kroki and PlantUML are server-centric, and Kroki defaults to SECURE for that reason. — [Pikchr](https://pikchr.org/home/doc/trunk/homepage.md); [Kroki configuration](https://docs.kroki.io/kroki/setup/configuration/)

### Inferences
**Chart options (trade-offs, not choices)**

| Option | What it is | Pros | Cons |
|---|---|---|---|
| A | Vega-Lite subset: JSON or YAML-to-JSON, profiled by a Tavola JSON Schema that forbids `expr`, expression strings in `params`/`calculate`/`filter`, `url` data and `usermeta` | Published JSON Schema; best measured LLM reliability; ARIA hooks; `config` theming; about 284 KB gzip; named `datasets` for multi-chart reuse | Must maintain an allow-list profile across Vega-Lite majors; residual risk in the runtime (interpreter bypasses), so still sandbox with the interpreter and a loader that rejects every URL |
| B | Tavola-native minimal chart block (type, x, y, series, `from: <table-id>`) compiled by the viewer to Vega-Lite or to its own SVG | Smallest vocabulary for agents; no expression surface at all; stable across renderer upgrades | Expressiveness is capped; Tavola owns the spec |
| C | Mermaid `xychart`/`pie` | One language with diagrams; already renders on GitHub and GitLab | Bar, line and pie only; hover is unverified; inherits Mermaid's CVE stream and major-version churn |
| D | Plotly figure JSON | Function-free | 1.48 MB gzip full (about 400 KB basic); HTML subset in labels; two majors in 19 months |
| E | ECharts or Chart.js JSON-only configs | — | Both libraries assume trusted input and centre on function hooks; poorer fit for "no code" |

**Tables and data**
- Offer three tiers:
  - GFM pipe tables for display;
  - fenced CSV/TSV with an `id` and an optional typed header (a subset of Frictionless Table Schema) for data that charts reference;
  - large or binary data (Arrow/Parquet) only through the declared, reader-approved external-data path.
- Avoid implicit type inference. Sortable and hover tables can be a small trusted component that renders text-only cells and follows APG `aria-sort`.

**Diagram options**
- **Mermaid** for flow and sequence: highest adoption and LLM familiarity.
  - It requires sandboxed-iframe isolation with no same-origin and no network.
  - `securityLevel: 'strict'` must be enforced, with `secure` keys locked.
  - Caps are needed on `maxTextSize`, `maxEdges` and block count.
  - The version must be pinned, because v12 changed layout and v13 is in beta.
  - Architecture support (`architecture-beta`) is still unstable.
- **D2** for architecture: expressive, but pre-1.0, MPL-2.0, about 4.9 MB of gzip WASM, and with unclear TALA licensing.
- **Graphviz** via WASM: mature, about 470 KB gzip. It needs the `URL`/`href`/`image`/`shapefile` attributes stripped.
- **Pikchr:** safe by design but less known to LLMs (no benchmark found).
- **Exclude** Structurizr (`!script`) and server-side Kroki and PlantUML (network and file risks). PlantUML's new in-browser JS build could be reconsidered in a sandbox.

**Cross-cutting**
- Require `title` and `description` on charts and diagrams, which map to Mermaid `accTitle`/`accDescr` and Vega-Lite `description`.
- Auto-generate a data-table long description for every chart.
- Map document theme tokens to Vega-Lite `config` and Mermaid `base` `themeVariables` (hex only).
- Make the validator check schema, dataset references, column types and contrast. Its error messages should be plain-language and specific, because self-repair loops are where most LLM reliability gains came from.
- Record the renderer version in the viewer so that a document's appearance is reproducible.

### Gaps
- No primary evidence was found on the reliability of LLMs writing a constrained custom vocabulary (option B) compared with full Vega-Lite.
- I did not measure the security posture or footprint of rendering inside a sandboxed iframe on mobile and offline viewers, including iframe cost per block for decks with many diagrams.
- The current status of TALA licensing, and Notion and Obsidian isolation practices, remain unverified. I flag these for follow-up if those tools or platforms become reference points.
