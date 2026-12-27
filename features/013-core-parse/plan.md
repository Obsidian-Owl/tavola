# Plan: core parse

> **Summary**
> - **What:** add `parse` to `@tavola/core`, with micromark, an in-house event-to-tree builder, a byte map, the I/O ban lint rules and the first parser cases.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** micromark gives events. In-house code builds mdast nodes from them and maps each point to UTF-8 bytes. A dev-only differential test holds the tree to `mdast-util-from-markdown` (U50).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

`parse(bytes, options)` runs five steps in one pass. Each step is one file in `packages/core/src/parse/`.

| Step | File | What it does |
|---|---|---|
| 1. Decode | `decode-utf8.ts`, `byte-map.ts`, `report.ts` | Decodes UTF-8 with U+FFFD for each bad sequence (FR-008). It keeps the byte offset of each UTF-16 code unit, for the byte map. |
| 2. Regions | `split-regions.ts` | Finds the BOM, the front matter with its line 2, and the start of the asset section ([grammar §2](../../docs/spec/tavola-grammar.md#2-file-regions)). Applies the file, front matter and body limits (FR-009). |
| 3. Version and mode | `find-version.ts` | Reads the version from the raw lines with the regular expression of [grammar §3](../../docs/spec/tavola-grammar.md#3-front-matter-and-the-version-line). Sets the mode (FR-005). |
| 4. Events | `build-tree.ts` | Runs micromark `preprocess`, `parse` and `postprocess` with `gfm()` on the body text. |
| 5. Tree | `build-tree.ts`, `prepare-lists.ts`, `tree-node.ts`, `find-alerts.ts` | Folds the events into mdast nodes, applies the depth limits (FR-010) and finds the alerts (FR-011). Each point goes through the byte map. |

micromark parses the body only, so its points start at the body. The byte map adds the body start offset and turns code units into bytes. `line` comes from the file, and `column` counts bytes from the line start. The front matter and the asset section stay out of micromark, so a `---` in YAML never becomes a thematic break.

`src/index.ts` exports `parse` and the `ParseResult` type. The tree and `Diagnostic` types come from `@tavola/schemas` as type-only imports. `@tavola/schemas` is a workspace development dependency, so it adds nothing to the runtime dependencies of [engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools).

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The Node adapter calls parse in the core package. Parse decodes the bytes, splits the regions and reads the version, then micromark gives events that the in-house builder folds into the tree. The tree types come from the schemas package. Lint guards the core source.
  A["tools/conformance: Node adapter"] --> P["@tavola/core parse"]
  P --> D["decode and byte map"]
  P --> R["regions, version, mode"]
  P --> M["micromark + GFM: events"]
  M --> B["in-house builder: mdast nodes"]
  S["@tavola/schemas: tree and Diagnostic types"] -.->|"types only"| P
  L[".oxlintrc.json: I/O ban"] -.->|"guards"| P
  C["conformance/cases/"] --> A
```

| Item | Value |
|---|---|
| CALM change | The `core` node adds the decisions ENG-02 and U50. Its `no-io` control already names the lint rule, which now exists. No new node or link: CALM models no third-party library. |
| Decision records | U50: the two splits (SL-54, SL-55), the interim answer to O33, and the in-house builder with its differential test. ENG-02 limits the runtime dependencies. U38 allows layer 3 tests on the real repository. |
| Impact | `packages/core/`, `.oxlintrc.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `knip.json`, `tools/conformance/src/node-adapter.ts`, `conformance/cases/syn/`, `tools/factory/test/scenarios/`, `calm/tavola.arch.json`, U50 and the U-range rows, the SL-09 roadmap row |

micromark 4.0.3 and `micromark-extension-gfm` 3.0.0 are the first runtime dependencies. ENG-02 names both, and pins §6 pins them. [Engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools) gives the full count. The plan checks the admission rules of [engineering §4](../../docs/architecture/engineering.md#4-dependencies) in [research §2](research.md#2-dependency-admission). The four micromark helpers of U50 are runtime dependencies too. The other new packages are development dependencies.

## 3. Test strategy

Each case is a JSON file in `conformance/cases/syn/`, with `classes: ["parser"]`. A case lists only Parse stage diagnostics.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/core-parse.test.ts`: runs the region and version cases through the harness, and reads each result |
| S-002 | 3 | The same file: the mode cases, with `.md` and `.tavola.md` file names, and a `tavola: "2.0"` case |
| S-003 | 3 | The same file: the base syntax cases. `core-parse-commonmark.test.ts` compares the tree of all 652 CommonMark 0.31.2 examples with `mdast-util-from-markdown`, after the byte map. |
| S-004 | 3 | `core-parse.test.ts`: the footnote and alert cases |
| S-005 | 3 | The same file: the encoding and limit cases. Each checks that `parse` returns. |
| S-006 | 3 | `core-parse-guards.test.ts`: runs oxlint on a fixture in a temporary copy of `packages/core/src/`. Runs Vitest on a fixture test that opens a socket. |
| S-007 | 3 | `core-parse.test.ts`: runs `mise run conformance`, then reads the results file. Every case passes, and the adapter claims `parser`. |

The unit tests in `packages/core/test/unit/` check the byte map and the region split. A setup file there fails a socket, `fetch` or a child process ([engineering §5.1](../../docs/architecture/engineering.md#5-tests)).

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| micromark 4.0.3, `micromark-extension-gfm` 3.0.0, runtime | S-003, S-004 | None: ENG-02 names them |
| Four micromark helper packages, runtime ([research §2](research.md#2-dependency-admission)) | S-003 | Copy them: the named entity table holds over 2,000 entries |
| esbuild 0.28.2 in the root manifest, development | The SL-01 browser test, which now bundles the core, and the S-006 scan for `import()` | Serve each module file: the bare imports of micromark do not resolve in a page |
| In-house event-to-tree builder | S-003 | `mdast-util-from-markdown` at run time: ENG-02 allows only micromark, and its points count code units |
| Byte map | S-003, S-005 | Encode each node's text again: it costs a pass for each node |
| `mdast-util-from-markdown` 2.1.0, `mdast-util-gfm` 3.1.0, `commonmark-spec` 0.31.2, and `micromark-extension-gfm` in the root manifest, development | S-003: the red-first worktree links only the root `node_modules` | Only hand cases: they miss edges that the 652 examples cover |
| `micromark-util-types` 2.0.3 in `@tavola/core`, development | S-003: the types of the micromark events | Write the event types by hand: a copy of a fact |
| `@tavola/schemas`, workspace development dependency | S-001 | Copy the tree types: a second home of a fact |
| Vitest setup file and root `vitest.config.ts` | S-006 | None: engineering §5.1 asks for it |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `parse` | Tavola tree, parse stage | The validator stage "Parse"; `parse` in tree types prose. Names §3 has no `read*` for bytes. |
| `ParseResult`, its fields `tree` and `diagnostics` | Tavola tree, diagnostic | `GateResult` in `tools/factory` |
| `ParseOptions`, its fields `fileName` and `mode` | Tavola mode, plain mode | `mode` of `Root` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One public function. No plugin point, no option beyond the file name and the mode. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. micromark runs through its own API. The tree uses the types of `@tavola/schemas`. |
| Appetite: estimate of changed lines | About 3,000 of 1,200, over twice the appetite (U36). The builder takes about 1,000, the tests about 900 and the cases about 1,500. The simplest cut considered: only the differential test for CommonMark, with hand cases for GFM, footnotes, alerts, regions and limits. The plan takes that cut. The project lead accepted about 3,000 lines on a card on 27 December 2026. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
