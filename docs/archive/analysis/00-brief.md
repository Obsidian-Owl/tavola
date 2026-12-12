# Architecture analysis brief

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).


This brief tells each architecture workstream what to read, what to decide, how to write and how to check the result. All six workstreams use the same brief, so that their outputs fit together.

## 1. Purpose

Turn the research results into a concrete architecture for Tavola v1. The architecture covers two things:

- The file format: syntax, rich blocks, metadata, packaging and version rules.
- The software around the format: the validator, the viewer, the exports, the search tools and the extension sandbox.

Each workstream analyses options and recommends one. A later integration step merges the six analyses into one architecture. An independent review then tests it.

## 2. Inputs

Read the inputs in this order:

1. The requirements: `/home/user/tavola/docs/requirements.md`.
2. The research report: `/home/user/tavola/reports/Tavola file format design research.md`. Read lines 1–64 (the summary), the sections for your area, and the section "Fifteen decisions define v1, and five experiments test the rest".
3. The research notes: `/home/user/tavola/research_notes/Tavola file format design research/`. Do not read a whole note. First list its headings with `grep -n '^## \|^### '`, then read only the sections for your area.

Cite your evidence in this form: "(Report: section name)" or "(Note 04 §5)".

## 3. Baseline: the fifteen decisions from the research

The research report proposes these v1 decisions. Treat them as the baseline. For each baseline decision in your scope, do one of these three things, with evidence:

- Confirm it.
- Refine it into an exact specification.
- Overturn it, and give the replacement.

Do not reopen a baseline decision outside your scope. Record a disagreement in your section "Interfaces and assumptions".

| Area | Baseline v1 decision | Owner |
|---|---|---|
| Base syntax | CommonMark 0.31.2 plus GFM, fixed by tests | WS1 |
| Rich blocks | Named fenced blocks with typed YAML or JSON bodies | WS1 (syntax), WS2 (vocabulary) |
| Later containers | One reserved `:::` grammar, unused in v1 | WS1 |
| Charts | A Tavola chart block, compiled to a locked Vega-Lite profile | WS2 |
| Data tables | A CSV block with a typed header from Frictionless | WS2 |
| Diagrams | Mermaid, pinned and in a sandbox, for flow, sequence and grouped architecture diagrams | WS2 (vocabulary), WS4 (sandbox) |
| Doc and deck | Slides from headings, and prose as speaker notes in the deck view | WS3 |
| Themes | Design tokens mapped to CSS and chart configuration. **Changed:** no limit to the 12 Office colour slots (see §3.1) | WS3 |
| Exports | Tagged PDF. **Changed:** HTML is not an export (see §3.2), and PowerPoint is removed (see §3.1) | WS3 |
| Display safety | Pages from a typed tree, with no live HTML, author CSS or scripts | WS4 |
| External data | Declared sources, consent for each block, and policy defaults | WS4 |
| Extensions | Wasm pure functions with zero imports that return inert scenes | WS4 (runtime), WS2 (contract) |
| Agent support | JSON Schemas, an Agent Skill, LSP and SARIF output, and content checks | WS5 |
| Retrieval and citations | Context lines from metadata, persistent ids and quote selectors | WS5 |
| Package and identity | One file plus hashed assets, `.tav.md`, `variant=tavola` and glTF-style versions | WS6 |

The report also answers the three open questions in the requirements:

- Signing: make signatures optional, separate from safety, and compatible with the C2PA 2.4 Annex A.9 text block. (WS4)
- Exports at launch: tagged PDF. HTML is not an export (see §3.2). PowerPoint is removed (see §3.1). (WS3)
- Search: ship a search profile, conformance tests and a thin reference indexer with an MCP server. (WS5)

### 3.1 User decision: PowerPoint must not shape the format

The user wants Tavola to make PowerPoint irrelevant. The format must not lose capabilities to fit PowerPoint's legacy model.

- Do not derive any format decision from PowerPoint or any other office suite: tokens, layouts, chart types, overflow limits or speaker notes.
- **Decision:** the user decided that PowerPoint is irrelevant. Remove PowerPoint export from v1 and from the requirements.
- The decision record is `07-powerpoint-export-review.md`.

### 3.2 User decision: browsers render Tavola directly

The key requirement: the format must render in browsers easily and securely. HTML is not an export.

- The browser renderer is the primary display surface and the first-class reference implementation. It makes the doc view and the deck view directly from the `.tav.md` file.
- "Easily" means a small, well-defined way to show a file in a page, such as an ES module or a web component, and a standalone viewer page that opens local files with no server and no network.
- **Open decision:** a converter (`.tav.md` to HTML ahead of time) versus native rendering in the browser (the browser receives the `.tav.md` file and renders it). Do not presume either one. WS8 analyses the options and recommends one.
- WS8 (`08-browser-rendering-architecture.md`, ID prefix BRW) gives the deep options analysis of browser rendering.
- Security in the browser is the centre of the security model: embedded in a third-party page, as a standalone viewer page, and as pre-rendered HTML.
- Native viewers are secondary.

## 4. Workstreams and ownership

Each workstream owns the decisions in its row. If you need a decision that another workstream owns, use the baseline as your assumption and say so.

| ID | Workstream | Owns these decisions |
|---|---|---|
| WS1 | Syntax and document model | The base syntax profile; the rich block fence grammar; block parameters; the id syntax for headings and blocks; the front matter syntax and field schema; raw HTML handling; the reserved container grammar; the typed document tree; the canonical writer style; the fence repair rules |
| WS2 | Components | The v1 chart, data table and diagram blocks: schemas, data model, interaction, accessible output and index text; the component catalogue and its versions; the extension contract (inputs and the inert scene output); the fallback placeholder content |
| WS3 | Views, theming and export | The doc and deck rules: slide breaks, slide content, speaker notes, view markers, layouts and overflow; the theme token format and its mappings; the HTML, PDF and PowerPoint export pipelines and their scope |
| WS4 | Security and trust | The threat model; the trust boundaries; the display pipeline rules; link and image rules; external data declarations and consent; the extension sandbox runtime and its limits; the Mermaid and Vega isolation; the signature block; hidden content and Unicode rules; prompt injection guidance; resource limits; the exact wording of the safety claim |
| WS5 | Agent authoring, validation and retrieval | The validator architecture; the diagnostic format; the rule catalogue; the fix model; the Agent Skill package; content checks; the search profile; the anchor and citation format; the reference indexer and MCP server |
| WS6 | Packaging, versioning, governance and implementation | The file layout for assets; the suffix and media type; the version declaration and compatibility rules; the fallback levels; extension names, pins and distribution; the conformance suite and conformance levels; governance and licences; the implementation strategy for TypeScript, Go and Python; the repository layout; the roadmap |

## 5. Criteria

Rate each option against these criteria:

| ID | Criterion | Question |
|---|---|---|
| C1 | Safety by construction | Can a file run code, leak data or deceive the reader? |
| C2 | Markdown compatibility | Does the file stay useful and readable in a plain Markdown tool? |
| C3 | Agent reliability | Can agents write it correctly, and read, quote and cite it precisely? |
| C4 | Author and reader experience | Is it easy to write, and clear to read and present? |
| C5 | Implementation cost | Can a small team build it in TypeScript, Go and Python, for browsers and native apps? |
| C6 | Durability | Is it hard to reverse? Does it suit open governance and a long life? |

## 6. Output template

Save your analysis to `/home/user/tavola/docs/architecture/analysis/0N-name.md`. Use the file name in your prompt. Use these sections:

1. **Title**: a statement of the main decision, for example "Use named fenced blocks with YAML bodies".
2. **Summary**: one table of all decisions, with the columns ID, Decision, Confidence (High, Medium or Low) and Reversibility (Easy or Hard). Keep it to one screen.
3. **Requirements covered**: a table that maps the requirement features, users and principles to your decision IDs.
4. **Architecture view**: at least one Mermaid diagram of your area, such as components, a flow, a sequence or states.
5. **Decisions**: one record for each decision, with:
   - an ID, such as `SYN-01`, and a title that states the decision;
   - the context, in five sentences or fewer;
   - two to four credible options, in a table rated against C1–C6 with ✅, ⚠️ or ❌ and a short reason;
   - the decision;
   - the consequences, positive and negative;
   - the confidence, the reversibility, and the evidence that would change the decision.
6. **Specification sketch**: exact syntax, schemas (JSON Schema or TypeScript types), interfaces (WIT or TypeScript) and examples. Make each example complete and valid.
7. **Interfaces and assumptions**: what you assume about decisions that other workstreams own.
8. **v1 and later**: what is in v1, and what comes later.
9. **Risks and validation experiments**: for each experiment, give the method, the success criterion and the effort.
10. **Open questions**: only the questions that you cannot settle.

Use these ID prefixes: WS1 `SYN`, WS2 `CMP`, WS3 `VIE`, WS4 `SEC`, WS5 `AGT`, WS6 `PKG`.

Write 3,500 to 6,000 words, not counting code and examples.

## 7. Style

The user requires text that is visual, specific and clear, in ASD-STE100 Simplified Technical English.

**Visual**

- Use Mermaid diagrams where they explain more than prose. Keep each diagram to about 15 nodes or fewer.
- Put a label in double quotes if it contains spaces, parentheses, slashes or punctuation, for example `A["Vega-Lite (JSON)"]`. Do not use HTML in labels.
- Use tables for options, criteria, fields and rules.
- Prefer tables, vertical lists and short examples to long paragraphs.

**Specific**

- Give exact names, versions, numbers, limits and syntax.
- Do not write vague claims such as "many tools" or "a significant risk". Name the tools and the risk.

**Clear (ASD-STE100)**

- Write descriptive sentences of 25 words or fewer. Write instructions and recommendations of 20 words or fewer, in the imperative.
- Write one topic in each paragraph, and six sentences or fewer in each paragraph.
- Use the active voice and simple tenses: present, past, and future with "will".
- Do not use -ing verb forms, except in technical names such as "constrained decoding".
- Use one word for one meaning, and the same term for the same thing in all places. Define each technical name when you first use it.
- Do not use noun clusters of more than three words. Keep the articles "the" and "a".
- Use vertical lists for conditions, sequences and options.
- Do not use idioms, metaphors or vague words.
- Use Australian English spelling.
- Use RFC 2119 keywords (MUST, SHOULD, MAY) in capitals only in normative specification text.

**Examples that contain fences**

An example of a Tavola file often contains a fenced block. Put such an example in an outer fence that is longer than every inner fence. For example, use four backticks outside and three backticks inside. Otherwise the example will break the Markdown of your analysis.

## 8. Checks before you finish

Run both checks on your file and fix the problems:

```sh
node /tmp/claude-0/s/101418833155/scratchpad/mermaid-check/validate.js <your-file>
python3 -I /tmp/claude-0/s/101418833155/scratchpad/ste-check/ste_check.py <your-file>
```

- The Mermaid check must report "0 failed".
- Fix each sentence of more than 25 words and each paragraph of more than six sentences.
- Review each -ing form and each passive sentence. Keep a form only if it is part of a technical name.

## 9. Economy

The account has a usage limit, and the limit already stopped the research twice. Work economically:

- Do not repeat the research. Use the report and the notes as evidence.
- Use 10 web lookups or fewer. Use them only for facts that a decision depends on and that the research does not settle, or for your assigned desk checks.
- Run small local experiments when they settle a question cheaply. For example, install commonmark.js or markdown-it with npm and test a syntax. Put experiment files in `/tmp/claude-0/s/101418833155/scratchpad/wsN/`.
- Write your analysis file early, then improve it. Then a stop at the usage limit will not lose your work.

## 10. Return message

When you finish, return 200 words or fewer:

- the main decisions;
- each change to the baseline;
- each issue for another workstream.

Do not paste your analysis into the return message.
