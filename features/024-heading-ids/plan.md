# Plan: heading ids and slugs

> **Summary**
> - **What:** a pass in `@tavola/core` that sets `id`, `slug` and `idSource` on each heading, after the rich block pass.
> - **Who:** the sessions that write the SL-59 tests and code, and the reviewers.
> - **Decision:** an in-house slug function keeps the word characters of UTS #18, as GitHub does. U72 records the O35 answer.

**Status:** current. **Read next:** [spec](spec.md#2-rules), [research](research.md#2-the-kept-characters), [tasks](tasks.md).

## 1. Approach

`parse` calls `buildHeadingIds` after `buildRichBlocks`, so rich block ids exist. The pass works on build nodes, so it can shrink a text node by code units before the byte map makes points.

| File | Part |
|---|---|
| `ids/build-heading-ids.ts` | The entry. One walk, with an explicit stack, collects the headings in document order, the explicit ids of rich blocks and containers, and the order of footnote labels. Then it reads each heading's explicit id, takes the winners (FR-006), and sets each slug and id (FR-007). |
| `ids/find-explicit-id.ts` | FR-001 to FR-003: the id comment or the legacy ending of one heading. It checks the id against `word`, the 64-character limit and the reserved words of grammar §5. Each regex reads a bounded slice of the source. |
| `ids/to-slug-text.ts` | Section 3 of the spec: the text that GitHub reads, from the heading's children |
| `parse/parse.ts` | Calls `buildHeadingIds` after `buildRichBlocks` |

`toSlug` gives FR-005 with one Unicode property regex. Review round 1 dropped `github-slugger`: it fails dependency admission, and GitHub keeps `Join_Control`, but `github-slugger` removes it. The suffix loop is in-house, because GitHub's loop knows no explicit ids. It keeps a count for each base slug, as `github-slugger` does, so the time stays linear.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: parse calls the new heading ids pass after the rich block pass. The pass finds explicit ids and builds the slug text and the slug. The layer 3 tests run the id cases through the Node adapter.
  P["parse/parse.ts"] --> R["blocks: buildRichBlocks"]
  P --> H["ids/build-heading-ids.ts"]
  H --> E["ids/find-explicit-id.ts"]
  H --> T["ids/to-slug-text.ts"]
  P --> L["Layer 3 tests and syn-id cases"]
```

| Item | Value |
|---|---|
| CALM change | None. Core already parses untrusted text, and the pass adds no dependency. |
| Decision records | U72: the O35 answer and the slug characters. O35 closes. |
| Impact | `packages/core/`, `conformance/cases/syn/`, `docs/architecture/examples/quarterly-review.tavola.md`, `tools/factory/test/scenarios/`, format §7, grammar §5, fragment rule 2 and its new heading slugs section, tree types §2, the glossary row "Slug", pins §6, U72, O35, the roadmap row of SL-59 and the size log |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-003 | 3 | `tools/factory/test/scenarios/heading-ids.test.ts`. It runs the `syn-id-*` cases through the Node adapter. It also loads the built core to check an absent comment and the time bound of S-003. |

About 8 cases hold the inputs and expected trees, with the slugs of the [probes](research.md#1-github-probes). The SL-55 case `syn-html-comment-001` changes: its heading id comment leaves the tree.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| The regex `NOT_SLUG_CHARACTER` | S-002 | `github-slugger`: it fails dependency admission (engineering §4 steps 3 and 4) and differs from GitHub for `Join_Control` |
| Folder `packages/core/src/ids/` and its three files | S-001 to S-003 | Files in `parse/` or `blocks/`: those folders belong to other passes |

## 5. Names

`@tavola/core` exports no new name.

| New name | Glossary term | Existing names searched |
|---|---|---|
| `buildHeadingIds` (internal) | Heading, id, with the `build*` verb | `build`: `buildRichBlocks`, `buildMappedHtml` |
| `findExplicitId` (internal) | Explicit id, with the `find*` verb | `find`: `findAlerts`, `findVersion` |
| `toSlug` (internal) | Slug, with the `to*` verb | `toSlugText` |
| `toSlugText` (internal) | Slug, with the `to*` verb | `toText` in `tree-node.ts`, which keeps image alt text |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No diagnostics, no resolver and no writer. |
| Anti-abstraction: the framework directly | Pass. One regex with Unicode properties, and no wrapper. |
| Appetite | About 200 code and config, within the 250 of the brief. Test data falls to about 600, because cases match a subset and old cases need no heading fields. |
