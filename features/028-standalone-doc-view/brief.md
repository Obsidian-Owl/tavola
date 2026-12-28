# Brief: doc view in the standalone viewer

> **Summary**
> - **What:** no code turns a Tavola tree into a page, so nobody can open a Tavola file and read it as a finished document.
> - **Who:** readers who get a `.tavola.md` file, the sessions that build SL-22 to SL-26, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,250 lines of code and config. The link status line and the hidden content markers move to two new slices, SL-72 and SL-73.

**Status:** approved by the project lead on 28 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [views and deck §8](../../docs/architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view), [browser §4.5](../../docs/architecture/browser.md#45-standalone-mode), [open items O40 and O46](../../docs/architecture/open-items.md).

## 1. Problem

`@tavola/core` parses a file into a Tavola tree, but `@tavola/view` holds only the frames of SL-16. No `tavola-viewer.html` exists, so a reader has no way to see a file as a page. Tavola competes with agent-written HTML on how a document looks ([U68](../../docs/architecture/decision-register.md#owner-decisions-u)). So the first view must look finished, not like a test page. A hostile file can also hold micromark for 20 s or more (O46).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-21 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about ten scenarios. The CALM model gains the viewer parse time limit as a control on `view`. The plan records owner decision U76. |
| Appetite | 1,250 changed lines of code and config: the doc view about 600, the style sheet about 250, the viewer build and Worker parse about 250, and images, links and config about 150 |
| Forecast | 1,250 code and config, 610 tests, 400 test data and 680 review fixes: 2,940 in total. The closest slice is SL-16 ([size log](../../docs/architecture/size-log.md#1-rows)), the other `packages/view/` slice, with tests at 0.49 of code. |
| Risk class | high: `packages/view/`, `mise.toml`, `.github/` and `calm/` |

The slice has three parts:

- **Doc view.** A typed DOM builder turns each tree node into elements with `createElement` and `textContent` only. One versioned style sheet holds the default design tokens as CSS custom properties, in light and dark. The page meets each doc view rule of views and deck §8: column, three widths, contents list, wide content, table scroll, print. A rich block shows its title and a closed "Show source" disclosure until SL-23 and SL-24 draw it.
- **Standalone viewer.** A build writes `tavola-viewer.html` with every chunk inline and the `<meta>` CSP of browser §5.1, with script hashes and Trusted Types. A reader opens a file with the file picker or by drag and drop. Each parse runs in a `blob:` Worker that ends at the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). The verify report gives the EXP-07 measures.
- **Images and links.** An image shows only after the checks of [security §4](../../docs/architecture/security.md#4-images), from a `blob:` URL of checked raster bytes. SVG bytes never get a URL. The leak harness of SL-16 gains LC17 and LC18. A link of a kind that [security §3](../../docs/architecture/security.md#3-links) does not allow shows as text. A web or mail link opens only on a click, with `noopener` and `noreferrer`.

## 3. Non-goals

- No theme files, theme names or contrast gate: SL-22 owns them. This slice ships one built-in default look.
- No chart, dataset or Mermaid drawing, and no full placeholder: SL-23, SL-24 and SL-25 own them.
- No embedded mode, `<tavola-view>` element, restricted mode, Firefox or WebKit: SL-26 owns them.
- No layout blocks, deck view or pre-render: SL-63, SL-33 and SL-36 own them.
- No link status line, UTS #39 check or ask on click. They move to SL-72, which needs SL-21.
- No hidden content markers, "Show hidden content" switch or "Document info". They move to SL-73, which needs SL-21.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A hostile file holds the parse | The tab hangs | Every parse in a Worker, ended at the time limit, with a message. A scenario opens an O46 input. |
| A host page with no Trusted Types meets an HTML sink that lint cannot name (O40) | File text runs as script | The viewer CSP requires Trusted Types and has no `'unsafe-inline'`. The plan proposes how O40 closes. |
| `view.js` passes its 120 KiB budget; core is about 72 KiB gzip today | The release breaks a budget | A budget check reads the esbuild metafile in each pull request |
| No reference phone exists yet (O20) | EXP-07 cannot give a final pass | The report measures in Chromium with a 4 times CPU throttle, provisional until O20 closes |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, with the SL-72 and SL-73 split, on 28 December 2026. They chose a Worker for every parse (O46) and the viewer CSP answer to O40. Both go in U76. Next: `/speckit-specify`.
