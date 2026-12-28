# Plan: asset section with verified hashes

> **Summary**
> - **What:** add the `@tavola/assets` package, which reads and checks the asset section, and call it from `parse`.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** one pure package with an in-house SHA-256 and base64 decoder. `parse` stays synchronous, and core takes the package as its one first-party runtime dependency (U65).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

| Part | File | What it does |
|---|---|---|
| Package | `packages/assets/package.json`, `tsconfig.json`, `src/index.ts` | `@tavola/assets`, built like `@tavola/schemas`. No runtime dependency (FR-012). |
| Section reader | `packages/assets/src/parse-asset-section.ts` | `parseAssetSection(text)` splits the section text into lines and runs the three passes of FR-002. It gives the entries, their code unit ranges, the decoded bytes and its diagnostics. |
| Line rules | `packages/assets/src/parse-header-line.ts` | Parses one header line by the grammar, with the path rules of R-PKG-004 (FR-003). |
| Base64 | `packages/assets/src/from-base64.ts` | `getBase64Length` gives the decoded length of canonical base64 lines. `fromBase64` decodes them. Non-canonical text gives `undefined` (R-PKG-003). |
| SHA-256 | `packages/assets/src/hash-sha256.ts` | `hashSha256(bytes)` gives the lowercase hex digest, in FIPS 180-4 form (FR-012) |
| Magic bytes | `packages/assets/src/has-magic-bytes.ts` | `hasMagicBytes(mediaType, bytes)` applies the table of asset section §4 (FR-008) |
| Core wiring | `packages/core/src/parse/parse.ts`, `report.ts` | `buildAssets` calls the reader. A valid section fills `Root.assets`. An invalid one stays the SL-09 `html` node. The diagnostics move to byte positions through `ByteMap` (FR-007, FR-009). |
| Result | `packages/core/src/parse/parse.ts` | `ParseResult.assetBytes`, a `ReadonlyMap` from path to bytes (FR-010) |

**Passes.** The first pass walks each line once. It parses header lines and counts base64 lines, but decodes nothing. The second pass sums the declared sizes in file order. The third pass compares `getBase64Length` with `size` first, so only a matching asset is decoded and hashed (FR-006, FR-011).

**Offsets.** A valid section is ASCII, so its code units equal its bytes. The reader gives ranges in code units of the section text. Core adds the section start, and `ByteMap` gives the points.

**Shared files.** SL-10 (PR 34) also changes `parse.ts`, `report.ts`, `packages/core/package.json` and the `mise.toml` tasks that need a build. The second to merge resolves them.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The Node adapter calls parse in the core package. Parse splits the regions and passes the asset section text to the new assets package. The assets package reads the lines, checks limits, decodes base64, hashes and checks magic bytes. Core writes Root.assets and the asset bytes.
  A["tools/conformance: Node adapter"] --> P["@tavola/core parse"]
  P --> S["split regions"]
  P --> R["@tavola/assets parseAssetSection"]
  R --> B["base64 and SHA-256"]
  R --> M["magic bytes"]
  C["conformance/cases/pkg/"] --> A
```

| Item | Value |
|---|---|
| CALM change | The `assets` node and `core-uses-assets` already exist. Review round 1 gave the `assets` node the `no-io` and `no-code-generation` controls, and both nodes U65. |
| Decision records | U65: the in-house SHA-256, the limit order with status `limit`, `ParseResult.assetBytes`, and `@tavola/assets` as a runtime dependency of core |
| Impact | `packages/assets/`, `packages/core/src/parse/`, `packages/core/package.json`, root `tsconfig.json`, `knip.json`, `mise.toml`, `vitest` include, `conformance/cases/pkg/`, `tools/factory/test/scenarios/`, implementation §2, tree types, asset section §3, pins §6, the register, the SL-11 roadmap row, the size log, `calm/tavola.arch.json`, `.oxlintrc.json`, engineering §3 |

## 3. Test strategy

Each case is a JSON file in `conformance/cases/pkg/`, with `classes: ["parser"]` and a subset tree match.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/asset-section.test.ts`: runs the `pkg-asset-valid-*` cases through the harness |
| S-002 | 3 | The same file: the `pkg-asset-grammar-*` cases. It also parses each input and checks that `Root.assets` is absent. |
| S-003 | 3 | The same file: the `pkg-asset-rule-*` cases, with the same absence check |
| S-004 | 3 | The same file: the `pkg-asset-mismatch-*` cases, with the same absence check |
| S-005 | 3 | The same file: the `pkg-asset-magic-*` cases |
| S-006 | 3 | The same file: the `pkg-asset-limit-*` cases. Declared sizes make the size limits, since a `limit` asset is never decoded. |
| S-007 | 3 | The same file: calls `parse` on a built file and compares `assetBytes` with the source bytes |
| S-008 | 3 | The same file: builds the sections at run time, compares the growth of the best times of `parse` as the assets grow in number and in size, and reads a file with an asset past the limits |

`parser-cases.ts` gains an optional case folder, so the harness can run `pkg` cases. The red commit holds that change.

Unit tests in `packages/assets/test/unit/` check the SHA-256 against the NIST vectors. A differential test compares it with `node:crypto`, and the decoder with `Buffer`, on random lengths from 0 to 200 bytes and around each block edge.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| In-house SHA-256 | S-001, S-004 | Web Crypto: asynchronous, so `parse` would change for every caller (U65) |
| In-house base64 decoder | S-003, S-007 | `Uint8Array.fromBase64`: Node 24, which the engines field allows, does not have it |
| Length check before decode | FR-011, S-006 and S-008, with the unit test `packages/assets/test/unit/limit-no-decode.test.ts` | Decode then compare: a hostile file decodes 32 MiB |
| A new package | S-001 | Code in core: the CALM model and engineering §2 already place it in `@tavola/assets` |

## 5. Names

| New name | Glossary term | Existing names searched |
|---|---|---|
| `parseAssetSection` | Asset section | `parse`, `parseTavolaYaml` |
| `hashSha256` | SHA-256 | none |
| `fromBase64`, `getBase64Length` | Asset | none |
| `hasMagicBytes` | magic bytes | none |
| `assetBytes` | Asset | `assets` |

`ParseResult` gains one member. `parse` keeps its signature.

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No writer and no option. |
| Anti-abstraction: one model for each concept | Pass with one reader type. `AssetEntry` of the tree types is the entry of the tree. `AssetSectionEntry` adds code unit offsets and bytes, and keeps `@tavola/assets` free of dependencies. Core maps it to `AssetEntry`. |
| Appetite: forecast of code and config | Warning: 841 of 450 (1.9x) after review rounds 1 and 2, and 632 before review. The in-house SHA-256 (U65), the path rules of R-PKG-004 and the no-I/O lint and CALM controls cost the most. The simplest cut considered was the magic byte check, but FR-008 needs it. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
