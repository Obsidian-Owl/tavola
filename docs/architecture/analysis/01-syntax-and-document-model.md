# WS1: Use name-only fenced blocks with typed YAML bodies on CommonMark 0.31.2 and GitHub syntax

This analysis specifies the Tavola v1 text syntax and the typed document tree. It confirms and refines the three baseline decisions that WS1 owns: the base syntax, the rich block syntax and the reserved container grammar. Local experiments used commonmark.js 0.31.2, markdown-it 15.0.3, micromark 4 with micromark-extension-gfm 3.0.0, cmark-gfm (cmarkgfm 2025.10.22), micromark-extension-directive 4.0.0, yaml 2.9.1, github-slugger 2.0.0 and Mermaid 11.17.2. The experiment files are in the WS1 scratchpad folder.

## Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| SYN-01 | Use CommonMark 0.31.2 plus GFM tables, task lists, strikethrough and extended autolinks, GitHub footnotes and the five GitHub alerts. Pin each with tests. | High | Hard |
| SYN-02 | Write a rich block as a fenced code block (3 or more backticks or tildes). The info string holds the block name only. The id and all parameters go in the body. | High | Hard |
| SYN-03 | Give core blocks undotted names and extension blocks dotted names (`acme.waterfall`). Interpret them only in a declared Tavola document. | Medium | Hard |
| SYN-04 | Use two body kinds: a mapping (Tavola YAML or JSON), or a payload with an optional `---` YAML header. | High | Hard |
| SYN-05 | Define Tavola YAML: YAML 1.2.2 with no anchors, aliases, tags, directives or extra documents. The schema sets types, and dates stay strings. | High | Hard |
| SYN-06 | Write an explicit heading id as a final `<!-- id: x -->` comment. Keep GitHub slugs as aliases. Give paragraphs no ids, and address them with quote selectors. | Medium | Hard |
| SYN-07 | Start front matter with `---` at byte 0. Use a flat schema of 14 fields (JSON Schema 2020-12). | High | Hard |
| SYN-08 | Never make raw HTML live. Show HTML as text, map `<br>`, `<sub>`, `<sup>` and `<kbd>` to typed nodes, and hide comments. | High | Easy |
| SYN-09 | Reserve the container form `:::name[label]{attrs}`. v1 parsers build a container node and show its content in place. | Medium | Hard |
| SYN-10 | Define the Tavola tree as an mdast profile with UTF-8 byte positions and one JSON form for tools and tests. | High | Hard |
| SYN-11 | Publish 20 canonical writer rules (W01–W20) that remove the CommonMark hazards. | High | Easy |
| SYN-12 | Repair fences with five ordered rules (R1–R5): close, unwrap, re-pair, lengthen outer fences, check. | High | Easy |

## Requirements covered

| Requirement item | Type | Decisions |
|---|---|---|
| Markdown at heart | Feature | SYN-01, SYN-03, SYN-08 |
| Rich blocks by name | Feature | SYN-02, SYN-03, SYN-04 |
| Check before sharing | Feature | SYN-05, SYN-08, SYN-10, SYN-12 |
| Predictable for agents | Feature | SYN-02, SYN-11, SYN-12 |
| Charts, data tables and diagrams | Feature | SYN-03, SYN-04 |
| Doc and deck from one file | Feature | SYN-10, SYN-11 |
| Consistent look | Feature | SYN-07 (`theme`), SYN-08 |
| Searchable by meaning; self-describing | Feature | SYN-07, SYN-10 |
| Precise citations | Feature | SYN-06, SYN-10 |
| Safe to open from anyone | Feature | SYN-05, SYN-08 |
| Self-contained by default | Feature | SYN-07 (`sources`) |
| New components, same safety; graceful fallback | Feature | SYN-03, SYN-04, SYN-09 |
| Authors and readers | Users | SYN-01, SYN-07, SYN-08, SYN-11 |
| Writing agents | Users | SYN-02, SYN-05, SYN-11, SYN-12 |
| Retrieval agents | Users | SYN-06, SYN-07, SYN-10 |
| Security and platform owners | Users | SYN-05, SYN-08 |
| Extension builders | Users | SYN-03, SYN-04 |
| Safe by construction | Principle | SYN-05, SYN-08 |
| Plain text first | Principle | SYN-01, SYN-02, SYN-06 |
| Agents are first-class users | Principle | SYN-06, SYN-11, SYN-12 |
| One source, many views | Principle | SYN-10 |

## Architecture view

The parser turns file bytes into one typed tree. The validator, the viewer, the exports and the search indexer all read that tree.

```mermaid
flowchart LR
  B["File bytes (UTF-8)"] --> F["Front matter split"]
  F --> P["CommonMark 0.31.2 parser with SYN-01 extensions"]
  P --> M{"Tavola mode?"}
  M -->|"yes"| R["Rich block recogniser"]
  M -->|"no"| C["Fences stay code blocks"]
  R --> Y["Body parser: Tavola YAML, JSON, payload"]
  Y --> I["Id resolver: explicit ids and slugs"]
  C --> I
  I --> H["HTML mapper: text, 4 tags, comments"]
  H --> T["Tavola tree (JSON)"]
  T --> V["Validator"]
  T --> W["Viewer and exports"]
  T --> X["Search indexer"]
```

The next diagram shows how a parser classifies one fenced block. A failure never removes content: the block falls back to a code block or a placeholder.

```mermaid
flowchart TD
  A["Fenced block"] --> B{"Tavola mode?"}
  B -->|"no"| K["Code block"]
  B -->|"yes"| C{"Core name or declared extension?"}
  C -->|"no"| K
  C -->|"yes"| D{"Body parses?"}
  D -->|"no"| E["Code block plus error diagnostic"]
  D -->|"yes"| F{"Viewer has the component?"}
  F -->|"yes"| G["Rich block"]
  F -->|"no"| H["Placeholder from id, title and description"]
```

## Decisions

Ratings: ✅ good, ⚠️ partial or with a cost, ❌ poor. C1–C6 are the brief's criteria.

### SYN-01 Use CommonMark 0.31.2 plus five GitHub features as the base syntax

**Context.** The baseline is "CommonMark 0.31.2 plus GFM, fixed by tests" (Report: Fifteen decisions define v1). The GFM specification stopped at 0.29-gfm in 2019 and does not define footnotes or alerts (Note 01 §3). In local tests, micromark-extension-gfm 3.0.0 and cmark-gfm with its footnote option made footnotes, but commonmark.js and markdown-it showed `[^1]` as text. All five tested parsers showed `> [!NOTE]` as a block quote with a literal first line, which is the most readable fallback (Note 01 §1.9).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. CommonMark only | ✅ least syntax | ⚠️ GitHub tables show as text | ❌ agents write tables | ❌ no tables | ✅ smallest | ✅ stable |
| B. CommonMark plus four GFM extensions | ✅ no code | ✅ GitHub parity for core features | ✅ familiar | ✅ tables, tasks | ✅ every GFM parser | ✅ frozen spec |
| C. B plus GitHub footnotes and alerts | ✅ no code | ✅ readable fallback | ✅ agents already write both | ✅ citations, notes | ⚠️ Tavola must write the tests | ⚠️ GitHub can change them |
| D. C plus math, wikilinks and emoji codes | ⚠️ math engine | ❌ `$` changes old text | ⚠️ | ✅ | ❌ three more engines | ❌ |

**Decision.** Use option C, with this feature list.

| Feature | v1 | Pinned by |
|---|---|---|
| CommonMark 0.31.2 | In | The 652 examples in spec.json |
| GFM tables, task list items, strikethrough, extended autolinks | In | The GFM 0.29-gfm extension examples |
| GFM disallowed raw HTML (tag filter) | Out | SYN-08 replaces it |
| GitHub footnotes (`[^label]`) | In | Tavola tests from cmark-gfm 0.29.0.gfm.14 output |
| GitHub alerts: NOTE, TIP, IMPORTANT, WARNING, CAUTION | In | Tavola tests from GitHub Docs |
| Math (`$`, `$$`) | Out | The `math` block name is reserved |
| Heading attributes `{#id}` | Input only | SYN-06 |
| Wikilinks, emoji shortcodes, definition lists | Out | They stay text |

**Consequences.** Positive: a GitHub README parses as its author intended, except for math and emoji codes. Footnotes give authors a familiar form for sources. Negative: no specification defines footnotes or alerts, so the Tavola test suite must define them. Viewers on markdown-it need the markdown-it-footnote plugin.

This decision moves the five fixed GitHub alerts into v1. Callouts with custom titles, icons or tones stay in "later" with the other layout blocks.

**Confidence:** High. **Reversibility:** Hard, because removal breaks files. **Change if:** GitHub changes its alert or footnote syntax, or a LatentMD-style test shows that agents misuse footnotes.

### SYN-02 Put only the block name on the fence line, and put the id and parameters in the body

**Context.** CommonMark does not say what the info string means (Report: Fenced code blocks appear cleanly). In local tests, the HTML output of commonmark.js, markdown-it and micromark kept only the first word, as `class="language-chart"`. All three trees kept the full info string, for example mdast `lang: "chart"` and `meta: "#revenue-2026"`. Thus info string parameters are hidden in plain viewers, not lost. Pandoc, MyST and Docusaurus each use a different info string grammar, and agents write unfamiliar notation less reliably (Report: Agents break same-type nested fences).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Name only; id and parameters in the body | ✅ data only | ✅ readable YAML code block | ✅ one place; YAML is familiar | ✅ | ✅ YAML parser only | ✅ |
| B. Name plus `#id` on the fence line | ✅ | ✅ id hidden | ⚠️ two places | ✅ | ⚠️ small tokeniser | ✅ |
| C. Pandoc attributes `{#id key=val}` on the fence line | ✅ | ✅ hidden | ⚠️ quote rules; no backticks | ⚠️ long lines | ❌ attribute parser in 3 languages | ⚠️ several dialects |
| D. MyST form `{chart}` | ✅ | ⚠️ class `language-{chart}` | ⚠️ rare outside MyST | ⚠️ | ⚠️ | ⚠️ |

**Decision.** Use option A.

- A rich block is a CommonMark fenced code block: 3 or more backticks or 3 or more tildes, with 0–3 spaces of indent.
- The trimmed info string MUST be exactly the block name. A parser MUST ignore other words and report `syn.info-extra`.
- The closing fence MUST use the same character, with at least the same length.
- The id and all parameters MUST go in the body (SYN-04).
- Rich blocks can occur in any block container. The canonical style puts them at the top level.

**Consequences.** Positive: each parameter has one typed place, and the fence line stays a familiar language tag. Negative: a payload block needs a header to hold its id (SYN-04). Plain viewers show the `id:` line as code text. This refines the report: the parsers do not drop the parameters; only their HTML output hides them. The reasons for the body are one place, typed validation and familiarity.

**Confidence:** High. **Reversibility:** Hard. **Change if:** experiment E1 shows that agents write fence-line ids more than 5 points more reliably than body ids.

### SYN-03 Use undotted core names and dotted extension names, and interpret them only in declared Tavola documents

**Context.** The research asked for a collision check before the names freeze (Report: Fifteen decisions define v1). The desk check compared the candidate names with four language registries. No registry lists `chart`, `table`, `data`, `dataset` or `diagram`. But three Obsidian plugins already read `chart` fences with other body schemas ([Obsidian Charts](https://community.obsidian.md/plugins/charts); [Chartwork](https://community.obsidian.md/plugins/chartwork); [Tufte Chart](https://community.obsidian.md/plugins/tufte-chart)).

| Name | Linguist (869 languages, 465 aliases) | Shiki 4.6.1 | Prism 1.30.0 | highlight.js 11.12.0 | Known fence users |
|---|---|---|---|---|---|
| `chart` | — | — | — | — | Obsidian Charts, Chartwork, Tufte Chart |
| `table` | — | — | — | — | Not searched |
| `data` | — | — | — | — | Not searched |
| `dataset` | — | — | — | — | Not searched |
| `diagram` | — | — | — | — | Not searched |
| `mermaid` | Mermaid | mermaid | mermaid | — | GitHub and GitLab draw it |

The registry data came from linguist-languages 9.6.0, a mirror of Linguist's `languages.yml`. Near misses: `csv` is a language in Linguist, Shiki and Prism; `graph` is a highlight.js alias; `flow` and `dot` are Prism languages. Dotted keys exist only in a few registry entries, such as `go.mod`, `asp.net`, `vb.net` and `html.hbs`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Bare names, active in every file | ⚠️ | ❌ Obsidian `chart` blocks misread | ✅ short | ✅ | ✅ | ⚠️ |
| B. Prefixed core names (`tav-chart`) | ✅ | ✅ no collisions | ⚠️ longer, unfamiliar | ⚠️ noisy | ✅ | ✅ |
| C. Bare core names and dotted extension names, active only in Tavola mode | ✅ | ✅ old files keep their meaning | ✅ short | ✅ | ✅ one check | ✅ |

**Decision.** Use option C.

- Tavola mode is on when the front matter has a `tavola` key. It is also on when the reader knows the file as Tavola from its `.tav.md` name or its `variant=tavola` media type (WS6).
- In Tavola mode, a fenced block is a rich block in two cases:
  - Its name is a core name of the declared version.
  - Its name is a dotted name in `extensions`.
- Every other fenced block is a code block in every mode. In plain mode, a viewer MAY draw `mermaid` blocks, as GitHub does.
- A core name is a `name-word` (see the ABNF), at most 32 characters, with no dot. A new core name MUST NOT be a name or alias in Linguist, Shiki, Prism or highlight.js, unless the body is that language.
- An extension name is `prefix.name`. WS6 assigns prefixes and should refuse `asp`, `asn`, `cmake`, `gemfile`, `go`, `html`, `peg`, `pf`, `robotx` and `vb`, which start dotted registry keys.
- Tavola reserves these names for later core blocks: `math`, `map`, `kpi`, `card`, `grid`, `tabs`, `callout`, `figure`, `embed` and `toc`.

WS2 chooses the v1 core names. The desk check gives no registry reason to reject `chart`, `table`, `dataset` or `diagram`. I recommend `mermaid` for the diagram block, because GitHub draws it and Mermaid accepts the SYN-04 header.

**Consequences.** Positive: plain `.md` files keep their meaning, so Obsidian `chart` blocks stay code. An extension cannot hide a code language, because only declared names activate. Negative: an agent that omits the `tavola` key gets code blocks; the validator reports `syn.mode-undeclared` with a fix. One Tavola document cannot also hold Obsidian Charts blocks.

**Confidence:** Medium, until the corpus scan (E3) gives results. **Reversibility:** Hard. **Change if:** E3 finds a core name in more than 0.1% of the fenced blocks in public Markdown files.

### SYN-04 Use two body kinds: a mapping, or a payload with an optional YAML header

**Context.** A chart suits a mapping of parameters, but a data table carries CSV and a diagram carries Mermaid text (Report: Fifteen decisions define v1). A YAML literal string can hold CSV, but its indent rules add a failure mode for agents. Mermaid accepts YAML front matter between `---` lines. In a local test, Mermaid 11.17.2 parsed blocks whose front matter held `id`, `title` and `description`, and it rejected broken YAML. MyST also puts directive options in a `---` YAML block (Note 01 §1.4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Mapping only; payload in a YAML literal (`data: \|`) | ✅ | ⚠️ GitHub cannot draw the Mermaid | ❌ indent errors | ⚠️ | ✅ | ✅ |
| B. Mapping, or payload with an optional `---` header | ✅ | ✅ GitHub draws Mermaid with the header | ✅ front matter pattern | ✅ | ✅ one splitter | ✅ |
| C. Payload with parameters on the fence line | ✅ | ✅ | ⚠️ two places | ✅ | ⚠️ attribute parser | ⚠️ |

**Decision.** Use option B.

- WS2 gives each core block a body kind: `mapping` or `payload`. An extension declares its kind in its manifest (WS6).
- A mapping body is one Tavola YAML mapping (SYN-05). When its first non-space character is `{`, it is one JSON object (RFC 8259).
- A payload body MAY start with a header. The header starts when the first body line is exactly `---`, and it ends at the next line that is exactly `---`. It holds one Tavola YAML mapping or JSON object. The payload is every later line, byte for byte.
- A mapping body MUST NOT start with `---`. Thus a parser that does not know a block's kind can still find its id.
- The keys `id`, `title` and `description` mean the same in every rich block. Each block MUST have an `id` (SYN-06). WS2 defines all other keys.

**Consequences.** Positive: Mermaid blocks stay valid Mermaid on GitHub. A viewer without an extension can show a placeholder with the id and the title. Negative: authors learn two body shapes. YAML and JSON give the same data, so the tests must cover both.

**Confidence:** High. **Reversibility:** Hard. **Change if:** E1 shows that agents put the payload header in the wrong place in more than 5% of outputs.

### SYN-05 Use Tavola YAML: a strict YAML 1.2.2 subset whose types come from the schema

**Context.** Four YAML parsers disagreed on `NO`, `yes`, `01234` and `12:30` (Report: Front matter, raw HTML and the parser need strict rules). All four read `1.10` as 1.1.

PyYAML and ruamel.yaml return date objects for `2026-12-10`, but yaml 2.9.1 and js-yaml 5.6.0 return strings (Note 01 §2). Tags once let unsafe loaders build objects (Note 01 §2). My prototype on yaml 2.9.1 (failsafe schema) detected anchors, aliases, tags, merge keys, extra documents and duplicate keys. It also kept the source text and the quote style of each scalar.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Full YAML 1.2 core schema | ⚠️ tags; alias bombs | ✅ | ⚠️ type surprises | ✅ | ✅ library default | ⚠️ |
| B. Tavola YAML: 1.2.2 subset, types from the schema | ✅ | ✅ still YAML | ✅ hazards reported with fixes | ✅ unquoted words stay strings | ⚠️ small checker per language | ✅ |
| C. JSON only | ✅ | ⚠️ less readable | ✅ JSON parsed in 100% of LatentMD outputs | ❌ hard to write by hand | ✅ | ✅ |
| D. StrictYAML (all strings) | ✅ | ✅ | ⚠️ | ✅ | ❌ Python only | ⚠️ |

**Decision.** Use option B. JSON stays accepted as a mapping body (SYN-04).

| Rule | Tavola YAML |
|---|---|
| Version | YAML 1.2.2, one document |
| Not allowed | Directives (`%YAML`, `%TAG`), document markers in a body, anchors, aliases, tags, complex keys (`? `), the key `<<`, duplicate keys |
| Allowed | Block and flow collections; plain, single-quoted, double-quoted, literal (`\|`) and folded (`>`) scalars; comments |
| Plain scalar with no schema type | `null` or empty is null; `true` and `false` are booleans; the JSON number grammar gives a number; all else is a string |
| Quoted scalar | Always a string |
| Field typed string | The plain scalar's source text: `tavola: 1.10` gives `"1.10"` |
| Dates | Strings: RFC 3339 full-date or date-time with an offset. A parser MUST NOT make date objects. |
| Hazard diagnostic | `syn.yaml-hazard` when a plain scalar in a string field is a YAML 1.1 boolean, has a leading zero, is base 60, hex, octal or binary, is `.inf` or `.nan`, starts with `+`, or is a decimal with a final zero |
| Limits (proposed; WS4 confirms) | Front matter 64 KiB or less; block header 16 KiB or less; nesting depth 16 or less |

Each implementation parses with the node API of its library and the failsafe schema, and then applies these rules. The libraries are yaml 2.9.1 (TypeScript), `gopkg.in/yaml.v3` (Go) and the ruamel.yaml compose API (Python). Thus the three implementations give the same values.

**Consequences.** Positive: one file gives the same data in every implementation. Authors still write `title: Q4 review` with no quotes. Negative: each implementation needs a checker of about 150 lines. Valid YAML with anchors from other tools is an error in Tavola mode; in plain mode the front matter stays raw.

**Confidence:** High. **Reversibility:** Hard. **Change if:** E4 finds a case where the three libraries cannot give the same result.

### SYN-06 Write heading ids as end-of-line comments, block ids in the body, and address smaller passages with quote selectors

**Context.** GitHub slugs change when a heading changes, and duplicates get `-1` and `-2` (Report: Use layered anchors). GitHub removes `id` attributes that authors write (Note 01 §7). I tested each explicit id form in seven parser configurations. They were commonmark.js (safe and unsafe), markdown-it (`html` off and on), micromark-gfm (default) and cmark-gfm (safe and unsafe).

| Explicit heading id form | Visible in the 7 configurations |
|---|---|
| `## Revenue {#revenue}` | 7 of 7 |
| `## Revenue ^revenue` | 7 of 7 |
| `## Revenue <!-- id: revenue -->` | 2 of 7: markdown-it with `html: false`, micromark default |
| A comment line after the heading | 2 of 7: the same two |
| A link reference definition line `[#revenue]: #` | 0 of 7 |
| An id map in front matter | 0 of 7 in the body |

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Trailing `{#id}` (Pandoc, kramdown, Hugo) | ✅ | ❌ visible in 7 of 7 | ✅ best known | ⚠️ visible noise | ✅ | ✅ |
| B. Trailing comment `<!-- id: x -->` | ⚠️ hidden text, but a fixed form | ✅ hidden in 5 of 7 and on GitHub | ✅ same `id:` form as blocks; on the heading line | ✅ | ✅ | ✅ |
| C. Link reference definition line | ⚠️ hidden text | ✅ hidden in 7 of 7 | ❌ no precedent; the line drifts from the heading | ⚠️ | ✅ | ⚠️ misuses link syntax |
| D. Id map in front matter | ✅ | ✅ | ❌ far from the heading; breaks on edits | ⚠️ | ✅ | ❌ |

**Decision.** Use option B, with these rules.

- **Heading id.** An HTML comment `<!-- id: x -->` is the last element of an ATX heading line, after at least one space. The Tavola layer removes it from the heading text and sets `id`. Setext headings get no explicit id.
- **Legacy input.** A final ` {#x}` on an ATX heading is also an explicit id. The validator reports `syn.heading-id-legacy` with a fix to the comment form.
- **Block and container ids.** A rich block's id is the `id` key in its body or header. A reserved container's id is `#x` in its attributes (SYN-09).
- **Slug.** Every heading has a slug: the GitHub algorithm (github-slugger 2.0.0) over the heading text with no HTML and no comments, trimmed. The trim matters: github-slugger gives `revenue-` for "Revenue ".
- **Id grammar.** A lowercase ASCII letter, then letters, digits and single hyphens; 1–64 characters. The words `y`, `n`, `yes`, `no`, `on`, `off`, `true`, `false` and `null` are not ids.
- **Namespace.** Explicit ids of headings, rich blocks and containers share one namespace per document. A duplicate is an error, and the first one wins. Slugs come next, in document order. A slug that equals another node's explicit id or an earlier slug takes the next free `-n` suffix.
- **Resolution.** The fragment `#x` resolves to the node whose id or slug is `x`. A heading with an explicit id keeps its slug as an alias, so GitHub links still work.
- **Smaller passages.** Paragraphs, list items, table rows and footnotes get no ids in v1. WS5's citation format addresses them with the nearest id plus a W3C quote selector. Tavola reserves a `<!-- id: x -->` comment at the end of a paragraph. v1 keeps it as a comment and reports `syn.paragraph-id`.

| Slug examples (github-slugger 2.0.0) | Slug |
|---|---|
| Revenue by quarter | `revenue-by-quarter` |
| Q4 2026: revenue & margin | `q4-2026-revenue--margin` |
| Über uns | `über-uns` |
| Risks (second heading with this text) | `risks-1` |

Stability rules:

1. A tool MUST NOT change or remove an explicit id unless a person asks.
2. An explicit id MUST stay when its heading text, its block content or its position changes.
3. When a section splits, the first part keeps the id.
4. A tool SHOULD NOT reuse a deleted id for other content in the same document.
5. A tool with write access that cites a heading with no explicit id SHOULD add one. It uses the slug when the slug matches the id grammar.
6. A rich block MUST have an id. The fix takes the slug of its `title`, or uses `<name>-<n>`.

This overturns one illustration in the report: `^id` markers at the end of paragraphs (Report: Use layered anchors, item 3). They showed as text in all seven configurations, and quote selectors already address passages.

**Consequences.** Positive: GitHub, GitLab, cmark and commonmark.js show no id markup. Agents find any anchor with one search for `id: x`. Negative: viewers on markdown-it with `html: false` or on micromark's default HTML show the comment. Comments are hidden text, so WS4's hidden-content rule must allow exactly this form.

**Confidence:** Medium. **Reversibility:** Hard. **Change if:** E2 finds a top-10 viewer that shows the comment, or E1 shows that agents write option C as reliably as option B.

### SYN-07 Use `---` YAML front matter at byte 0 with a flat 14-field schema

**Context.** No Markdown specification defines front matter. GitHub shows YAML front matter as a table, and plain CommonMark shows a rule and a heading (Note 01 §2). Search tools filter on flat typed keys, and MCP resources have a `description` field (Note 05 §6). MCP uses `audience` for `user` or `assistant`, so the report proposed `readers` (Report: Keep metadata flat and typed). The requirements say that each document "states its topic, audience and date".

| Option (field names) | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Report illustration: `description`, `topic`, `readers`, `modified`, `language` | ✅ | ✅ | ⚠️ `readers` is rare | ✅ | ✅ | ✅ |
| B. Site tool names: `tags`, `author`, `lastmod` (Hugo, Obsidian) | ✅ | ✅ old keys match | ⚠️ `tags` mixes status and subject | ⚠️ | ✅ | ⚠️ tool-specific |
| C. Plain names: `description`, `topics`, `audience`, `authors`, `updated`, `lang` | ✅ | ✅ | ✅ requirement words; MCP `description` maps 1:1 | ✅ | ✅ | ✅ Dublin Core and schema.org terms |

**Decision.** Use option C. The syntax has one realistic option, YAML between `---` lines: TOML has no GitHub table, and JSON is hard to write by hand.

- The front matter starts at byte 0 with a line `---`. It ends at the next line at column 1 that is `---` or `...`. A file with no closing line has no front matter.
- A parser accepts a UTF-8 byte order mark before it and reports `syn.bom`.
- Its content is one Tavola YAML mapping.
- `+++` TOML front matter becomes an opaque `frontmatter` node with `format: toml`. Tavola does not read it.
- Parsers keep unknown keys. Core keys never contain a dot, so tools SHOULD put their own keys under a dotted prefix, such as `acme.review-state`.
- In Tavola mode, the front matter MUST have `tavola`, `title` and `description`. In plain mode, no field is mandatory.

| Field | Type | Required | Meaning owned by | Notes |
|---|---|---|---|---|
| `tavola` | string `major.minor` | Yes | WS6 | Turns on Tavola mode; write it quoted |
| `id` | Tavola id or absolute URI | No | WS5 | Stable document identity, such as `urn:uuid:…` |
| `title` | string, 1–200 characters | Yes | WS1 | Equals the H1 text (W05) |
| `description` | string, 1–500 characters | Yes | WS1 | One to three plain sentences; maps to MCP `description` |
| `topics` | array of strings | No | WS5 | Subjects, not workflow tags |
| `audience` | array of strings | No | WS5 | Human readers; never MCP `annotations.audience` |
| `authors` | array of strings or `{name, kind, url}` | No | WS1 | `kind` is `person`, `organisation` or `agent` |
| `date` | full-date or date-time | No | WS1 | Publication date |
| `updated` | full-date or date-time | No | WS1 | Last content change |
| `lang` | BCP 47 tag | No | WS1 | For example `en-AU` |
| `theme` | name-word or dotted name | No | WS3 | An installed theme; never a URL |
| `sources` | array of objects | No | WS4 | External data declarations |
| `extensions` | array of objects | No | WS6 | Name, version, `sha256`, `required` |
| `signature` | string | No | WS4 | Reserved for an armoured C2PA A.9 block |

**Consequences.** Positive: agents and search tools read 14 predictable fields. Hugo, Jekyll and Obsidian keys survive as unknown keys. Negative: Obsidian `tags` do not fill `topics` unless WS5 maps them.

**Confidence:** High for the syntax, Medium for the names. **Reversibility:** Hard. **Change if:** WS5's retrieval test shows that `tags` gives better recall than `topics`.

### SYN-08 Never make raw HTML live: show it as text, map four inline tags, and hide comments

**Context.** CommonMark accepts HTML blocks and inline HTML (Report: Front matter, raw HTML and the parser need strict rules). The GFM tag filter escapes only nine tags. The display baseline allows no live HTML (Report: Fifteen decisions define v1). In my tests, markdown-it (`html: false`) and micromark (default) already showed raw HTML as escaped text. READMEs use `<br>`, `<sub>`, `<sup>` and `<kbd>`, because Markdown has no syntax for them (Note 01 §5).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Drop all HTML | ✅ | ⚠️ content lost | ⚠️ silent loss | ❌ the reader cannot see the loss | ✅ | ✅ |
| B. Show all HTML as text | ✅ | ✅ nothing lost | ✅ honest | ⚠️ `<br>` in tables shows as text | ✅ | ✅ |
| C. B, plus four inline tags as typed nodes | ✅ no attributes | ✅ | ✅ | ✅ subscripts, keys, cell breaks | ⚠️ small mapper | ✅ |
| D. GitHub-style allow-list sanitiser | ⚠️ sanitiser bugs | ✅ | ⚠️ | ✅ | ❌ HTML parser in 3 languages | ⚠️ |

**Decision.** Use option C.

1. Parse raw HTML as CommonMark 0.31.2 defines it. A viewer MUST NOT output it as live markup.
2. An HTML block shows as preformatted literal text.
3. Inline HTML shows as literal text, except as rules 4 and 5 say.
4. `<br>`, `<br/>` and `<br />` become a `break` node. A `<sub>`, `<sup>` or `<kbd>` pair becomes a `subscript`, `superscript` or `keyboard` node under three conditions:
   - The tag names are lowercase.
   - The tags have no attributes.
   - Both tags are in the same paragraph, heading or table cell, and correctly nested.
5. An HTML comment becomes a `comment` node, which viewers never show. A SYN-06 id comment becomes an id, not a node. WS4 owns the hidden-content rule for other comments.
6. Processing instructions, declarations and CDATA show as literal text.

| Diagnostic (proposed) | Level | Trigger | Fix |
|---|---|---|---|
| `syn.html-block` | warning | An HTML block | Convert `<p>`, `<img>`, `<a>`, `<b>`, `<i>` and `<h1>`–`<h6>` to Markdown; else delete |
| `syn.html-inline` | warning | An inline tag outside rule 4 | `<b>` to `**`, `<i>` to `*`, `<code>` to backticks, `<a href>` to `[text](url)`, `<img>` to `![alt](src)` |
| `syn.html-unpaired` | warning | A rule 4 tag with no pair, or with attributes | Add the pair, or remove the tag |
| `syn.html-comment` | info (WS4 can raise it) | A comment that is not an id comment | Delete it, or move its text into prose |

**Consequences.** Positive: no HTML can run, restyle the page or hide content. Common README text keeps its meaning. Negative: README layouts such as `<p align="center">` show as source text. A later minor version can only add tags to the list of four.

**Confidence:** High. **Reversibility:** Easy, because more mapped tags are an additive change. **Change if:** a corpus scan shows that another tag, such as `<details>`, is in more than 5% of READMEs.

### SYN-09 Reserve the container form `:::name[label]{attrs}` and show its content in place in v1

**Context.** At least five `:::` grammars exist, and the 2014 directive proposal produced no specification (Report: Reserve one container grammar now). In my test, micromark-extension-directive 4.0.0 parsed `:::card[Revenue]{#kpi-1 tone=positive}` and closed a container at a fence with at least as many colons. It nested containers only when the outer fence had more colons, and it did not accept `::: card` with a space. Its inline form turned "10:30" and "note:this" into directives. Plain CommonMark parsers show the fence lines as paragraph text (Note 01 §1.13).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. remark-directive container form | ✅ | ⚠️ fence lines show as text | ✅ label and attributes | ✅ | ✅ maintained parser | ✅ written grammar |
| B. Pandoc fenced div `::: {.name #id}` | ✅ | ⚠️ | ⚠️ class-based | ⚠️ | ⚠️ | ✅ |
| C. MyST `:::{name}` with `:key:` lines | ✅ | ⚠️ option lines show | ⚠️ | ⚠️ | ⚠️ | ✅ |
| D. Reserve nothing now | ✅ | ✅ | ⚠️ | ⚠️ | ✅ | ❌ a later grammar changes old files |

**Decision.** Use option A, with these v1 rules.

- The opening line has 3 or more colons, optional spaces, a `name-word`, an optional `[label]` and optional `{attributes}`. Tavola accepts the space after the colons, so Pandoc files with `::: name` also parse.
- Attributes are `#id`, `key=value` or `key="value"`. A `.class` attribute parses but has no effect, because authors cannot style content.
- The closing line has only colons, at least as many as the opening line. Nest containers with more colons outside.
- Tavola reserves only the container form. Leaf (`::name`) and inline (`:name`) forms stay text.
- A v1 parser MUST build a `container` node. A v1 viewer MUST show the label as a paragraph and then the children in place, with no fence lines.
- A v1 validator reports `syn.container-reserved` as a warning. A v1 canonical writer MUST NOT write containers.

**Consequences.** Positive: a v1 file that holds a container keeps the same tree in later versions. Pandoc and remark-directive files show their content cleanly. Negative: plain viewers still show the fence lines. The rare old file with a literal `:::name` paragraph line changes its display.

**Confidence:** Medium. **Reversibility:** Hard. **Change if:** WS3's later layout work needs a feature that this grammar cannot express.

### SYN-10 Define the Tavola tree as an mdast profile with UTF-8 byte positions

**Context.** The validator, the viewer, the exports and the indexer must agree on one structure (Report: Conclusion). mdast is a tree format on unist. It gives node types and positions with a line, a column and an offset (Note 01 §3). Parsers count offsets in different units: JavaScript strings count UTF-16 code units, pulldown-cmark counts bytes, and comrak can count bytes or characters (Note 01 §3). A conformance suite needs one exact JSON form.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. mdast as it is | ✅ | ✅ | ⚠️ no rich block or id fields | ✅ | ✅ remark tools | ✅ |
| B. mdast profile plus Tavola nodes, with UTF-8 byte offsets | ✅ | ✅ | ✅ exact spans for edits and citations | ✅ | ⚠️ offset conversion in JavaScript | ✅ |
| C. A new tree, in the style of the Pandoc AST | ✅ | ✅ | ⚠️ | ✅ | ❌ no tools | ⚠️ |

**Decision.** Use option B.

- Use the mdast type name where mdast defines the node. Add `frontmatter`, `richBlock`, `alert`, `container`, `comment`, `subscript`, `superscript` and `keyboard`.
- Every node has `position`. `offset` counts UTF-8 bytes from byte 0 of the file; `line` and `column` start at 1, and `column` counts bytes. Tools convert to UTF-16 for LSP.
- Do not use the unist `data` field for Tavola values. Parsed block parameters go in `params`, and parsed front matter goes in `fields`.
- The JSON form is UTF-8 JSON. Writers omit absent optional fields, and tests compare values, not key order.
- Each conformance case holds `input.tav.md`, `tree.json`, `anchors.json` and `diagnostics.json`.

**Consequences.** Positive: remark tools can read most of the tree. Citations, fixes and C2PA hash ranges point to exact bytes. Negative: the TypeScript implementation must convert micromark's UTF-16 offsets. Each language needs a small package of Tavola node types.

**Confidence:** High. **Reversibility:** Hard. **Change if:** WS6's Go or Python parser cannot give byte positions for inline nodes.

### SYN-11 Publish canonical writer rules that remove the CommonMark hazards

**Context.** CommonMark has 17 emphasis rules, lazy continuation, indent-based list rules and paragraph interruption (Note 01 §4). In local tests, a paragraph line above `---` became an `<h2>`, and an unmarked line after a block quote joined the quote. In Tavola files, `---` has four meanings: front matter delimiter, block header delimiter, thematic break and setext underline. Readers must accept all of CommonMark, but writers can avoid each hazard (Note 01 §4).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. No writer rules | ✅ | ✅ | ❌ hazards stay | ⚠️ noisy diffs | ✅ | ✅ |
| B. The output of Prettier or mdformat | ✅ | ✅ | ⚠️ no rules for ids or rich blocks | ✅ | ✅ tools exist | ⚠️ output changes with tool versions |
| C. Tavola rules W01–W20 and a formatter that applies them | ✅ | ✅ | ✅ each tested hazard closed | ✅ | ⚠️ one formatter to maintain | ✅ versioned rules |

**Decision.** Use option C.

| Rule | Write | Hazard removed |
|---|---|---|
| W01 | UTF-8, LF line ends, one final newline, no trailing spaces, no tabs outside code and payloads | Tab stops; invisible hard breaks |
| W02 | Front matter first, keys in SYN-07 order; quote `tavola` and each hazard string | Type changes |
| W03 | One blank line between blocks, and around each fence, heading, list, table and container line | Lazy continuation; paragraph interruption |
| W04 | ATX headings only (`## Title`), one space after `#`, no closing `#` | Setext `---` and `===` |
| W05 | One H1, first in the body, equal to `title`; no skipped heading levels | Wrong slide titles |
| W06 | Thematic break as `***` | The `---` ambiguity |
| W07 | Each paragraph on one line, except after a W16 hard break | A wrapped line that starts with `1.`, `-`, `#` or `>` |
| W08 | Escape a paragraph that starts with a block marker: `1986\.`, `\#`, `\-`, `\>` | Accidental lists and headings |
| W09 | `-` bullets; ordered items `1.`, `2.`, `3.`; indent child blocks to the item's content column | List indent rules |
| W10 | Fenced code only, never indented code | Indented code |
| W11 | Backtick fences of length 3, or 1 more than the longest backtick run at a line start in the body | Nested fence collisions |
| W12 | Rich blocks: name only on the fence line; `id` first, then schema order; block-style YAML; flow style for lists of scalars | Parameter drift |
| W13 | `*em*`, `**strong**`, `~~del~~` and `` `code` `` | Emphasis edge cases |
| W14 | Inline links `[text](url)` and `<url>` autolinks; no reference links | Non-local references |
| W15 | GFM tables with outer pipes and a delimiter row; `\|` for a pipe in a cell; `<br>` for a line break in a cell | Broken rows |
| W16 | A hard line break as a backslash at the line end | Invisible two-space breaks |
| W17 | No raw HTML except the four SYN-08 tags; no comments except id comments | Hidden or dropped content |
| W18 | Explicit heading ids as `<!-- id: x -->` at the end of the heading line | Visible id markup |
| W19 | Footnote labels with lowercase letters, digits and hyphens; definitions at the end of the document, in reference order | Lost definitions |
| W20 | No `:::` containers in v1 | Reserved syntax |

**Consequences.** Positive: an agent that follows W01–W20 avoids each tested hazard. The formatter output is deterministic, so diffs show only real changes. Negative: one-line paragraphs give coarse git diffs. The formatter rewrites `---` breaks to `***`.

**Confidence:** High. **Reversibility:** Easy, because these are style rules, not syntax. **Change if:** E6 shows that a rule changes the tree of a document.

### SYN-12 Repair fences with five ordered rules

**Context.** In LatentMD, 38.0% of valid outputs had correct content but a wrong fence boundary (Report: Agents break same-type nested fences). The main cause was a fence inside a fence of the same type.

Tilde outer fences raised boundary correctness from 7.2% to 37.0%, and four-character outer fences from 10.3% to 32.4%. Models wrapped about 37% of whole answers in a fence. Streamed output often stops inside an open fence (Note 01 §6). My prototype repaired 8 of 8 test cases and changed no correct file.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Report errors; no repair | ✅ | ✅ | ❌ agents loop | ⚠️ | ✅ | ✅ |
| B. Heuristic text patches, as remend does | ✅ | ✅ | ⚠️ unpredictable | ✅ | ✅ | ⚠️ |
| C. Deterministic re-pairing, then longer outer fences | ✅ | ✅ | ✅ one predictable fix | ✅ | ✅ about 100 lines | ✅ |
| D. Require tildes for all outer fences | ✅ | ✅ | ⚠️ 37.0% is still low | ⚠️ | ✅ | ⚠️ |

**Decision.** Use option C. A fence line follows CommonMark: 0–3 spaces, 3 or more backticks or tildes, and an info string with no backtick after a backtick fence. The rules work on the fence lines of one container (the document, a list item or a block quote).

1. **R1 Unclosed fence.** The last fence line can open a block with an info string that nothing closes. Then append a closing fence with the same character and length. A viewer MAY apply R1 in memory to streamed text.
2. **R2 File wrapper.** Remove the first and last non-blank lines when all of these are true:
   - The two lines are a matched fence pair.
   - The info string is empty, `markdown`, `md`, `tavola` or `tav`.
   - The first line inside is `---`.
3. **R3 Intended pairs.** Walk the fence lines with a stack. A fence with an info string opens a block. A bare fence closes the top block when it has the same character; else it opens a block.
4. **R4 Nested collision.** The R3 pairs can differ from the CommonMark pairs while the R3 stack ends empty. Then lengthen each R3 block that holds fence lines of its own character. Work from the innermost block out. The new length is the longest inner run plus 1, with the same character.
5. **R5 Check.** Parse the result again. Offer the fix only if the result has no unclosed fence and no new diagnostic. Else report the problem with no fix.

The diagnostics are `syn.fence-unclosed` (R1), `syn.file-wrapper` (R2) and `syn.fence-nested` (R4). All are errors with fixes.

| Prototype case | CommonMark blocks before | Fix | Blocks after |
|---|---|---|---|
| Markdown example with a nested Python fence, prose around it | 2; the stray block swallowed the closing prose | Outer fence 3 to 4 | 1 |
| Three levels of nested fences | 2 | Inner 3 to 4, outer 3 to 5 | 1 |
| Whole Tavola file wrapped in a markdown fence | 2 | Remove the wrapper | 1 chart block |
| Chart block cut off at the end | 1, unclosed | Append the closer | 1 |
| Correct four-backtick nesting; tilde outer fence; sibling blocks; wrapped Markdown with no front matter | Correct | None | Unchanged |

**Consequences.** Positive: agents get one fix for each error, and R5 never makes a file worse. Viewers can show streamed output early. Negative: R3 guesses intent, so a code block that shows an unbalanced fence on purpose gets no fix. R2 removes a wrapper only when front matter follows it.

**Confidence:** High. **Reversibility:** Easy. **Change if:** a replay of LatentMD outputs shows a wrong R4 fix in more than 1% of cases.

## Specification sketch

### Grammar of the Tavola layer (ABNF)

CommonMark 0.31.2 and the SYN-01 extensions parse the document. This ABNF (RFC 5234, with RFC 7405 `%s` for case-sensitive strings) adds the Tavola layer. Each line rule applies after CommonMark removes the container prefixes of block quotes and list items.

```abnf
; ---- Front matter (SYN-07): at byte 0, after an optional UTF-8 BOM ----
front-matter    = fm-open yaml-text fm-close
fm-open         = "---" *WSP EOL
fm-close        = ( "---" / "..." ) *WSP EOL          ; first such line at column 1
yaml-text       = *( text-line EOL )                  ; one Tavola YAML mapping (SYN-05)

; ---- Rich blocks (SYN-02, SYN-03, SYN-04) ----
rich-open       = indent fence *WSP block-name *WSP EOL
rich-close      = indent fence *WSP EOL               ; same character, length >= opener
fence           = 3*"`" / 3*"~"
indent          = 0*3SP
block-name      = core-name / ext-name
core-name       = name-word                           ; in the core list of the declared version
ext-name        = name-word "." name-word             ; listed in front matter "extensions"
name-word       = word                                ; 1 to 32 characters
word            = LC *( LC / DIGIT ) *( "-" 1*( LC / DIGIT ) )
LC              = %x61-7A                             ; a-z

rich-body       = mapping-body / payload-body         ; the body kind comes from the block type
mapping-body    = yaml-text / json-text               ; json-text: RFC 8259 object, first non-space "{"
payload-body    = [ header ] payload
header          = "---" EOL ( yaml-text / json-text ) "---" EOL
payload         = *( text-line EOL )                  ; kept byte for byte

; ---- Ids (SYN-06) ----
id              = word                                ; 1 to 64 characters; not y n yes no on off true false null
heading-id      = 1*WSP "<!--" *WSP %s"id:" *WSP id *WSP "-->"   ; ends an ATX heading line
legacy-id       = 1*WSP "{#" id "}"                   ; ends an ATX heading line; input only

; ---- Reserved containers (SYN-09) ----
container-open  = indent 3*":" *WSP name-word [ label ] [ attributes ] *WSP EOL
container-close = indent 3*":" *WSP EOL               ; colons >= opener
label           = "[" *( label-char / "\" VCHAR ) "]"
label-char      = %x20-5A / %x5E-7E / %x80-FF         ; not "[", "\" or "]"
attributes      = "{" *WSP [ attribute *( 1*WSP attribute ) *WSP ] "}"
attribute       = "#" id / "." name-word / name-word "=" attr-value
attr-value      = 1*( LC / DIGIT / "-" / "_" / "." ) / DQUOTE *( attr-char / "\" DQUOTE ) DQUOTE
attr-char       = %x20-21 / %x23-5B / %x5D-7E / %x80-FF

; ---- Common ----
text-line       = *( %x09 / %x20-7E / %x80-FF )       ; WS6 owns the UTF-8 rules
EOL             = LF / CRLF / CR
```

### Front matter schema (JSON Schema 2020-12)

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "urn:tavola:schema:1.0:front-matter",
  "title": "Tavola 1.0 front matter (Tavola mode)",
  "type": "object",
  "required": ["tavola", "title", "description"],
  "additionalProperties": true,
  "properties": {
    "tavola": { "type": "string", "pattern": "^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$" },
    "id": { "anyOf": [ { "$ref": "#/$defs/id" }, { "type": "string", "pattern": "^[a-z][a-z0-9+.-]*:[^\\s]+$" } ] },
    "title": { "type": "string", "minLength": 1, "maxLength": 200 },
    "description": { "type": "string", "minLength": 1, "maxLength": 500 },
    "topics": { "$ref": "#/$defs/terms" },
    "audience": { "$ref": "#/$defs/terms" },
    "authors": { "type": "array", "minItems": 1, "items": { "anyOf": [ { "type": "string", "minLength": 1, "maxLength": 120 }, { "$ref": "#/$defs/author" } ] } },
    "date": { "$ref": "#/$defs/when" },
    "updated": { "$ref": "#/$defs/when" },
    "lang": { "type": "string", "pattern": "^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$" },
    "theme": { "$ref": "#/$defs/name" },
    "sources": { "type": "array", "items": { "$ref": "#/$defs/source" } },
    "extensions": { "type": "array", "items": { "$ref": "#/$defs/extension" } },
    "signature": { "type": "string", "description": "Reserved for WS4: an armoured C2PA A.9 block." }
  },
  "$defs": {
    "word": { "type": "string", "pattern": "^[a-z][a-z0-9]*(-[a-z0-9]+)*$" },
    "id": { "allOf": [ { "$ref": "#/$defs/word" }, { "maxLength": 64 }, { "not": { "enum": ["y", "n", "yes", "no", "on", "off", "true", "false", "null"] } } ] },
    "name": { "type": "string", "maxLength": 65, "pattern": "^[a-z][a-z0-9]*(-[a-z0-9]+)*(\\.[a-z][a-z0-9]*(-[a-z0-9]+)*)?$" },
    "terms": { "type": "array", "maxItems": 20, "uniqueItems": true, "items": { "type": "string", "minLength": 1, "maxLength": 80 } },
    "when": { "type": "string", "pattern": "^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])(T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\\.[0-9]+)?(Z|[+-]([01][0-9]|2[0-3]):[0-5][0-9]))?$" },
    "author": {
      "type": "object", "required": ["name"], "additionalProperties": false,
      "properties": {
        "name": { "type": "string", "minLength": 1, "maxLength": 120 },
        "kind": { "enum": ["person", "organisation", "agent"] },
        "url": { "type": "string", "pattern": "^https://" }
      }
    },
    "source": {
      "type": "object", "required": ["id", "url", "purpose"],
      "properties": {
        "id": { "$ref": "#/$defs/id" },
        "url": { "type": "string", "pattern": "^https://" },
        "method": { "enum": ["GET"] },
        "purpose": { "type": "string", "minLength": 1, "maxLength": 200 },
        "blocks": { "type": "array", "items": { "$ref": "#/$defs/id" } }
      }
    },
    "extension": {
      "type": "object", "required": ["name", "version"],
      "properties": {
        "name": { "type": "string", "pattern": "^[a-z][a-z0-9]*(-[a-z0-9]+)*\\.[a-z][a-z0-9]*(-[a-z0-9]+)*$" },
        "version": { "type": "string", "pattern": "^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$" },
        "sha256": { "type": "string", "pattern": "^[0-9a-f]{64}$" },
        "required": { "type": "boolean", "default": false }
      }
    }
  }
}
```

The `source` and `extension` shapes are provisional. WS4 and WS6 own their semantics and can add properties.

### Tree types (TypeScript)

```ts
// Tavola tree 1.0: an mdast profile. Offsets count UTF-8 bytes from byte 0.
interface Point { line: number; column: number; offset: number } // line and column start at 1
interface Position { start: Point; end: Point }                   // end is exclusive
interface Node { type: string; position: Position }
interface Parent extends Node { children: Node[] }

interface Root extends Parent { type: "root"; mode: "tavola" | "plain"; version?: string }
interface FrontMatter extends Node {
  type: "frontmatter"; format: "yaml" | "toml";
  value: string;                       // raw text between the delimiters
  fields?: Record<string, unknown>;    // Tavola YAML result; absent for TOML or on error
}
interface Heading extends Parent {
  type: "heading"; depth: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;                          // explicit id, else the slug
  slug: string;                        // GitHub-compatible; always resolvable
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
  status: "ok" | "invalid" | "unsupported"; // invalid: shown as code; unsupported: placeholder
}
interface Code extends Node { type: "code"; lang?: string; meta?: string; value: string }
interface Alert extends Parent { type: "alert"; kind: "note" | "tip" | "important" | "warning" | "caution" }
interface Container extends Parent {
  type: "container"; name: string; label?: string; id?: string;
  attributes: Record<string, string>;
}
interface Html extends Node { type: "html"; value: string }       // shown as literal text
interface Comment extends Node { type: "comment"; value: string } // never shown
interface Subscript extends Parent { type: "subscript" }
interface Superscript extends Parent { type: "superscript" }
interface Keyboard extends Parent { type: "keyboard" }
// All other nodes and fields follow mdast and mdast-util-gfm: paragraph, thematicBreak,
// blockquote, list, listItem (checked), table (align), tableRow, tableCell, footnoteDefinition,
// footnoteReference, definition, text, emphasis, strong, delete, inlineCode, break, link,
// image, linkReference, imageReference.
```

### Tree JSON example

The input file is 164 bytes long:

````markdown
---
tavola: "1.0"
title: Q4 review
description: Revenue for Q4 2026.
---

## Revenue <!-- id: revenue -->

```chart
id: revenue-2026
type: bar
data: sales-2026
```
````

The positions come from mdast-util-from-markdown. For ASCII input, they equal UTF-8 byte offsets.

```json
{
  "type": "root", "mode": "tavola", "version": "1.0",
  "position": { "start": { "line": 1, "column": 1, "offset": 0 }, "end": { "line": 14, "column": 1, "offset": 164 } },
  "children": [
    {
      "type": "frontmatter", "format": "yaml",
      "value": "tavola: \"1.0\"\ntitle: Q4 review\ndescription: Revenue for Q4 2026.",
      "fields": { "tavola": "1.0", "title": "Q4 review", "description": "Revenue for Q4 2026." },
      "position": { "start": { "line": 1, "column": 1, "offset": 0 }, "end": { "line": 5, "column": 4, "offset": 72 } }
    },
    {
      "type": "heading", "depth": 2, "id": "revenue", "slug": "revenue", "idSource": "explicit",
      "position": { "start": { "line": 7, "column": 1, "offset": 74 }, "end": { "line": 7, "column": 32, "offset": 105 } },
      "children": [
        { "type": "text", "value": "Revenue",
          "position": { "start": { "line": 7, "column": 4, "offset": 77 }, "end": { "line": 7, "column": 11, "offset": 84 } } }
      ]
    },
    {
      "type": "richBlock", "name": "chart", "kind": "mapping", "id": "revenue-2026", "status": "ok",
      "value": "id: revenue-2026\ntype: bar\ndata: sales-2026",
      "params": { "id": "revenue-2026", "type": "bar", "data": "sales-2026" },
      "fence": { "char": "`", "length": 3 },
      "bodyPosition": { "start": { "line": 10, "column": 1, "offset": 116 }, "end": { "line": 12, "column": 17, "offset": 159 } },
      "position": { "start": { "line": 9, "column": 1, "offset": 107 }, "end": { "line": 13, "column": 4, "offset": 163 } }
    }
  ]
}
```

### Diagnostics of the syntax layer

WS5 owns the diagnostic format and the final catalogue. These rule names are proposals.

| Rule | Level | Trigger | Fix |
|---|---|---|---|
| `syn.mode-undeclared` | warning | A plain-mode file has a fence with a core name | Add front matter with `tavola` |
| `syn.extension-undeclared` | info | A dotted fence name that `extensions` does not list | Declare the extension |
| `syn.info-extra` | warning | Extra words after a rich block name | Move them into the body |
| `syn.body-parse` | error | The body is not valid Tavola YAML or JSON | Show the parser message and position |
| `syn.yaml-subset` | error | Anchor, alias, tag, directive, extra document, `<<` or duplicate key | Remove the construct |
| `syn.yaml-hazard` | warning | A SYN-05 hazard in a string field | Quote the value |
| `syn.id-missing` | error | A rich block with no `id` | Add an id from the title slug |
| `syn.id-invalid` | error | An id that breaks the id grammar | Suggest a valid id |
| `syn.id-duplicate` | error | Two explicit ids are equal | Rename the second one |
| `syn.heading-id-legacy` | warning | A final `{#id}` on a heading | Rewrite as `<!-- id: x -->` |
| `syn.paragraph-id` | info | An id comment at the end of a paragraph | None in v1 |
| `syn.frontmatter-required` | error | A Tavola-mode file with no `title` or `description` | Add the field |
| `syn.bom` | info | A byte order mark at byte 0 | Remove it |
| `syn.html-block`, `syn.html-inline`, `syn.html-unpaired`, `syn.html-comment` | see SYN-08 | see SYN-08 | see SYN-08 |
| `syn.container-reserved` | warning | A `:::` container | Use headings or rich blocks |
| `syn.setext-heading`, `syn.indented-code` | info | A non-canonical form | Rewrite as W04 or W10 |
| `syn.fence-unclosed`, `syn.file-wrapper`, `syn.fence-nested` | error | SYN-12 R1, R2 and R4 | The SYN-12 fix |

### Complete example document

This document uses each syntax feature of SYN-01 to SYN-09. It follows W01–W19. The last section breaks W20 on purpose, to show the reserved container: a v1 validator reports `syn.container-reserved` there and no other diagnostic. The keys inside the rich blocks other than `id`, `title` and `description` are illustrations; WS2 defines them. The example omits `signature`, which WS4 defines.

````markdown
---
tavola: "1.0"
id: urn:uuid:6f1c2a7e-3b9d-4e1a-9c55-2d7f0b8e4a10
title: Q4 2026 revenue review
description: Revenue, margin and risks for Q4 2026, with charts, a data table and an approval diagram.
topics: [revenue, margin, forecast]
audience: [executives, finance team]
authors:
  - name: Mia Chen
    kind: person
  - name: Report agent
    kind: agent
date: 2026-12-11
updated: 2026-12-11T09:30:00+11:00
lang: en-AU
theme: acme.brand
sources: []  # This document reads no external data.
extensions:
  - name: acme.waterfall
    version: "2.1.0"
    sha256: 9f2c4b7e1d3a5c8f0e6b2d4a7c9e1f3b5d7a9c2e4f6b8d0a1c3e5f7b9d2a4c6e
    required: false
---

# Q4 2026 revenue review

Revenue rose in each quarter of 2026, and Q4 set a record.[^ledger] The board asked for the trend, the data, the risks and the approval flow.

> [!NOTE]
> The Q4 figures are unaudited.

## Revenue by quarter <!-- id: revenue -->

```chart
id: revenue-2026
title: Revenue by quarter, 2026
description: Revenue rose from 4.1 million dollars in Q1 to 5.6 million dollars in Q4.
type: bar
data: sales-2026
x: quarter
y: revenue
```

```chart
{"id": "margin-2026", "title": "Margin by quarter, 2026", "description": "Margin rose in each quarter, from 28.0% to 31.5%.", "type": "line", "data": "sales-2026", "x": "quarter", "y": "margin"}
```

The model fits revenue as *R* = *a*·*t*<sup>2</sup> + *b*, and CO<sub>2</sub> per sale fell by 4%. Press <kbd>Ctrl</kbd> + <kbd>P</kbd> to print this page. The ~~September~~ October forecast was **too low**.

## Data <!-- id: data -->

```table
---
id: sales-2026
title: Sales by quarter, 2026
description: Revenue and margin for each quarter of 2026.
fields:
  - {name: quarter, type: string}
  - {name: revenue, type: number, unit: AUD million}
  - {name: margin, type: number, unit: percent}
---
quarter,revenue,margin
Q1,4.1,28.0
Q2,4.5,29.2
Q3,5.0,30.1
Q4,5.6,31.5
```

The total for the year is 19.2 million dollars. This check uses the `sales-2026` table:

```python
total = sum([4.1, 4.5, 5.0, 5.6])  # 19.2
```

```acme.waterfall
id: margin-bridge
title: Margin bridge, Q3 to Q4
description: Price added 1.6 points and costs removed 0.2 points.
steps:
  - {label: Q3 margin, value: 30.1}
  - {label: Price, value: 1.6}
  - {label: Costs, value: -0.2}
  - {label: Q4 margin, total: true}
```

## Approval <!-- id: approval -->

```mermaid
---
id: approval-flow
title: Approval flow
description: Finance drafts the forecast, the CFO reviews it, and the board approves it.
---
flowchart LR
  A["Finance drafts"] --> B["CFO reviews"]
  B --> C["Board approves"]
```

1. Finance drafts the forecast.
2. The CFO reviews it.
3. The board approves it.

- [x] Close the Q4 ledger
- [ ] Approve the 2027 forecast

## Risks <!-- id: risks -->

| Risk | Owner | Status |
| --- | --- | --- |
| Currency | Treasury | Open<br>Review in January |
| Supply | Operations | Closed |

> Revenue is up, but the currency risk stays open.

Send questions to the finance team.\
Level 4, 1 Example Street, Sydney.

See [the 2025 review](https://example.com/2025) or <https://example.com/q4>.

***

## Reserved syntax <!-- id: reserved -->

:::card[Q4 revenue]{#kpi-revenue}

AUD 5.6 million, up 12% on Q3.

:::

[^ledger]: General ledger export, 10 December 2026.
````

## Interfaces and assumptions

| Workstream | Assumption or issue |
|---|---|
| WS2 | WS2 chooses the v1 core names and gives each a body kind (SYN-04). Recommendation: `chart` (mapping), `table` (payload, CSV), `mermaid` (payload). Avoid `csv`, `graph`, `flow` and `dot`, which are registry names. Every block has `id`; `title` and `description` mean the same in every block; the placeholder reads them. |
| WS3 | Slide breaks should use the thematic break node, not the `---` spelling, because W06 writes `***`. W05 makes the H1 equal `title`. WS3 styles alerts and the v1 container fallback. In v1, the only invisible marker is a fixed-form comment; if WS3 needs a view marker, it should use a SYN-08 comment form such as `<!-- view: deck -->`. |
| WS4 | WS4 owns the security rule for comments. SYN-06 needs id comments to stay allowed. WS4 confirms the YAML limits, the autolink and link scheme rules, and the `sources` and `signature` shapes. Front matter must start at byte 0, so a C2PA A.9 block goes inside front matter or at the end of the file. Ids are ASCII, which removes confusable characters from anchors. |
| WS5 | Citations use `#id` from SYN-06 and quote selectors below block level. Diagnostics carry UTF-8 byte offsets; LSP needs UTF-16 conversion or the `utf-8` position encoding. The Agent Skill includes W01–W20 and the SYN-12 rules. WS5 decides how search reads `topics` and `audience`, and whether Obsidian `tags` map to `topics`. |
| WS6 | The `tavola` key, the `.tav.md` suffix and `variant=tavola` turn on Tavola mode. WS6 owns the version semantics, the extension prefix registry and the pins in `extensions`. Each extension manifest declares a body kind. WS6 owns the image and asset reference syntax, and the encoding and line-end rules. Each language's parser must give byte positions for inline nodes. |

This analysis disagrees with three report illustrations, all outside the baseline table:

- Field names: `topics`, `audience`, `updated` and `lang`, not `topic`, `readers`, `modified` and `language`.
- No `^id` paragraph markers.
- GitHub alerts in v1, not after v1.

## v1 and later

| Item | v1 | Later |
|---|---|---|
| Base syntax | CommonMark 0.31.2, four GFM extensions, footnotes, five alerts | Math, after a `$` compatibility study |
| Rich blocks | Name-only fences; mapping and payload bodies; dotted extensions | More core names from the reserved list |
| Ids | Headings, rich blocks, containers; slugs as aliases | Paragraph and list item ids with the reserved comment form |
| Front matter | 14 fields; TOML kept but not read | Controlled topic terms with URIs |
| Raw HTML | Text, four mapped tags, hidden comments | More mapped tags, such as `<details>`, by minor versions |
| Containers | Grammar reserved; content shown in place | Grids, cards, tabs and callouts with titles |
| Tree and tests | mdast profile, byte positions, JSON test files | Lossless round trip of all source trivia |

## Risks and validation experiments

| ID | Risk | Method | Success criterion | Effort |
|---|---|---|---|---|
| E1 | Agents write ids, headers or fences wrongly | LatentMD-style test: 5 current models, 200 prompts, with SYN-02 and SYN-06 and options B and C of each | 95% or more valid before repair; 99% or more after SYN-12 repair | 4 days |
| E2 | Viewers show id comments or containers | Open the example in 10 viewers: GitHub, GitLab, VS Code, Obsidian, Typora, Joplin, HackMD, Bitbucket, Forgejo and one chat interface | No viewer in the top 5 shows the id comment | 1 day |
| E3 | Core names collide in public files | Sample 100,000 public `.md` files; count fences per name and classify the bodies | 0.1% or less of fences use a core name | 2 days |
| E4 | YAML results differ by language | Run 200 hazard and subset cases in yaml 2.9.1, Go yaml.v3 and ruamel.yaml | Identical JSON output in all three | 2 days |
| E5 | GitHub's Mermaid rejects the header | Commit the example to a test repository and view it on github.com | GitHub draws the diagram | 1 hour |
| E6 | The formatter changes the tree | Parse, format and parse the 652 CommonMark examples and the Tavola cases | Same tree except W-rule changes; the second format run changes no byte | 3 days |

## Open questions

1. Can a C2PA A.9 block sit inside front matter, given that the hash exclusion and the YAML indent must agree? WS4 must decide where the block goes.
2. Does WS3 need an invisible view marker in v1? If yes, WS1 must add a second fixed comment form to SYN-08.
3. If E3 finds that `chart` fences from Obsidian plugins are common in files that also declare `tavola`, should the chart block take another name? This depends on WS2 and E3.
