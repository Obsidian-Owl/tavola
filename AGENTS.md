# Agent guide to this repository

> **Summary**
> - **What:** the design docs of Tavola, a safe document format based on Markdown, and the factory tools in `tools/`. No product code yet.
> - **Who:** AI agents and people who read, answer from or edit these docs.
> - **Decision:** start at [docs/README.md](docs/README.md). Current docs win. Never take a rule from `docs/archive/`.

**Status:** current. **Read next:** [documentation index](docs/README.md), [glossary](docs/glossary.md).

## How to read

- Open [docs/README.md](docs/README.md). Its topic table links the section that answers each common question.
- Stop at the first layer that answers. [STANDARD §1](docs/STANDARD.md#1-who-reads-these-docs-and-how) shows the layers L0 to L4.
- To outline a file, run `python3 -I tools/doccheck/outline.py FILE.md`. It lists each heading and its anchor, and skips fenced examples.
- The [glossary](docs/glossary.md) defines each term and each current id family.
- To find one record row, search for its id at the start of a row, such as `grep -n '^| C55 |' docs/architecture/conflict-log.md`.

## Rules for agents

- **Current docs win.** L1, L2 and `docs/spec/` are the design.
- **Never take a rule from `docs/archive/`.** It holds superseded text. L3 records, not `docs/spec/`, MAY link it as evidence for history. `.ignore` hides it from ripgrep. Use `rg --no-ignore PATTERN docs/archive` only to audit history.
- **One fact, one place.** Link to the home of a fact. Do not copy it. [STANDARD §4](docs/STANDARD.md#4-one-fact-one-place) lists the homes.
- **Names come from the lexicon.** Use the glossary term and the verbs of [names](docs/factory/names.md#3-the-verb-lexicon). Add a glossary row before a new word.
- **Ids are stable.** Never reuse or renumber a current id. The [archive index](docs/archive/README.md) lists retired id families.
- **Build through the factory.** Change code through the [factory flow](docs/factory/README.md#3-steps-and-gates).
- **Reviews have caps.** Run each review to the [review standard](docs/REVIEW-STANDARD.md#2-profiles). Never loop until a round finds zero findings.

## Before a commit

1. Follow [docs/STANDARD.md](docs/STANDARD.md): header block, sentences of 25 words or fewer, Australian English.
2. Run `tools/doccheck/run.sh` from the repository root.
3. Correct each link, header, budget and Mermaid problem.
