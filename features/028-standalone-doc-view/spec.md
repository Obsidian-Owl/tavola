# Spec: doc view in the standalone viewer

> **Summary**
> - **What:** `@tavola/view` turns a Tavola tree into the doc view, and a build writes `tavola-viewer.html`, which opens a local file with no network.
> - **Who:** readers who get a `.tavola.md` file, the sessions that build SL-22 to SL-26, SL-72 and SL-73, and the project lead, who reviews this spec.
> - **Decision:** each parse runs in a `blob:` Worker with the parse time limit (U76). The viewer CSP requires Trusted Types, so O40 closes for the standalone viewer.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [views and deck §8](../../docs/architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view), [browser §4.5](../../docs/architecture/browser.md#45-standalone-mode).

## 1. Journey

```mermaid
journey
  accTitle: A reader opens a Tavola file in the standalone viewer
  accDescr: A reader opens the viewer file, picks or drops a Tavola file, and reads it as a page at any width, follows the contents list, sorts a table and prints it. A slow file gives a message, and the viewer stays usable.
  title A reader opens a Tavola file in the standalone viewer
  section Open
    Open tavola-viewer.html: 5: Reader
    Pick or drop a file: 5: Reader
  section Read
    Read the page at any width: 5: Reader
    Follow the contents list: 5: Reader
    Sort a table and print: 4: Reader
  section Safety
    Open a slow or hostile file and get a message: 3: Reader
```

## 2. Scenarios

Each scenario has a layer 5 test in Chromium. The tests open the built `tavola-viewer.html` from a `file:` URL.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The viewer and the [quarterly review example](../../docs/architecture/examples/quarterly-review.tavola.md) | The reader picks the file | The page shows the H1, the description under it, each section and the contents list. The page makes no request and logs no error. | 5 |
| S-002 | The viewer with one file open | The reader drops a second file on the page | The second file replaces the first, and the page title is its `title` | 5 |
| S-003 | A file with a wide table | The page is 390, 900 and 1,440 px wide, in light and dark | The base size, the measure from `layout.doc-measure`, the contents place and the wide content width follow FR-005. The wide table scrolls in a container that takes focus. | 5 |
| S-004 | A file with headings at levels 1 to 5 | The reader scrolls to a section, and then picks a contents entry | The contents list holds levels 1 to 3 only. It marks the current section with `aria-current`. A pick moves to the heading by its id. | 5 |
| S-005 | A file with each node type of the [tree types](../../docs/spec/tree-types.md#2-types) | The viewer shows it | Each node gives the element of FR-004. File text that looks like HTML, such as `<img onerror>`, shows as text, and no element comes from it. | 5 |
| S-006 | A table with numbers and words | The reader activates a header button twice | The rows sort up, then down, with numbers in numeric order. `aria-sort` names the order. | 5 |
| S-007 | A file open in the viewer | The page uses print media | The page uses the light colours of the theme and has no contents panel or controls. Each web link prints its address after it. | 5 |
| S-008 | A file with each link kind of [security §3](../../docs/architecture/security.md#3-links) | The viewer shows it, and the reader clicks a web link | Each kind follows FR-007. The new tab has no `opener`, and no load, hover or focus navigates. | 5 |
| S-009 | The built viewer | A test reads its CSP and runs an HTML sink in the page | The `<meta>` CSP equals FR-009, with hashes that match the inline script and style. The sink throws a Trusted Types error. | 5 |
| S-010 | The viewer | The reader opens 16,000 `*` pairs, then a good file | The slow file gives the message of FR-010 within 3 s, and page timers never stop for more than 200 ms. The good file then shows. | 5 |
| S-011 | Files with a PNG asset, an SVG asset and SVG bytes declared as PNG, in the leak harness of SL-16 | The viewer shows each file, and the reader opens the PNG on its own | Only the PNG shows, from a `blob:` URL. No `blob:` or `data:` URL holds the SVG bytes. The net log holds no canary name (LC17, LC18). | 5 |
| S-012 | A long report of about 200 KiB, and a text-only file | The viewer opens each, with a 4 times CPU throttle at 390 px | The first screen of the long report shows within 2 s. Each time runs in the page, from the pick to the first frame, and the median of three cold opens counts. The text-only file starts no frame and one Worker. Each chunk is within its budget of FR-012. | 5 |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `@tavola/view` MUST export `renderDocument(element, result)`. It builds the doc view from a `ParseResult` with `createElement`, `createElementNS` and `textContent` only. It sets no `style` attribute. |
| FR-002 | The view MUST show the front matter `description` under the H1, as [format §6](../../docs/architecture/format.md#6-front-matter) rule 6 gives. It sets the `lang` of the view from `lang`. |
| FR-003 | Each heading MUST carry its `id` from the tree. The standalone viewer uses author ids ([browser §4](../../docs/architecture/browser.md#4-browser-modes-and-restricted-mode)). |
| FR-004 | Each mdast and Tavola node MUST map to the elements that the [plan](plan.md#1-approach) table gives. `html` shows as literal text. `comment` shows as a closed "Hidden comment" disclosure. A `container` with no layout code shows its children. A `richBlock` shows its title and a closed "Show source" disclosure with its body. |
| FR-005 | The doc view MUST follow each doc view rule of [views and deck §8](../../docs/architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view), with the sizes of [pins §15](../../docs/architecture/pins.md#15-view-and-theme-sizes). One versioned style sheet sets the default design tokens as CSS custom properties, in light and dark. |
| FR-006 | A table header MUST hold a sort button. The sort is stable and puts numbers in numeric order. |
| FR-007 | A link MUST follow its kind in security §3. A web or mail link opens in a new tab with `noopener` and `noreferrer`. An in-document link keeps its `#` target. A library link and a target of no allowed kind show as text. |
| FR-008 | An image MUST show only for an asset with status `ok`, a raster media type of [security §4](../../docs/architecture/security.md#4-images) and magic bytes that match it. Its `src` is a `blob:` URL of those bytes. Any other image shows its alt text. |
| FR-009 | `tavola-viewer.html` MUST hold every chunk inline and make no request. Its `<meta>` CSP is the standalone column of [browser §5.1](../../docs/architecture/browser.md#51-directives-for-each-browser-mode). |
| FR-010 | The viewer MUST parse each file in a `blob:` Worker. At the parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits), it ends the Worker and shows "This file took too long to read, so the viewer stopped." (U76). |
| FR-011 | The viewer MUST open a file from the file picker or by drag and drop. A file with no `.tavola.md` suffix shows as plain Markdown. |
| FR-012 | The viewer build MUST fail when the viewer script passes the `view.js` budget, or the viewer file passes its budget, in [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets). |

## 4. Non-goals

- No theme file, chart, diagram, full placeholder, layout block, deck view or pre-render. The brief names their slices.
- No link status line or confirmation: SL-72. No hidden content marker, switch or "Document info": SL-73.
- No embedded mode, `<tavola-view>` element, Firefox or WebKit: SL-26.

## 5. Edge cases

- A file over a resource limit shows what `parse` gives, with its `limit.exceeded` diagnostic in the viewer status message.
- A file that is not UTF-8 shows U+FFFD, as `parse` gives (U50).
- An image with an asset path that the file does not hold shows its alt text.
- A heading with an empty `id` gets no contents entry.
- A drop of two files opens the first only.

## 6. Open questions

None. The project lead approved the brief and chose the O40 and O46 answers on 28 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the build and the test strategy.
- [Security §3 and §4](../../docs/architecture/security.md#3-links): the link and image rules.
