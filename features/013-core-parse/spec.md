# Spec: core parse

> **Summary**
> - **What:** `@tavola/core` turns file bytes into the version, the front matter node and the Tavola tree for base syntax, with byte positions.
> - **Who:** each session that builds SL-10, SL-11, SL-13, SL-18 or SL-55 on the parser, and the project lead, who reviews this spec.
> - **Decision:** `parse` follows the file regions and the version line of the [grammar](../../docs/spec/tavola-grammar.md#2-file-regions). It gives mdast nodes for [base syntax](../../docs/architecture/format.md#2-base-syntax) and only Parse stage diagnostics. The Node adapter claims the `parser` class.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A later slice builds on the parser
  accDescr: A session calls parse with the bytes of a file. It gets the mode, the version, the front matter node and the base syntax tree with byte positions. The conformance harness then runs every parser case through the Node adapter, and each case passes.
  title A later slice builds on the parser
  section Build
    Call parse with file bytes: 4: Agent
    Read the mode, version and front matter: 4: Agent
    Walk the base syntax tree by byte position: 5: Agent
  section Proof
    Run the parser cases through the Node adapter: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. S-001 to S-005 run parser cases from `conformance/cases/` through the Node adapter. A "case" is a conformance case of [conformance §2](../../docs/spec/conformance.md#2-conformance-case).

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Files with YAML front matter, a version line, a BOM, a signature candidate on line 2, TOML front matter, or an unclosed `---` | `parse` reads each file | The `frontmatter` node holds the raw `value` without line 2, its `format` and its byte position. `Root.version` comes from the raw line. A BOM gives `syntax.bom`. An unclosed `---` gives no front matter. | 3, from the plan |
| S-002 | Files that differ only in the version line and the file name | `parse` reads each file | `Root.mode` follows [format §3](../../docs/architecture/format.md#3-tavola-mode). A newer major version gives `meta.version-unsupported`. | 3, from the plan |
| S-003 | Files with each CommonMark and GFM construct, multibyte text and CRLF line ends | `parse` reads each file | Each node has the mdast type and fields of the [tree types](../../docs/spec/tree-types.md#2-types). Each `offset` and `column` counts UTF-8 bytes. On every CommonMark example, the tree equals the `mdast-util-from-markdown` tree once its code unit points become UTF-8 byte points. | 3, from the plan |
| S-004 | Files with footnotes, the five alerts and other `[!word]` block quotes | `parse` reads each file | Footnotes give `footnoteReference` and `footnoteDefinition` nodes. Each alert gives an `alert` node of its `kind`. Every other block quote stays a `blockquote`. | 3, from the plan |
| S-005 | A file that is not valid UTF-8, and files over the body, front matter and nesting limits of [pins §10](../../docs/architecture/pins.md#10-resource-limits) | `parse` reads each file | Each gives the rule, the location and the fallback of FR-008 to FR-010. `parse` never throws. | 3, from the plan |
| S-006 | A file in `packages/core/src/` that imports `node:fs` or calls `fetch`, and a core test that opens a socket | Lint runs, and the unit tests run | Lint rejects the file. The hermetic test setup fails the test. | 3, from the plan |
| S-007 | The Node adapter and every case in `conformance/cases/syn/` | The harness runs the `parser` class | The adapter claims `parser`, and `validator` since SL-27. Every case passes, and the results file records them. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `parse(bytes, options)` ([implementation §2](../../docs/architecture/implementation.md#2-one-core)) MUST return a `Root` and a list of `Diagnostic` objects. It MUST NOT throw on any input, and it MUST do no I/O. |
| FR-002 | `parse` MUST split the regions of [grammar §2](../../docs/spec/tavola-grammar.md#2-file-regions). The asset section starts at its opening line ([asset section](../../docs/spec/assets-section.md)) and stays one `html` node at the end of the root. |
| FR-003 | The front matter MUST follow [grammar §3](../../docs/spec/tavola-grammar.md#3-front-matter-and-the-version-line). `value` is the raw text between the delimiters, without a line 2 that matches `signature-candidate`. This slice sets no `fields`. |
| FR-004 | `Root.version` MUST come from the first top-level line that matches `version-line`. `tavola: 1` gives `"1.0"`. |
| FR-005 | `Root.mode` MUST be `tavola` when a version line exists, the file name ends in `.tavola.md`, or the caller asks for Tavola mode. Else it MUST be `plain`. |
| FR-006 | A major version over the supported major gives `meta.version-unsupported` at the version line. `parse` still builds the tree. |
| FR-007 | The body tree MUST use the mdast types of the [tree types](../../docs/spec/tree-types.md#2-types). Raw HTML and HTML comments stay `html` nodes. Positions count UTF-8 bytes from byte 0 of the file. |
| FR-008 | Invalid UTF-8 MUST give `syntax.encoding` at the first bad byte. Until O33 closes, `parse` MUST decode each bad sequence as U+FFFD and build the full tree on the original byte positions (U50). |
| FR-009 | A body over the body byte limit, or a file over the file limit, MUST give `limit.exceeded` and a root with no body children. Front matter over its limit MUST give `limit.exceeded`, and the file reads as plain Markdown. |
| FR-010 | Block containers deeper than the limit MUST hold their deeper content as one paragraph with one `text` node. Inline elements deeper than the limit MUST flatten to text. Each gives `limit.exceeded` once. |
| FR-011 | An alert is a block quote at the root with content after its first line. That line is `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`, in any case. The marker line is not a child. The rest of the quote parses as though the marker line were absent. Only references in alerts can resolve to a definition there. |
| FR-012 | Lint MUST reject imports of `node:*`, `fs`, `path` and `child_process`, network globals, `eval`, `new Function` and HTML sinks in `packages/core/src/` ([engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools)). |
| FR-013 | A diagnostic MUST match the [diagnostic object](../../docs/spec/diagnostic.md) and its rule id in [rules](../../docs/spec/rules.md). `parse` gives only Parse stage rules and `limit.exceeded`. |

## 4. Non-goals

- No Tavola YAML and no front matter `fields`: SL-54 and SL-10. No rich blocks, heading ids or slugs: SL-10.
- No HTML mapper, `comment` nodes or containers: SL-55. No asset entries or hashes: SL-11. No signature check: SL-42.
- No Structure stage rules, such as `meta.version-line` and `meta.field-required`. The validator slices add them.
- No new browser test, browser bundle, npm publication or fuzz. The SL-01 browser test now bundles the core. SL-18 adds the fuzz and the coverage ratchet.

## 5. Edge cases

- A front matter that closes with `...` closes like `---`. A `---` line in the body after it is a thematic break.
- A file of only `---` has no closing line, so it has no front matter. The line is a thematic break.
- A `[!NOTE]` block quote inside a list stays a `blockquote`, as on GitHub. So does `> [!NOTE]` with no content after it.
- A CR at the end of a line followed by LF is one line end. A lone CR is a line end too ([grammar §7](../../docs/spec/tavola-grammar.md#7-common-rules)).
- A NUL byte becomes U+FFFD in the text, and the position still counts one byte.
- A second `tavola:` line does not change `Root.version`. The validator reports it later.

## 6. Open questions

None. The project lead answered the O33 interim question on 27 December 2026, and FR-008 holds the answer.

## 7. Read next

- [Plan](plan.md): the design, the byte map and the test strategy.
- [Tree types](../../docs/spec/tree-types.md): the nodes of the tree.
