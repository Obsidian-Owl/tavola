# Conformance case format

**Status:** current. **Purpose:** the form of a specification example, a conformance case and a browser case. **Owner:** [implementation](../architecture/implementation.md).

The [implementation](../architecture/implementation.md#4-conformance) file gives the classes and the claim rules. The keywords MUST, SHOULD and MAY are normative. The values in the examples show the form only. A requirement id in an example, such as `R-PKG-NNN`, is a placeholder.

## 1. Specification example

The specification source writes each executable example in an `example` fence. A line with one `.` separates the three sections of the example: the input, the expected Tavola tree and the expected diagnostics.

`````text
````example id=syn-meta-self-describing-001 requirement=R-SYN-NNN classes=parser,validator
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

| Part | Rule |
|---|---|
| Info string | `example`, then `key=value` members. `id=` and `requirement=` are required. `classes=` is a comma list, `parser` by default. `file=` is the file name, `case.tavola.md` by default. |
| Input | The lines before the first `.` line, each with an LF. `→` stands for a tab. |
| Tree and diagnostics | One JSON object, then one JSON array |
| Place | An example sits beside the rule that it tests. A fence inside another fence is text, as in this section. |

An input with a line of one `.`, a `→`, a CR, no final line end or invalid UTF-8 is a hand-written case.

## 2. Conformance case

`tools/spec-extract` writes each example to `conformance/cases/<AREA>/<ID>.json`, where the area is the first part of the id. `mise run spec:extract` writes them, and CI fails when a written case is stale. Hand-written cases use the same form. They add exact bytes, assets, limits and attacks.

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
| `id` | Unique in the suite. Groups of lowercase letters and digits, joined by single hyphens. |
| `requirement` | The id of the normative requirement that the case tests, in the form `R-<AREA>-<NNN>` |
| `classes` | The conformance classes that MUST pass the case |
| `since` | The first format version that the case applies to |
| `input` | One of three forms. `{"text", "fileName"}` gives the file text and its file name. `{"parts", "fileName"}` gives the text as parts (U73). `{"path"}` gives the full path of a file under `conformance/files/`, for exact bytes and assets. |
| `input.parts` | A list of parts, each `{"text", "times"}`. `times` is a whole number of 1 or more, 1 by default. The harness sends the text of each part `times` times, in order, so a limit case needs no large file. The total MUST NOT be over 40 MiB. |
| `source` | Only in a case that `tools/spec-extract` writes: the spec file that holds its example. Do not edit such a case by hand. |
| `expect.treeMatch` | `subset`: each member of the expected tree MUST be in the actual tree, with the same value. |
| `requirement` coverage | Each requirement id in a table of `docs/spec/` MUST have a case, or a row in `conformance/requirement-gaps.json`. An id joins the gap list only in the change that adds its table row, or in the change that first adds the gap list. `mise run conformance:coverage` checks both, against the base of a pull request. |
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

### 4.1 Requests and responses

The first exchange is the handshake. Then the harness sends one case request for each case and class, and waits for its response.

```json
{"protocol": 1, "type": "hello"}
{"protocol": 1, "implementation": "tavola-core", "version": "1.0.0", "classes": ["parser", "validator"]}
{"type": "case", "id": "syn-meta-self-describing-001", "class": "parser", "fileName": "case.tavola.md", "bytes": "LS0tCnRhdm9sYTogIjEuMCIK"}
{"id": "syn-meta-self-describing-001", "tree": {"type": "root", "mode": "tavola"}, "diagnostics": []}
```

| Member | Rule |
|---|---|
| `protocol` | The protocol version. This section gives version 1. The adapter MUST answer with the same value. |
| `implementation` | The id of the implementation. It MUST start with a lowercase letter or a digit, then hold only lowercase letters, digits, `.` and `-`. |
| `version` | The version of the implementation, with the same characters as `implementation` |
| `classes` | The conformance classes that the adapter claims. The harness runs a case only for a class that the case lists and the adapter claims. |
| `bytes` | The exact input bytes, in base64. The harness sends a `text` input as its UTF-8 bytes. |
| `tree`, `diagnostics` | The Tavola tree, as an object, and the full list of diagnostics of the implementation, for the request with the same `id` |

The harness stops the run when the adapter exits early or does not answer in time. It also stops on a line that is not a valid response, a line that answers no request, or a response for another `id`. After the last response, the harness closes standard input. The adapter SHOULD then exit. After the time limit, the harness ends it, and the run does not stop. Standard error is not part of the protocol.

### 4.2 Results file

```json
{
  "protocol": 1,
  "implementation": "tavola-core",
  "version": "1.0.0",
  "classes": ["parser"],
  "passed": 1,
  "failed": 1,
  "cases": [
    {"id": "syn-meta-self-describing-001", "class": "parser", "outcome": "pass", "differences": []},
    {"id": "pkg-newer-minor-001", "class": "parser", "outcome": "fail", "differences": ["diagnostics[1].location.startColumn: expected 7, got 8"]}
  ]
}
```

| Member | Rule |
|---|---|
| `classes` | The classes that the run tested |
| `passed`, `failed` | The count of each outcome in `cases` |
| `cases` | One entry for each case and class, in the order of the run |
| `differences` | Each member that does not match, with its path, the expected value and the actual value. Empty for a pass. |

The harness writes the results file only when every case ran. A run with a failed case exits 1. A run that stops exits 2 and writes no results file.
