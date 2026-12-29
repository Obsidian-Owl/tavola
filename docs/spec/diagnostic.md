# Diagnostic object

**Status:** current. **Purpose:** the diagnostic object, its JSON form, a worked example and the LSP and SARIF mappings. **Owner:** [validator](../architecture/validator.md).

The validator reports each problem as one diagnostic object. The JSON Schema is [diagnostic.schema.json](schemas/diagnostic.schema.json). The rule ids are in the [rule registry](rules.md).

## Fields

The rows "Diagnostic text lengths" and "Diagnostic list lengths" of [pins §10](../architecture/pins.md#10-resource-limits) give the length limits of these fields.

| Field | Required | Content |
|---|---|---|
| `rule` | Yes | A rule id of the [registry](rules.md#rule-ids) |
| `severity` | Yes | `error`, `warning` or `note` |
| `message` | Yes | One sentence to the message template |
| `location` | Yes | The position of the problem; see below |
| `related` | No | Objects, each with a `message` and a `location` |
| `help` | No | One imperative sentence |
| `url` | No | The rule page |
| `fixes` | No | Fixes |
| `fingerprint` | No | 16 lowercase hexadecimal digits |

| `location` field | Required | Content |
|---|---|---|
| `uri` | No | The file |
| `byteStart`, `byteEnd` | Yes | UTF-8 byte offsets. The canonical position. |
| `startLine`, `startColumn`, `endLine`, `endColumn` | Yes | Lines from 1. Columns from 1, in Unicode code points. The validator converts the byte columns of the Tavola tree to code points. |
| `block` | No | The id of the rich block |
| `pointer` | No | A JSON Pointer into the block body |
| `snippet` | No | The source text |

| `fixes` item field | Content |
|---|---|
| `applicability` | `machineApplicable`, `maybeIncorrect` or `hasPlaceholders` |
| `description` | One sentence |
| `edits` | Objects, each with `byteStart`, `byteEnd` and `newText` |

## Field rules

- `byteEnd` and `endColumn` are exclusive.
- The edits of one fix use offsets in the original bytes. They do not overlap, and they apply together or not at all.
- At most one fix in `fixes` is `machineApplicable`.
- `fingerprint` is the first 16 hexadecimal digits of a SHA-256 hash. The hash input is four values, joined with a line feed: the rule id, the block id, the JSON Pointer and the snippet. An absent value is an empty string. The fingerprint holds no line number, so it survives edits above the problem.
- `url` is `https://obsidian-owl.github.io/tavola/rules/<rule>` until the M0 exit sets the domain.
- Safety rules set `properties["security-severity"]` on their SARIF rule entry, so GitHub shows them as security alerts.

The report envelope for the `json` format is:

```json
{
  "format": "tavola-diagnostics",
  "version": "1.0",
  "files": [ { "uri": "q4-review.tavola.md", "sha256": "<64 hex>", "diagnostics": [] } ],
  "summary": { "errors": 0, "warnings": 0, "notes": 0, "fixable": 0 }
}
```

The `jsonl` format writes one diagnostic object on each line, with `uri` set in each `location`.

## Example

The input is the whole file below. Its chart names the column `revenu`, and line 39 is `y: revenu`.

````markdown
---
tavola: "1.0"
title: Q4 review
description: Revenue by quarter for 2026, with one chart.
topics:
  - revenue
audience:
  - board
date: 2026-12-11
---

# Q4 review

## Revenue

Revenue rose in each quarter of 2026.

```dataset
id: sales-2026
title: "Revenue by quarter, 2026"
fields:
  quarter: string
  revenue: number
csv: |
  quarter,revenue
  Q1,120
  Q2,135
  Q3,141
  Q4,158
```

```chart
id: revenue-2026
type: bar
title: "Revenue by quarter, 2026"
description: "Revenue rose in each quarter of 2026."
data: sales-2026
x: quarter
y: revenu
```
````

```json
{
  "rule": "ref.column-unknown",
  "severity": "error",
  "message": "Chart `revenue-2026` uses column `revenu`, but dataset `sales-2026` has no column with that name.",
  "location": {
    "uri": "q4-review.tavola.md",
    "byteStart": 543, "byteEnd": 549,
    "startLine": 39, "startColumn": 4, "endLine": 39, "endColumn": 10,
    "block": "revenue-2026", "pointer": "/y", "snippet": "revenu"
  },
  "related": [
    {
      "message": "Dataset `sales-2026` defines its fields here.",
      "location": {
        "uri": "q4-review.tavola.md",
        "byteStart": 279, "byteEnd": 322,
        "startLine": 21, "startColumn": 1, "endLine": 23, "endColumn": 18,
        "block": "sales-2026", "pointer": "/fields",
        "snippet": "fields:\n  quarter: string\n  revenue: number"
      }
    }
  ],
  "help": "Use one of these columns: `quarter`, `revenue`.",
  "url": "https://obsidian-owl.github.io/tavola/rules/ref.column-unknown",
  "fixes": [
    {
      "applicability": "maybeIncorrect",
      "description": "Replace `revenu` with `revenue`.",
      "edits": [ { "byteStart": 543, "byteEnd": 549, "newText": "revenue" } ]
    }
  ],
  "fingerprint": "5ebfa2ca76fe27b9"
}
```

The offsets count from byte 0 of the file, and the file has LF line ends.

## Agent format

The `agent` format of `tavola check` writes each diagnostic in three or four lines. Lines and columns count from 1, as in the `location` object. This output holds the example diagnostic above and one fence diagnostic from a second file.

```text
error[ref.column-unknown] q4-review.tavola.md:39:4 (block revenue-2026, /y)
  Chart `revenue-2026` uses column `revenu`, but dataset `sales-2026` has no column with that name.
  help: Use one of these columns: `quarter`, `revenue`.
  fix (maybeIncorrect): Replace `revenu` with `revenue`.
error[fence.document-wrapper] wrapped.tavola.md:1:1
  The `markdown` fence on lines 1 and 11 is not allowed, because it wraps the whole file in one code block.
  help: Delete the first and the last fence lines of the file.
  fix (machineApplicable): Delete the wrapper fences.
2 errors, 0 warnings. 1 fix is machine-applicable: run `tavola check --fix`.
```

## Mappings

[Pins](../architecture/pins.md#3-standards) gives the LSP and SARIF versions.

| Tavola field | LSP `Diagnostic` | SARIF `result` |
|---|---|---|
| `rule` | `code` | `ruleId`, and `ruleIndex` into `tool.driver.rules` |
| `severity` | `severity`: error 1, warning 2, note 3 | `level`: `error`, `warning`, `note` |
| `message` and `help` | `message`, with the help on a new line after "Help:" | `message.text`, with the help at the end |
| `location` bytes | `range`, with 0-based lines, in the negotiated position encoding; UTF-8 when the client offers it | `region.byteOffset` and `region.byteLength` |
| `location` lines and columns | None. The `range` lines are these lines minus 1, and the `range` characters come from the bytes (row above). | `startLine`, `startColumn`, `endLine`, `endColumn`; `run.columnKind` is `unicodeCodePoints` |
| `location.block` and `pointer` | The `data` member | `locations[0].logicalLocations[0]`: `name` is the block id; `fullyQualifiedName` is the id plus the pointer |
| `location.snippet` | None | `region.snippet.text` |
| `related` | `relatedInformation` | `relatedLocations` |
| `url` | `codeDescription.href` | `rules[].helpUri` |
| `fixes` | The `data` member. The code action returns one `quickfix` for each fix; `isPreferred` marks the `machineApplicable` fix. | `fixes[].artifactChanges[].replacements` with `deletedRegion` and `insertedContent`; the fix level goes in `properties.applicability` |
| `fingerprint` | The `data` member | `partialFingerprints["tavolaFingerprint/v1"]` |
| Source | `source` is `tavola` | `tool.driver.name` is `tavola-check` |
