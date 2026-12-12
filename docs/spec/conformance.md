# Conformance case format

**Status:** current. **Purpose:** the form of a specification example, a conformance case and a case for the pre-render Browser Viewer profile. **Owner:** [implementation](../architecture/implementation.md).

The [implementation](../architecture/implementation.md#4-conformance) file gives the classes and the claim rules. The keywords MUST, SHOULD and MAY are normative. The values in the examples show the form only. The requirement ids `R-SYN-007` and `R-BRW-008` are illustrative: no requirement has these ids yet.

## 1. Specification example

The specification source writes each executable example in an `example` fence. A line with one `.` separates the three parts: the input, the expected Tavola tree and the expected diagnostics.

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
[{"rule": "meta.self-describing", "severity": "warning", "startLine": 1, "startColumn": 1}]
````
`````

## 2. Conformance case

`tools/spec-extract` writes each example to `conformance/cases/<AREA>/<ID>.json`. Hand-written cases use the same form. They add exact bytes, assets and attacks.

```json
{
  "id": "syn-meta-self-describing-001",
  "requirement": "R-SYN-007",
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
      { "rule": "meta.self-describing", "severity": "warning", "startLine": 1, "startColumn": 1 }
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
| `expect.diagnostics` | The full list of expected diagnostics. They match on rule id, severity and start position. |

The [diagnostic object](diagnostic.md) gives the diagnostic fields, and the [tree types](tree-types.md) give the Tavola tree.

## 3. Case for the pre-render Browser Viewer profile

A case for the pre-render Browser Viewer profile checks the output page with JavaScript off. The input is [the example file](../architecture/examples/quarterly-review.tavola.md).

```json
{
  "id": "brw-prerender-static-001",
  "requirement": "R-BRW-008",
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

## 4. Adapters and results

| Item | Rule |
|---|---|
| Adapter | A program that connects one implementation to the harness. It reads one JSON request on each line of standard input and writes one JSON response on each line of standard output. |
| Run | `tavola conformance run --adapter "<command>" --classes parser,validator` |
| Results | The harness writes `conformance/results/<implementation>/<version>.json`. The results page shows one row for each implementation and version. |
