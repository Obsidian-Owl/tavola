# Conformance case format

**Status:** current. **Purpose:** the form of a specification example, a conformance case and a browser case. **Owner:** [implementation](../architecture/implementation.md).

The [implementation](../architecture/implementation.md#4-conformance) file gives the classes and the claim rules. The keywords MUST, SHOULD and MAY are normative. The values in the examples show the form only. A requirement id in an example, such as `R-PKG-NNN`, is a placeholder.

## 1. Specification example

The specification source writes each executable example in an `example` fence. A line with one `.` separates the three sections of the example: the input, the expected Tavola tree and the expected diagnostics.

`````text
````example
---
tavola: "1.0"
title: Short note
description: A note with no topics and no audience.
date: 2026-12-11
---

# Short note
.
{"type": "root", "mode": "tavola"}
.
[{"rule": "meta.self-describing", "severity": "warning", "location": {"startLine": 1, "startColumn": 1}}]
````
`````

## 2. Conformance case

`tools/spec-extract` writes each example to `conformance/cases/<AREA>/<ID>.json`. Hand-written cases use the same form. They add exact bytes, assets and attacks.

```json
{
  "id": "syn-meta-self-describing-001",
  "requirement": "R-SYN-NNN",
  "classes": ["parser", "validator"],
  "since": "1.0",
  "input": {
    "text": "---\ntavola: \"1.0\"\ntitle: Short note\ndescription: A note with no topics and no audience.\ndate: 2026-12-11\n---\n\n# Short note\n",
    "fileName": "case.tavola.md"
  },
  "expect": {
    "treeMatch": "subset",
    "tree": { "type": "root", "mode": "tavola" },
    "diagnostics": [
      { "rule": "meta.self-describing", "severity": "warning", "location": { "startLine": 1, "startColumn": 1 } }
    ]
  }
}
```

| Member | Rule |
|---|---|
| `id` | Unique in the suite. Lowercase letters, digits and hyphens. |
| `requirement` | The id of the normative requirement that the case tests, in the form `R-<AREA>-<NNN>` |
| `classes` | The conformance classes that MUST pass the case |
| `since` | The first format version that the case applies to |
| `input` | One of two forms. `{"text", "fileName"}` gives the file text and its file name. `{"path"}` gives the full path of a file under `conformance/files/`, for exact bytes and assets. |
| `expect.treeMatch` | `subset`: each member of the expected tree MUST be in the actual tree, with the same value. |
| `expect.diagnostics` | The full list of expected diagnostics. Each one holds `rule`, `severity`, `location.startLine` and `location.startColumn` of the diagnostic object. The harness matches on these four members only. |

The [diagnostic object](diagnostic.md) gives the diagnostic fields, and the [tree types](tree-types.md) give the Tavola tree.

### 2.1 Case for a newer minor version

This case checks the rules for a file that declares a newer minor version ([rules](rules.md#files-of-a-newer-minor-version)). Version 1.0 has no built-in block named `timeline` and no chart type `bars`, so the validator reports two notes. The `timeline` block has no `id`, but it gives no `id.missing`. A block that gets `syntax.block-unknown-newer` reports only that rule ([one problem, one id](rules.md#rule-ids)).

```json
{
  "id": "pkg-newer-minor-001",
  "requirement": "R-PKG-NNN",
  "classes": ["parser", "validator"],
  "since": "1.0",
  "input": {
    "text": "---\ntavola: \"1.9\"\ntitle: Newer note\ndescription: A note with a block name and a chart type from a later minor version.\ndate: 2026-12-11\ntopics: [notes]\naudience: [staff]\n---\n\n# Newer note\n\n```timeline\nstart: 2026-01-01\n```\n\n```chart\nid: units-by-region\ntype: bars\ntitle: Units by region\ndescription: APAC sold 12 units and EMEA sold 9 units.\ndata:\n  fields:\n    region: string\n    units: integer\n  csv: |\n    region,units\n    APAC,12\n    EMEA,9\nx: region\ny: units\n```\n",
    "fileName": "case.tavola.md"
  },
  "expect": {
    "treeMatch": "subset",
    "tree": { "type": "root", "mode": "tavola" },
    "diagnostics": [
      { "rule": "syntax.block-unknown-newer", "severity": "note", "location": { "startLine": 12, "startColumn": 1 } },
      { "rule": "schema.enum", "severity": "note", "location": { "startLine": 18, "startColumn": 7 } }
    ]
  }
}
```

The same input with `tavola: "1.0"` gives `schema.enum` (error) at line 18, column 7. It gives no `syntax.block-unknown-newer`, because `timeline` is then a code block.

## 3. Browser cases

A case for the Browser Viewer profile of pre-rendered mode checks the output page with JavaScript off. The input is [the example file](../architecture/examples/quarterly-review.tavola.md).

```json
{
  "id": "brw-prerender-static-001",
  "requirement": "R-BRW-NNN",
  "classes": ["browser-viewer"],
  "profile": "pre-render",
  "since": "1.0",
  "input": { "path": "conformance/files/quarterly-review.tavola.md" },
  "javascript": false,
  "expect": {
    "scripts": [],
    "meta": { "tavola-source-sha256": "<SHA-256 of the input bytes>", "tavola-renderer": "@tavola/view 1.0.0" },
    "cspIncludes": ["frame-src 'none'"],
    "alternateType": "text/markdown; charset=UTF-8; variant=tavola",
    "text": ["Revenue grew 12% in Q4", "Revenue rose in each quarter of 2026.", "APAC"],
    "ids": ["revenue", "region-share", "deals", "approval", "data"],
    "requests": []
  }
}
```

| Member | Rule |
|---|---|
| `profile` | The Browser Viewer profile: `embedded`, `standalone` or `pre-render` |
| `javascript` | `false`: the harness loads the page with JavaScript off. |
| `scripts` | The page MUST contain no script. In v1 the only pre-render profile is `static`. |
| `meta` | The page MUST record the SHA-256 of its source and the renderer version in these `<meta>` elements. |
| `cspIncludes` | The `<meta>` CSP of the page MUST include each listed directive. |
| `alternateType` | The page MUST link the source with `<link rel="alternate">` and this value, the Tavola media type of [packaging](../architecture/packaging.md). |
| `text` | Each string MUST appear in the page text with JavaScript off. |
| `ids` | Each id MUST resolve to an element in the page. |
| `requests` | The only network requests that the page MAY make. An empty list means none. |

[Browser](../architecture/browser.md) gives the full pre-render rules.

The suite also holds these browser cases:

| Case | Rule |
|---|---|
| Scene frame without `'unsafe-eval'` | The harness loads the example file in each browser engine. The CSP of the Scene frame has no `'unsafe-eval'` ([browser §5.1](../architecture/browser.md#51-directives-for-each-browser-mode)). Each chart MUST draw, with no CSP violation. A Scene frame that builds a Vega view with no `expr` option fails this case. |
| No file string in a chart expression | The harness compiles each chart of the chart test set to a Vega spec. The set holds a stacked bar and a pie, each with a literal colour domain, and every chart type. A string from the file MUST NOT appear in a `signal`, `expr`, `update`, `init` or `test` property ([engine config §2.1](engine-config.md#21-the-locked-vega-lite-profile), C66). |

## 4. Adapters and results

| Entry | Rule |
|---|---|
| Adapter | A program that connects one implementation to the harness. It reads one JSON request on each line of standard input and writes one JSON response on each line of standard output. |
| Run | `tavola conformance run --adapter "<command>" --classes parser,validator` |
| Results | The harness writes `conformance/results/<implementation>/<version>.json`. The results page shows one row for each implementation and version. |
