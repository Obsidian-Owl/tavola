# Plan: doc view in the standalone viewer

> **Summary**
> - **What:** a typed DOM builder and one style sheet in `@tavola/view`, a parse Worker, and an esbuild script that writes `tavola-viewer.html` with its CSP hashes.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** the page script holds the view; the Worker holds `@tavola/core` as a string. The page never runs the parser.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md), [browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode).

## 1. Approach

`packages/view/src/doc/` holds the doc view. `render-document.ts` exports `renderDocument(element, result)`. It builds a header, the contents list and the body, and returns nothing. Block nodes, inline nodes, tables, links and images each have one small module. Each builder takes a node and gives a DOM node. No builder reads an attribute value from file text, other than through FR-002, FR-003, FR-007 and FR-008.

`packages/view/src/viewer/` holds the standalone viewer. `viewer.ts` runs in the page. It reads a picked or dropped `File` as bytes and posts them to the parse Worker. It starts a timer for the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). At the deadline, it ends the Worker and shows the FR-010 message. The next file gets a new Worker. `parse-worker.ts` calls `parse` of `@tavola/core` and posts back the result, with copies of the asset bytes.

`packages/view/scripts/build-viewer.ts` runs esbuild twice. First it bundles `parse-worker.ts` to a string. Then it bundles `viewer.ts` with that string as a constant. It writes `dist/tavola-viewer.html` with one inline `<style>` and one inline `<script type="module">`. It writes the CSP of FR-009 with the SHA-256 of each. It reads the gzip size of each part and fails over the [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets) budget (FR-012).

The viewer makes the Worker URL with `URL.createObjectURL`. Trusted Types makes `new Worker` a sink, so the policy `tavola-frame` gains `createScriptURL`. It accepts only the `blob:` URL that the viewer made for its own Worker bundle.

| Tree node | Element |
|---|---|
| `heading` | `h1` to `h6`, with `id` |
| `paragraph`, `blockquote`, `thematicBreak`, `break` | `p`, `blockquote`, `hr`, `br` |
| `list`, `listItem` | `ol` with `start`, or `ul`; `li`. A task item has a disabled checkbox. |
| `code`, `inlineCode` | `pre` with `code`, and `code`. The language shows as a label. |
| `table`, `tableRow`, `tableCell` | A focusable scroll container with a label, then `table`, `thead`, `tbody`, `tr`, `th` with a sort button, and `td`. Alignment is a class. |
| `emphasis`, `strong`, `delete`, `subscript`, `superscript`, `keyboard` | `em`, `strong`, `del`, `sub`, `sup`, `kbd` |
| `link`, `linkReference` | FR-007. A reference uses its `definition`. |
| `image`, `imageReference` | FR-008 |
| `footnoteReference`, `footnoteDefinition` | `sup` with a link; an ordered list in a `section` at the end, each with a back link |
| `alert` | `aside` with a label, such as "Warning", and a class for its kind |
| `container` | `div` with its children |
| `richBlock` | `figure` with the title, a note that a later slice draws it, and a closed `details` "Show source" |
| `html`, `comment` | `code` with the text; a closed `details` "Hidden comment" |
| `frontmatter`, `definition` | Nothing in the body. FR-002 uses the front matter. |

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: The reader opens tavola-viewer.html, which holds the view node. The view posts file bytes to a parse Worker that holds the core, under the new viewer time limit control.
  R["Reader"] -->|"picks or drops a file"| V["view: viewer page, typed DOM"]
  V -->|"bytes, with a time limit"| W["parse Worker"]
  W -->|"parse"| K["core"]
```

| Item | Value |
|---|---|
| CALM change | The `view` node gains the decisions SEC-17 and U76, and the control `viewer-time-limit` under SEC-17, with pins §10 as its home. New relationships `view-uses-assets` (magic bytes) and `view-uses-schemas` (tree types). |
| Decision records | U76: every viewer parse runs in a Worker with the parse time limit, and the viewer CSP answers O40 for the standalone viewer. Embedded host pages move to SL-26. |
| Docs | U76 states the viewer rule; browser and pins are at their word budgets. Pins §10: the parse time row names U76. Open items: O40 records the viewer answer and moves to SL-26; O46 records it and drops SL-21. O43 notes the viewer build rule and moves to SL-26. O59 records that the viewer refuses AVIF images. O62 records the viewer table column cap. Roadmap: SL-21, and rows SL-72 and SL-73. |
| Impact | `packages/view/` (high risk), `conformance/browser/`, `playwright.config.ts`, `mise.toml`, `knip.json`, `calm/`, the `hasMagicBytes` export of `packages/assets/src/index.ts`, and three `tsconfig.json` files |

## 3. Test strategy

Each browser test opens `packages/view/dist/tavola-viewer.html` from a `file:` URL, then sets a file on the picker input. Fixtures sit in `packages/view/test/browser/fixtures/`. S-012 uses the Chrome DevTools Protocol for the CPU throttle. S-012 measures each first screen time in the page, from the change event of the file picker to the first paint after the doc view joins the page. Each open uses a new browser context, and the median of three opens counts. The test tool sends the file over that protocol, so a clock outside the page would count that transfer.

| Scenario | Layer | Test file |
|---|---|---|
| S-001, S-002 | 5 | `packages/view/test/browser/viewer-open.spec.ts` |
| S-003, S-004, S-007 | 5 | `packages/view/test/browser/doc-layout.spec.ts` |
| S-005, S-006, S-008 | 5 | `packages/view/test/browser/doc-nodes.spec.ts` |
| S-009, S-010 | 5 | `packages/view/test/browser/viewer-safety.spec.ts` |
| S-011 | 5 | `conformance/browser/image-leak.spec.ts` |
| S-012 | 5 | `packages/view/test/browser/viewer-speed.spec.ts` |

Layer 1 unit tests in `packages/view/test/unit/` cover the link kinds, the sort order and the magic bytes check.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| A parse Worker for every file | S-010, U76 | A main-thread parse cannot stop at a deadline, and O46 inputs of 32 KB take 20 s. |
| The Worker as a bundled string | S-009, FR-009 | A Worker file breaks the one-file viewer. |
| `createScriptURL` in `tavola-frame` | S-009 | A second policy name would widen the CSP `trusted-types` list. |
| A build script with CSP hashes and budgets | S-009, S-012 | A hand-written CSP breaks at each code change. |
| A Playwright project for `packages/view/test/browser` | S-001 to S-012 | The `chromium` project tests core only. |
| A `view-speed` Playwright project, run alone after the others | S-012, R1-SEC-02 | Timing tests that share the CPU with other tests fail at random. |
| `timeFirstScreen` and `median` in `test/browser/support/first-screen.ts` | S-012, issue 65 | One timed open failed at random on CI. Each of the three timed opens needs a new browser context, and a helper keeps the test body short. |

No new dependency. esbuild is already a root dev dependency.

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `renderDocument` | Doc view | `render` in the [renderer interface](../../docs/spec/renderer-api.md#1-module-interface), kept for SL-26 |
| `tavola-viewer.html` | Standalone viewer | none |
| `viewer-time-limit` | Safety ceiling | `serve-time-limit` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No theme loader, no `render` options, no embedded entry point. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. DOM calls and esbuild, with no UI framework. |
| Appetite: forecast of code and config | About 1,250 of 1,250 at plan time. The verify step counted 1,781: the style sheet took 679, not 250. Simplest cut: move the print and dark rules, about 250 lines, to a later slice. Tests about 610, test data about 400, review fixes about 680. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
