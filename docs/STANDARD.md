# Documentation standard

> **Summary**
> - **What:** the rules for every doc in this repository.
> - **Who:** people and AI agents who write, review or read the docs.
> - **Decision:** write every doc to these rules. `tools/doccheck` checks the measurable rules. Reviewers check the rest.

**Status:** current. **Based on:** ISO 24495-1:2023 (plain language) and ASD-STE100 (Simplified Technical English). **Read next:** [documentation index](README.md), [glossary](glossary.md).

## 1. Who reads these docs, and how

People and AI agents read the docs. Both want the answer from the fewest words. The docs have five documentation layers. A reader reads them in this order.

| Layer | Files | What the layer holds |
| --- | --- | --- |
| L0 | `AGENTS.md`, `README.md`, `docs/README.md` | The map: the route from each common question to its section |
| L1 | `docs/architecture/README.md` | The overview of the design |
| L2 | `docs/architecture/TOPIC.md`, `docs/glossary.md`, `docs/architecture/pins.md`, `docs/REVIEW-STANDARD.md`, this file | One topic or one lookup table |
| L3 | The records in `docs/architecture/`, and `docs/spec/` | One table row or one file for each id |
| L4 | `docs/archive/` | Evidence only |

- Three more kinds of file are outside the layers. `docs/requirements.md` is the project owner's input. `docs/architecture/examples/` holds example files. [`docs/user/`](user/README.md) holds the generated user docs (U75). The generated pages copy facts, so they are never a home, but they use the L3 header and checks.
- [Section 7](#7-budgets) gives the word budget of each layer.
- Each layer tells the reader what is in the next layer, and where.
- A reader stops at the first layer that answers the question.
- The archive (L4) is evidence. It is not the current design. Current text wins over archive text.

## 2. The four plain language principles

| Principle | Rule | Check |
| --- | --- | --- |
| Relevant | State the reader and the purpose at the top. | Header block (§3) |
| Findable | Put the summary first. Use headings that name the topic. Use tables, not long lists. | `doccheck` header and budget checks |
| Understandable | Use short sentences, the active voice and common words. Define each term once, in the glossary, or in pins for a tool. | `doccheck` STE check, reviewer |
| Usable | End with what the reader must do or read next. | Reviewer |

## 3. Header block

Start each doc with the header of its layer, under the title.

| Layer | Header |
| --- | --- |
| L0 | Summary box and Status line |
| L1, L2 | Summary box, then one line with Status and Read next |
| L3 records, `docs/spec/` files and `docs/user/` pages | One line: `**Status:** current. **Purpose:** …. **Owner:** …` |
| L4 | Status line that starts with "archive" |

The L1 and L2 header looks like this:

```markdown
> **Summary**
> - **What:** one line.
> - **Who:** the reader.
> - **Decision:** the main point, in one or two lines.

**Status:** current | superseded by [link]. **Read next:** [link], [link].
```

A `docs/user/` page adds the command that generates it to its Status. An L0 file uses the same Summary box and a Status line. It MAY add Read next. An L1 or L2 Status line MAY add a label, such as **Based on:**.

The header check needs the three labels **What:**, **Who:** and **Decision:** in each Summary box. The Decision line has 200 characters or fewer after the **Decision:** label. Link text counts. Link targets and backticks do not count. The header check measures the length.

In the L3 header, **Owner:** names the role or the topic file that maintains the file. Everywhere else, "owner" alone means the project owner ([glossary §3](glossary.md#3-words-with-one-meaning)).

## 4. One fact, one place

- Each fact has one home. Other docs link to that home. They do not copy the fact.

| Fact | Home |
| --- | --- |
| Version pins, tools, product budgets, limits and diagnostic thresholds. [Section 7](#7-budgets) holds the word budgets of the docs. | [Pins](architecture/pins.md#1-what-this-file-holds). Each tool and library has one row there, with its name, version and purpose. That row defines it. |
| Terms, acronyms and technical concepts | [Glossary](glossary.md#1-how-to-use-this-glossary). Each acronym and technical concept in L1 and L2 has a row. Tools are not in the glossary. |
| Rule ids, their triggers and severities | [Rule registry](spec/rules.md) |
| Decisions and their titles | [Decision register](architecture/decision-register.md) |
| Conflicts between earlier decisions, and their resolutions | [Conflict log](architecture/conflict-log.md) |
| Experiments and the milestone of each one | [Experiments](architecture/experiments.md#1-product-experiments) |
| Measured results and parser case targets | [Goal results](architecture/goal-results.md#1-results) |
| Open questions | [Open items](architecture/open-items.md) |
| Rules for names in code, files, format keys and commits | [Names](factory/names.md#2-the-lexicon) |
| Exit criteria and platform gates | [Roadmap §2](architecture/roadmap.md#2-exit-criteria-and-platform-gates) |

- Use each term with one meaning only.
- Decision ids (`SYN-01`, `BRW-01`), conflict ids (`C01`), experiment ids (`EXP-01`) and review ids (REV-nn, which only records cite) are stable. Do not reuse or renumber them.
- L1 files, L2 files and `docs/spec/` files do not link `docs/archive/` and do not cite REV ids. L3 records MAY cite REV ids and link the archive as history. Never take a rule from the archive.
- The decision register and the conflict log MAY quote the value that a decision chose. The pins table holds the current value, and it wins.
- Link to the section that answers, with its heading anchor, not only to the file. A link to pins always has a section anchor.
- When a decision changes, update its home and mark the old text **[Void]** or **[Changed]** with a link.

## 5. Rules for sentences (ASD-STE100)

- Write descriptive sentences of 25 words or fewer.
- Write instructions of 20 words or fewer, in the imperative.
- Write one topic in each paragraph, with six sentences or fewer.
- A table cell in an L3 record MAY hold several sentences. Each sentence has 25 words or fewer.
- Use the active voice and simple tenses.
- Do not use -ing verb forms, except in technical names.
- Do not use noun clusters of more than three words.
- Do not use idioms, metaphors or vague words such as "many" or "significant".
- Spell words in Australian English.
- Use BCP 14 keywords (RFC 2119: MUST, SHOULD, MAY) in capitals only in normative text.

Readability scores are advisory. The test is whether a reader can find and use the answer.

## 6. Visual and specific

- Use a Mermaid diagram where it explains more than prose. Keep a diagram to 15 nodes or fewer.
- Give each Mermaid diagram an `accTitle` and an `accDescr` line, as the [Mermaid subset](spec/mermaid-subset.md) requires.
- Put a label in double quotes if it contains spaces or punctuation.
- Use tables for options, criteria, fields, rules and pins.
- Give exact names, versions, numbers and limits.
- Put an example that contains a fence inside a longer outer fence.

## 7. Budgets

| Layer | Example | Word budget |
| --- | --- | --- |
| L0 | `AGENTS.md`, `README.md`, `docs/README.md` | `AGENTS.md`: 500. The root `README.md`: 150. The L0 index `docs/README.md`: 1,500, and 10,000 characters or fewer, link targets included, because it routes each common question to its section. |
| L1 | `docs/architecture/README.md` | 2,500 |
| L2 | `docs/architecture/<topic>.md`, `docs/STANDARD.md`, `docs/REVIEW-STANDARD.md` | 3,500 |
| L2 lookup | `docs/glossary.md`, `docs/architecture/pins.md` and `docs/architecture/delivery-roadmap.md`: one table row for each term, value or slice, read one row at a time | Pins: 5,500 (U23). The glossary: 6,700 (U20, U53, U75), because each L1 and L2 concept needs a row, and agents look up one row, not the whole file. The delivery roadmap: 5,500 (U64, U82), because each slice adds a row. |
| Input | `docs/requirements.md`: the project owner's requirements, with the L2 header | 3,500 |
| Example | `docs/architecture/examples/`: Tavola files that pass the conformance suite | No limit. No header block. |
| L3 records | `decision-register.md`, `conflict-log.md`, `experiments.md`, `open-items.md`, `traceability.md` | No limit. Use one table row or one short section for each record. |
| L3 reference | `docs/spec/`: grammars, schemas, registries | No limit. The topic file that owns a spec file links it. |
| L4 | `docs/archive/`: `analysis/`, `research/`, `review.md` | No limit. Do not edit, except the header block and a moved record. |

A word is a string of characters with a letter or a digit. Table pipes, list marks and fence lines do not count.

## 8. Checks

Run all checks from the repository root:

```sh
tools/doccheck/run.sh
```

| Check | Must report |
| --- | --- |
| Mermaid | 0 failures. Each diagram outside the archive has `accTitle` and `accDescr`. |
| Links | 0 broken links or anchors. 0 links to `docs/archive/` from L1, L2 or `docs/spec/`. The anchor advice lists each link with no section anchor: to pins, or from an L1 or L2 file to another L1 or L2 file. |
| Header | A pass for each layer, as §3 says, and 200 characters or fewer in each Decision line |
| Budget | A pass for layers L0 to L2, and for the character budget of the L0 index |
| Ids | Each cited decision, open item, conflict and experiment id is in its record. Each experiment milestone in the roadmap matches the experiments file. Each id in the Changes column of the conflict log cites that conflict record, in its register row or its conflict row. |
| Decision titles | Each topic Decisions table uses the title of the decision register or the conflict log |
| Rules | Each rule id is in `docs/spec/rules.md`, with the same severity |
| STE | Advisory, for L0 to L3. It reads prose, headings, table cells and Mermaid labels. The -ing count skips the technical names that `ste_check.py` lists. Review each warning. Correct it, or keep it only for a technical name or a verbatim quotation. |

## 9. Read next

- [Documentation index](README.md): the route to each topic file.
- [Glossary](glossary.md): the terms to use.
- [Pins](architecture/pins.md#7-tools): the tools that these checks name.
- [Review standard](REVIEW-STANDARD.md#9-rounds-and-exit): how a review of these docs, or of code, runs and ends.
