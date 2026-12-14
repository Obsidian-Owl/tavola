# Citation object and re-anchor procedure

**Status:** current. **Purpose:** the citation object, its selector rules and the re-anchor procedure. **Owner:** [search and citations](../architecture/search-and-citations.md).

A Tavola citation is a W3C Web Annotation `SpecificResource` with one extra member, `tavola`. Generic W3C tools ignore that member. The keywords MUST, SHOULD and MAY are normative.

## Example

This citation points to a sentence in the `revenue` section of [the example file](../architecture/examples/quarterly-review.tavola.md). That section gives three search chunks: lines 37 to 43, the `revenue-by-region` chart, and the notes block after the chart. The quote is in the first one, so it is the target search chunk. Its index text follows the join rule of [search and citations §2.2](../architecture/search-and-citations.md#22-index-text), with no final LF:

```text
Revenue grew 12% in Q4
Q4 revenue was AUD 387.5 million, 12% above Q3.
Revenue rose in each quarter of 2026. The Q4 increase was the largest of the year, and APAC gave more than half of it.
```

```json
{
  "@context": "http://www.w3.org/ns/anno.jsonld",
  "type": "SpecificResource",
  "source": "https://docs.example.org/reports/quarterly-review.tavola.md",
  "selector": [
    {
      "type": "FragmentSelector",
      "conformsTo": "https://obsidian-owl.github.io/tavola/spec/1.0/fragment",
      "value": "revenue",
      "refinedBy": {
        "type": "TextQuoteSelector",
        "exact": "Revenue rose in each quarter of 2026.",
        "prefix": "UD 387.5 million, 12% above Q3.\n",
        "suffix": " The Q4 increase was the largest"
      }
    },
    {
      "type": "FragmentSelector",
      "conformsTo": "https://obsidian-owl.github.io/tavola/spec/1.0/fragment",
      "value": "revenue",
      "refinedBy": { "type": "TextPositionSelector", "start": 71, "end": 108 }
    }
  ],
  "tavola": {
    "link": "quarterly-review.tavola.md#revenue:~:text=Revenue%20rose%20in%20each%20quarter%20of%202026.",
    "id": "revenue",
    "slug": "revenue-grew-12-in-q4",
    "targetKind": "section",
    "targetHash": "sha256:7a35d913965e3af2",
    "documentUpdated": "2026-12-11"
  }
}
```

The `conformsTo` value is the draft address of the fragment grammar until the M0 exit sets the project domain ([published addresses](../architecture/implementation.md#44-published-addresses)).

## Members of the citation object

One anchor can have several search chunks, such as a long section, or a section with a rich block inside it. The target search chunk of a citation is the search chunk of its anchor that holds the quote.

| Member | Rule |
|---|---|
| `source` | The address of the cited file |
| `selector` | One or more `FragmentSelector` objects for one target. Each has a `refinedBy` quote selector or position selector. |
| `FragmentSelector.value` | The explicit id of the target. A target with no explicit id uses its heading slug. |
| `tavola.link` | One link in the [fragment grammar](fragment.md), with the target and a `text` directive |
| `tavola.id` | The explicit id of the target, if it has one |
| `tavola.slug` | The heading slug of a section target. A rich block target has no slug. |
| `tavola.targetKind` | The kind of the target search chunk, for example `section` or `chart` |
| `tavola.targetHash` | The hash of the target search chunk when the tool made the citation |
| `tavola.documentUpdated` | The `updated` front matter field, else the file time |
| `tavola.moduleDigest` | Only for an extension block target: `sha256:` and the 64 hex digits of the module that made the index text ([search and citations](../architecture/search-and-citations.md#23-index-text-of-an-extension-block)) |

A citation MUST carry both the id and the slug when both exist. A URL holds one fragment, so each link uses one of them. A link with a slug that matches no explicit id works on GitHub ([fragment grammar](fragment.md#fragment-resolution)). A link with an explicit id works in the viewer and in a pre-rendered page.

## Selector rules

| Rule | Detail |
|---|---|
| Quote space | The index text of the target search chunk ([search and citations](../architecture/search-and-citations.md#22-index-text)), in Unicode NFC, with each run of spaces and tabs collapsed to one space |
| Positions | Unicode code points from 0. `end` is exclusive, as the W3C data model defines. |
| `prefix` and `suffix` | Each up to the length in the "Quote prefix and suffix" row of [pins](../architecture/pins.md#10-resource-limits) |
| Context line | A citation MUST NOT quote the context line of a search chunk. |

## Re-anchor procedure

A tool that resolves a stored citation MUST follow this procedure and report one of five outcomes. "The target" is the set of search chunks of the stored anchor, in order. The hash test passes when one of them has the stored hash, and the stored position applies to that search chunk.

```mermaid
flowchart TD
  accTitle: Re-anchor procedure for a stored citation
  accDescr: A resolver looks for the target, then compares the target hash, the exact quote and a fuzzy match. It ends at one of five outcomes: exact, moved, changed, relocated or orphaned.
  S["Stored citation"] --> T{"Target id or slug found?"}
  T -->|"yes"| H{"Target hash equal?"}
  H -->|"yes"| X["exact: use the stored position"]
  H -->|"no"| Q{"Exact quote in the target?"}
  Q -->|"yes"| M["moved"]
  Q -->|"no"| F{"Fuzzy match in the target, at or over the pinned score?"}
  F -->|"yes"| C["changed"]
  F -->|"no"| D{"Exact quote, or long fuzzy quote, found in the whole document?"}
  T -->|"no"| D
  D -->|"yes"| R["relocated"]
  D -->|"no"| O["orphaned: show the stored quote"]
```

| Outcome | Meaning | Viewer action |
|---|---|---|
| `exact` | The target hash did not change. | Highlight the passage. |
| `moved` | The exact quote is in the target at a new position. `prefix` and `suffix` choose between two or more matches. | Highlight the passage. |
| `changed` | A fuzzy match (Bitap, as diff-match-patch uses) gives a similarity at or over the fuzzy match score in [pins](../architecture/pins.md#10-resource-limits). | Highlight it, and show the stored and the current text. |
| `relocated` | The quote is not in the target, or the target is gone, but the quote is elsewhere in the document. A fuzzy match here needs a quote at or over the fuzzy quote length in [pins](../architecture/pins.md#10-resource-limits). | Highlight it, and label the new section. |
| `orphaned` | No match | Open the document, and show the stored quote as "not in the current version". |
