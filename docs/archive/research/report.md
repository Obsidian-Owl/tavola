# Prior art guides Tavola's design choices

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).


Tavola can use proven parts for almost every v1 feature, so the main design risk is in how the parts connect. Markdown fenced code blocks already show diagrams on GitHub, and Pandoc, Quarto and iA Presenter already make documents and decks from one file. A small chart vocabulary, typed CSV tables and Mermaid diagram text in a sandbox can supply the three v1 visuals. The main risks are agent fence errors, diagram library bugs, browser network leaks, difficult PowerPoint export and search tools without block addresses. For the open questions, make signatures optional, launch HTML, PDF and editable PowerPoint exports, and ship a small search tool. Agent-era interface protocols such as Google's A2UI 1.0 use the same "trusted catalogue, no code" model, but none of them is a durable file format.

## Twelve results favour proven options that carry data, not code

The table gives the main results and the option that each result favours. Later sections give the details, the counter-arguments and the sources. The "Terms in this report" table after the first diagram defines the main technical names.

| Area | Key result | Option that the result favours |
|---|---|---|
| Rich block syntax | In local tests, fenced blocks became clean code blocks, but `:::`, `{% %}` and `{#id}` markup appeared as text ([commonmark.js](https://www.npmjs.com/package/commonmark)). | Named fenced blocks with YAML or JSON bodies |
| Agent output | In **38.0%** of valid model outputs, the content was correct but a fence boundary was wrong ([LatentMD](https://arxiv.org/pdf/2609.06993v1)). Output that matched its schema had at best **83.0%** correct values ([arXiv](https://arxiv.org/abs/2604.25359)). | A validator that repairs fences and checks content, not only syntax |
| Charts | Vega, the engine under the Vega-Lite chart grammar, had **three HIGH-severity bypasses** of its safe interpreter mode from November 2025 to January 2026 ([OSV](https://osv.dev/list?ecosystem=npm&q=vega)). | A Tavola chart block that compiles to Vega-Lite with no expressions |
| Data tables | Excel type guesses corrupted gene names in about **one-fifth** of papers with Excel gene lists ([Genome Biology](https://genomebiology.biomedcentral.com/articles/10.1186/s13059-016-1044-7)). | A CSV block with a typed header and no type guesses |
| Diagrams | Mermaid, a text language for diagrams, had **nine security advisories in 2026** ([OSV](https://osv.dev/list?ecosystem=npm&q=mermaid)). | Mermaid in a sandboxed iframe, with a pinned version |
| Doc and deck | Pandoc, a document converter, starts slides at headings and at `---` lines ([Pandoc](https://pandoc.org/MANUAL.html#slide-shows)). | Slides from headings, with prose as speaker notes in the deck view |
| Exports | Users asked the Marp slide tool for editable PowerPoint in **October 2019**, and its 2025 editable mode still needs LibreOffice ([Marp](https://github.com/marp-team/marp-cli/issues/166); [Marp](https://github.com/marp-team/marp-cli/blob/main/README.md)). | Native PowerPoint, made from rich blocks |
| Safety | The EchoLeak attack took data from Microsoft 365 Copilot through images that loaded automatically ([arXiv](https://arxiv.org/abs/2509.10540v1)). | No network access without reader consent for each block |
| Extensions | Wasmtime, a runtime for WebAssembly sandboxes, gives a module no access that the host does not grant ([Wasmtime](https://docs.wasmtime.dev/security.html)). | WebAssembly extensions with zero imports |
| Search and citations | qmd, a local search tool for Markdown, returns files and chunks, not block identifiers ([qmd](https://github.com/tobi/qmd)). | A thin reference indexer that returns anchors |
| Package format | Zipdown 0.5, a Markdown format with embedded files, stores hashed assets after the body of one text file ([Zipdown](https://zd.treeflow.ai/spec/)). | One UTF-8 `.tav.md` file with hashed assets |
| Signatures | C2PA 2.4, a content provenance standard, defines a manifest block for Markdown-like text files in Annex A.9 ([C2PA](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)). | An optional signature block that can hold a C2PA manifest |

### The proposed architecture sends one file to people, viewers and agents

```mermaid
flowchart LR
  A["Author (person or agent)"] --> V["Validator"]
  V -->|"errors and fixes"| A
  V --> F["Tavola file (.tav.md)"]
  F --> W["Viewer"]
  W --> D["Doc view"]
  W --> K["Deck view"]
  D --> E1["Exports: HTML and PDF"]
  K --> E2["Exports: PDF and PowerPoint"]
  F --> I["Search indexer"]
  I --> M["MCP server"]
  M --> R["Retrieval agent"]
  R -->|"citation with anchor"| W
```

The diagram shows the proposed flow. The validator returns errors and fixes to the author. The viewer makes both views and all exports from the same file. A search indexer reads the same file. An MCP (Model Context Protocol) server then gives results with anchors to retrieval agents.

### Terms in this report

The report uses each term below in one sense only.

| Term | Definition in this report |
|---|---|
| Rich block | A fenced code block with a Tavola name, such as `chart`, that the viewer shows as a visual |
| Fence | The line of three or more backticks or tildes that opens or closes a fenced code block |
| Front matter | The YAML metadata block between two `---` lines at the start of a file |
| YAML, JSON and CSV | Text formats for data: YAML and JSON hold nested values, and CSV holds rows and columns |
| SVG | The web's vector image format, which can also hold scripts and links |
| Viewer | Software that opens a Tavola file and shows the doc view or the deck view |
| Renderer | A third-party library that draws one kind of visual, such as Vega or Mermaid |
| Validator | The Tavola tool that checks a file and reports errors with locations and fixes |
| Extension | A third-party rich block type whose code runs in a sandbox |
| Sandbox | An isolated area where code has no access to the network, the files or the page |
| Agent | An AI model that writes or reads Tavola files |
| Reader | A person who opens a Tavola file |
| Anchor | A stable address for a heading, a paragraph or a rich block |
| Export | A copy of a Tavola file in another format, such as PDF or PowerPoint |

## Use named fenced blocks for rich blocks, and repair agent fence errors

### Fenced code blocks appear cleanly in plain Markdown tools, but other syntaxes leak markup

CommonMark is the strict specification of Markdown, and version 0.31.2 is still the latest version ([CommonMark](https://spec.commonmark.org/)). The text after the first fence of a block is the "info string". The specification does not mandate any treatment of the info string, so tools can extend it ([CommonMark 0.31.2](https://spec.commonmark.org/0.31.2/#fenced-code-blocks)). GitHub draws `mermaid`, `geojson`, `topojson` and `stl` blocks as diagrams, maps and 3D models ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)). GitHub also draws `math` blocks as equations with MathJax ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/writing-mathematical-expressions)). GitLab draws Mermaid, PlantUML and Kroki diagram blocks ([GitLab](https://docs.gitlab.com/user/markdown/)).

```mermaid
flowchart LR
  Q["Syntax for a rich block"] --> O1["Named fenced block"]
  Q --> O2["Colon fence"]
  Q --> O3["Tag syntax"]
  Q --> O4["JSX component"]
  Q --> O5["Info-string parameters"]
  O1 --> R1["Readable code block: use"]
  O2 --> R2["Colons appear in text: reserve"]
  O3 --> R3["Tags print as text: reject"]
  O4 --> R4["Runs code: reject"]
  O5 --> R5["Parameters dropped: reject"]
```

The research team tested the main syntax options in two reference parsers, commonmark.js and cmark-gfm ([commonmark.js](https://www.npmjs.com/package/commonmark); [cmarkgfm](https://pypi.org/project/cmarkgfm/)). The table gives the result of each test and the other evidence.

| Option | Example | Result in a plain parser | Precedent | Code risk | Decision |
|---|---|---|---|---|---|
| Named fenced block | ```` ```chart ```` | High: a readable code block | GitHub `mermaid` and `math` blocks | Low: the body is data | Use for all v1 rich blocks |
| GitHub alert | `> [!NOTE]` | High: a blockquote with a literal `[!NOTE]` line | GitHub alerts ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)) | Low | Use for callouts after v1 |
| Colon fence (directive) | `::: tabs` | Low: the `:::` lines appear in the paragraph text | Five incompatible dialects (next section) | Low | Reserve for later layout blocks |
| Tag syntax | `{% chart %}` | Low: the tags print as literal text | Markdoc, Liquid | Low in Markdoc | Copy the Markdoc schema model, not its syntax |
| Attribute braces | `## Title {#id}` | Low: `{#id}` appears in the heading | Pandoc ([Pandoc](https://pandoc.org/MANUAL.html#extension-fenced_code_attributes)) | Low | Do not use in v1 |
| JSX component | `<Chart />` | Low: escaped text | MDX | High: MDX compiles to JavaScript ([MDX](https://mdxjs.com/docs/getting-started/)) | Reject |
| Info-string parameters | ```` ```chart {type=bar} ```` | Medium: a code block, but the parser drops the parameters | Pandoc attributes | Low | Put parameters in the body |

In the local test, the fence `~~~chart {type=bar title="Q4"}` became a code block with the class `language-chart` ([commonmark.js](https://www.npmjs.com/package/commonmark)). **The parser dropped all of the info string after the first word.** Thus, block parameters must go in the block body as YAML or JSON. Models write these formats well. In the StructEval benchmark, most models scored above 85 for JSON, and CSV reached 100 ([StructEval](https://arxiv.org/html/2505.20139v2)). YAML scores were mostly high, with 97.58 for Gemini-1.5-pro, but Phi-3-mini scored 0.00 for TOML.

The example shows the proposed form of a chart block. It is an illustration, not a final specification.

````markdown
```chart
id: revenue-2026
type: bar
data: sales-2026
x: quarter
y: revenue
title: Revenue by quarter, 2026
description: Revenue rose in each quarter of 2026.
```
````

Other projects use the same split. MyST uses colon fences for Markdown content and backtick fences for code-like content such as diagrams ([MyST](https://mystmd.org/guide/syntax-overview)). The micromark README gives a fenced `csv` block "turned into a graph" as one way to extend Markdown ([micromark](https://github.com/micromark/micromark#extending-markdown)). A fence that fails Tavola validation still appears as the code block that it was, so a name collision does no damage.

- Use a named fenced block for each v1 chart, data table and diagram.
- Put all block parameters in the body as YAML or JSON.
- Scan public Markdown files for `chart` and `table` fences before you freeze the names.
- Use the GitHub alert syntax for callouts when Tavola adds callouts after v1.

### Reserve one container grammar now, because the directive proposal never became a standard

A directive is a generic syntax for a named container, such as `::: tabs`. The CommonMark forum thread on directives started on 6 September 2014 ([CommonMark forum](https://talk.commonmark.org/t/444.json)). At its last post on 3 April 2025, the thread had **173 posts and about 82,000 views, but no specification**. Tools then made at least five incompatible grammars after the colons ([remark-directive](https://www.npmjs.com/package/remark-directive); [Docusaurus](https://docusaurus.io/docs/markdown-features/admonitions); [VitePress](https://vitepress.dev/guide/markdown); [Starlight](https://starlight.astro.build/guides/authoring-content/)):

```text
::: name
::: {.name}
:::{name}
:::name[label]{attrs}
:::name
```

The proposal had two sound ideas: a registry of names, and a generic container for unknown names ([CommonMark forum](https://talk.commonmark.org/t/generic-directives-plugins-syntax/444)). The requirements put grids, cards, callouts and tabs after v1. These blocks hold Markdown content, but a plain parser treats the text inside a fence as code.

Tag languages give the best validation model and the clearest counter-example. Stripe built Markdoc after its old documentation mixed HTML, Markdown, Ruby and ERB helper functions ([Stripe](https://stripe.com/blog/markdoc)).

| Language | Model | Can a file run code? | Status | Lesson for Tavola |
|---|---|---|---|---|
| Markdoc | Tags with typed attributes, `required` and `matches` rules, and allowed children ([Markdoc](https://markdoc.dev/docs/attributes)) | No, by design ([Markdoc](https://markdoc.dev/docs/overview)) | 0.7.0, 3 December 2026 ([npm](https://www.npmjs.com/package/@markdoc/markdoc)) | Copy its schemas and its `validate()` errors with ids, levels and lines ([Markdoc](https://markdoc.dev/docs/validation)) |
| MDX | JSX components in Markdown, compiled to JavaScript | Yes: "Do not let random people from the internet write MDX" ([MDX](https://mdxjs.com/docs/getting-started/)) | Not a Markdown superset: indented code and autolinks fail ([MDX](https://mdxjs.com/docs/what-is-mdx/)) | Reject |
| Quarto | Markdown with code chunks that execute ([Quarto](https://quarto.org/docs/computations/execution-options.html)) | Yes | A build tool | Reject the execution model |
| Typst | Markup with a script language ([Typst](https://typst.app/docs/reference/syntax/)) | Yes | 0.14 and later | Use only as a PDF engine |
| Djot | A Markdown variant with fewer ambiguities | No | "not completely stable" ([Djot](https://github.com/jgm/djot)) | Do not adopt |

- Reserve one colon-fence grammar now, and pin it with tests.
- Ship no v1 feature that depends on the colon fence.
- Give each rich block a Markdoc-style schema with typed and required attributes.
- Reject MDX, Quarto code chunks and Typst scripts in Tavola files.

### Agents break same-type nested fences, so the validator must repair them

LatentMD is a September 2026 study of 4,179 prompts on nine models, with about 37,600 outputs ([LatentMD](https://arxiv.org/pdf/2609.06993v1)). In **38.0%** of valid outputs, the content was correct but a fence boundary was wrong under CommonMark rules. Of the outputs with correct content, **57.2%** failed a boundary check. The main cause was a fence inside a fence of the same type, for example backticks inside backticks.

The table shows the effect of each change in LatentMD ([LatentMD](https://arxiv.org/pdf/2609.06993v1)).

| Change | Effect |
|---|---|
| Tildes (`~~~`) for the outer fence | Boundary correctness rose from 7.2% to 37.0% |
| A four-character outer fence | Boundary correctness rose from 10.3% to 32.4% |
| An explicit instruction to use four backticks | The mean failure rate fell only from 96% to 65% |
| One example in the prompt | Results changed by only 8 points |
| JSON output in place of Markdown | 100% of outputs parsed |

Models also wrap whole answers in fences. With no prompt about it, models wrapped about 37% of whole responses in a fence, and 19.0% ignored an explicit "do not wrap" instruction ([LatentMD](https://arxiv.org/pdf/2609.06993v1)). In an October 2026 study, the most common structured-output failure was JSON inside a Markdown fence ([arXiv](https://arxiv.org/abs/2610.33949)). A January 2026 benchmark found "lower structural correctness when models lack native support" for the new TOON notation ([arXiv](https://arxiv.org/abs/2601.12014)).

Tavola block bodies are YAML, JSON, CSV or Mermaid text, and these contain no fences. Thus, collisions occur mainly when a block quotes code or when an agent wraps the whole file. The fix is tools, not a new syntax.

- Forbid same-type fences inside a rich block in the canonical style.
- Make the validator detect and repair fence collisions and whole-file wrappers.
- Repair unterminated fences in streamed output, as Vercel's remend and Streamdown do ([Vercel](https://vercel.com/changelog/new-npm-package-for-automatic-recovery-of-broken-streaming-markdown); [Streamdown](https://streamdown.ai/docs/termination)).
- Do not invent a new micro-syntax, because models write unfamiliar notations less reliably.
- Build a LatentMD-style test harness, and run it before you freeze the syntax.

### Front matter, raw HTML and the parser need strict rules

No Markdown specification defines front matter. RFC 7763, which registers the `text/markdown` media type, does not mention YAML or front matter ([RFC 7763](https://www.rfc-editor.org/rfc/rfc7763)). GitHub started to show YAML front matter as a table in 2013 ([GitHub](https://github.blog/news-insights/product-news/viewing-yaml-metadata-in-your-documents/)). YAML's implicit types are the main hazard. The table shows a local test of one front matter block in four YAML parsers ([PyYAML](https://pypi.org/project/PyYAML/); [ruamel.yaml](https://pypi.org/project/ruamel.yaml/); [yaml](https://www.npmjs.com/package/yaml); [js-yaml](https://www.npmjs.com/package/js-yaml)).

| Value in the file | PyYAML 6.0.4 (YAML 1.1) | ruamel.yaml 0.19.1 (YAML 1.2) | yaml 2.9.1 (YAML 1.2) | js-yaml 5.6.0 |
|---|---|---|---|---|
| `country: NO` | `False` | `'NO'` | `"NO"` | `"NO"` |
| `answer: yes` | `True` | string | string | string |
| `zip: 01234` | `668` (octal) | `1234` | `1234` | `1234` |
| `duration: 12:30` | `750` (base 60) | `'12:30'` | `"12:30"` | `"12:30"` |
| `version: 1.10` | `1.1` | `1.1` | `1.1` | `1.1` |

**Each parser turned the version string `1.10` into the number 1.1.** StrictYAML calls the `NO` case the "Norway problem", and it removed implicit types for this reason ([StrictYAML](https://hitchdev.com/strictyaml/why/implicit-typing-removed/)).

Raw HTML is where "any Markdown file is valid" meets "safe to open from anyone". GFM's tag filter escapes only nine tags ([GFM](https://github.github.com/gfm/#disallowed-raw-html-extension-)). In a local test, cmark-gfm's unsafe mode passed `<img src=x onerror=alert(1)>` through unchanged ([cmarkgfm](https://pypi.org/project/cmarkgfm/)). The default safe mode of cmark-gfm replaced the same tag with the comment `<!-- raw HTML omitted -->`.

Markdown's grammar is not final. CommonMark has no version 1.0. In 2018, its lead author wrote that he despaired, at times, of a specification worth the number 1.0 ([MacFarlane](https://johnmacfarlane.net/beyond-markdown.html)). The GFM specification stopped at version 0.29-gfm on 6 April 2019 ([GFM](https://github.github.com/gfm/)). Thus, a test suite, not prose, must fix Tavola's behaviour. The parser must also report exact source positions, so that errors, citations and agent edits can point to exact text.

| Parser | Conformance | Source positions | Status | Fit for Tavola |
|---|---|---|---|---|
| comrak (Rust) | 652 of 652 CommonMark and 670 of 670 GFM examples ([comrak](https://github.com/kivikakk/comrak)) | Yes | Used by GitLab; wrappers for Python, WebAssembly, Ruby and Elixir | High |
| micromark (JavaScript) | CommonMark; "every byte is accounted for" ([micromark](https://github.com/micromark/micromark)) | Yes, exact bytes | 4.0.3, 26 September 2026 ([npm](https://www.npmjs.com/package/micromark)) | High |
| pulldown-cmark (Rust) | "the goal is 100% compliance with the CommonMark spec" ([pulldown-cmark](https://github.com/pulldown-cmark/pulldown-cmark)) | Yes, byte ranges | 0.13.6, 30 October 2026 ([crates.io](https://crates.io/crates/pulldown-cmark)) | High |
| markdown-it (JavaScript) | CommonMark | Line ranges for blocks only ([markdown-it](https://github.com/markdown-it/markdown-it)) | 15.0.3, 16 October 2026 | Medium |
| tree-sitter-markdown | Partial | Yes | "not recommended … where correctness is important" ([tree-sitter-markdown](https://github.com/tree-sitter-grammars/tree-sitter-markdown)) | Low |
| cmark-gfm (C) | GFM | Yes | The comrak README says that it "no longer appears to be under active maintenance" ([comrak](https://github.com/kivikakk/comrak)) | Low |

- Base Tavola on CommonMark 0.31.2 and the GFM features, and pin both with tests.
- Choose a parser that reports byte positions, such as comrak, micromark or pulldown-cmark.
- Let Tavola's schema, not YAML, decide the type of each metadata field.
- Make the validator flag unquoted values that YAML 1.1 parsers read as other types.
- Parse raw HTML so that old files stay valid, but never output it as live markup.
- Show raw HTML as text or omit it, and give a validator warning for each element.

## Put data, not expressions, in charts, tables and diagrams

### Each mainstream chart library accepts code in its configuration

Vega-Lite is a JSON grammar for charts. It runs on Vega and on the Vega expression language, a subset of JavaScript ([Vega](https://vega.github.io/vega/docs/expressions/)). The current versions are Vega-Lite 6.5.0 and Vega 6.4.0, both under the BSD-3-Clause licence ([npm](https://registry.npmjs.org/vega-lite); [npm](https://registry.npmjs.org/vega)). A `$schema` URL gives each chart a version and lets editors validate it ([Vega-Lite](https://vega.github.io/vega-lite/docs/spec.html)).

By default, Vega makes JavaScript functions from expressions with the Function constructor ([Vega](https://vega.github.io/vega/usage/interpreter/)). The safer interpreter mode had three HIGH-severity bypasses:

- CVE-2025-59840, published on 13 November 2025, when a Vega view was in a global variable ([OSV](https://osv.dev/vulnerability/GHSA-7f2v-3qq3-vvjf)).
- CVE-2025-65110, published on 5 January 2026, through "function gadgets in the global scope" ([OSV](https://osv.dev/vulnerability/GHSA-829q-m3qg-ph8r)).
- CVE-2025-66648, published on 5 January 2026, through the internal `setdata` and `modify` functions ([OSV](https://osv.dev/vulnerability/GHSA-m9rg-mr6g-75gm)).

Red Hat says that the mitigations "reduce but do not fully eliminate risk" ([Red Hat](https://access.redhat.com/security/cve/CVE-2025-59840)). The vega-embed helper also reads embed options from a `usermeta` field inside the chart, so the host must set `loader` and `ast` itself ([vega-embed](https://cdn.jsdelivr.net/npm/vega-embed@7.5.0/README.md)). The other libraries are worse, as the table shows.

| Library | Code in configuration | Licence and host | Size (gzip) | Other risk |
|---|---|---|---|---|
| Vega-Lite 6.5.0 on Vega 6.4.0 | Medium: expressions, with 3 interpreter bypasses | High: BSD-3-Clause | 81,781 B plus 179,588 B | Options in `usermeta` |
| Apache ECharts 6.1.0 | Low: "JS-function inputs are intended to be executed" ([ECharts](https://echarts.apache.org/handbook/en/best-practices/security/)) | High: Apache-2.0 ([npm](https://registry.npmjs.org/echarts)) | 367,906 B | Tooltip HTML injection, CVE-2026-45249 ([OSV](https://osv.dev/vulnerability/GHSA-fgmj-fm8m-jvvx)) |
| Chart.js 4.6.3 | Low: options accept functions ([Chart.js](https://www.chartjs.org/docs/latest/general/options.html)) | High: MIT ([npm](https://registry.npmjs.org/chart.js)) | 74,950 B | — |
| Plotly 4.3.1 | Medium: JSON figures, but labels accept an HTML subset ([Plotly](https://cdn.jsdelivr.net/npm/plotly.js@4.3.1/src/lib/svg_text_utils.js)) | High: MIT ([npm](https://registry.npmjs.org/plotly.js)) | 1,480,652 B | Two major versions in 19 months |
| Highcharts 13.1.1 | Low: function callbacks are outside its security scope ([Highcharts](https://www.highcharts.com/docs/chart-concepts/security)) | Low: commercial licence ([Highcharts](https://shop.highcharts.com/license-eula)) | 102,053 B | Six HIGH advisories on 28 October 2026 ([OSV](https://osv.dev/vulnerability/GHSA-65hg-cf3f-5m39)) |
| Google Charts | Not assessed | Low: no self-hosted copy ([Google](https://developers.google.com/chart/interactive/faq)) | — | External loader |

The sizes are the gzip bytes of each minified file on jsDelivr on 10 December 2026 ([jsDelivr](https://cdn.jsdelivr.net/npm/vega@6.4.0/build/vega.min.js); [jsDelivr](https://cdn.jsdelivr.net/npm/vega-lite@6.5.0/build/vega-lite.min.js); [jsDelivr](https://cdn.jsdelivr.net/npm/echarts@6.1.0/dist/echarts.min.js); [jsDelivr](https://cdn.jsdelivr.net/npm/chart.js@4.6.3/dist/chart.umd.min.js); [jsDelivr](https://cdn.jsdelivr.net/npm/plotly.js-dist-min@4.3.1/plotly.min.js); [jsDelivr](https://cdn.jsdelivr.net/npm/highcharts@13.1.1/highcharts.js)). Chart packages also carry supply-chain risk. On 19 May 2026, a compromised account published "631 malicious versions across 314 npm packages in an automated 22-minute burst". The @antv/g2 chart library was one target ([OSV](https://osv.dev/vulnerability/MAL-2026-3973)).

Models write Vega-Lite more reliably than other chart targets. VisPlotBench has 888 tasks in eight languages and measures the execution pass rate ([VisCoder2](https://arxiv.org/html/2510.23642v2)). The table shows the pass rate on the first try and after three rounds of self-repair.

| Model | Vega-Lite | Mermaid | Python | SVG | LaTeX |
|---|---|---|---|---|---|
| GPT-4.1 | 84.5% → 96.1% | 68.7% → 93.9% | 64.3% → 84.2% | 92.3% → 95.4% | 31.3% → 66.1% |
| GPT-4.1-mini | 84.5% → 96.9% | 51.9% → 94.7% | — | — | — |

Code that runs is not the same as a correct chart. VisCodeBench (2 November 2026) has 2,672 samples, and it calls basic execution "near-solved" for strong systems ([VisCodeBench](https://arxiv.org/abs/2611.02353)). But **the best system's displayed data reached a similarity of only 0.81 to the reference**, and 0.69 on the hardest subset. On Text2Vis, an actor–critic review loop raised GPT-4o only from 26% to 42% ([Text2Vis](https://arxiv.org/abs/2507.19969)). Thus, the main agent risk is wrong data, not broken syntax.

Slack's data visualisation block shows that a small chart vocabulary can ship ([Slack](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/)). A third-party article dates the block to 16 June 2026 ([Classmethod](https://dev.classmethod.jp/en/articles/slack-block-kit-new-data-display-blocks/)). The block has four chart types: pie, bar, area and line. A message can hold at most two charts, with 1–12 series and 1–20 data points in each series. **The block documents no colour or style fields.** Mermaid's XY chart has only bar and line charts, so it is the minimum case ([Mermaid](https://mermaid.js.org/syntax/xyChart.html)).

Use a Tavola chart block, and compile it to a locked Vega-Lite profile in the viewer.

```mermaid
flowchart LR
  C["chart block (YAML)"] --> V{"Fields and types match the dataset?"}
  V -->|No| E["Validator error with location and fix"]
  V -->|Yes| K["Tavola chart compiler"]
  K --> L["Locked Vega-Lite spec: no expressions, no URLs"]
  L --> S["Vega interpreter in a sandbox"]
  S --> G["Viewer checks the SVG"]
  K --> X["Native PowerPoint chart"]
```

- Allow only the chart type, x, y, series, dataset, title and description fields in the block.
- Forbid `expr`, expression strings, `calculate` and `filter` in the compiled specification.
- Forbid data URLs and the `usermeta` field.
- Set `loader` and `ast` in the host, not in the chart.
- Draw charts with the Vega interpreter and a data loader that rejects all URLs.
- Run the renderer in a sandbox with no network access.
- Make the validator check that each chart field names a real column of the right type.

The alternative is to expose a Vega-Lite subset directly. This option keeps the published Vega-Lite schema and its measured agent results. Its costs are a larger vocabulary for agents and an allow-list that must follow each Vega-Lite major version.

- Reuse Vega-Lite field names in the Tavola chart block, so that agents can use what they know.
- Compare both options in the chart experiment in the last section.

### Use one typed dataset block for charts, tables, search and exports

Each current table and data format has a limit. GFM pipe tables cannot hold block elements ([GFM](https://github.github.com/gfm/)). RFC 4180 for CSV is only informational, and it defines no types ([RFC 4180](https://www.rfc-editor.org/rfc/rfc4180)). Implicit types corrupt data: Excel changed gene names into dates or numbers in about one-fifth of papers with Excel gene lists ([Genome Biology](https://genomebiology.biomedcentral.com/articles/10.1186/s13059-016-1044-7)).

| Option | Types | Result in plain tools | Limit | Use in Tavola |
|---|---|---|---|---|
| GFM pipe table | None | High: GitHub shows a table | No block elements in cells | Tables for display only |
| Plain CSV block | None: RFC 4180 is informational | High: a code block | Type guesses corrupt data | Do not use alone |
| CSV block with a typed header | Yes: Frictionless Table Schema v2 (June 2024) or W3C CSV on the Web ([Frictionless](https://datapackage.org/standard/table-schema/); [Frictionless](https://datapackage.org/overview/changelog/); [W3C](https://www.w3.org/TR/tabular-data-model/)) | High: a code block | Needs size limits | Data for charts and sortable tables |
| Declared external data | Yes | Low: the data is not in the file | Needs reader consent | Large or binary data only |

The example shows the proposed form of a dataset block. It is an illustration, not a final specification.

````markdown
```dataset
id: sales-2026
columns:
  quarter: string
  revenue: {type: number, unit: AUD}
csv: |
  quarter,revenue
  Q1,120
  Q2,135
```
````

One typed dataset can supply four outputs: a chart, an accessible data table, the search text and a native PowerPoint chart. This applies the "one source, many views" principle to data. Platforms already set size limits for these blocks:

- GitHub shows no CSV files above 512 KB ([GitHub](https://docs.github.com/en/repositories/working-with-files/using-files/working-with-non-code-files)).
- Mermaid limits diagram text to 50,000 characters and 500 edges by default ([Mermaid](https://mermaid.js.org/config/schema-docs/config.html)).
- GitLab draws at most 50 Mermaid diagrams on a page ([GitLab](https://gitlab.com/gitlab-org/gitlab/-/raw/master/app/assets/javascripts/behaviors/markdown/render_sandboxed_mermaid.js)).

The requirements ask for sort and hover detail in data tables. TanStack Table is "headless": it gives table logic and leaves all display to the host ([npm](https://registry.npmjs.org/@tanstack%2Ftable-core)). AG Grid injects its theme styles at runtime, so the page must allow inline styles ([AG Grid](https://www.ag-grid.com/javascript-data-grid/security/)). The WAI-ARIA sortable table pattern defines accessible sort behaviour with `aria-sort` ([W3C](https://www.w3.org/WAI/ARIA/apg/patterns/table/examples/sortable-table/)).

- Use typed CSV headers, and never guess types.
- Put fixed size limits in the specification, so that a hostile file cannot exceed them.
- Build sort and hover into the viewer with `aria-sort`, and do not load a third-party grid.

### Use Mermaid for diagrams only in a sandbox with a pinned version

GitHub and GitLab draw Mermaid natively, and models know it. But Mermaid alone is not safe for untrusted files:

- It had nine security advisories in 2026 ([OSV](https://osv.dev/list?ecosystem=npm&q=mermaid)).
- In CVE-2026-41149, a `classDef` injection escaped the SVG under the default configuration ([OSV](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr)).
- The workaround for CVE-2026-41149 was `securityLevel: "sandbox"`, which draws the diagram in a sandboxed iframe.
- CVE-2026-71436 and CVE-2026-71439 were infinite loops in XY charts and radar diagrams ([OSV](https://osv.dev/vulnerability/GHSA-2v8p-3f2j-5mp7); [OSV](https://osv.dev/vulnerability/GHSA-rhh3-jpg6-66xh)).
- An XSS (cross-site scripting) vulnerability in the Excalidraw diagram tool came through Mermaid ([OSV](https://osv.dev/vulnerability/GHSA-39h7-pwv7-rc3x)).
- DOMPurify, the HTML sanitiser under Mermaid, had 27 advisories in 2026 ([OSV](https://osv.dev/list?ecosystem=npm&q=dompurify)).

Mermaid also changes, and it is large:

- Mermaid 12.0.0 (10 September 2026) made ELK the default layout engine ([npm](https://registry.npmjs.org/mermaid)).
- Its release notes warn that old diagrams "will re-lay out and recolour" ([Mermaid 12](https://newreleases.io/project/github/mermaid-js/mermaid/release/mermaid@12.0.0)).
- The single-file build of version 12.4.1 is 1,659,473 bytes gzip ([jsDelivr](https://cdn.jsdelivr.net/npm/mermaid@12.4.1/dist/mermaid.min.js)).
- The command-line renderer needs a headless browser ([npm](https://registry.npmjs.org/@mermaid-js%2Fmermaid-cli/12.2.0)).
- Unknown words break a diagram, but wrong parameters fail with no error ([Mermaid](https://mermaid.js.org/intro/syntax-reference.html)).

The host platforms show how to contain Mermaid.

| Platform | Method |
|---|---|
| GitHub | An iframe from Viewscreen, GitHub's internal service that renders files, holds each diagram. Clients without JavaScript "will see the original Markdown code" ([GitHub](https://github.blog/developer-skills/github/include-diagrams-markdown-files-mermaid/)). |
| GitLab | Each diagram runs in an iframe with only `allow-scripts`, so the frame has an opaque origin. A page holds at most 50 diagrams ([GitLab](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/74414); [GitLab](https://gitlab.com/gitlab-org/gitlab/-/raw/master/app/assets/javascripts/behaviors/markdown/render_sandboxed_mermaid.js)). |

Mermaid is the weakest familiar target for agents. In StructEval, the best Mermaid score was 43.46, and each model scored below 0.5 on text-to-Mermaid tasks ([StructEval](https://arxiv.org/html/2505.20139v2)). But repair from error messages raised GPT-4.1-mini from 51.9% to 94.7% in VisPlotBench ([VisCoder2](https://arxiv.org/html/2510.23642v2)). The two benchmarks measure different things, but both show that Mermaid needs a validator in the loop. AI judges are also unreliable: in MermaidSeqBench, judges differed by up to 24 percentage points on single criteria ([MermaidSeqBench](https://arxiv.org/html/2511.14967v3)).

Architecture diagrams are the one v1 need with no option that is safe, stable and familiar.

| Language | Safety | Stability | Size (gzip) | Decision |
|---|---|---|---|---|
| Mermaid 12.4.1 ([npm](https://www.npmjs.com/package/mermaid)) | Low alone, High in a sandbox | Medium: 12.0.0 changed layouts, and the architecture syntax is beta and "may still change in a backwards-incompatible way" ([Mermaid](https://mermaid.js.org/syntax/architecture.html)) | 1.66 MB | Use for flow, sequence and grouped architecture diagrams |
| D2 0.11.0 | Not assessed | Low: before version 1.0 ([jsDelivr](https://data.jsdelivr.com/v1/packages/gh/terrastruct/d2)) | 4.9 MB of WebAssembly ([jsDelivr](https://cdn.jsdelivr.net/npm/@terrastruct/d2@0.3.0/dist/wasm/d2.wasm)) | Wait for version 1.0 |
| Graphviz through viz.js 3.32.0 | Medium: the `image` attribute reads files ([Graphviz](https://graphviz.org/docs/attrs/image/)) | Not assessed | 469 KB ([Viz.js](https://viz-js.com/api/)) | Fallback, with risky attributes removed |
| PlantUML | Low: Graphviz attributes bypassed its sandbox profile in November 2026 ([PlantUML](https://plantuml.com/security); [NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-137955)) | Not assessed | Not assessed | Reject |
| Structurizr DSL | Low: `!script` runs Groovy, Kotlin, Ruby or JavaScript ([Structurizr](https://docs.structurizr.com/dsl/scripts)) | Not assessed | Not assessed | Reject |
| Pikchr | High: its authors state that hostile scripts cause no harm ([Pikchr](https://pikchr.org/home/doc/trunk/homepage.md)) | Not assessed | Not assessed | Watch, because no agent data exists |

The Kroki diagram server also uses a SECURE mode by default, because server-side diagram tools are risky ([Kroki](https://docs.kroki.io/kroki/setup/configuration/)).

```mermaid
flowchart TD
  Q{"Which diagram type?"} -->|"Flow or sequence"| M["Mermaid, pinned, in a sandbox"]
  Q -->|Architecture| A["Mermaid flowchart with grouped nodes"]
  A --> L{"Mermaid architecture stable, or D2 at 1.0?"}
  L -->|Yes| N["Add a dedicated architecture type"]
  Q -->|"Layout that Mermaid cannot draw"| G["Graphviz in a sandbox, risky attributes removed"]
  Q -->|"Server or script language"| R["Reject server PlantUML, Kroki and Structurizr scripts"]
```

- Run Mermaid in a sandboxed iframe with no network access, as GitHub and GitLab do.
- Cap the size and the number of diagrams in each file.
- Pin the Mermaid version for each Tavola minor version, so that diagrams keep their layout.

Vega turns a chart `description` into the label that screen readers announce ([Vega](https://vega.github.io/vega/docs/config/)). Mermaid supports `accTitle` and `accDescr` ([Mermaid](https://mermaid.js.org/config/accessibility.html)). The W3C pattern for complex images asks for a short description and a long description ([W3C WAI](https://www.w3.org/WAI/tutorials/images/complex/)).

- Require a title and a description on each chart and diagram.
- Generate a data table from each chart for screen readers.
- Make the validator check the 3:1 contrast that WCAG 2.2 requires for graphics ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).
- Warn when colour is the only way that a chart shows information ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).

## Make the doc view and the deck view from the same structure

### Headings define slides, and the main decision is what a slide shows

Slide splits already follow one convention. Pandoc starts a slide at each heading of the "slide level" and at each `---` line ([Pandoc](https://pandoc.org/MANUAL.html#slide-shows)). Marp's `headingDivider` option does the same ([Marpit](https://github.com/marp-team/marpit/blob/main/docs/directives.md)). Marpit's design goal is Markdown that still looks good in a general Markdown editor, which matches Tavola's "plain text first" principle ([Marpit](https://github.com/marp-team/marpit/blob/main/docs/markdown.md)). LaTeX Beamer makes slides and a handout from one source in its article mode ([Beamer](https://ctan.math.washington.edu/tex-archive/macros/latex/contrib/beamer/doc/beamerug-nonpresentation.tex)). Slides from headings also give each slide a title, and Microsoft's PowerPoint accessibility guidance asks for a unique title on each slide ([Microsoft](https://support.microsoft.com/en-us/office/make-your-powerpoint-presentations-accessible-to-people-with-disabilities-6f7772b2-2f33-4bd2-8ca7-dae3b2b3ef25)).

The hard decision is what appears on a slide. The table compares the two current models with the proposed Tavola model.

| Model | Tools | Rule | Doc view | Deck view | CommonMark-safe |
|---|---|---|---|---|---|
| Notes-out | Quarto `::: notes` ([Quarto](https://quarto.org/docs/presentations/revealjs/)), reveal.js `Note:` ([reveal.js](https://revealjs.com/markdown/)), Deckset `^` ([Deckset](https://docs.deckset.com/markdownDocumentation.html)) | All content is on the slide unless the author marks notes | Low: the file holds slide text, not prose | High | High |
| Text-out | iA Presenter | "By default, iA Presenter keeps normal paragraphs as spoken text", and text after a tab is on the slide ([iA](https://ia.net/presenter/support/basics/markdown)) | High | High | Low: "Indented code blocks are not supported" |
| Tavola hybrid (proposed) | — | Headings, lists and rich blocks are on the slide, and prose goes to speaker notes unless the author marks it | High | High | High, with a CommonMark-safe marker |

iA Presenter is the main precedent for one file that reads as a document and presents as a deck. Its tab rule breaks CommonMark, because a tab at the start of a line normally starts an indented code block. Slidev runs Vue components inside slides, so it conflicts with Tavola's first principle ([Slidev](https://sli.dev/guide/syntax)).

```mermaid
flowchart LR
  F["One Tavola file"] --> H["Heading"]
  F --> P["Prose paragraph"]
  F --> B["Rich block"]
  H --> DH["Doc view: section heading"]
  H --> SH["Deck view: slide title"]
  P --> DP["Doc view: paragraph"]
  P --> SN["Deck view: speaker notes"]
  B --> DB["Doc view: inline visual"]
  B --> SB["Deck view: slide body"]
```

- Show headings, lists and rich blocks on slides by default.
- Move prose paragraphs to speaker notes in the deck view, unless the author marks them.
- Use a CommonMark-safe marker for slide prose, not a tab at the line start.
- Test this rule with authors and agents before you freeze v1.

Content for only one view needs a closed list of view names. Quarto's "html" condition also matches reveal.js slides. Its own documentation captions one example "Will only appear in HTML and not in Reveal.js, but actually it appears" ([Quarto](https://quarto.org/docs/authoring/conditional.html)).

- Use only two view names: `doc` and `deck`.

The other deck problems have clear precedents.

| Problem | Evidence | Tavola rule |
|---|---|---|
| Layout | Pandoc and Quarto fill seven named layouts of a reference template, such as Title and Content, Two Content and Comparison ([Quarto](https://quarto.org/docs/presentations/powerpoint.html)). iA Presenter picks a layout from content cells, with a picker of 18 layouts ([iA](https://ia.net/presenter/support/visuals/layouts)). | Pick a layout from the rich blocks on each slide, and map overrides to the seven names |
| Overflow | Marp scales content only in the horizontal direction, so content can go past the bottom of a slide ([Marp](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)). PowerPoint's text fit "simply resizes the text", and python-pptx `fit_text()` needs the font file ([python-pptx](https://python-pptx.readthedocs.io/en/latest/dev/analysis/txt-fit-text.html)). | Give a validator warning against a text budget for each layout |
| Builds (step reveals) | reveal.js prints each step as a PDF page ([reveal.js](https://revealjs.com/pdf-export/)). Slidev writes one PowerPoint slide for each click ([Slidev](https://sli.dev/guide/exporting)). | Omit builds in v1, or collapse them in exports |
| Canvas | reveal.js scales a fixed 960×700 stage ([reveal.js](https://revealjs.com/presentation-size/)) and changes to a scroll view at phone widths ([reveal.js](https://revealjs.com/scroll-view/)). PowerPoint stores the slide size in the file ([Microsoft Learn](https://learn.microsoft.com/en-us/office/open-xml/presentation/structure-of-a-presentationml-document)). | Use a fixed 16:9 canvas, and serve phones with the doc view |

### Compile one token file into CSS, PowerPoint and chart themes

Design tokens are named style values, such as a brand colour, in a data file. The W3C Design Tokens Community Group (DTCG) published its first stable specification, version 2025.10, on **28 October 2025** ([W3C](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)). Its file format has the media type `application/design-tokens+json` ([DTCG](https://www.designtokens.org/tr/2025.10/format/)). Its Resolver module handles light and dark variants ([DTCG](https://www.designtokens.org/tr/2025.10/resolver/)). Style Dictionary, a reference token tool, does not yet fully support version 2025.10 ([Style Dictionary](https://styledictionary.com/info/dtcg/)).

The output formats already share one colour model. **An Office theme has 12 colour slots, a heading font and a body font** ([Microsoft](https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2010/cc823209(v=office.14))). Google Slides has the same 12 theme colour types ([Google](https://developers.google.com/apps-script/reference/slides/theme-color-type)) on its master pages ([Google](https://developers.google.com/workspace/slides/api/reference/rest/v1/presentations.pages)). python-pptx charts take their default colours from the theme accent slots ([python-pptx](https://python-pptx.readthedocs.io/en/latest/user/charts.html)).

| Tavola token group | CSS for both views | PowerPoint (OOXML) | Google Slides | Vega-Lite | Mermaid |
|---|---|---|---|---|---|
| 2 dark and 2 light base colours | Custom properties with `light-dark()` | `dk1`, `lt1`, `dk2`, `lt2` | `DARK1`, `LIGHT1`, `DARK2`, `LIGHT2` | — | `themeVariables`, hex only |
| 6 accent colours | Custom properties | `accent1` to `accent6` | `ACCENT1` to `ACCENT6` | `config.range.category` | `themeVariables`, hex only |
| 2 link colours | Custom properties | `hlink`, `folHlink` | `HYPERLINK`, `FOLLOWED_HYPERLINK` | — | — |
| Heading and body fonts | `font-family` | Major and minor fonts | — | `config.font` | — |

Sources for the table: CSS `light-dark()` works in all major browsers since May 2024 ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark)). Vega-Lite reads `config.range.category` and `config.font` ([vega-themes](https://github.com/vega/vega-themes); [Vega-Lite](https://vega.github.io/vega-lite/docs/config.html)). Mermaid lets users change only its `base` theme, through `themeVariables` that accept hex colours only ([Mermaid](https://mermaid.js.org/config/theming.html)).

Agent-era protocols moved style control from the content to the host:

- A2UI 1.0 makes a `theme` inside a payload invalid ([A2UI](https://a2ui.org/specification/v1.0-a2ui/)).
- Adaptive Cards take styles from a host configuration ([Microsoft](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/host-config)).
- MCP Apps pass the host's CSS variables into embedded views ([MCP Apps](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)).

Author CSS also lets an attacker steal data with CSS alone ([PortSwigger](https://portswigger.net/research/blind-css-exfiltration); [PortSwigger](https://portswigger.net/research/inline-style-exfiltration)). Obsidian's Advanced Slides plugin can load a theme "directly from the Internet", which a self-contained format cannot allow ([Advanced Slides](https://mszturc.github.io/obsidian-advanced-slides/themes/)).

- Define a Tavola theme as a DTCG subset: the 12 colour roles, 2 fonts and a small set of sizes.
- Compile the theme to CSS, OOXML, Google Slides colours, Vega-Lite `config` and Mermaid `themeVariables`.
- Do not allow author CSS in Tavola files.
- Install or embed themes as token data, and never fetch a theme at display time.
- Make the validator reject a theme that fails a contrast check, so that text cannot match its background.

### Generate editable PowerPoint from rich blocks, because HTML-first tools cannot

PowerPoint (PPTX) export is the weakest part of current Markdown and AI slide tools.

| Tool | PowerPoint export | Limit |
|---|---|---|
| Marp CLI | Images by default, and an experimental editable mode since v4.1.0 (15 January 2025) ([Marp](https://github.com/marp-team/marp-cli/blob/main/CHANGELOG.md)) | Needs LibreOffice; the README advises against it when the slide appearance is important ([Marp](https://github.com/marp-team/marp-cli/blob/main/README.md)) |
| Slidev | An editable mode with native shapes since 52.20.0 (September 2026) ([npm](https://www.npmjs.com/package/@slidev/cli)) | SVG, and so each Mermaid diagram, "stays a picture" ([Slidev](https://github.com/slidevjs/slidev/blob/main/docs/guide/exporting.md)) |
| iA Presenter | Export in beta, with native charts ([iA](https://ia.net/presenter/support/action/export)) | Beta |
| Gamma, with more than 100 million users in October 2026 ([AI Magazine](https://aimagazine.com/news/gamma-ai-presentations-for-100m-users-us-100m-arr-and-prof)) | PowerPoint export | Its own guide says that "some manual cleanup is often necessary" ([Gamma](https://gamma.app/explore/content/guides/gamma-vs-powerpoint-card-based-format-presentations)), and a review calls it Gamma's weakest export ([Fast.io](https://fast.io/resources/gamma-ai-review-2026/)) |
| Pandoc and Quarto | Native slides in seven layouts of a reference template ([Quarto](https://quarto.org/docs/presentations/powerpoint.html)) | Seven layouts only |

Users asked Marp for editable output in issue #166 on 1 October 2019, and the maintainer called it "very hard" ([Marp](https://github.com/marp-team/marp-cli/issues/166)). Slidev gives the user need in one sentence. Its guide says: "If the recipient needs to edit the deck rather than only present it, export it with native shapes instead of pictures" ([Slidev](https://github.com/slidevjs/slidev/blob/main/docs/guide/exporting.md)).

Tools that start from rendered HTML must choose between screenshots and shapes that they guess from the page. Users cannot edit screenshots, and guessed shapes lose fidelity. **Tavola starts from semantic blocks, so it can write headings, lists and tables into template placeholders and charts as native charts.** PptxGenJS already makes native charts and slide masters in browsers and Node.js ([PptxGenJS](https://gitbrent.github.io/PptxGenJS/)).

- Generate PPTX from rich blocks into the seven standard layouts of the customer's template.
- Write charts as native PowerPoint charts from the dataset block.
- Export diagrams as pictures in v1, with alt text from the diagram description.

PDF is the export that each tool offers, and open tools can now make accessible PDF.

| PDF pipeline | Tagged PDF by default | Note |
|---|---|---|
| Puppeteer (headless Chromium) | Yes: `tagged` is `true` by default, as an experimental option ([Puppeteer](https://pptr.dev/api/puppeteer.pdfoptions)) | Suits deck PDFs |
| Playwright (headless Chromium) | No: `tagged` is `false` by default ([Playwright](https://playwright.dev/docs/api/class-page)) | Set `tagged: true` |
| Typst 0.14 | Yes ([Typst](https://typst.app/blog/2025/typst-0.14)) | Checks PDF/UA-1 rules when the user asks for them |
| Prince | Tagged PDF and PDF/UA-1 profiles ([Prince](https://princexml.com/doc/prince-output)) | Print CSS engine |
| WeasyPrint | Not assessed ([PyPI](https://pypi.org/project/weasyprint/)) | Print CSS engine |
| Paged.js | Not assessed | Last release on 6 July 2023 ([npm](https://www.npmjs.com/package/pagedjs)) |

PDF/UA is the standard for accessible PDF. Quarto's checks with the veraPDF validator found that almost all errors came from absent titles or absent alt text ([Posit](https://opensource.posit.co/blog/2026-03-05_pdf-accessibility-and-standards/)). Tavola can make both fields mandatory. Long documents also need a print engine for page headers and page numbers.

The W3C accessibility guidance advises against materials only in formats that users cannot adapt, such as PDF ([W3C WAI](https://www.w3.org/WAI/teach-advocate/accessible-presentations/)). HTML is an adaptable format. Marp's HTML output allows only known-safe HTML elements ([Marp](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)), but its `--allow-local-files` option is a "potential security risk" ([Marp](https://github.com/marp-team/marp-cli/blob/main/README.md)). The Google Slides API embeds charts only from Google Sheets ([Google](https://developers.google.com/workspace/slides/api/guides/add-chart)). Thus, a PPTX import is probably the best way into Google Slides, but this research did not test it.

```mermaid
flowchart LR
  F["Tavola file"] --> D["Doc view"]
  F --> K["Deck view"]
  D --> H["Static HTML with no scripts"]
  D --> T["Typst or a print CSS engine"]
  T --> P1["Tagged PDF document"]
  K --> C["Headless Chromium with tags on"]
  C --> P2["Tagged PDF deck"]
  K --> X["PptxGenJS"]
  X --> PX["Editable PPTX: native text, tables and charts, with diagrams as pictures"]
```

## Make safety a property of the format, and sandbox extensions

The requirements promise that an unknown Tavola file is no more risky than a text file. The requirements also say that a file reaches nothing outside itself, unless the reader approves a declared source.

### File format features that fetch data, run code or restyle content became attack paths

The table lists the features that other formats added and the attacks that followed.

| Feature | Attack | Evidence | Tavola rule |
|---|---|---|---|
| HTML attachments | HTML smuggling: the browser assembles malware from the page | Microsoft, 11 November 2021 ([Microsoft](https://www.microsoft.com/en-us/security/blog/2021/11/11/html-smuggling-surges-highly-evasive-loader-technique/)) | No HTML output from file content |
| SVG images | Phishing: 2,825 SVG phishing emails in the first quarter of 2025 ([Securelist](https://securelist.com/svg-phishing/116256/)), and SVG is the third most common malicious attachment ([Hoxhunt](https://hoxhunt.com/blog/svg-phishing-email-attachments-mini-report)) | Kaspersky; Hoxhunt | SVG only as a static image |
| PDF `/Launch` action | A program starts when the file opens, and the Zeus botnet used this "by-design function" ([Didier Stevens](https://blog.didierstevens.com/2010/03/29/escape-from-pdf); [Computerworld](https://www.computerworld.com/article/2756874/zeus-botnet-exploits-unpatched-pdf-flaw.html)) | 2010 | No actions in files |
| PDF fonts | CVE-2024-4367: a malicious PDF ran JavaScript in PDF.js, the Firefox PDF reader ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-4367)) | 2024 | Parsers in sandboxes |
| Office remote templates | Follina, CVE-2022-30190 ([MSRC](https://msrc.microsoft.com/blog/2022/05/guidance-for-cve-2022-30190-microsoft-support-diagnostic-tool-vulnerability); [MITRE ATT&CK](https://attack.mitre.org/techniques/T1221/)) | 2022 | No remote templates or includes |
| Office macros | Microsoft now blocks macros in files from the internet by default ([Microsoft](https://learn.microsoft.com/en-us/microsoft-365-apps/security/internet-macros-blocked)) | Microsoft | No scripts |
| Remote images | Tracker images, so Apple Mail and Gmail now fetch images through proxies ([Apple](https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/); [Filippo Valsorda](https://words.filippo.io/how-the-new-gmail-image-proxy-works-and-what-this-means-for-you/)) | Apple; Gmail | No automatic fetch |
| Author CSS | Data theft with CSS alone ([PortSwigger](https://portswigger.net/research/blind-css-exfiltration)) | PortSwigger | No author CSS |
| Link text | Look-alike domain names; Chromium shows punycode "to defeat homoglyph attacks" ([Chromium](https://chromium.googlesource.com/chromium/src/+/main/docs/idn.md)) | Chromium | Show the real destination |
| Markdown apps | Joplin CVE-2024-49362 ([OSV](https://osv.dev/vulnerability/CVE-2024-49362)), an Obsidian chain from Markdown to a shell ([CodeAnt](https://codeant.ai/security-research/from-markdown-to-a-shell-obsidian-desktop-rce)), and VS Code webviews that read local files ([GitHub](https://www.github.com/microsoft/vscode/security/advisories/GHSA-fj7x-w8c2-xx4c)) | 2023–2026 | No Node.js access and no webview scripts |
| Parsers | A regular expression that froze the marked parser, CVE-2022-21681 ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2022-21681)); ZIP bombs ([USENIX WOOT](https://www.usenix.org/conference/woot19/presentation/fifield)); libwebp CVE-2023-4863 ([Red Hat](https://access.redhat.com/security/cve/CVE-2023-4863)); FreeType CVE-2025-27363 ([SecurityWeek](https://www.securityweek.com/freetype-zero-day-being-exploited-in-the-wild/)) | 2019–2025 | Size limits, time limits and sandboxes |

In Joplin, one click on a link in an untrusted note ran HTML in an Electron window with full access to the Node.js APIs. In VS Code, a script in a webview read local files past the `localResourceRoots` check. Trail of Bits also used "DNS-based leaks to get around restrictive CSPs" in a VS Code extension webview ([Trail of Bits](https://blog.trailofbits.com/2023/02/21/vscode-extension-escape-vulnerability/)). The "no more risk than a text file" promise is true only under four conditions:

- Nothing in the file can run code.
- Nothing in the file can fetch data without reader consent.
- Nothing in the file can restyle the viewer.
- Each parser has a fixed limit on time and size.

### Build pages from a typed tree, not from sanitised HTML

HTML sanitisers remove dangerous markup, but each sanitiser in this list had bypasses or lost support:

- DOMPurify had 27 advisories in 2026 ([OSV](https://osv.dev/list?ecosystem=npm&q=dompurify)).
- An earlier DOMPurify bypass used MathML namespace confusion ([PortSwigger](https://portswigger.net/daily-swig/dompurify-mutation-xss-bypass-achieved-through-mathml-namespace-confusion)).
- The Bleach sanitiser is deprecated ([GitHub](https://github.com/mozilla/bleach/issues/698)).
- Ruby's Sanitize "cannot fully sanitize the contents of math or svg" ([Sanitize](https://github.com/rgrove/sanitize)).
- The browser HTML Sanitizer API shipped in Firefox 148 and Chrome 146 in early 2026, but not in Safari ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Sanitizer_API); [Chrome](https://developer.chrome.com/release-notes/146); [web.dev](https://web.dev/articles/sanitizer)).

Tavola never needs to accept HTML. Thus, the viewer can build each page from a typed document tree with safe DOM (Document Object Model) calls. In 2019, an XSS attack on Gmail's AMP for Email used element ids, a technique called DOM clobbering ([PortSwigger](https://portswigger.net/daily-swig/google-fixes-xss-bug-in-gmails-dynamic-email-feature)). Shadow DOM is not a security boundary ([W3C](https://lists.w3.org/Archives/Public/public-webapps-github/2020Oct/0796.html)), and Chromium plans to remove fenced frames ([blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/c9w5uH3eSuo/)).

- Build pages from the typed tree with safe DOM calls, never from HTML strings.
- Enable Trusted Types, which now work in all major browsers, as a second layer ([caniuse](https://caniuse.com/trusted-types)).
- Set a strict CSP (Content Security Policy) as a third layer.
- Allow only `https:`, `http:` and `mailto:` links.
- Show the real link destination in a form that resists look-alike domains.
- Never turn author ids into page ids; GitHub-style sanitisers add a `user-content-` prefix ([hast-util-sanitize](https://github.com/syntax-tree/hast-util-sanitize/blob/main/lib/schema.js)).
- Show SVG only as an image from a static renderer such as resvg ([resvg](https://github.com/linebender/resvg)).
- Give native viewers no script engine, as Adaptive Cards do: "No code is needed or allowed" ([Microsoft](https://learn.microsoft.com/en-us/adaptive-cards/)).
- Follow Electron's security checklist for an Electron viewer ([Electron](https://electronjs.org/docs/latest/tutorial/security)).
- Do not use Shadow DOM or fenced frames for isolation.

The link rule is stricter than markdown-it. By default, markdown-it blocks only `javascript:`, `vbscript:`, `file:` and `data:` links, and it allows `data:` images in GIF, PNG, JPEG and WebP formats ([markdown-it-py](https://markdown-it-py.readthedocs.io/en/latest/security.html)).

```mermaid
flowchart LR
  subgraph core["Trusted viewer core"]
    P["Parser and validator"] --> T["Typed tree"]
    T --> B["Safe DOM builder"]
  end
  subgraph s1["Sandbox 1: iframe with opaque origin, no network"]
    R["Mermaid and Vega renderers"]
  end
  subgraph s2["Sandbox 2: WebAssembly with zero imports"]
    X["Extension"]
  end
  T -->|"block data"| R
  R -->|"SVG, checked"| B
  T -->|"block data"| X
  X -->|"inert scene"| B
  B -.->|"only after consent"| N["Declared data source"]
```

The diagram shows the trust boundaries. Only the viewer core touches the page. Renderers and extensions get block data and return output that the core checks.

### Ask for reader consent for each block that needs external data

EchoLeak (CVE-2025-32711) shows why the rule must cover images too. Microsoft 365 Copilot's CSP allowed images only from Microsoft-related domains. Attackers still took data with no user action, through images that loaded automatically, SharePoint server-side fetches and a Teams URL ([arXiv](https://arxiv.org/abs/2509.10540v1)).

The consent design is the difficult part, and the research gives warnings.

| Study | Result |
|---|---|
| Felt et al., Android install-time permissions | 17% of users paid attention to the permissions, and 3% understood them ([Felt et al.](https://research.google/pubs/android-permissions-user-attention-comprehension-and-behavior/)) |
| Wijesekera et al., 6,048 hours of use and 27 million permission requests | The app and the permission alone predicted user decisions 51.3% of the time, and app visibility raised this to 83.5%. The request rate made a prompt for each request impractical ([Wijesekera et al.](https://usenix.org/sites/default/files/conference/protected-files/sec15_slides_wijesekera.pdf)) |
| Vance et al., fMRI and eye-tracker studies | Users habituate to warnings within days, and warnings that change their appearance degrade more slowly ([Vance et al.](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf); [MIS Quarterly](https://aisel.aisnet.org/misq/vol42/iss2/3)) |

Jupyter trusts each notebook as a whole ([Jupyter](https://jupyter-server.readthedocs.io/en/latest/operators/security.html)). VS Code Workspace Trust has a Restricted Mode, but it cannot stop a malicious extension ([VS Code](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)). These whole-file prompts come when the file opens, not when a block needs data.

```mermaid
flowchart TD
  A["Block declares an external source"] --> B{"Policy decides?"}
  B -->|Allow| F["Fetch from the exact source only"]
  B -->|"Deny or no policy"| S["Show the static fallback"]
  S --> C{"Reader asks for live data?"}
  C -->|No| S2["Keep the static fallback"]
  C -->|Yes| P["Prompt names the host and the signer"]
  P --> D{"Reader approves?"}
  D -->|No| S2
  D -->|Yes| R["Remember for this file and this source"]
  R --> F
  F --> U["Treat the response as untrusted data"]
```

- Show a static fallback in place of each live block until the reader asks for live data.
- Name the exact host and the signer, if any, in the prompt.
- Remember approvals for each file and each source.
- Let organisation policies decide most cases in advance.
- Require exact sources, not wildcards.
- Treat each response as untrusted data.

### Run extensions as WebAssembly with no imports, and draw their output in the viewer

WebAssembly (Wasm) is a portable bytecode format that runs in a sandbox. Wasmtime gives a module no access that the host does not grant ([Wasmtime](https://docs.wasmtime.dev/security.html)). It can stop code that runs too long with instruction counts ("fuel") or time limits ("epochs") ([Wasmtime](https://docs.wasmtime.dev/examples-interrupting-wasm.html)). WASI 0.3.0, the standard Wasm system interface, reached ratification on 11 June 2026 ([Bytecode Alliance](https://bytecodealliance.org/articles/WASI-0.3)).

| Sandbox | Isolation | Evidence | Decision |
|---|---|---|---|
| JavaScript realms (Figma, 2019) | Low | Figma built its plugin sandbox on Realms in 2019 ([Figma](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/)). After escapes, it moved to QuickJS compiled to Wasm, "intrinsically more secure" ([Evan Wallace](https://madebyevan.com/figma/an-update-on-plugin-security/)). | Reject |
| vm2 (Node.js) | Low | Discontinued in 2023 after repeated escapes ([Semgrep](https://semgrep.dev/blog/2023/discontinuation-of-node-vm2)) | Reject |
| Deno permissions | Medium | Bypass CVE-2025-48888 ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2025-48888)) | Reject for untrusted code |
| Obsidian plugins | None | "Obsidian is unable to reliably restrict plugins" ([Obsidian](https://obsidian.md/help/plugin-security)) | Reject |
| VS Code extensions | None | "Extensions have the same permissions as VS Code itself" ([VS Code](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace)) | Reject |
| ShadowRealm | Not available | Still at TC39 Stage 2.7 ([TC39](https://github.com/tc39/proposals)) | Wait |
| Wasm components (Zed) | High | Typed interfaces and declared capabilities ([Zed](https://zed.dev/blog/zed-decoded-extensions); [Zed](https://zed.dev/docs/extensions/capabilities.html)). Zed's sandbox escape came through archive extraction, outside Wasm ([TechTimes](https://www.techtimes.com/articles/325481/20260825/zed-extension-sandbox-escape-patched-archive-layer-bypassed-wasm-isolation.htm)). | Use |
| Shopify Functions (Wasm) | High | About 11 million instructions for carts of up to 200 lines, and no network by default ([Shopify](https://shopify.dev/docs/apps/build/functions/optimize-instruction-counts); [Shopify](https://shopify.dev/docs/apps/build/functions/programming-languages)) | Copy the budgets |

Figma now enforces the network domains that each plugin declares ([Figma](https://developers.figma.com/docs/plugins/making-network-requests)). But Wasm runtimes also have bugs. Wasmtime had CVE-2023-26489, with a CVSS score of 9.9 ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2023-26489)). Cloudflare states that there is "no known complete defense against Spectre", a CPU timing attack ([Cloudflare](https://developers.cloudflare.com/workers/reference/security-model/)). Thus, Tavola needs more than one layer.

A browser CSP alone cannot prove "no network":

- WebRTC is outside the CSP `connect-src` rule ([Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1783489)).
- Page navigation is also outside `connect-src` ([Report URI](https://blog.report-uri.com/connection-allowlist-an-egress-firewall-for-the-browser/)).
- Policy inheritance into frames had bugs ([Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1966927); [Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1800890)).
- High-resolution timers enable Spectre attacks ([web.dev](https://web.dev/articles/why-coop-coep)).

The safest design gives extensions no way to reach the network at all. An inert scene is a list of shapes and text with no code.

- Make each extension a Wasm component with zero imports.
- Export one pure function from block data, theme and size limits to an inert scene or restricted SVG.
- Check the output in the viewer, remove all URLs and cap its size before display.
- Implement sort and hover in the viewer, not in the extension.
- Run each component with instruction and memory budgets, and with no clocks or shared memory.
- Run it in a Web Worker or a sandboxed iframe with the CSP `default-src 'none'`.
- Install and sign extensions ahead of time, and never fetch one at display time.
- Show extension trust levels, as Grafana does for plugin signatures ([Grafana](https://grafana.com/docs/grafana/latest/administration/plugin-management/plugin-sign/)).
- Test each leak channel in each major browser before you claim "no network".

### Agents that read Tavola files face deception that no sandbox removes

Indirect prompt injection is an attack that hides instructions for an AI model in content that the model reads ([Greshake et al.](https://arxiv.org/abs/2302.12173); [OWASP](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)). Files already carry it.

| Technique | Example | Format control |
|---|---|---|
| Hidden text in papers | Hidden prompts for AI reviewers in 17 arXiv papers ([Smithsonian](https://www.smithsonianmag.com/smart-news/some-researchers-are-hiding-secret-messages-in-their-papers-but-theyre-not-meant-for-humans-180986996/)) | No author CSS, so style cannot hide text |
| Unicode tag characters | Invisible instructions for models ([Cisco](https://blogs.cisco.com/ai/understanding-and-mitigating-unicode-tag-prompt-injection)), and phishing from September 2026 ([Microsoft](https://www.microsoft.com/en-us/security/blog/2026/09/03/ascii-smuggling-crosses-over-from-ai-prompt-injection-to-phishing-evasion/)) | The validator flags tag characters |
| Bidirectional controls | Text that displays in a different order from the order that software reads ([CERT](https://kb.cert.org/vuls/id/999008); [Unicode](https://www.unicode.org/reports/tr55/)) | The validator flags bidi controls |
| Zero-width characters | Invisible characters inside words ([Unicode](https://www.unicode.org/reports/tr55/)) | The validator flags them, except where a language needs them |

| Defence | Result | Limit |
|---|---|---|
| Spotlighting (marks untrusted text for the model) | Attack success fell from over 50% to under 2% ([arXiv](https://arxiv.org/abs/2403.14720v1)) | A model-level control, not a guarantee |
| Instruction hierarchy (system text outranks user text, which outranks third-party text) | On GPT-3.5, it "drastically increased robustness" ([arXiv](https://arxiv.org/abs/2404.13208v1)) | The authors say that models are "likely still vulnerable to powerful adversarial attacks" |
| CaMeL (separates control flow from data flow) | Solved 77% of AgentDojo tasks, against 84% with no defence ([arXiv](https://arxiv.org/abs/2503.18813)) | Lower task success |

Simon Willison's "lethal trifecta" gives a practical threat model: private data, untrusted content and a way to send data out ([Simon Willison](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)). **The format can remove places to hide text, but it cannot make content safe to obey.**

- Allow style only through themes, so that no text can hide by its colour or size.
- Make the validator flag tag, bidi and zero-width characters.
- Offer an agent view that shows exactly the text that a model will read.
- Do not use C2PA Annex A.8, because it stores the manifest in invisible Unicode variation selectors ([C2PA](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)).
- Limit the safety claim to two promises: nothing runs, and nothing loads without consent.

Anthropic limits its claim for shared artifacts in the same way. People outside the organisation see the label "Content is user-generated and unverified" ([Claude Code docs](https://code.claude.com/docs/en/artifacts)). Its help page says: "Treat someone else's artifact the way you'd treat a file from an unknown sender" ([Claude Help](https://support.claude.com/en/articles/9547008-publishing-and-sharing-artifacts)).

## Give agents a validator loop, anchors and typed metadata

### The validator must check content, not only syntax

Constrained decoding limits a model's output to tokens that fit a schema. It fixes syntax, but not content, as the table shows.

| Evidence | Result |
|---|---|
| Prompt format (He et al.) | GPT-3.5-turbo's score on a code-translation task "varies by up to 40%" with the prompt template ([arXiv](https://arxiv.org/abs/2411.10541)) |
| OpenAI Structured Outputs | 100% on complex schema tests, against below 40% for gpt-4-0613. The model alone, without constrained decoding, reached 93% ([OpenAI](https://openai.com/index/introducing-structured-outputs-in-the-api/)) |
| SOB benchmark (April 2026) | Near-perfect schema compliance, but best exact values of 83.0% from text, 67.2% from images and 23.7% from audio ([arXiv](https://arxiv.org/abs/2604.25359)) |
| Generated workflows | Overall validity of only 0.684 ([arXiv](https://arxiv.org/abs/2611.27106)) |
| DIAGRAM-FAIL-BENCH (630 Mermaid tasks) | A black-box verifier raised executable success only from 51.43% to 60.00% on a 70-task subset ([NeurIPS](https://neurips.cc/virtual/2026/173008)) |
| Self-correction research | Models fix errors well with reliable external feedback ([Kamoi et al.](https://arxiv.org/abs/2406.01297); [Self-Debug](https://arxiv.org/abs/2304.05128)). Without it, the gains are "often modest" ([Olausson et al.](https://arxiv.org/abs/2306.09896)) |
| dbt Labs documentation | A proposed linter already found 67 MDX mistakes that failed silently ([dbt Labs](https://github.com/dbt-labs/docs.getdbt.com/issues/9774)) |

Anthropic's structured outputs do not support recursive schemas, `oneOf` or `not` ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)). On the Claude API, a request cannot use citations and structured outputs together ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/citations)). Thus, **the Tavola validator is the external feedback that makes agent self-repair work**, and it must check content, not only syntax:

- Check that each dataset column and diagram node that a block names exists.
- Check that types match, for example a numeric `y` field.
- Check that all ids are unique.
- Check that each chart and diagram has a title and a description.
- Check that each slide fits the text budget of its layout.
- Check theme contrast against WCAG 2.2.

Design one diagnostic object, and map it to each tool. The table gives the fields and their precedents.

| Field | Purpose | Precedent |
|---|---|---|
| `rule` | A stable rule id, such as `chart.field-unknown` | Error codes in rustc and LSP (Language Server Protocol) ([LSP](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/)) |
| `severity` | Error, warning or note | LSP levels; SARIF 2.1.0, the static analysis format of GitHub code scans ([GitHub](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning)) |
| `message` | Plain-language text | Elm's "Compiler Errors for Humans" ([Elm](https://elm-lang.org/news/compiler-errors-for-humans)) |
| `location` | Byte range, line, column, block id and JSON Pointer | LSP ranges; JSON Pointer paths in A2UI errors ([A2UI](https://a2ui.org/specification/v1.0-a2ui/)) |
| `help` | How to fix the problem | The rustc `help` note ([rustc](https://rustc-dev-guide.rust-lang.org/diagnostics.html)) |
| `fix` | A suggested edit with an applicability level | rustc levels from `MachineApplicable` to `Unspecified` |

JSON Schema also standardises the output of validation results ([JSON Schema](https://json-schema.org/draft/2020-12/json-schema-core)). The example shows one diagnostic. It is an illustration, not a final specification.

```json
{
  "rule": "chart.field-unknown",
  "severity": "error",
  "message": "The chart uses column 'revenu', but dataset 'sales-2026' has no such column.",
  "location": {"block": "revenue-2026", "pointer": "/y", "line": 14, "bytes": [402, 408]},
  "help": "Use one of these columns: quarter, revenue.",
  "fix": {"replace": "revenue", "applicability": "MachineApplicable"}
}
```

Agent Skills is a format that teaches an agent a task with a short instruction file ([Agent Skills](https://agentskills.io/specification)). Its limits give Tavola a useful budget:

- The `name` field has at most 64 characters, and `description` has at most 1,024 characters.
- Agents load only about 100 tokens of metadata at the start.
- The specification recommends a body under 5,000 tokens.
- The `skills-ref validate` tool checks a skill.

AGENTS.md, a file of instructions for code agents, is in over 60,000 open-source projects ([agents.md](https://agents.md/)). The Agentic AI Foundation of the Linux Foundation manages it. Slack's block reference points code agents to a Slack plugin with a `block-kit` skill ([Slack](https://docs.slack.dev/reference/block-kit/blocks)).

- Ship a Tavola Agent Skill that teaches the whole v1 vocabulary, with examples, in under 5,000 tokens.
- If the vocabulary does not fit that budget, make the vocabulary smaller.
- Keep block schemas inside the vendor-supported subset: no recursion, `oneOf` or `not`.
- Tell agents in the skill to run the validator before they share a file.

### Search tools index Markdown folders but return files, not blocks

A chunk is a part of a file that a search index stores as one unit. Contextual Retrieval is an Anthropic method that adds a short context line to each chunk before the chunk goes into the index ([Anthropic](https://www.anthropic.com/news/contextual-retrieval)). The table shows the failure rate: the share of queries whose correct chunk was not in the top 20 results.

| Configuration | Failure rate | Reduction |
|---|---|---|
| Baseline | 5.7% | — |
| "Contextual embeddings" (vectors of chunks with context) | 3.7% | 35% |
| Plus contextual BM25, a keyword relevance formula | 2.9% | 49% |
| Plus a reranker | 1.9% | 67% |

The method cost about $1.02 per million document tokens. Anthropic also advises no retrieval at all for collections under about 200,000 tokens. **Tavola's title, description, date and heading path can supply the context line with no model cost.** Other retrieval studies give these results:

- No chunk size is best for all datasets ([arXiv](https://arxiv.org/abs/2505.21700)).
- The cost of semantic chunk splits "is not matched by consistent performance gains" ([arXiv](https://arxiv.org/abs/2410.13070)).
- On a benchmark of financial text and tables, hybrid keyword and vector search was the best of the tested methods ([arXiv](https://arxiv.org/abs/2506.12071)).
- In one study, tables in Markdown gave better search vectors than tables in JSON ([arXiv](https://arxiv.org/abs/2505.11545)).
- For charts, search by caption scored 41.53%, against 42.53% for a separate index of charts and text ([arXiv](https://arxiv.org/abs/2502.14864)).

Thus, mandatory chart titles and descriptions also serve as search text. Search tools already index Markdown folders, as the table shows.

| Tool | Index location | What a result points to | Metadata |
|---|---|---|---|
| qmd (about 32,000 GitHub stars) | A separate SQLite index of `**/*.md` files | A file and a chunk of about 900 tokens | Filters on typed front matter; keyword search, sqlite-vec vectors, rank fusion and a reranker; an MCP server; local models of about 2 GB ([qmd](https://github.com/tobi/qmd)) |
| ck, semtools and Smart Connections | Separate cache folders ([ck](https://github.com/BeaconBay/ck); [semtools](https://github.com/run-llama/semtools); [Smart Connections](https://github.com/brianpetro/obsidian-smart-connections)) | Files | — |
| Amazon Bedrock knowledge bases | The hosted service | Chunks of a document | Metadata in a separate file of up to 10 KB ([AWS](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-metadata.html)) |
| OpenAI file search | The hosted service | A whole file, with no location inside it ([OpenAI](https://developers.openai.com/api/docs/guides/tools-file-search)) | — |

Agents use both keyword and vector search. Cursor measured 12.5% higher average accuracy when semantic search supplemented grep ([Cursor](https://cursor.com/blog/semsearch)). A secondary source reports that Claude Code uses grep-style search with no index ([blog](https://vadim-blog.vercel.app/2026/claude-code-no-indexing)). **Each surveyed tool keeps its index outside the source files, and no tool returns block identifiers.**

```mermaid
flowchart LR
  F["Folder of .tav.md files"] --> C["Chunker: one chunk per section and per rich block"]
  C --> X["Context line from title, description, date and heading path"]
  X --> I["Index: SQLite FTS5 and sqlite-vec"]
  I --> M["MCP server"]
  M --> A["Retrieval agent"]
  A --> Q["Answer with quote and anchor"]
  Q --> V["Viewer opens the cited rich block"]
```

### Use layered anchors, because Markdown defines no fragment identifiers

A fragment identifier is the `#part` of a link that points inside a file. RFC 7763 says that Markdown "does not define any fragment identifiers" ([RFC 7763](https://www.rfc-editor.org/rfc/rfc7763.html)). Each current method fails when it works alone, as the table shows.

| Method | Example | Stable after edits | Clean in plain tools | Note |
|---|---|---|---|---|
| GitHub heading slug | `#revenue-by-quarter` | Low: it changes when the heading changes, and duplicates get `-1` and `-2` ([GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)) | High | GitHub removes `id` attributes that authors write ([github/markup](https://github.com/github/markup)), and Pandoc makes similar automatic ids ([Pandoc](https://pandoc.org/MANUAL.html#extension-auto_identifiers)) |
| Explicit heading id | `## Revenue {#rev}` | High | Low: `{#rev}` appears in the heading (local test, [commonmark.js](https://www.npmjs.com/package/commonmark)) | — |
| Obsidian block id | `^rev-q4` at a line end ([Obsidian](https://help.obsidian.md/links)) | High | Low: `^rev-q4` prints as text (local test) | comrak can parse it into an id that is "never rendered as text" ([comrak](https://docs.rs/comrak/latest/comrak/options/struct.Extension.html)) |
| Logseq id property | A UUID in the file | High | Low: UUIDs are unreadable | Custom ids reportedly do not work ([Logseq](https://discuss.logseq.com/t/confused-by-how-logseq-treats-the-id-property/1558)) |
| W3C quote selector | An exact quote with a prefix and a suffix ([W3C](https://www.w3.org/TR/annotation-model/)) | Medium: Hypothesis finds quotes again after edits ([Hypothesis](https://web.hypothes.is/blog/fuzzy-anchoring/)) | High: it is outside the file | — |
| Text fragment link | `#:~:text=revenue%20rose` | Medium | High: it is outside the file | Chrome 80–81, Safari 16.1 and Firefox 131 support it ([WICG](https://wicg.github.io/scroll-to-text-fragment/); [caniuse](https://caniuse.com/url-scroll-to-text-fragment)) |
| RFC 5147 line range | `#line=10,20` | Low | High | Plain text only ([RFC 5147](https://www.rfc-editor.org/rfc/rfc5147.html)) |

Citation tools differ. Anthropic's citations API returns character, page or content-block locations that are "guaranteed to contain valid pointers" ([Anthropic](https://platform.claude.com/docs/en/build-with-claude/citations)). OpenAI file search cites whole files ([OpenAI](https://developers.openai.com/api/docs/guides/tools-file-search)). Thus, combine anchors in layers:

1. Write short readable ids into the file when a tool first saves or cites a section or rich block.
2. Put rich block ids in the typed body.
3. Put paragraph ids in a short `^id` marker at the line end, which plain tools show as text.
4. Keep GitHub-compatible heading slugs as a fallback.
5. Use W3C-style quote selectors for passages that are smaller than a block.
6. Store a content hash, so that a tool can detect a changed passage.
7. Define Tavola's own fragment syntax in its registered Markdown variant.
8. Send rich blocks to the Claude API as separate content blocks, so that citation locations map to block ids.

The example shows the proposed anchors. It is an illustration, not a final specification.

````markdown
## Revenue by quarter

Revenue rose in each quarter of 2026. ^p-rev-rise

```chart
id: revenue-2026
type: bar
data: sales-2026
x: quarter
y: revenue
title: Revenue by quarter, 2026
description: Revenue rose in each quarter of 2026.
```
````

A citation can then point to `review.tav.md#revenue-2026` or to `review.tav.md#p-rev-rise`.

### Keep metadata flat and typed, because tools ignore metadata that they cannot read

Dublin Core and schema.org's CreativeWork give portable meanings for title, topic, audience and dates ([DCMI](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/); [schema.org](https://schema.org/CreativeWork)). Hugo, Docusaurus and Obsidian show the field names that authors use today ([Hugo](https://gohugo.io/content-management/front-matter/); [Docusaurus](https://docusaurus.io/docs/api/plugins/@docusaurus/plugin-content-docs); [Obsidian](https://obsidian.md/help/properties)).

| Tavola field | Type | Standard equivalent | Note |
|---|---|---|---|
| `title` | String | Dublin Core `title` | Mandatory |
| `description` | String | schema.org `abstract` | Mandatory, because agents read it to choose files |
| `topic` | Free text plus optional controlled terms | Dublin Core `subject`, schema.org `about` | In one study, keyword searches lost more than a third of their results without subject headings ([Gross & Taylor](https://core.ac.uk/download/232790619.pdf)) |
| `readers` | Free text plus a suggested list | schema.org `audience` | Do not call it `audience`, because MCP uses `audience` for `user` or `assistant` ([MCP](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)) |
| `date` and `modified` | ISO 8601 date | Dublin Core dates | — |
| `language` | BCP 47 language tag | Dublin Core `language` | — |
| `tavola` | Format version, `major.minor` | glTF-style version | Marks the file as a Tavola file |

The llms.txt convention summarises a website for AI tools. Its adoption grew 8.8-fold, but **97% of these files received no requests from AI tools** ([PPC Land](https://ppc.land/llms-txt-adoption-rises-8-8x-but-97-of-files-get-zero-ai-requests/)). OtterlyAI counted 84 requests for `/llms.txt` among more than 62,100 visits from AI bots in 90 days ([Otterly](https://otterly.ai/blog/the-llms-txt-experiment/)). Thus, metadata helps only when current tools read it.

The raw file must also read well as plain Markdown, because agents convert files to Markdown today. Microsoft's MarkItDown converter has about 200,000 GitHub stars ([MarkItDown](https://github.com/microsoft/markitdown)). ObjectGraph, a 2026 proposal for an agent file format on top of Markdown, used 59% of a file's tokens. It answered 93.9% of questions correctly, against 97.2% for a full read ([arXiv](https://arxiv.org/abs/2604.27820)).

- Keep fields flat and typed, so that they flow into qmd filters, Bedrock metadata files and MCP resources.
- Quote version strings in front matter, and let the schema decide types.

The example shows proposed front matter. It is an illustration, not a final specification.

```yaml
---
tavola: "1.0"
title: "Q4 2026 revenue review"
description: "Revenue, margin and risks for Q4 2026, with a forecast for 2027."
topic: [revenue, forecast]
readers: [executives, finance team]
date: "2026-12-10"
language: en-AU
extensions:
  - id: acme.waterfall
    version: "2.1.0"
    sha256: "9f2c…"
    required: false
---
```

## Base the package format, version rules and identity on Zipdown and glTF

### Store one UTF-8 file with hashed assets after the body

Zipdown is the closest precedent. It stores images and other assets as base64 text after the Markdown body, with an index of SHA-256 hashes ([Zipdown](https://zd.treeflow.ai/spec/)). Its main rule is that "every plain Markdown file is a valid Zipdown file with zero assets". Its other properties are:

- Version 0.5 is dated 11 November 2026, and the authors call it "not yet stable".
- The authors intend it as an Experimental RFC.
- IANA registered the `zipdown` Markdown variant on 13 November 2026 ([IANA](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml)).
- Implementations exist in C, PHP and Java.
- The index gives the path, size and line range of each asset, with SHA-256 hashes.
- "A renderer MUST NOT load anything from outside the file".
- A file can carry one Ed25519 signature in its header.

Base64 adds about 33% to the size of binary assets ([Khronos](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)). An asset change also makes a large Git diff. A viewer page with a CSP must list `data:` sources explicitly to show embedded images ([W3C](https://www.w3.org/TR/CSP3/)).

| Option | Precedent | Plain-text read | Git diffs | One file | Main risk | Decision |
|---|---|---|---|---|---|---|
| One text file with base64 assets after the body | Zipdown; Jupyter attachments ([nbformat](https://nbformat.readthedocs.io/en/latest/format_description.html)) | High | Medium: an asset change makes a large diff | Yes | 33% size overhead for binaries | Use as the canonical form |
| Folder bundle | TextBundle ([TextBundle](https://textbundle.org/spec/)) | High | High | No | A copy of the text file alone loses the assets | Optional |
| ZIP package | EPUB 3.3 and ODF ([W3C](https://www.w3.org/TR/epub-33/); [OASIS](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part2-packages/OpenDocument-v1.3-os-part2-packages.html)) | Low | Low | Yes | Zip Slip paths ([Snyk](https://security.snyk.io/research/zip-slip-vulnerability)), and a ZIP bomb with a ratio over 28 million ([David Fifield](https://www.bamsoftware.com/hacks/zipbomb/)) | Optional transport, with defences |
| Web Bundles | Chrome | Low | Low | Yes | Chrome removed navigation to Web Bundles in February 2023 ([Chrome](https://developer.chrome.com/docs/web-platform/web-bundles)) | Reject |

```mermaid
flowchart TB
  subgraph file["One .tav.md file in UTF-8"]
    FM["Front matter: YAML metadata and extension pins"]
    BODY["Markdown body: headings, prose and lists"]
    RB["Rich blocks: chart, dataset and diagram blocks"]
    AS["Optional asset section: base64 with SHA-256 hashes"]
    SG["Optional signature block"]
  end
  FM --> BODY --> RB --> AS --> SG
```

- Make one UTF-8 text file the canonical form, with an optional hashed asset section after the body.
- Use identical asset references in the optional folder bundle.
- Allow ZIP only as a transport, with path, size and ratio checks.
- Show SVG assets only as images, under SVG 2 secure modes or an SVG Native profile ([W3C](https://www.w3.org/TR/SVG2/conform.html); [SVG WG](https://svgwg.org/specs/svg-native/)).
- Decide early: adopt the Zipdown container, or define a compatible profile.

Zipdown is a draft that is "not yet stable", and Tavola cannot control its changes. That is the main argument for a compatible profile.

### Use the `.tav.md` suffix and register `variant=tavola`

IANA, the internet registry of media types, has no `+markdown` suffix for media types ([IANA](https://www.iana.org/assignments/media-type-structured-suffix/media-type-structured-suffix.xhtml)). RFC 7764 made a registry of Markdown variants with a "First Come First Served" policy ([RFC 7764](https://www.rfc-editor.org/rfc/rfc7764)):

- The registry has 14 entries, among them quarto, myst, mdc and zipdown ([IANA](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml)).
- Only the names "Standard", "Common" and "Markdown" are reserved.
- Thus, `text/markdown; variant=tavola` is available under the RFC 6838 rules ([RFC 6838](https://www.rfc-editor.org/rfc/rfc6838)).

RFC 7763 lists "Magic number(s): None" for Markdown, so no byte pattern identifies the format ([RFC 7763](https://www.rfc-editor.org/rfc/rfc7763)). Thus, a front matter key must mark a file as a Tavola file.

| File suffix | GitHub | VS Code | Obsidian | qmd default | Collision | Decision |
|---|---|---|---|---|---|---|
| `.tav.md` | Markdown: Linguist supports multi-dot suffixes ([Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/language.rb)) | Markdown: the longest suffix match wins ([VS Code](https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/services/languagesAssociations.ts)) | Markdown: Obsidian reads `.md` ([Obsidian](https://help.obsidian.md/file-formats)) | Indexed: `**/*.md` ([qmd](https://github.com/tobi/qmd)) | None | Use |
| `.tav` | Not Markdown | Not Markdown | Not shown | Not indexed | None on fileinfo.com ([fileinfo](https://fileinfo.com/extension/tav)) | Use only if a file association in the operating system matters more |
| `.tvl` | — | — | — | — | TurboTax data files ([fileinfo](https://fileinfo.com/extension/tvl)) | Reject |

RFC 7763 also recommends the Apple UTI (Uniform Type Identifier) `net.daringfireball.markdown`. Apple added this system type in its version 27 operating systems ([Daring Fireball](https://daringfireball.net/linked/2026/07/06/markdown-uti-os-27); [Apple](https://developer.apple.com/documentation/uniformtypeidentifiers/uttypemarkdown)).

- Use the `.tav.md` suffix.
- Register `text/markdown; variant=tavola` with IANA.
- Declare an Apple UTI for Tavola that conforms to the Markdown type.

### Use glTF-style versions and a three-level fallback

| Version model | Rule | Fit for Tavola |
|---|---|---|
| WHATWG Living Standard (HTML) | No version numbers, and unknown elements degrade in place ([WHATWG](https://whatwg.org/faq); [WHATWG](https://html.spec.whatwg.org/multipage/dom.html)) | Low: files must look the same years later |
| Office Markup Compatibility (ECMA-376 Part 3) | Content marked as ignorable or as required, with alternative content ([Ecma](https://ecma-international.org/wp-content/uploads/ECMA-376-3_5th_edition_december_2015.zip)) | Medium: complex |
| ODF | Accepts foreign elements ([OASIS](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)) | Medium |
| glTF 2.0 | A `major.minor` version, an optional `minVersion`, and `extensionsUsed` and `extensionsRequired` lists ([Khronos](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)) | High |
| OpenAPI 3.2, JSON Schema, Protocol Buffers | `x-` extension fields, declared vocabularies, and unknown fields that stay in the output ([OpenAPI](https://spec.openapis.org/oas/v3.2.0.html); [JSON Schema](https://json-schema.org/draft/2020-12/json-schema-core); [Protocol Buffers](https://protobuf.dev/programming-guides/proto3/)) | High for the rule that keeps unknown content |

The glTF registry advises that material extensions not be required, "because the core glTF material can be considered a valid fallback" ([Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)). Catalogue formats give the fallback rules. Adaptive Cards renderers drop unknown element types and draw the rest of the card. They show `fallbackText` when a card is newer than the renderer ([Microsoft](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer)). The Notion API returns an "unsupported" block type ([Notion](https://developers.notion.com/reference/block)). But ProseMirror editors such as Tiptap discard content outside their schema, unless a developer enables a content check ([Tiptap](https://tiptap.dev/docs/guides/invalid-schema)).

```mermaid
flowchart TD
  A["Viewer opens a file"] --> B{"Format version supported?"}
  B -->|No| C["Show the whole file as plain Markdown"]
  B -->|Yes| D{"Rich block type known?"}
  D -->|No| E["Placeholder with the type name and the block source"]
  D -->|Yes| F{"All properties known?"}
  F -->|No| G["Ignore unknown properties, and keep them on save"]
  F -->|Yes| H["Draw the rich block"]
  G --> H
```

- Put a `major.minor` format version in the front matter.
- Add features only in minor versions, and never remove a feature in a minor version.
- Declare each extension in the front matter, and mark it as required or optional.
- Never drop unknown content when a tool saves a file.

Fenced syntax needs no extra work for this fallback, because the source of an unknown rich block is already a readable code block.

### Name extensions with a prefix, pin them with a hash, and never fetch them at display time

| Precedent | Rule | Lesson for Tavola |
|---|---|---|
| glTF vendor prefixes | 81 registered prefixes, and a path from vendor extension to ratified extension ([Khronos](https://github.com/KhronosGroup/glTF/blob/main/extensions/Prefixes.md)) | Anyone can name an extension without a central body |
| Typst packages | Authors "must always specify the full package version", and a cached package needs no network access ([Typst](https://github.com/typst/packages)) | Pin versions, and work offline |
| Go checksum database | The content of each module version is the same for everyone ([Go](https://go.dev/ref/mod)) | Pin content, not only names |
| npm and PyPI provenance | Signed records that link a package to its build ([npm](https://docs.npmjs.com/generating-provenance-statements); [PyPI](https://docs.pypi.org/attestations/)) | Sign extension builds |
| Chrome extensions | No code from remote servers ([Chrome](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)) | No fetch at display time |
| Bytecode Alliance | Members no longer develop the warg registry, and the wkg tool publishes Wasm components to OCI (Open Container Initiative) registries ([GitHub](https://github.com/bytecodealliance/registry); [GitHub](https://github.com/bytecodealliance/wasm-pkg-tools)) | Use OCI registries |

- Name each extension with a registered prefix and a name, such as `acme.waterfall`.
- Record the version and a SHA-256 hash of each extension in the front matter.
- Distribute signed extension components through OCI registries.
- Install extensions ahead of time, and never fetch one at display time.
- Define a path from vendor proposal to ratified Tavola rich block.

Under these rules, a malicious new version, as in the Mini Shai-Hulud attack, cannot replace an extension that a file pins by hash.

### Publish conformance tests first, and choose neutral governance

Test suites, more than prose, keep implementations of a format compatible.

| Precedent | Method | Lesson for Tavola |
|---|---|---|
| CommonMark | 652 runnable examples in the specification ([GitHub](https://github.com/commonmark/commonmark-spec)) | Make each example executable |
| JSON Schema | A shared test suite ([GitHub](https://github.com/json-schema-org/JSON-Schema-Test-Suite)) and cross-implementation reports from Bowtie ([Bowtie](https://github.com/bowtie-json-schema/bowtie)). A 2026 audit of format keywords still produced "130 merged pull requests" ([JSON Schema](https://json-schema.org/blog)). | A shared suite reduces differences between implementations, but it does not remove them |
| Web Platform Tests | Shared tests for all browsers ([WPT](https://github.com/web-platform-tests/wpt)) | Share one suite across viewers |
| glTF Validator | An official validator ([Khronos](https://github.com/KhronosGroup/glTF-Validator)) | Ship a reference validator |

- Write the specification with extractable examples and the RFC 8174 requirement keywords ([RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)).
- Publish a language-neutral repository of JSON test cases.
- Ship a reference validator and a sample corpus.
- Publish a public page of conformance results.
- Define separate conformance levels for producer tools and for consumer tools.

There are two build strategies. One strategy is one core with wrappers for each language, as comrak does ([comrak](https://github.com/kivikakk/comrak)). The other strategy is a separate parser for each language, tested against the shared suite. Useful parts exist. vl-convert converts Vega-Lite charts and does "not require a browser or Node.js" ([vl-convert](https://github.com/vega/vl-convert)). The wazero runtime runs Wasm from Go and "doesn't rely on CGO" ([wazero](https://github.com/tetratelabs/wazero)). But the Mermaid command-line tool still needs a headless browser ([mermaid-cli](https://github.com/mermaid-js/mermaid-cli)).

| Governance option | Example | Note |
|---|---|---|
| W3C Community Group | The DTCG | "Anyone may participate", and "No charter is required" ([W3C](https://www.w3.org/community/about/)) |
| Joint Development Foundation (Linux Foundation) | Hosts C2PA, Lottie and a "DocLang Specification" ([JDF](https://jointdevelopment.org/)) | Check DocLang before a decision |
| Foundation project | The OpenAPI Specification is "a project of the OpenAPI Initiative (OAI), under the auspices of the Linux Foundation" ([OpenAPI Initiative](https://github.com/OAI/OpenAPI-Specification/blob/main/GOVERNANCE.md)) | Community governance under a foundation |
| International standard | glTF went from Khronos to ISO/IEC 12113:2022 ([Khronos](https://www.khronos.org/gltf/)) | A later step |

- Publish the specification under CC BY 4.0, as C2PA does ([C2PA](https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html)).
- Give a patent promise under the OWFa 1.0 agreement ([OWF](https://www.openwebfoundation.org/the-agreements/the-owf-1-0-agreements-granted-claims/owfa-1-0)).
- Publish a trademark policy at launch.

The project now called CommonMark started as "Standard Markdown", and it had to change its name ([Coding Horror](https://blog.codinghorror.com/standard-markdown-is-now-common-markdown/)).

## Learn from trusted catalogues and agent-era interface protocols

### Catalogue formats lasted only where their platform needed them

A trusted catalogue format lets content use only a fixed set of components that the host draws.

| Format | Status | Evidence |
|---|---|---|
| AMP | Declined after Google dropped the AMP requirement for Top Stories in 2021 | [Google](https://developers.google.com/search/blog/2021/04/more-details-page-experience); [Press Gazette](https://pressgazette.co.uk/news/google-amp-publishers-top-stories/); [Wikipedia](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages) |
| AMP for Email | Dormant, and a DOM clobbering attack hit Gmail's version in 2019 | [Buttondown](https://buttondown.com/blog/whatever-happened-to-amp-email); [PortSwigger](https://portswigger.net/daily-swig/google-fixes-xss-bug-in-gmails-dynamic-email-feature) |
| Facebook Instant Articles | Shut down in April 2023 | [Wikipedia](https://en.wikipedia.org/wiki/Facebook_Instant_Articles) |
| Adaptive Cards | Active, but versions differ across Microsoft products | [Microsoft](https://learn.microsoft.com/en-us/adaptive-cards/); [Microsoft](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/adaptive-cards-overview) |
| Slack Block Kit | Active, with 23 block types | [Slack](https://docs.slack.dev/reference/block-kit/blocks) |
| Apple News Format | Active | [Apple](https://developer.apple.com/documentation/applenewsformat) |
| Portable Text | Still version 0.0.1 | [GitHub](https://github.com/portabletext/portabletext) |

The active formats belong to the platforms that draw them, so authors adopt them to reach those platforms. AMP also shows two other failures. Attackers used its Google-hosted URLs to hide phishing links ([Cofense](https://cofense.com/blog/google-amp-the-newest-of-evasive-phishing-tactic/)). Later, its `amp-script` component let authors run their own code in a Web Worker ([AMP](https://amp.dev/documentation/components/amp-script)). Tavola owns no dominant platform, so it must get adoption in a different way.

- Keep each Tavola file useful as plain Markdown, also where no Tavola viewer exists.
- Get two independent viewers to pass a shared conformance suite.
- Require no registration from authors or senders.

### Agent-era interface protocols use Tavola's model, but none is a durable file

Google released A2UI (Agent-to-User Interface) 0.8 as a public preview in December 2025 ([Google](https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/)). Version 0.9 added a handshake in which the app lists its catalogues, and "If nothing matches, no UI is sent" ([Google](https://developers.googleblog.com/a2ui-v0-9-generative-ui/); [CopilotKit](https://www.copilotkit.ai/blog/a2ui-whats-new-in-google-generative-ui-spec)). Critics said that catalogues are too restrictive and make all interfaces look alike ([InfoQ](https://www.infoq.com/news/2026/07/google-a2ui-genui/)). But **A2UI 1.0 became stable on 11 November 2026, with adopters outside Google such as Atlassian, Alation and Bloomberg** ([Google](https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)).

The A2UI 1.0 specification contains rules that Tavola also needs ([A2UI](https://a2ui.org/specification/v1.0-a2ui/)):

- Catalogues are JSON Schema documents, and a `catalogId` is "not a resolvable URI".
- A reference to an absent item shows as a placeholder.
- Errors carry codes and JSON Pointer paths, so that agents can repair their own output.
- Renderers must accept payloads that contain extension keys, and they must ignore unknown keys.
- Renderers "MUST NOT fetch" an external catalogue over the network.
- A `theme` inside a payload is invalid.
- The media type is `application/a2ui+json`, and `openUrl` needs a user action ([InfoQ](https://infoq.com/news/2026/12/google-a2ui-1/)).

The A2UI repository also holds unpublished `@a2ui/sandbox` and `@a2ui/catalog-vegachart` packages ([GitHub](https://github.com/google/A2UI)).

MCP Apps uses containment. It is the first official MCP extension, and it lets an MCP server show interactive HTML inside a host. Its specification, SEP-1865, is Final, and the stable version is dated 26 January 2026 ([MCP](https://modelcontextprotocol.io/community/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)). Its hosts include Claude, ChatGPT, VS Code, Goose and Postman ([GitHub](https://github.com/modelcontextprotocol/ext-apps)). The launch post concedes that the host then runs code that it did not write ([MCP Blog](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)).

Its controls are declared CSPs, host CSS variables and a sandbox proxy on a different origin. It also has the rule "Tools MUST return meaningful content array even when UI is available" ([MCP Apps](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)). Security vendors warn that MCP Apps adds attack surface ([Akamai](https://www.akamai.com/blog/security-research/new-mcp-specification-security-teams-must-prepare); [Backslash](https://www.backslash.security/blog/new-mcp-spec-opens-new-attack-surfaces)).

```mermaid
flowchart TB
  S["Safety models for rich content"] --> V["Vocabulary: the host draws trusted components"]
  S --> C["Containment: code runs in a sandbox"]
  V --> V1["A2UI 1.0"]
  V --> V2["Slack Block Kit"]
  V --> V3["Adaptive Cards"]
  V --> T1["Tavola core rich blocks"]
  C --> C1["MCP Apps"]
  C --> C2["Claude Artifacts"]
  C --> C3["AMP amp-script"]
  C --> T2["Tavola extensions"]
```

| Protocol or product | Safety model | Text fallback | Durable, portable file |
|---|---|---|---|
| A2UI 1.0 | Vocabulary | Placeholders for absent items | No: a session protocol |
| MCP Apps | Containment | Yes: text content is mandatory | No: a session protocol |
| AG-UI | Carries both models ([AG-UI](https://docs.ag-ui.com/concepts/generative-ui-specs)) | — | No: a session protocol |
| Vercel json-render | Vocabulary, with "no arbitrary code execution" ([GitHub](https://github.com/vercel-labs/json-render)) | — | No |
| Claude Artifacts | Containment: a strict CSP on a sandboxed origin, and HTML or `.md` sources ([Claude Code docs](https://code.claude.com/docs/en/artifacts)) | — | No: a hosted page |
| Gemini dynamic view | The model writes HTML, CSS and JavaScript for each response ([Google Research](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/)) | — | No: a hosted page |
| Tavola (proposed) | Vocabulary for core rich blocks, and containment for extensions | Plain Markdown | Yes |

Other products in this area are OpenAI's Apps SDK and ChatKit widgets ([OpenAI](https://openai.com/index/introducing-apps-in-chatgpt/); [OpenAI](https://developers.openai.com/api/docs/guides/chatkit-widgets)) and Vercel's AI SDK ([AI SDK](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces)). A hosted document disappears when its host shuts down. Tome shut down its presentation product on 30 April 2025 and deleted the user content that it still held ([Sacra](https://sacra.com/c/tome)).

- Use vocabulary safety for core rich blocks, and containment only for extensions.
- Supply what these protocols do not: an open, portable and durable file.
- Express Tavola's rich block catalogue as JSON Schema, in line with A2UI.
- Ship the viewer as an MCP App, so that Tavola files can display inside Claude and ChatGPT.
- Map Tavola charts to Slack's chart schema for a low-cost Slack export.

The main competitive risk is a large vendor that defines a file format on top of A2UI. Tavola's answer is what A2UI does not have: plain Markdown, readable diffs, doc and deck views, and anchors for search and citation. This research did not confirm how A2UI 1.0 renderers treat unknown component types.

## The evidence answers the three open questions

### Make signatures optional, separate from safety, and compatible with C2PA

C2PA (Coalition for Content Provenance and Authenticity) is the main standard for content provenance. **Annex A.9 of C2PA 2.4 (April 2026) covers `text/*` formats, such as Markdown, that have no format-specific section** ([C2PA](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)):

- The manifest goes between `-----BEGIN C2PA MANIFEST-----` and `-----END C2PA MANIFEST-----` lines.
- The block can be one comment line with a URL, or a multi-line block in front matter.
- The block goes at the start of the file, or at the end if the first line is reserved.
- A file can hold only one block.
- The hash excludes the block, and tools read the file in binary mode.
- Only LF and CRLF line ends are valid, and line ends outside the block must not change.
- The annex specifies no Unicode normalisation.

This design fits a Markdown file almost exactly. The burden is identity:

- C2PA signers need X.509 certificates on a trust list.
- The interim trust list froze on 1 January 2026 ([CAI](https://opensource.contentauthenticity.org/docs/conformance/trust-lists)).
- New signers join a conformance programme with a queue ([CAI](https://contentauthenticity.org/blog/raising-the-bar-for-trust-introducing-the-c2pa-conformance-program); [C2PA](https://c2pa.org/wp-content/uploads/sites/33/2026/07/Content-Credentials-Deployment-Guidance.pdf)).
- DigiCert, a certificate authority, expects production deployments to rely on the official trust list ([DigiCert](https://www.digicert.com/blog/why-c2pa-signing-requires-more-than-an-sdk)).

| Signature option | Identity assurance | Privacy | Set-up cost | Fit for Markdown |
|---|---|---|---|---|
| C2PA A.9 manifest | High: an X.509 certificate on a trust list | High | High: a certificate and a conformance queue | High: designed for text files |
| Sigstore keyless mode | High: a login identity and a short-lived certificate ([Sigstore](https://docs.sigstore.dev/quickstart/quickstart-cosign/)) | Low: the public Rekor log stores the digest, the signature and the signer's certificate | Low | Medium: a separate bundle |
| SSH signatures, as in Git | Medium: a key only ([GitLab](https://docs.gitlab.com/user/project/repository/signed_commits/ssh)) | High | Low | Medium |
| JWS with detached content (RFC 7797) | Medium: a key only ([RFC 7797](https://www.rfc-editor.org/rfc/rfc7797.html)) | High | Low | Medium |
| DSSE envelope | Medium: a key only ([docs.rs](https://docs.rs/dsse)) | High | Low | Medium |
| Zipdown Ed25519 signature in the header | Medium: a key only ([Zipdown](https://zd.treeflow.ai/spec/)) | High | Low | High |
| OpenPGP text mode | Medium | High | Medium | Low: it removes whitespace at line ends before it signs ([IETF](https://www.ietf.org/archive/id/draft-gallagher-openpgp-signatures-02.html)) |

Sigstore already signs AI models ([Sigstore](https://blog.sigstore.dev/model-transparency-v1.0)). But its public log does not suit confidential files. OpenPGP text mode does not suit Markdown, because two spaces at a line end make a hard line break in CommonMark. Thus, a "verified" file can display differently from the signed file.

PDF "shadow attacks" changed the displayed content of signed PDFs, and **16 of 29 PDF applications still showed a valid signature** ([NDSS](https://www.ndss-symposium.org/wp-content/uploads/ndss2021_1B-4_24117_paper.pdf)). Thus, a Tavola signature must cover each part that changes the display. A signer badge will also lose its effect on readers, as other security indicators do ([Vance et al.](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf)).

```mermaid
flowchart TD
  A["Viewer opens a file"] --> B{"Signature block present?"}
  B -->|No| U["Show the file as unsigned"]
  B -->|Yes| H["Hash exact bytes, assets and extension pins"]
  H --> C{"Hash and signature valid?"}
  C -->|No| W["Show a warning, then show the file as unsigned"]
  C -->|Yes| K{"Signer key trusted?"}
  K -->|Yes| S["Show the signer name"]
  K -->|No| N["Show the label: unknown signer"]
  U --> R["Same safety rules for each file"]
  W --> R
  S --> R
  N --> R
```

- Make signatures optional.
- Reserve one signature block in the C2PA A.9 shape, so that a C2PA manifest fits unchanged.
- Define a minimal profile for SSH, Ed25519 and JWS signers.
- Hash exact bytes, with no normalisation.
- Cover the body, the assets and the extension pins with the signature.
- Forbid data in invisible characters, so that C2PA Annex A.8 does not apply.
- Never let signature verification decide whether a file displays.

A signature answers "who made this file, and is it unchanged?". Safety must stay true for unsigned files too. This research did not settle how agent signers hold and present keys, for example "made by agent X for user Y".

### Launch static HTML, tagged PDF and native editable PowerPoint

This research found no survey of export demand, so the evidence is what tools and users do:

- Each slide tool in this review exports PDF ([reveal.js](https://revealjs.com/pdf-export/); [Marp](https://github.com/marp-team/marp-cli/blob/main/README.md); [Slidev](https://sli.dev/guide/exporting)).
- Editable PowerPoint is the repeated unmet need: Marp issue #166 (2019), Slidev 52.20.0 (2026) and iA's beta export.
- NotebookLM added PowerPoint export on 20 March 2026 ([Google Workspace](https://workspaceupdates.googleblog.com/2026/03/new-ways-to-customize-and-interact-with-your-content-in-NotebookLM.html)).
- HTML is the format that accessibility guidance prefers ([W3C WAI](https://www.w3.org/WAI/teach-advocate/accessible-presentations/)).
- Claude Docs exports Word, PDF, Markdown, HTML, plain text and Google Docs ([Claude Help](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)).

| Export | Pipeline | Scope at launch | Later |
|---|---|---|---|
| HTML | The doc view as one static file with no scripts | Text, tables, and charts and diagrams as SVG | HTML with the interactive viewer, after its own security review |
| PDF | Decks through headless Chromium with tags on, and documents through Typst or a print CSS engine | Tagged by default, with mandatory titles and alt text | Full PDF/UA conformance |
| PowerPoint | PptxGenJS from rich blocks into the seven template layouts | Native text, tables, charts, speaker notes and theme colours | Native diagram shapes, and builds |
| Word | — | Not in v1 | A second wave |

The case for a later PowerPoint export is its cost. The case against a delay is stronger: PowerPoint is the one export where Tavola's structure gives a clear advantage. An image-only PowerPoint export will repeat the complaint that Marp and Gamma users have.

- Launch all three exports, each with the scope in the table.
- Add Word export in a second wave.

### Ship a search profile, conformance tests and a thin reference indexer

The requirements say that a search tool can index a folder of Tavola files with no preparation. For whole-file search, `.md` files already meet this requirement, because qmd and similar tools index Markdown as it is ([qmd](https://github.com/tobi/qmd)). No current tool meets the other half: results that point to a citable rich block.

| Option | Precise citations | Cost to Tavola | Overlap with current tools | Decision |
|---|---|---|---|---|
| Guidance only | Low: no tool returns anchors | Low | None | Reject |
| Profile, conformance tests and a thin reference indexer | High: the indexer returns anchors and quotes | Medium | Low: Tavola also adds chunkers to qmd, LangChain and Docling ([LangChain](https://docs.langchain.com/oss/python/integrations/splitters/markdown_header_metadata_splitter); [Docling](https://docling-project.github.io/docling/concepts/chunking/)) | Use |
| Full search product | High | High: it must host AI models, which total about 2 GB in qmd | High: it competes with qmd | Reject |

The Tavola search profile must define these items:

- The chunk splits at headings and around each rich block.
- The text that each rich block gives to the index, such as chart titles, descriptions and data.
- A standard context line for each chunk.
- The metadata fields and their types.
- The anchor format.

Then build and ship the reference tool:

- Build the reference indexer on SQLite FTS5 (full-text search) and sqlite-vec, with replaceable vector models.
- Serve the indexer over MCP, and return anchors and quotes in each result.
- Keep the index outside the files, as each surveyed tool does.
- Treat the reference tool as proof that the specification works, not as a product.

## Fifteen decisions define v1, and five experiments test the rest

The table summarises the decisions that this report supports for the architecture phase.

| Area | v1 decision | Main precedent | Main risk or open item |
|---|---|---|---|
| Base syntax | CommonMark 0.31.2 plus GFM, fixed by tests | comrak, GitHub | The GFM specification stopped in 2019, so tests must define behaviour |
| Rich blocks | Named fenced blocks with typed YAML or JSON bodies | GitHub `mermaid` blocks, Markdoc schemas | Agents nest fences of the same type |
| Later containers | One reserved `:::` grammar, unused in v1 | Pandoc, MyST, remark-directive | Five incompatible dialects already exist |
| Charts | A Tavola chart block, compiled to a locked Vega-Lite profile | Vega-Lite, Slack's data visualisation block | No data yet on agent accuracy with a custom vocabulary |
| Data tables | A CSV block with a typed header from Frictionless | Frictionless v2, CSV on the Web | Type guesses, and size limits |
| Diagrams | Mermaid, pinned and in a sandbox, for flow, sequence and grouped architecture diagrams | GitHub and GitLab iframes | Mermaid's 2026 advisories, and no stable architecture syntax |
| Doc and deck | Slides from headings, and prose as speaker notes in the deck view | Pandoc, iA Presenter | The marker for slide prose is untested |
| Themes | Design tokens mapped to the 12 Office colour slots, CSS and chart configuration | DTCG 2025.10, Office themes | Mermaid themes accept only hex colours |
| Exports | Static HTML, tagged PDF and native editable PowerPoint | Typst, PptxGenJS, Pandoc layouts | PowerPoint fidelity, and diagrams as pictures |
| Display safety | Pages from a typed tree, with no live HTML, author CSS or scripts | Adaptive Cards, Trusted Types | Raw HTML in old Markdown files |
| External data | Declared sources, consent for each block, and policy defaults | EchoLeak, consent research | No research on consent prompts in files |
| Extensions | Wasm pure functions with zero imports that return inert scenes | Shopify Functions, Zed, Figma | "No network" in browsers stays unproven until the team tests it |
| Agent support | JSON Schemas, an Agent Skill, LSP and SARIF output, and content checks | Agent Skills, rustc, A2UI errors | Valid output can still be wrong |
| Retrieval and citations | Context lines from metadata, persistent ids and quote selectors | Contextual Retrieval, W3C selectors | No tool returns block ids today |
| Package and identity | One file plus hashed assets, `.tav.md`, `variant=tavola` and glTF-style versions | Zipdown, glTF, RFC 7764 | Zipdown is not stable, and DocLang can overlap |

Five experiments will settle most of the open items before the team freezes the specification:

1. Syntax test: compare block names, parameter places and the slide prose marker across current models, in the LatentMD style.
2. Chart vocabulary test: compare a Tavola chart block with a Vega-Lite subset for syntax and data fidelity.
3. Browser leak test: test each extension host against WebRTC, navigation, prefetch and policy inheritance.
4. Consent study: test prompts for each block and the signer display with real readers.
5. Retrieval test: measure what metadata context lines and anchors add on a Tavola corpus.

Five desk checks complete the list:

- Decide whether to align with Zipdown or to define a compatible profile.
- Find out what the JDF DocLang Specification covers.
- Measure the rate at which names such as `chart` collide with code fences in public files.
- Confirm how A2UI 1.0 renderers treat unknown components.
- Confirm whether the D2 TALA licence lets Tavola embed it.

## Conclusion

The validator, not the renderer, is the most important Tavola component. It gives agents the external feedback that makes self-repair reliable. It is also the security check for hidden characters and unsafe links, and the accessibility check for titles and descriptions. It finds slides that overflow before export, and it lets two independent viewers agree on what a file means. Thus, specify the validator first, as a shared test suite that each implementation must pass.

The evidence also sorts the decisions by how hard they are to reverse. The team can replace renderers behind pinned versions, so Vega-Lite, Mermaid and the Wasm runtime are implementation details. But the fence syntax, the ids, the file suffix, the fallback rules and the signature block go into each file from the first day. Thus, run the experiments on the text format first, not on the display stack. Tavola's durable advantage is not its features, because A2UI-style catalogues can copy them. It is a file that stays useful Markdown under open governance, with a safety claim that states exactly what it covers.
