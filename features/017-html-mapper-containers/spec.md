# Spec: HTML mapper and reserved containers

> **Summary**
> - **What:** `parse` maps four raw HTML tags and each HTML comment to Tavola tree nodes, and it reads reserved containers.
> - **Who:** each session that builds SL-10, SL-21 or SL-27 on the tree, and the project lead, who reviews this spec.
> - **Decision:** only exact lowercase tags with no attributes map, and only in pairs that do not overlap. Containers follow the [grammar](../../docs/spec/tavola-grammar.md#6-reserved-containers) exactly. Every other run stays an `html` node.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A later slice reads mapped HTML and containers
  accDescr: A session calls parse on a file with tags, comments and reserved containers. It gets break, subscript, superscript, keyboard, comment and container nodes, and every other HTML run as an html node. The harness then runs the parser cases, and each passes.
  title A later slice reads mapped HTML and containers
  section Build
    Call parse on a file with tags and comments: 4: Agent
    Walk break, subscript and comment nodes: 5: Agent
    Walk container nodes and their children: 5: Agent
  section Proof
    Run the parser cases through the Node adapter: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. Each test runs parser cases from `conformance/cases/syn/` through the Node adapter. A "case" is a conformance case of [conformance §2](../../docs/spec/conformance.md#2-conformance-case).

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Paragraphs, headings and table cells with `<br>`, `<br/>`, `<br />`, `<BR>` and `<br class="x">` | `parse` reads each file | The three exact forms give `break` nodes. The other two stay `html` nodes. | 3, from the plan |
| S-002 | Paragraphs, headings and table cells with `<sub>`, `<sup>` and `<kbd>` pairs, nested pairs and pairs inside emphasis | `parse` reads each file | Each pair gives a `subscript`, `superscript` or `keyboard` node. Its children are the nodes between the two tags. | 3, from the plan |
| S-003 | Tags in capitals, tags with attributes, a tag with no pair, a pair across two blocks or two parents, and overlapping pairs | `parse` reads each file | Each such tag stays an `html` node. No text is lost or moved. | 3, from the plan |
| S-004 | Inline comments, a comment block, a block with a comment and other text, a processing instruction, a declaration, CDATA and a `<script>` line | `parse` reads each file | Each whole comment gives a `comment` node with the text between `<!--` and `-->`. Each other run stays an `html` node. | 3, from the plan |
| S-005 | Reserved containers with a name, a label and attributes, inside the root, a list item and a block quote | `parse` reads each file | Each gives a `container` node with its `name`, `label`, `id` and `attributes`. Its children are the blocks between its fence lines. | 3, from the plan |
| S-006 | Nested containers, an unclosed container, near-miss fence lines, leaf and inline forms, and `:::` in a code block | `parse` reads each file | Nesting and closing follow FR-009. Each line that does not match the grammar stays text, and so do `::name` and `:name`. | 3, from the plan |
| S-007 | Bodies up to the body byte limit, made of nested containers, open containers, a fence line of spaces with no closing brace, unpaired tags, tag pairs or nested tag pairs | `parse` reads each file | Containers and pairs past the nesting limits give the fallback of FR-011. Each body parses in less than 3 times a control body of the same size, plus 500 ms. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `parse` MUST map the body tree after it builds it, in Tavola mode and in plain mode. It MUST still never throw, and it MUST add no diagnostic other than `limit.exceeded`. |
| FR-002 | An inline `html` node whose value is exactly `<br>`, `<br/>` or `<br />` MUST become a `break` node. |
| FR-003 | The opening tags are exactly `<sub>`, `<sup>` and `<kbd>`, and the closing tags `</sub>`, `</sup>` and `</kbd>`. Two tags MUST pair only as inline `html` nodes with the same parent, in one paragraph, heading or table cell. |
| FR-004 | A closing tag pairs with the innermost open tag of its name. The pair becomes a `subscript`, `superscript` or `keyboard` node, whose children are the nodes between the tags. |
| FR-005 | A closing tag with no open tag of its name MUST stay an `html` node. When an open tag of another name is inside the innermost one of its name, the pairs overlap. Each open tag from the innermost one of its name on, and the closing tag, MUST stay `html` nodes. |
| FR-006 | An `html` node whose value is one whole HTML comment MUST become a `comment` node. Its `value` is the text between `<!--` and `-->`, as written. This holds for inline comments and for comment blocks. Spaces and tabs after the `-->` of a comment block still leave one whole comment. A comment whose text holds `--!>` MUST stay an `html` node. |
| FR-007 | Every other `html` node MUST stay an `html` node with its value unchanged. That covers HTML blocks, other tags, processing instructions, declarations and CDATA. |
| FR-008 | A reserved container opens on a line that matches `container-open` and closes on a line that matches `container-close` ([grammar §6](../../docs/spec/tavola-grammar.md#6-reserved-containers)). A line that does not match MUST parse as it would without containers. |
| FR-009 | The content between the fence lines MUST parse as blocks, as in a block quote. The first line that matches `container-close`, with at least as many colons as the opener, closes it. An unclosed container ends where its parent ends. |
| FR-010 | `name` is the name word. `label` is the label text with each `\` escape replaced by its character. `id` is the last `#id`. `attributes` holds each `name=value`, with quotes and `\"` escapes removed. The last value of a name wins, and `.class` adds nothing. |
| FR-011 | Each container is one level of the block nesting limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits), and each pair one level of the inline nesting limit. Container content past the limit MUST take the fallback of SL-09 FR-010: one paragraph with one `text` node. A pair past the limit MUST stay as its two `html` tags. Each limit gives one `limit.exceeded`. |
| FR-012 | Each new node MUST have a position in UTF-8 bytes. A pair node runs from its opening tag to its closing tag. A container runs from its opening line to its closing line, or to the end of its last child. |
| FR-013 | The time to map and to read containers MUST grow linearly with the body size. Each body of S-007 MUST parse in less than 3 times a control body of the same size, plus 500 ms ([research §1](research.md#1-decisions)). The parse time limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits) stays a second check at the caller (O46). |

## 4. Non-goals

- No diagnostics: `syntax.raw-html`, `syntax.container-reserved` and `safety.hidden-comment` belong to SL-27.
- No heading id comment. Until SL-10 sets `Heading.id`, a heading id comment is a `comment` node too (U54).
- No asset section: SL-09 splits it and SL-11 reads it. No viewer output: SL-21 shows the marker and the label.
- No GFM tag filter, no HTML sanitiser and no other mapped tag.

## 5. Edge cases

- `<br>` alone on a line is an HTML block, so it stays an `html` node. `<sub>` alone on a line is an HTML block too.
- `<sub >` and `</sub >` are valid HTML, but not exact, so they stay `html` nodes.
- `*a<sub>b*</sub>` opens in emphasis and closes outside it. The tags have two parents, so both stay `html` nodes.
- `<!-- a --> b` as a block holds a comment and other text, so it stays one `html` node. `<!-->` and `<!--->` give empty comments.
- `<!-- a --!> b -->` is one comment in CommonMark, but a browser ends it at `--!>` and shows ` b -->`. It stays an `html` node, so both show the same text.
- A `:::` line inside a `:::` container closes the outer container. A nested container needs an outer fence with more colons, such as `::::`.
- `:::note Title`, `:::Note` and `::: note extra` do not match the grammar, so they stay paragraph text.
- A container opener can interrupt a paragraph, like a code fence.
- A closing line inside a code block of the container still closes the container, and the code block ends there too.
- An attribute named `constructor` is an ordinary key of `attributes`. A key such as `__proto__` does not match the grammar.

## 6. Open questions

None. The project lead chose the in-house construct for containers on 27 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the container construct and the test strategy.
- [Tree types](../../docs/spec/tree-types.md): the nodes of the tree.
