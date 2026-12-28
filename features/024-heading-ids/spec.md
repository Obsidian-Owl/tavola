# Spec: heading ids and slugs

> **Summary**
> - **What:** `parse` gives each heading its `id`, `slug` and `idSource`, and the id comment leaves the tree.
> - **Who:** the sessions that build SL-21, SL-27 and SL-39 on the tree, and the project lead, who reviews this spec.
> - **Decision:** the slug reads the heading text as GitHub does, and explicit ids keep the suffix step ([U72](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [format §7](../../docs/architecture/format.md#7-ids), [research](research.md#1-github-probes).

## 1. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. Each runs parser cases from `conformance/cases/syn/syn-id-*` through the Node adapter. The expected slugs are the GitHub ids that the [probes](research.md#1-github-probes) read on 28 December 2026.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | ATX headings that end with an id comment, with and without a space, and with closing `#` marks. A legacy ` {#id}` ending. Comments that are not ids: in a setext heading, not last, with an invalid id and in a paragraph. | `parse` reads each file | Each id heading has `idSource` `explicit` or `legacy` and its `id`. Its id comment, or its ` {#id}` text, leaves the tree. Each other comment stays a `comment` node. | 3, from the plan |
| S-002 | Headings with each inline type: emphasis, code, links, images, raw HTML, `<script>`, `<sub>`, a break, entities, escapes, a footnote reference, Unicode letters, numbers, marks and emoji | `parse` reads each file | Each `slug` equals the GitHub id of the same heading | 3, from the plan |
| S-003 | Headings with equal text, a heading `Dup-1` after two `Dup`, explicit ids on headings, rich blocks and containers that equal a slug, and a duplicate explicit id. Also 5,000 headings with equal text. | `parse` reads each file | Slugs take the `-N` suffixes of FR-006. The first duplicate keeps its id. The other gets its slug as `id`, with `idSource` `slug`. The large file parses within the 2 s of [pins §9](../../docs/architecture/pins.md#9-time-budgets). | 3, from the plan |

## 2. Rules

| Id | Rule |
|---|---|
| FR-001 | An ATX heading whose last child is a `comment` matching `heading-id` of [grammar §5](../../docs/spec/tavola-grammar.md#5-ids) MUST take that id, with `idSource` `explicit`. The comment MUST leave the tree. |
| FR-002 | An ATX heading whose last text ends with `legacy-id` MUST take that id, with `idSource` `legacy`. That ending MUST leave the text, and the text position MUST shrink to match. |
| FR-003 | A setext heading MUST NOT take an explicit id. Any comment that FR-001 does not take MUST stay a `comment` node. |
| FR-004 | The slug text MUST be the heading text as GitHub reads it (section 3). It keeps the whitespace before an id comment. |
| FR-005 | The slug MUST be the slug text, lowercased, with each character outside the `github-slugger` 2.0.0 set removed and each space changed to `-`. |
| FR-006 | Explicit ids MUST come first, in document order, and the first duplicate wins. Then each slug in document order that equals an explicit id of another node, or an earlier slug, MUST take the next free `-N` suffix. |
| FR-007 | `id` MUST be the explicit id when the heading holds one that won, else the slug, with `idSource` `slug`. |
| FR-008 | The pass MUST find headings in every container and run in time linear in the file size. It applies in Tavola mode and plain mode. |

## 3. Slug text

The probes show the text that GitHub reads. Each node adds its text, in order:

| Node | Text |
|---|---|
| `text`, `inlineCode` | Its value, with entities and escapes decoded |
| `emphasis`, `strong`, `delete`, `link`, `linkReference`, `subscript`, `superscript`, `keyboard` | The text of its children |
| `image`, `imageReference`, `break`, `comment` | Nothing |
| Inline `html` | Nothing, unless it is a tag whose name, in any case, is one of the nine of the GFM tag filter. Then its value. |
| `footnoteReference` | Its number on GitHub: the order of the first reference to its label |

## 4. Non-goals

- No `id.*` diagnostics and no fragment resolver: SL-27 and SL-21 own them.
- No writer: SL-12 writes the id comment by the rule of U72.
- No ids for paragraphs or rich blocks. SL-10 already sets `RichBlock.id`.

## 5. Edge cases

- Two comments end a heading: only the last can be the id. The other stays a comment.
- An id comment with an invalid id, such as `<!-- id: Yes -->`, stays a comment. SL-27 reports `id.invalid` from it.
- A heading with no slug text, such as `#`, has the slug `""`. GitHub gives it no anchor, so it takes no suffix and adds no count.
- A legacy ending with no space before it, such as `## A{#a}`, stays text.
- The legacy ending reads the source. A character reference or an escape in it, such as `&#32;{#a}`, leaves it as text. The text position ends where the source ending starts.

## 6. Open questions

None. The project lead answered O35 on 28 December 2026, and U72 records it.
