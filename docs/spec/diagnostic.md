# Diagnostic object

**Status:** current. **Purpose:** the diagnostic object, its JSON form, a worked example and the LSP and SARIF mappings. **Owner:** [validator](../architecture/validator.md).

The validator reports each problem as one diagnostic object. The JSON Schema is [diagnostic.schema.json](schemas/diagnostic.schema.json). It uses no `oneOf`, `not` or recursion, so it stays inside the subset that language model APIs accept for structured output. The rule ids are in the [rule registry](rules.md).

## Fields

| Field | Required | Content |
|---|---|---|
| `rule` | Yes | A rule id from the registry, `category.name`, 48 characters or fewer |
| `severity` | Yes | `error`, `warning` or `note` |
| `message` | Yes | One sentence to the message template, 300 characters or fewer |
| `location` | Yes | The position of the problem; see below |
| `related` | No | Up to 10 objects, each with a `message` of 200 characters or fewer and a `location` |
| `help` | No | One imperative sentence, 300 characters or fewer |
| `url` | No | The rule page |
| `fixes` | No | Up to 5 fixes |
| `fingerprint` | No | 16 lowercase hexadecimal digits |

| `location` field | Required | Content |
|---|---|---|
| `uri` | No | The file |
| `byteStart`, `byteEnd` | Yes | UTF-8 byte offsets. The canonical position. |
| `startLine`, `startColumn`, `endLine`, `endColumn` | Yes | Lines from 1. Columns from 1, in Unicode code points. The validator converts the byte columns of the Tavola tree to code points. |
| `block` | No | The id of the rich block |
| `pointer` | No | A JSON Pointer into the block body |
| `snippet` | No | The source text, 120 characters or fewer |

| `fixes` item field | Content |
|---|---|
| `applicability` | `machineApplicable`, `maybeIncorrect` or `hasPlaceholders` |
| `description` | One sentence, 200 characters or fewer |
| `edits` | 1 to 20 objects, each with `byteStart`, `byteEnd` and `newText` |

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

The input is a file whose chart names the column `revenu`. Line 36 of the file is `y: revenu`.

````markdown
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
    "byteStart": 563, "byteEnd": 569,
    "startLine": 36, "startColumn": 4, "endLine": 36, "endColumn": 10,
    "block": "revenue-2026", "pointer": "/y", "snippet": "revenu"
  },
  "related": [
    {
      "message": "Dataset `sales-2026` defines its fields here.",
      "location": {
        "uri": "q4-review.tavola.md",
        "byteStart": 299, "byteEnd": 342,
        "startLine": 18, "startColumn": 1, "endLine": 20, "endColumn": 18,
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
      "edits": [ { "byteStart": 563, "byteEnd": 569, "newText": "revenue" } ]
    }
  ],
  "fingerprint": "5ebfa2ca76fe27b9"
}
```

The offsets count from byte 0 of the whole file. Before the dataset, the file has 14 lines: seven lines of front matter, an H1, an H2, one paragraph and four blank lines.

## Agent format

The `agent` format of `tavola check` writes each diagnostic in three or four lines. Lines and columns count from 1, as in the `location` object. This output holds the example diagnostic above and one fence diagnostic from a second file.

```text
error[ref.column-unknown] q4-review.tavola.md:36:4 (block revenue-2026, /y)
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
| `location` bytes | Converted to `range` with 0-based lines, in the negotiated position encoding; UTF-8 when the client offers it | `region.byteOffset` and `region.byteLength` |
| `location` lines and columns | Converted to 0-based values | `startLine`, `startColumn`, `endLine`, `endColumn`; `run.columnKind` is `unicodeCodePoints` |
| `location.block` and `pointer` | Kept in `data` | `logicalLocations[0]`: `name` is the block id; `fullyQualifiedName` is the id plus the pointer |
| `location.snippet` | Not mapped | `region.snippet.text` |
| `related` | `relatedInformation` | `relatedLocations` |
| `url` | `codeDescription.href` | `rules[].helpUri` |
| `fixes` | Kept in `data`. The code action returns one `quickfix` for each fix; `isPreferred` marks the `machineApplicable` fix. | `fixes[].artifactChanges[].replacements` with `deletedRegion` and `insertedContent`; the level goes in `properties.applicability` |
| `fingerprint` | Kept in `data` | `partialFingerprints["tavolaFingerprint/v1"]` |
| Source | `source` is `tavola` | `tool.driver.name` is `tavola-check` |
