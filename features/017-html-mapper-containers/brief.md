# Brief: HTML mapper and reserved containers

> **Summary**
> - **What:** the Tavola tree keeps every raw HTML run and comment as an `html` node, and it has no reserved containers.
> - **Who:** each session that builds SL-21 or SL-27 on the tree, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 650 lines of code and config, and an in-house micromark construct for reserved containers.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [format §8](../../docs/architecture/format.md#8-raw-html-and-comments), [format §9](../../docs/architecture/format.md#9-reserved-containers).

## 1. Problem

SL-09 leaves raw HTML and HTML comments as `html` nodes. So `<br>`, `<sub>`, `<sup>` and `<kbd>` show as text, and a comment shows as text, not as a closed marker. The parser reads `:::name` lines as paragraph text, so no `container` node exists. SL-21 and SL-27 both need these nodes ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-55 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): seven scenarios. No new dependency, so the CALM model does not change. The plan records owner decision U54. |
| Appetite | 650 changed lines of code and config: the mapper about 250, the container construct about 300, and the tree builder about 100 |
| Forecast | 650 code and config, 230 tests, 1,100 test data and 600 review fixes: 2,580 in total. The closest slice is SL-54 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.35 of code. The test data is about 16 parser cases at the 70 lines of each SL-09 case. |
| Risk class | high: `packages/core/src/` |

The slice has three parts:

- **HTML mapper.** A pass over the tree after the builder. `<br>`, `<br/>` and `<br />` become `break` nodes. A lowercase `<sub>`, `<sup>` or `<kbd>` pair with no attributes becomes a `subscript`, `superscript` or `keyboard` node. Each pair opens and closes in one paragraph, heading or table cell, and pairs do not overlap. Each HTML comment becomes a `comment` node. Every other run stays an `html` node, shown as literal text.
- **Reserved containers.** A micromark document construct, like a block quote, for the exact grammar of [tavola-grammar §6](../../docs/spec/tavola-grammar.md#6-reserved-containers). The builder makes a `container` node with its `name`, `label`, `id` and `attributes`. A line that does not match the grammar stays text, and so do the leaf form `::name` and the inline form `:name`. A container counts as one level of the block nesting limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits).
- **Proof.** Parser cases in `conformance/cases/syn/` for format §8 and §9 that pass on Node. The SL-09 differential test leaves out each CommonMark example whose reference holds a mapped `html` node ([research §1](research.md#1-decisions)).

Shared paths: `packages/core/src/parse/build-tree.ts`, `parse.ts`, `conformance/cases/` and the roadmap row of SL-55.

## 3. Non-goals

- No diagnostics. `syntax.raw-html`, `syntax.container-reserved` and `safety.hidden-comment` belong to the validator of SL-27.
- No heading id comment. Every comment becomes a `comment` node, and SL-10 turns a heading id comment into `Heading.id`.
- No asset section. SL-09 already splits it from the body, and SL-11 reads it.
- No viewer output: the "Hidden comment" marker and the label paragraph are SL-21's.
- No GFM tag filter, no HTML sanitiser and no other mapped tag.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Hostile input, such as deep containers or long tag runs, takes superlinear time | A parse that hangs a caller | Containers count in the block nesting limit. Pair matching runs in one pass with a stack. A case for each, with a time bound. O46 stays the home of micromark's own slow cases. |
| A tag pair spans two blocks, or two pairs overlap | A wrong node, or text lost | Unmatched or overlapping tags stay `html` nodes. Cases for each. |
| The container construct accepts a line that the grammar rejects | A tree that other parsers do not give | Cases for each grammar rule, and for near misses that stay text |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 27 December 2026. They chose the in-house micromark construct for reserved containers. Next: `/speckit-specify`.
