# Research: core parse

> **Summary**
> - **What:** the design choices of SL-09, the dependency admission check and the facts from a micromark spike.
> - **Who:** the implementer, and the reviewer of the plan.
> - **Decision:** an in-house builder folds micromark events into mdast nodes, and one byte map gives every position.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Decision | Reason | Options not chosen |
|---|---|---|
| Fold micromark events into mdast nodes in house | ENG-02 limits `@tavola/core` to micromark with GFM | `mdast-util-from-markdown` and `mdast-util-gfm` at run time: about 20 more packages, and an owner change to ENG-02 |
| Hold the builder to `mdast-util-from-markdown` in a differential test | One check on all 652 CommonMark examples. The same tool is the reference of the mdast types. | Hand cases only; commonmark.js, which gives no mdast. Engineering §5.1 layer 2 still compares micromark with commonmark.js, in a later slice. |
| One byte map from UTF-16 code units to UTF-8 offsets | micromark points count code units of the decoded string (spike, §3). One table serves every node. | Encode the text before each point again: a cost for each node |
| Parse the body alone, from its start offset | The front matter must never become a thematic break or a heading. The asset section stays out of the body limit. | Parse the whole file and drop nodes: positions and limits go wrong |
| Interim O33 answer: U+FFFD for each bad sequence, the full tree on the original bytes | The WHATWG decoder of browsers does the same. No content goes missing. The project lead chooses on a card. | An empty tree; wait for O33 |
| Alerts at the root only, in any case, with content | GitHub shows an alert only at the top level and with content | Alerts at any depth: a GitHub file would then look different in Tavola |
| Leave out the text transform of `mdast-util-gfm-autolink-literal` | micromark already finds GFM literals. The transform only adds a literal that an escape splits. That changes one CommonMark example, 606, which the test leaves out. | Port the transform: about 150 more lines for one edge |
| Leave micromark's own superlinear cases to a time limit in each caller (O46) | The list pass is linear after the depth cut. micromark 4.0.3 alone takes 13 s on 8,000 nested list levels. The project lead chose an open item over input caps on 27 December 2026. | Cap container prefixes and delimiter runs before micromark: about 200 more lines, and some trees change |
| Bundle the browser test with the default export conditions | The `browser` export of `decode-named-character-reference` decodes through `innerHTML`. Trusted Types blocks it, so O43 asks which build rule SL-21 uses. | The browser conditions: an HTML sink in the core bundle |
| Type-only import of `@tavola/schemas` | The tree types have one home, and `@tavola/schemas` adds no runtime dependency ([engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools)) | Copy the types into `@tavola/core` |

## 2. Dependency admission

Checked 27 December 2026 against [engineering §4](../../docs/architecture/engineering.md#4-dependencies).

| Step | micromark 4.0.3 | `micromark-extension-gfm` 3.0.0 |
|---|---|---|
| Licence | MIT | MIT |
| Need | Implements CommonMark | Implements the GFM extensions |
| Release or frozen specification | Released 26 September 2026 | Released June 2023. It implements the frozen GFM specification. |
| Maintainers | The `micromark` organisation on GitHub; one npm publisher | The same |
| Install script | None | None |
| Packages added to `@tavola/core` | 35 in total for both: 31 by the same organisation, plus `debug`, `ms` and two `@types` packages | The first column counts both |

The builder also imports four helpers of the same organisation: `decode-named-character-reference` 1.3.0, `micromark-util-decode-string` 2.0.1, `micromark-util-decode-numeric-character-reference` 2.0.2 and `micromark-util-normalize-identifier` 2.0.1. micromark already depends on each one, so the tree gains no package. pnpm lets code import only listed packages, so `@tavola/core` lists them. The project lead allowed them on a card on 27 December 2026, with an update to engineering §3.

Step 6 says that a dependency adds no package to `@tavola/core`. ENG-02 names micromark, so the project accepted its packages. Only the `development` export of micromark loads `debug`. The plan records this reading in U50. An admission issue and a `docs/dependencies.md` row are steps 1 and 7. The release slice SL-19 owns them, because no package publishes before it.

## 3. Spike facts

A spike on 27 December 2026 ran micromark 4.0.3 with `gfm()` on `# Héllo\r\n\n> [!NOTE]\n> x[^1]\n\n[^1]: y\n`.

- `preprocess`, `parse` and `postprocess` from `micromark` give the event list. Each event is `enter` or `exit` with a token.
- Token points count UTF-16 code units: the heading ends at offset 7, but the UTF-8 bytes end at 8.
- `\r\n` is one `lineEnding` token of two code units.
- `[!NOTE]` is plain `data` in a `paragraph` inside `blockQuote`. Alerts need a pass after the tree.
- Footnote calls and definitions give `gfmFootnoteCall` and `gfmFootnoteDefinition` tokens.
- Without comments, `mdast-util-from-markdown` holds about 780 lines and its GFM parts about 700. The tree builder needs only the `fromMarkdown` half of each.
