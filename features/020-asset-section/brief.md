# Brief: asset section with verified hashes

> **Summary**
> - **What:** the parser leaves the asset section as one `html` node, so no tool can read or trust an embedded asset.
> - **Who:** each session that builds the viewer, the canonical writer or the validator on the tree, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 450 lines of code and config, and an in-house SHA-256 so that `parse` stays synchronous.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [asset section](../../docs/spec/assets-section.md), [packaging §3](../../docs/architecture/packaging.md#3-asset-section).

## 1. Problem

SL-09 splits the asset section from the body and keeps it as one `html` node. No code checks its grammar, its base64, its sizes or its hashes. `Root.assets` never appears, so a viewer has no verified bytes to show. SL-12 and SL-21 both need them ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-11 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about eight scenarios. The CALM model already holds `@tavola/assets` and `core-uses-assets`, so its nodes stay. Review round 1 added the no-I/O controls to the `assets` node. The plan records owner decision U65. |
| Appetite | 450 changed lines of code and config: the package and its setup about 70, the section reader about 160, base64 and SHA-256 about 90, magic bytes, paths and limits about 70, and the core wiring about 60 |
| Forecast | 450 code and config, 390 tests, 1,000 test data and 550 review fixes: 2,390 in total. The closest slice is SL-55 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.86 of code. The test data is about 20 parser cases of 50 lines. |
| Risk class | high: `packages/core/src/`, `docs/spec/` and the decision register |

The slice has three parts:

- **Section reader.** A new package, `@tavola/assets`, in `packages/assets/`. It reads the section text by the grammar of [asset section §2](../../docs/spec/assets-section.md#2-grammar) and the rules R-PKG-001 to R-PKG-010. It decodes canonical base64, checks each size and SHA-256, and checks the magic bytes of §4. It applies the asset limits of [pins §10](../../docs/architecture/pins.md#10-resource-limits). It returns the entries, the decoded bytes and its failures. It has no runtime dependency.
- **Core wiring.** `parse` calls the reader on the section that SL-09 splits off. A valid section fills `Root.assets`, with byte positions. An invalid section stays one `html` node, as [tree types](../../docs/spec/tree-types.md) says. `asset.invalid`, `asset.mismatch` and `limit.exceeded` come out as Parse diagnostics. `ParseResult` gains the verified bytes of each asset, outside the tree, so the tree stays JSON.
- **Proof.** Parser cases in `conformance/cases/pkg/` for each rule, each media type, each limit and near misses. The example file's section passes. A dev-only differential test holds the SHA-256 and base64 code to `node:crypto` and `Buffer`.

Shared paths: `packages/core/src/parse/parse.ts`, `packages/core/package.json`, the root workspace files and the roadmap row of SL-11.

## 3. Open choices

| Choice | Recommendation |
|---|---|
| Where SHA-256 comes from. [Implementation §2](../../docs/architecture/implementation.md#2-one-core) says Web Crypto, which is asynchronous, but `parse` is synchronous. | An in-house SHA-256 of about 45 lines. A spike hashed 22 MiB in 160 ms on Node, and matched `node:crypto`. U65 amends the Hashes row. |
| What an asset over a limit gives. [Security §7](../../docs/architecture/security.md#7-resource-limits) says "Placeholder", but `AssetEntry.status` has no value for it. | Count in file order. The asset over a limit and every later one get a new status `limit`. The first gives one `limit.exceeded`. Earlier assets still show. |

## 4. Non-goals

- No `asset.missing` and no `asset.unused`. The References stage belongs to the validator of SL-27, which sets status `unused`.
- No writer. The canonical save of the section is SL-12's.
- No `tavola pack`, `unpack` or `git-textconv`. They are CLI commands of later slices.
- No folder form. O10 decides it.
- No image decode and no pixel limits. The viewer of SL-21 checks those.
- No viewer output. The placeholder and the section shown as text are SL-21's.

## 5. Risks

| Risk | Effect | Response |
|---|---|---|
| An in-house SHA-256 or base64 decoder has a bug | A forged asset passes, or a good one fails | NIST test vectors, and a differential test against `node:crypto` and `Buffer` on random lengths around each block edge |
| A hostile section of 32 MiB takes long to hash | A parse that hangs a caller | Limits apply before hashing. The whole hash work is linear, with a case and a time bound at the limit. |
| A section that is not quite valid is read as valid | A tree that other parsers do not give | A case for each grammar rule, and near misses such as a space at a line end, `--` in a path and non-canonical padding |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 6. Approval

The project lead approved the brief as drafted, in the Feature lane, on 27 December 2026. They chose the in-house SHA-256. An asset over a limit fails, with every later asset in file order. Next: `/speckit-specify`.
