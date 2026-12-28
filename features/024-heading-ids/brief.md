# Brief: heading ids and slugs

> **Summary**
> - **What:** no heading in the Tavola tree has an id or a slug, so no link, citation or viewer can point at a section.
> - **Who:** each session that builds SL-21, SL-27 or SL-39 on the tree, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 250 lines of code and config. O35 closes first, on its own card.

**Status:** approved by the project lead on 28 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [format §7](../../docs/architecture/format.md#7-ids), [fragment resolution](../../docs/spec/fragment.md#fragment-resolution).

## 1. Problem

SL-55 keeps the heading id comment as a `comment` node, the last child of its heading ([U54](../../docs/architecture/decision-register.md#owner-decisions-u)). Nothing sets `Heading.id`, `slug` or `idSource`, although the [tree types](../../docs/spec/tree-types.md#2-types) require them. EXP-02 found that the slug rule of format §7 disagrees with GitHub and GitLab for 10 of 10 test headings ([EXP-02 report §4](../011-plain-tools-yaml/report.md#4-slugs-s-003)). O35 holds that choice, so the slice waits on it.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-59 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): three scenarios and no change to the CALM model. The plan records owner decision U72 with the O35 answer. |
| Appetite | 250 changed lines of code and config: the id pass about 80, the slug function about 50, the namespace and suffix pass about 80 and the wiring about 40 |
| Forecast | 250 code and config, 125 tests, 950 test data and 400 review fixes: 1,725 in total. The closest slice is SL-10 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.5 of code. The test data is about 10 new parser cases at 70 lines, plus 3 lines for each heading in about 40 cases. |
| Risk class | high: `packages/core/src/` and `docs/spec/` |

The slice has three scenarios:

- **Explicit ids.** A pass after the mapper reads the id comment, the last child of an ATX heading, into `Heading.id`, with `idSource` `explicit`. The comment then leaves the tree. A legacy ` {#id}` ending gives `idSource` `legacy`, and leaves the heading text.
- **Slugs.** An in-house function applies the GitHub algorithm to the heading text, as the O35 answer reads it. `github-slugger` 2.0.0 stays a reference only ([pins §6](../../docs/architecture/pins.md#6-libraries)). A dev-only differential test compares the two.
- **Namespace.** Explicit ids of headings, rich blocks and containers share one namespace, and the first duplicate wins. Slugs take their `-N` suffix by the O35 answer. A heading with no explicit id gets its slug as `id`.

Shared paths: `packages/core/src/parse/parse.ts`, `conformance/cases/syn/`, format §7, fragment rule 2, the glossary row "Slug" and the roadmap row of SL-59. SL-66 adds cases in the same folder. This slice writes the `syn-id-*` cases. The second of the two to merge adds the heading fields to the other's cases.

## 3. Non-goals

- No `id.*` diagnostics, such as `id.duplicate`, `id.invalid` or `id.heading-legacy`. They are Structure rules of the validator of SL-27.
- No writer. The canonical writer of SL-12 writes the id comment by the O35 answer.
- No fragment resolver and no `ref.anchor-unknown`. SL-21 and SL-27 use the ids that this slice sets.
- No paragraph ids, as format §7 says for v1.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The in-house slug differs from `github-slugger` for rare Unicode | A link that works on GitHub fails in a viewer | The differential test runs every heading of the CommonMark examples and a Unicode sample |
| GitHub's heading text differs from the tree text, for example with raw HTML or images | The slugs differ for those headings | The spec names the text that the slug reads. A case covers each inline type. |
| Every heading case changes | A conflict with SL-66 | The rule above on the second to merge |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Next step

The project lead answers O35, then approves the lane and the appetite. Then run `/speckit-specify`.
