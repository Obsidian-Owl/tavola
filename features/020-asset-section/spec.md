# Spec: asset section with verified hashes

> **Summary**
> - **What:** `parse` reads the asset section into `Root.assets`, checks each size, SHA-256 and magic bytes, and returns the verified bytes.
> - **Who:** each session that builds SL-12, SL-21 or SL-27 on the tree, and the project lead, who reviews this spec.
> - **Decision:** a new `@tavola/assets` package reads the section, with an in-house SHA-256. An asset over a limit fails, with every later asset (U65).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A later slice reads verified assets
  accDescr: A session calls parse on a file with an asset section. It gets the entries in Root.assets and the verified bytes beside the tree. A bad section stays one html node with a diagnostic. The harness then runs the asset cases, and each passes.
  title A later slice reads verified assets
  section Build
    Call parse on a file with assets: 4: Agent
    Read Root.assets and the verified bytes: 5: Agent
    Get one html node for a bad section: 4: Agent
  section Proof
    Run the asset cases through the Node adapter: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. A "case" is a conformance case of [conformance §2](../../docs/spec/conformance.md#2-conformance-case) in `conformance/cases/pkg/`.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Valid sections: the example file's, each media type, a size of 0, CRLF and CR line ends, empty lines, entries out of order and plain mode | `parse` reads each file | `Root.assets` holds each entry with status `ok` and its position. The tree has no `html` node for the section, and no diagnostic. | 3, from the plan |
| S-002 | Sections that break the grammar: a stray line, text after the end line, no end line, no entry, a space at a line end, a bad base64 line length, an unlisted media type, upper-case hex | `parse` reads each file | One `asset.invalid` at the first bad line. The section is one `html` node, and `Root.assets` is absent. | 3, from the plan |
| S-003 | Sections that break R-PKG-003 or R-PKG-004, or repeat a path | `parse` reads each file | As S-002 | 3, from the plan |
| S-004 | Sections where the base64 of an asset decodes to another length or another SHA-256 than its header line | `parse` reads each file | One `asset.mismatch` at each such header line. The section is one `html` node, and `Root.assets` is absent. | 3, from the plan |
| S-005 | A valid section where an image asset does not start with the magic bytes of its media type | `parse` reads each file | That entry has status `mismatch`, with one `asset.mismatch` at its header line. The other entries keep status `ok`. | 3, from the plan |
| S-006 | Sections with 101 assets, an asset over 8 MiB, or assets over 22 MiB in total | `parse` reads each file | One `limit.exceeded` at the first asset over a limit. That asset and each later one have status `limit`. Earlier ones keep `ok`. | 3, from the plan |
| S-007 | A file with assets of each status | `parse` reads it | `ParseResult.assetBytes` holds the decoded bytes of each `ok` asset, by path, and no other. | 3, from the plan |
| S-008 | Sections of 11 assets of 128 KiB, of 88 assets of 128 KiB and of 11 assets of 1 MiB, and a file of 31 MiB with one 23 MiB asset | `parse` reads each section twice, after one warm-up read, and then the file | The best time of each 11 MiB section is less than 16 times the best time of the 1.375 MiB section, and under 30 s. Each asset of the sections is `ok`. The 23 MiB asset has status `limit`, one `limit.exceeded` and no bytes, and the file reads in under 30 s. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `parse` MUST read the section that SL-09 splits off, in Tavola mode and in plain mode, with the rules of [asset section §2 and §3](../../docs/spec/assets-section.md#2-grammar). It MUST still never throw. |
| FR-002 | The reader checks in three passes. First the grammar, R-PKG-003, R-PKG-004 and duplicate paths. Then the limits. Then the size, the SHA-256 and the magic bytes. |
| FR-003 | A failure of the first pass gives one `asset.invalid` and stops the read. It sits at the first line that the grammar cannot take. A duplicate path or base64 that is not canonical sits at its header line. |
| FR-004 | Each asset counts in file order. The first asset that makes the count, its declared size or the declared total go over a limit of pins §10 gets status `limit` ([pins §10](../../docs/architecture/pins.md#10-resource-limits)). So does each later asset. In a valid section, the first gives one `limit.exceeded`. |
| FR-005 | An asset with status `limit` gets no size, SHA-256 or magic byte check. |
| FR-006 | For each other asset, the length that its base64 decodes to MUST equal `size`, and the SHA-256 of the decoded bytes MUST equal its hash. Each failure gives `asset.mismatch` at its header line. The reader decodes and hashes an asset only when its length matches. |
| FR-007 | Any `asset.invalid` or size or SHA-256 `asset.mismatch` makes the section invalid. An invalid section MUST stay one `html` node at the end of the root, as SL-09 makes it. `Root.assets` is then absent, and the section gives no other diagnostic. |
| FR-008 | In a valid section, an image asset whose bytes do not start with the magic bytes of [asset section §4](../../docs/spec/assets-section.md#4-media-types) gets status `mismatch` and one `asset.mismatch`. |
| FR-009 | A valid section fills `Root.assets` in file order, with no `html` node. Each entry's position runs from its header line to the end of its last base64 line, in UTF-8 bytes. |
| FR-010 | `ParseResult.assetBytes` MUST map the path of each `ok` asset to its decoded bytes. It is empty for a file with no valid section. |
| FR-011 | The read MUST take time linear in the section size. Limits apply before any decode, so at most 22 MiB is decoded and hashed. |
| FR-012 | `@tavola/assets` MUST have no runtime dependency and do no I/O. Its SHA-256 MUST give the FIPS 180-4 result for each input. |

## 4. Non-goals

- No `asset.missing` and no `asset.unused`: the References stage is SL-27's. No status `unused` yet.
- No writer, no `tavola pack`, `unpack` or `git-textconv`, and no folder form (O10).
- No image decode, no pixel limits and no viewer output: SL-21 shows the placeholder.

## 5. Edge cases

- The section starts at the last start line, even one in a code block of the body (R-PKG-001).
- Empty lines may sit between entries, so after an empty line the end line is the stray line. A line of spaces after the end line is a stray line.
- A last base64 line of 64 characters is a full line, so the entry has no short line.
- `size` with 20 digits is over the 8 MiB limit, so it gets status `limit` and no decode.
- Base64 with non-zero padding bits, or `=` before the end, is not canonical: `asset.invalid`.
- `assets/con.txt.png`, `assets/a--b.png` and `assets/a./b.png` break R-PKG-004. `assets/console.png` does not.
- AVIF checks the major brand at bytes 8 to 11 ([asset section §4](../../docs/spec/assets-section.md#4-media-types)). CSV, JSON and plain text have no magic bytes.

## 6. Open questions

None. The project lead chose the in-house SHA-256 and the limit order on 27 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the package and the test strategy.
- [Tree types](../../docs/spec/tree-types.md): `Root.assets` and `AssetEntry`.
