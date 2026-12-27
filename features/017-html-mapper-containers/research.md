# Research: HTML mapper and reserved containers

> **Summary**
> - **What:** the design choices of the SL-55 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** a micromark document construct with a nesting cap, a sticky close check, and one mapper pass over the tree.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Container parser | In-house micromark construct | The project lead chose it on 27 December 2026 (U54). It matches grammar §6 exactly and adds no dependency. | `micromark-extension-directive` 4.0.0: its label and attribute grammar is wider, and it adds `parse-entities` |
| Construct kind | A `document` construct, like a block quote | A spike on 27 December 2026 timed both kinds with micromark 4.0.3 on Node 26. A flow construct, as in the directive extension, parses each level again: 800 nested containers took 1.2 s, and 400 took 0.25 s. A document construct took 11 ms for 100. | A flow construct with `chunkDocument`: superlinear in the nesting depth |
| Nesting cap | At most 33 open containers. A deeper opener stays text, and the nesting fallback turns the 33rd container into source text. | With no cap, each line checks each open container. 100,000 nested openers in 500 KB took 1.8 s with the cap. | No cap: quadratic. A cap of 32: the fallback would not see a container past the limit, so no `limit.exceeded`. |
| Close check | A sticky regular expression on the body text, before any micromark attempt | One attempt for each open container on each line doubled the time of nested input. With the check, 250,000 lines at depth 32 took 4.0 s, against 1.9 s for the same size of plain lines. | An attempt on each line that starts with `:` or a space |
| Close order | The continuation sets `_closeFlow` on a closing line | micromark then closes the flow and each deeper container before the fence. Without it, a list in the container ended after the closing fence. | Close on the next line only: wrong positions |
| Time bound of S-007 | Each hostile body takes less than 3 times a control body of the same size, plus 500 ms | micromark itself takes 1.9 s for 500 KB of plain lines, and 3.9 s for 120,000 list items. The 2 s limit of pins §10 is a second check at the caller (O46), not a parser bound. | An absolute bound: it fails on micromark's own cost |
| Pair depth | A pair past the inline nesting limit stays as its two `html` tags, with one `limit.exceeded` | The nesting fallback runs before the mapper, so a fold could pass the limit. 10,000 nested `<sub>` pairs overflowed the stack. | Run the mapper before the cut: the cut would need the mapped node types |
| GFM cost | Out of scope, in O46 | A spike on 27 December 2026 with `micromark-extension-gfm` 3.0.0 on Node 26 timed paragraph lines of `x :::a`. 20,000 lines took 0.4 s, and 40,000 took 10 s. The cost comes from the GFM extension, not from the container construct. | A fix in this slice: it would change the GFM extension, which SL-09 owns |
| Comment value | The text between `<!--` and `-->` | `safety.hidden-comment` counts the comment text, and SL-10 reads the id from it. The writer adds the delimiters back. | The whole source, as in mdast `html`: each reader strips the delimiters again |
| Pair scope | Tags pair only as siblings | A pair across two parents, such as emphasis, cannot become one node without moving text | Pair across parents: the tree would change the emphasis |
| Overlap | A closing tag that meets another open tag first leaves every tag from the first open one as `html` | The [`syntax.raw-html` rule](../../docs/spec/rules.md#syntax-rules) counts overlapping pairs as raw HTML | Close the nearest: `<sub><sup></sub></sup>` would give half a pair |
| Differential test | Leave out each CommonMark example whose reference holds a mapped `html` node: 179, 308, 309, 625 and 626 | Those trees differ from mdast by design. The S-001 to S-004 cases prove them. | A test-only option on `parse`: a public option for a test |
