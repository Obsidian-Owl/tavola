# Brief: core parse

> **Summary**
> - **What:** `@tavola/core` cannot read a file. No code turns bytes into the version, the front matter and the Tavola tree.
> - **Who:** each session that builds SL-10, SL-11, SL-13 or SL-18 on the parser, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,200 changed lines, after splits of Tavola YAML into SL-54 and the HTML mapper into SL-55. The project lead later accepted about 3,000 lines ([U50](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [format §1](../../docs/architecture/format.md#1-the-parse-pipeline), [tree types](../../docs/spec/tree-types.md).

## 1. Problem

`packages/core/src/index.ts` exports nothing. The Node adapter of the conformance harness claims no class, and `conformance/cases/` is empty. SL-10, SL-11, SL-13 and SL-18 all need a parser, so SL-09 is on the [critical path](../../docs/architecture/delivery-roadmap.md#3-critical-path). The I/O ban of [engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools) is not in `.oxlintrc.json` yet. SL-01 deferred it to this slice.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-09 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): seven scenarios. The CALM `core` node gets its `micromark` link and an enforced `no-io` control. The plan records owner decision U50. |
| Appetite | 1,200 changed lines, tests and cases included. The tree builder takes about half. |
| Risk class | high: `packages/core/src/`, `.oxlintrc.json`, the lockfile and the first runtime dependencies. |

The slice has these parts:

- **File regions and mode.** `parse(bytes)` checks UTF-8 and the size limits of [pins §10](../../docs/architecture/pins.md#10-resource-limits). It splits the front matter, with its signature candidate, from the body ([grammar §2](../../docs/spec/tavola-grammar.md#2-file-regions)). It reads the version from the raw line and sets the mode ([format §3](../../docs/architecture/format.md#3-tavola-mode)). TOML front matter stays opaque.
- **Base syntax tree.** micromark 4.0.3 and `micromark-extension-gfm` 3.0.0 parse the body. In-house code turns their events into mdast nodes with UTF-8 byte positions. It covers CommonMark, the four GFM extensions, footnotes and the five alerts ([format §2](../../docs/architecture/format.md#2-base-syntax)).
- **Guards.** The I/O ban lint rules for `packages/core/src/`, and the hermetic test setup that SL-01 deferred.
- **Proof.** Hand-written parser cases in `conformance/cases/`, and the Node adapter claims the `parser` class. A dev-only differential test compares the tree with `mdast-util-from-markdown` on the CommonMark examples.

Shared and unowned paths: `package.json`, the lockfile, `conformance/cases/`, `tools/conformance/src/node-adapter.ts`, `calm/tavola.arch.json` and layer 3 tests in `tools/factory/test/scenarios/`.

## 3. Non-goals

- No Tavola YAML parser and no front matter `fields`. The front matter node holds its raw `value`. SL-54 builds Tavola YAML, and SL-10 wires it into the front matter and the block bodies.
- No rich blocks, heading ids or slugs. SL-10 adds them, after O35 closes the slug rule.
- No HTML mapper of [format §8](../../docs/architecture/format.md#8-raw-html-and-comments) and no reserved containers. Raw HTML and comments stay `html` nodes. SL-55 adds them.
- No validator diagnostics past stage 1, such as `meta.field-required`. O36 changes only a validator warning, so it does not affect this slice.
- No asset section, signature check, browser bundle, size budget or npm publication.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| micromark points count UTF-16 code units, not bytes | Wrong positions for non-ASCII text | One offset map from code units to bytes. Cases with multibyte text and CRLF. |
| The in-house tree drifts from mdast | SL-10 and later slices build on a wrong tree | The differential test on every CommonMark example |
| Hand-written cases miss an edge | A gap that a test does not show | The differential test now, and the fuzz of SL-18 later |
| The first runtime dependencies | Supply-chain risk in `@tavola/core` | Exact pins of ENG-02. The plan checks the admission rules of [engineering §4](../../docs/architecture/engineering.md#4-dependencies). |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36). |

## 5. Approval

The project lead approved the brief as drafted on 27 December 2026. They chose two splits: SL-54 builds Tavola YAML in parallel, and SL-55 owns the HTML mapper and the containers. Next: `/speckit-specify`.
