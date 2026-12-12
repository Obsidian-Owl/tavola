# Documentation standard

> **Summary**
> - **What:** the rules for every document in this repository.
> - **Who:** people and AI agents who write, review or read the docs.
> - **Check:** `tools/doccheck` runs the measurable rules. Reviewers check the rest.

**Status:** current. **Sources:** ISO 24495-1:2023 plain language principles, as the factory proposal applies them (branch `claude/sharp-tesla-ntrcaj`, `docs/factory/proposal.md` §5), and ASD-STE100 Simplified Technical English. **Read next:** [documentation index](README.md), [glossary](glossary.md).

## 1. Who reads these docs, and how

Two readers use the docs: people and AI agents. Both want the answer with the least reading.

```mermaid
flowchart LR
  L0["L0: AGENTS.md, README.md, docs/README.md<br/>map, under 500 words"] --> L1["L1: docs/architecture/README.md<br/>overview, under 2,500 words"]
  L1 --> L2["L2: docs/architecture/TOPIC.md<br/>one topic, under 3,500 words"]
  L2 --> L3["L3: records and docs/spec/<br/>one row or file for each id"]
  L3 --> L4["L4: docs/archive/<br/>evidence only"]
```

- Each layer tells the reader what is in the next layer, and where.
- A reader stops at the first layer that answers the question.
- The archive (L4) is evidence. It is not the current design. Current text wins over archive text.

## 2. The four plain language principles

| Principle | Rule | Check |
| --- | --- | --- |
| Relevant | State the reader and the purpose at the top. | Header block (§3) |
| Findable | Put the summary first. Use headings that name the topic. Use tables, not long lists. | `doccheck` header and budget checks |
| Understandable | Use short sentences, the active voice and common words. Define each term once, in the glossary. | `doccheck` STE check, reviewer |
| Usable | End with what the reader must do or read next. | Reviewer |

## 3. Header block

Start each document with this block, under the title:

```markdown
> **Summary**
> - **What:** one line.
> - **Who:** the reader.
> - **Decision / result:** the main point, in one or two lines.

**Status:** current | superseded by [link] | archive. **Read next:** [link], [link].
```

## 4. One fact, one place

- Each fact has one home. Other documents link to that home. They do not copy the fact.
- Decision ids (`SYN-01`, `BRW-01`), conflict ids (`C01`), experiment ids (`EXP-01`) and review ids (`REV-01`) are stable. Do not reuse or renumber them.
- Version pins, budgets and limits live in one table, [pins](architecture/pins.md). Other text links to that table.
- Terms live in one [glossary](glossary.md). Use each term with one meaning only.
- When a decision changes, update its home and mark the old text **[Void]** or **[Changed]** with a link.

## 5. Writing rules (ASD-STE100)

- Write descriptive sentences of 25 words or fewer.
- Write instructions of 20 words or fewer, in the imperative.
- Write one topic in each paragraph, with six sentences or fewer.
- Use the active voice and simple tenses.
- Do not use -ing verb forms, except in technical names.
- Do not use noun clusters of more than three words.
- Do not use idioms, metaphors or vague words such as "many" or "significant".
- Use Australian English spelling.
- Use RFC 2119 keywords (MUST, SHOULD, MAY) in capitals only in normative text.

Readability scores are advisory. The test is whether a reader can find and use the answer.

## 6. Visual and specific

- Use a Mermaid diagram where it explains more than prose. Keep a diagram to about 15 nodes.
- Put a label in double quotes if it contains spaces or punctuation.
- Use tables for options, criteria, fields, rules and pins.
- Give exact names, versions, numbers and limits.
- Put an example that contains a fence inside a longer outer fence.

## 7. Budgets

| Layer | Example | Word budget |
| --- | --- | --- |
| L0 | `AGENTS.md`, `README.md`, `docs/README.md` | 500. The root `README.md`: 150. |
| L1 | `docs/architecture/README.md` | 2,500 |
| L2 | `docs/architecture/<topic>.md`, `pins.md`, `roadmap.md`, `docs/glossary.md`, `docs/STANDARD.md` | 3,500 |
| L3 records | `decision-register.md`, `conflict-log.md`, `experiments.md`, `open-items.md`, `traceability.md` | No limit. Use one table row or one short section for each record. |
| L3 reference | `docs/spec/`: grammars, schemas, registries | No limit. One owner topic file links each spec file. |
| L4 | `docs/archive/`: `analysis/`, `research/`, `review.md` | No limit. Do not edit, except the header block and a moved record. |

## 8. Checks

Run all checks from the repository root:

```sh
tools/doccheck/run.sh
```

- The Mermaid check must report 0 failures.
- The link check must report 0 broken links or anchors.
- The header and budget checks must pass for layers L0 to L2.
- The id check must find each cited decision, open item, conflict and experiment id in its record.
- The rule check must find each rule id in `docs/spec/rules.md`, with the same severity.
- Review each STE warning. Fix it, or keep it only for a technical name or a verbatim quotation.
