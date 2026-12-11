# Check every file with one validator core, and cite every search result by anchor and quote

Workstream WS5 (agent authoring, validation and retrieval) · Architecture analysis · 11 December 2026

This analysis specifies the Tavola validator, its diagnostics, rules and fixes, the Agent Skill, the search profile, the anchor and citation format, and the reference indexer with its MCP (Model Context Protocol) server. It confirms and refines the two baseline decisions that WS5 owns, and it answers open question 3 of the requirements. Local tests in `/tmp/claude-0/s/101418833155/scratchpad/ws5/` support the main specifications.

## 2. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| AGT-01 | One validator core runs eight ordered stages. The CLI, the LSP server, CI, the MCP tool and the viewer call the same core and rule registry. | High | Easy |
| AGT-02 | One diagnostic object holds UTF-8 byte offsets, line and column, block id and JSON Pointer. Adapters map it to LSP 3.17 and SARIF 2.1.0. | High | Hard |
| AGT-03 | Rule ids are readable `category.name` strings that never change meaning. An error means "the file does not conform". | High | Hard |
| AGT-04 | Fixes have three rustc-style applicability levels. `--fix` applies only meaning-preserving fixes, in up to 10 passes. | High | Easy |
| AGT-05 | Every message follows one template. Agents get a short format with at most 20 diagnostics for each file. | Medium | Easy |
| AGT-06 | A six-step deterministic procedure repairs agent fence errors before any model round. | Medium | Easy |
| AGT-07 | v1 content checks are deterministic: references, types, CSV shape and constraints. Prose-number checks wait for a precision test. | High | Easy |
| AGT-08 | An Agent Skill has a core of 4,500 tokens or fewer, with schemas, examples and the validator. The repair loop stops after three model rounds, then degrades and reports. | Medium | Easy |
| AGT-09 | The search profile splits chunks at headings and around rich blocks, adds a context line from metadata, and gives each chunk one anchor. | Medium | Easy |
| AGT-10 | `#id` addresses sections, blocks and paragraphs. The WICG text directive `:~:text=` addresses quotes. | Medium | Hard |
| AGT-11 | Citations are W3C Web Annotation selectors with a target hash. A re-anchor procedure gives one of five outcomes. | Medium | Hard |
| AGT-12 | Each rich block needs an id when it is written. Section and paragraph ids persist when a tool first links to them. No tool regenerates an id. | Medium | Hard |
| AGT-13 | Tavola ships a thin TypeScript reference indexer on SQLite FTS5 and sqlite-vec, with an MCP server that returns anchors and quotes. | High | Easy |

## 3. Requirements covered

| Requirement item | Kind | Decisions |
|---|---|---|
| Check before sharing: plain-language feedback on anything that will not display | Feature | AGT-01 to AGT-07 |
| Predictable for agents: a small vocabulary with examples for prompts and skills | Feature | AGT-02, AGT-05, AGT-08 |
| Searchable by meaning: point a search tool at a folder | Feature | AGT-09, AGT-13 |
| Precise citations: link to and quote every section and block | Feature | AGT-10, AGT-11, AGT-12 |
| Self-describing: topic, readers and date for filters and rank order | Feature | AGT-09 |
| Safe to open from anyone | Feature | AGT-03 (safety rules), AGT-13 (untrusted results) |
| Graceful fallback | Feature | AGT-08 (degrade step) |
| Authors | User | AGT-01 (editor), AGT-04, AGT-05 |
| Writing agents | User | AGT-04, AGT-06, AGT-08 |
| Retrieval agents | User | AGT-09 to AGT-13 |
| Readers | User | AGT-03 (accessibility rules), AGT-10 (links open the exact passage) |
| Security and platform owners | User | AGT-01 (SARIF in CI), AGT-03 (safety rules) |
| Extension builders | User | AGT-03 (rules from extension schemas), AGT-09 (index text from the extension contract) |
| P1 Safe by construction | Principle | AGT-01 (the safety stage always runs), AGT-13 |
| P2 Plain text first | Principle | AGT-10, AGT-12 (short readable ids), AGT-13 (index outside the files) |
| P3 Agents are first-class users | Principle | AGT-02, AGT-05, AGT-08, AGT-13 |
| P4 One source, many views | Principle | AGT-01 (one core), AGT-09 (index from the same tree) |
| Open question 3: reference search tool or guidance only | Open question | AGT-13 |

## 4. Architecture view

One validator core serves five front ends. The core owns the parser, the rule registry and the fixer. The front ends only choose inputs and output formats.

```mermaid
flowchart LR
  IN["File bytes and tool configuration"] --> P
  subgraph core["Validator core with one rule registry"]
    P["1 Parse"] --> S["2 Structure"] --> SC["3 Schema"] --> R["4 References"]
    R --> C["5 Content"] --> SA["6 Safety"] --> A["7 Accessibility"] --> D["8 Deck fit"]
  end
  D --> DG["Diagnostics"]
  DG --> CLI["CLI: text, agent and JSON"]
  DG --> LSP["LSP server for editors"]
  DG --> CI["CI: SARIF 2.1.0"]
  DG --> MCP["MCP tool: validate"]
  DG --> FX["Fixer: machine-applicable edits"]
  FX --> IN
```

The same parser also feeds the search chunker. Thus a writing agent and a retrieval agent see one structure, one set of ids and one set of anchors.

```mermaid
sequenceDiagram
  participant W as Writing agent
  participant V as Validator
  participant F as File
  participant I as Reference indexer
  participant R as Retrieval agent
  W->>V: check the draft
  V-->>W: diagnostics and fixes
  W->>F: save the valid file
  I->>F: read, chunk and index
  R->>I: search through MCP
  I-->>R: hits with anchor, quote and citation
```

## 5. Decisions

### AGT-01: Run one validator core with eight ordered stages behind every tool

**Context.** The research calls the validator the most important Tavola component (Report: Conclusion). People need it in the editor, agents need it in a loop, and security owners need it in CI. If two tools apply different checks, two viewers can disagree about one file. Some checks need the result of other checks: a column check needs a parsed body.

| Option | C1 Safety | C2 Markdown | C3 Agents | C4 Authors | C5 Cost | C6 Durability |
|---|---|---|---|---|---|---|
| A. One core, eight ordered stages, thin front ends | ✅ safety stage always runs | ✅ no file change | ✅ same result in each tool | ✅ editor and CI agree | ✅ one rule set | ✅ rules versioned once |
| B. A separate tool for each surface | ⚠️ checks drift | ✅ | ❌ tools disagree | ⚠️ | ❌ three rule sets | ❌ |
| C. JSON Schema validation only | ❌ no Unicode or link checks | ✅ | ⚠️ valid is not correct | ⚠️ poor messages | ✅ cheap | ⚠️ |

**Decision.** Use option A. The stages run in this order: parse, structure, schema, references, content, safety, accessibility and deck fit. Each rule belongs to one stage. A node that fails a stage skips the later stages that depend on it, so that one error does not cause a cascade of errors. The safety stage reads the raw text as well as the tree, so a parse error cannot hide a control character. Section 6.1 gives the inputs, outputs, exit codes and speed targets.

**Consequences.**

- Positive: the editor, the CLI, CI, the MCP tool and the Agent Skill script report the same diagnostics.
- Positive: the rule registry generates the SARIF rule list, the documentation pages and the rule card in the Agent Skill.
- Negative: the core must be fast. In a local test, micromark 4.0.3 took 127 ms to parse a 100 KB file, and markdown-it 14.3.3 took 5.9 ms without inline byte positions. Thus the LSP server must check changed blocks only.
- Negative: Go and Python need ports or a shared build, which WS6 decides.

**Confidence:** High. **Reversibility:** Easy, because the stage order is internal. **Change it if:** conformance tests show that ports cannot reproduce the core results. Then compile one core to WebAssembly for all languages.

### AGT-02: Use one diagnostic object with byte offsets, and map it to LSP 3.17 and SARIF 2.1.0

**Context.** Mature tools share one diagnostic shape: a rule id, a severity, a message, a location, help and a fix (Note 05 §2). LSP counts lines from 0 and columns in UTF-16 code units by default. SARIF counts lines from 1 and declares its column kind. Agents also need structural paths, such as a block id and a JSON Pointer into the block body.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Tavola object: byte offsets, 1-based lines, code point columns, block id, JSON Pointer; adapters | ✅ | ✅ | ✅ exact edits and paths | ✅ | ✅ two small adapters | ✅ versioned schema |
| B. SARIF 2.1.0 as the native format | ✅ | ✅ | ⚠️ verbose for agents | ⚠️ | ✅ | ✅ OASIS standard |
| C. LSP `Diagnostic` as the native format | ✅ | ✅ | ⚠️ no fixes in the object | ✅ | ✅ | ⚠️ UTF-16 positions |
| D. JSON Schema output units | ✅ | ✅ | ❌ schema errors only | ❌ | ✅ | ✅ |

**Decision.** Use option A. The object has these fields: `rule`, `severity`, `message`, `location`, `related`, `help`, `url`, `fixes` and `fingerprint`. UTF-8 byte offsets are the canonical position. Lines and columns start at 1, and columns count Unicode code points, as SARIF `columnKind: unicodeCodePoints` defines. Section 6.2 gives the JSON Schema, two examples and both mappings.

In a local test, both examples passed the JSON Schema, and a deliberately wrong copy failed it with two errors. Their SARIF form passed the official SARIF 2.1.0 schema. Their fixes applied cleanly to the example files.

**Consequences.**

- Positive: one object serves people, editors, CI and agents.
- Positive: byte offsets give exact edits and exact citation ranges.
- Negative: the LSP adapter must convert positions for clients that do not accept UTF-8 positions.
- Negative: the schema becomes a public contract, so it needs a version number.

**Confidence:** High. **Reversibility:** Hard, because CI baselines and agent tools will depend on the fields. **Change it if:** a major LSP or SARIF consumer cannot use the mapping. Then add fields, and keep the current ones.

### AGT-03: Name rules `category.name`, never reuse a name, and let "error" mean non-conformance

**Context.** Rule ids appear in CI baselines, configuration files, documentation and agent prompts, so they must stay stable. Anthropic's tool guidance says that semantic names work better for agents than opaque ids (Note 05 §5). A severity must mean the same thing in each tool. A document must not change the rules that check it, because a hostile file could then turn off its own safety checks.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Readable dotted ids, such as `ref.column-unknown` | ✅ | ✅ | ✅ self-explaining | ✅ | ✅ | ✅ never reused |
| B. Numeric codes, such as `TAV1203` | ✅ | ✅ | ❌ opaque | ⚠️ needs a lookup | ✅ | ✅ |
| C. Code and name, as markdownlint `MD013/line-length` | ✅ | ✅ | ⚠️ two ids | ⚠️ | ⚠️ | ✅ |

**Decision.** Use option A, with 11 categories: `syntax`, `fence`, `meta`, `id`, `schema`, `ref`, `content`, `safety`, `limit`, `a11y` and `deck`. The severities have fixed meanings:

- `error`: the file does not conform. A conforming viewer shows a fallback for the affected part.
- `warning`: the file conforms, but it is probably wrong, unsafe or inaccessible.
- `note`: advice.

Error rules in the categories `syntax`, `fence`, `meta`, `id`, `schema`, `ref`, `content`, `safety` and `limit` form the core set, and the conformance suite tests them. Configuration can raise any rule, and it can turn off warnings and notes. It cannot lower a core error. Only the tool configuration can change a rule, never the document. Section 6.3 gives 40 example rules.

**Consequences.**

- Positive: CI logs and agent output are readable without a lookup.
- Positive: the core set gives WS6 a precise conformance target.
- Negative: dotted names cost a few more tokens than codes.
- Negative: a rename needs a permanent alias.

**Confidence:** High. **Reversibility:** Hard, because tools will store rule ids. **Change it if:** an experiment shows that agents repair better with codes. No evidence suggests this today.

### AGT-04: Offer fixes at three applicability levels, and apply only meaning-preserving fixes automatically

**Context.** Mechanical errors, such as a fence that is not closed, do not need a model round (Note 05 §2). The rustc compiler rates each suggestion with an applicability level. About 32 of the 60 markdownlint rules have automatic fixes. A wrong automatic fix changes the meaning of a file without notice.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Three levels; `--fix` applies only `machineApplicable` | ✅ no silent change | ✅ | ✅ no model round for mechanical errors | ✅ | ✅ | ✅ rustc precedent |
| B. Apply all suggestions automatically | ❌ silent meaning change | ✅ | ⚠️ | ❌ | ✅ | ⚠️ |
| C. No fixes, messages only | ✅ | ✅ | ❌ a model round for each error | ⚠️ | ✅ | ✅ |

**Decision.** Use option A, with these levels:

- `machineApplicable`: the edit keeps the meaning that the file shows, or makes an implicit CommonMark result explicit. `tavola check --fix` applies these edits.
- `maybeIncorrect`: the edit is probably right, but it is a guess, such as a typo correction. A person or an agent must confirm it.
- `hasPlaceholders`: the edit inserts `{{fill: …}}` text. The rule `content.fill-marker` keeps the file invalid until the author replaces the text.

`--fix` runs up to 10 passes. Each pass applies the non-overlapping fixes, then checks the file again. This refines the report's example: a typo fix from `revenu` to `revenue` is `maybeIncorrect`, not machine-applicable.

**Consequences.**

- Positive: agents spend model rounds only on real decisions.
- Negative: some correct guesses still need a confirmation step.

**Confidence:** High. **Reversibility:** Easy. **Change it if:** the repair experiment (X1) shows that `maybeIncorrect` fixes are correct in more than 99% of cases for a rule. Then promote that rule.

### AGT-05: Write every message to one template, and give agents a short capped format

**Context.** No controlled study compares diagnostic message styles for model repair (Note 05 §2). Elm and rustc show that plain messages with separate help text work for people. Agents must act without a documentation lookup. A long list of cascading errors wastes tokens and hides the first cause.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Template: one-sentence message with literal values, imperative help with valid values | ✅ | ✅ | ✅ self-contained | ✅ | ✅ | ✅ |
| B. Terse codes with a documentation link | ✅ | ✅ | ❌ needs a lookup | ⚠️ | ✅ | ✅ |
| C. Long prose with an example in every message | ✅ | ✅ | ⚠️ token cost | ⚠️ noisy in editors | ✅ | ✅ |

**Decision.** Use option A. The message names the subject first, quotes file text in backticks and uses one problem phrase from a fixed list. The help line is one instruction that lists up to five valid values. The agent format shows errors first, then the rest by position, with at most 20 diagnostics for each file. It groups repeats of one rule in one block into one line with a count. Section 6.4 gives the template.

**Consequences.** Positive: an agent can fix most errors from the message alone. Negative: rule authors must follow the template, so the registry tests check message length and vocabulary.

**Confidence:** Medium, because no study tests the template. **Reversibility:** Easy. **Change it if:** experiment X2 shows that another style gives more repairs in each round.

### AGT-06: Repair agent fence errors in six deterministic steps before any model round

**Context.** In LatentMD, 38.0% of valid outputs had correct content but a wrong fence boundary, and models wrapped about 37% of whole answers in a fence (Report: Agents break same-type nested fences). One example in the prompt changed results by only 8 points. WS1 owns the fence rules, and WS5 owns the procedure that applies them. The repair must never change a correct file.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Deterministic repair in the validator, with an applicability level for each step | ✅ | ✅ standard fences stay | ✅ no model round for most errors | ✅ | ✅ about 300 lines of code | ✅ |
| B. Feed the errors back to the model only | ✅ | ✅ | ⚠️ prompts help little | ⚠️ | ✅ | ✅ |
| C. Repair only at display time, as remend and Streamdown do | ✅ | ⚠️ file stays broken | ❌ other tools see the error | ⚠️ | ✅ | ⚠️ |
| D. Asymmetric delimiters (WS1 scope) | ✅ | ❌ plain tools show markup | ✅ | ⚠️ | ⚠️ | ⚠️ |

**Decision.** Use option A. The procedure follows the LatentMD classes: E1 premature closure, E2 unclosed fence and E3 latent collision. It pairs fences by intent, as the LatentMD fence balance check does: an opening fence with an info string always opens a level. Section 6.5 gives the six steps.

A JavaScript prototype ran 11 cases through the procedure and checked each result with commonmark.js 0.31.2. All 11 cases gave the intended structure, and a second run changed nothing. The first draft of the wrapper test fired on a Markdown example in the middle of a document, so the specification now requires front matter for the weak wrapper cases.

**Consequences.**

- Positive: the most frequent agent errors need no model round.
- Negative: the steps that guess an end position are only `maybeIncorrect`, so an agent must confirm them.

**Confidence:** Medium. **Reversibility:** Easy. **Change it if:** experiment X1 finds wrong repairs in more than 1% of `machineApplicable` cases.

### AGT-07: Check references, types and data shape in v1, and keep heuristic prose checks out of conformance

**Context.** Schema-valid output can still be wrong. SOB found at best 83.0% exact values, and DIAGRAM-FAIL-BENCH found diagrams that display but break task constraints (Report: The validator must check content). Deterministic checks give the reliable external feedback that self-repair needs (Note 05 §2). Checks that need a model or a guess give false alarms and differ between runs.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Deterministic checks in v1; heuristic checks later and opt-in | ✅ | ✅ | ✅ reliable feedback | ✅ | ✅ | ✅ testable |
| B. JSON Schema only | ✅ | ✅ | ❌ misses wrong columns | ⚠️ | ✅ | ✅ |
| C. Model-based checks in the validator | ⚠️ sends data to a model | ✅ | ⚠️ results vary | ⚠️ | ❌ cost | ❌ not testable |

**Decision.** Use option A. v1 checks that each named dataset, column and anchor exists, that column types fit each chart, and that CSV rows match the typed header. It also checks Frictionless constraints, unique ids, diagram node names and placeholder markers. A check of numbers in prose against the data waits for experiment X6. Section 6.6 lists each check.

**Consequences.** Positive: every v1 check gives the same result in each implementation. Negative: v1 does not find a wrong number in prose.

**Confidence:** High. **Reversibility:** Easy. **Change it if:** X6 shows a precision of 90% or more for a prose-number check. Then add it as an opt-in note.

### AGT-08: Ship an Agent Skill with a small core, bundled tools and a capped repair loop

**Context.** The Agent Skills format loads about 100 tokens of metadata at start, and it recommends a body under 5,000 tokens. Examples alone help little (LatentMD), but reliable external feedback makes repair work (Kamoi et al., in Note 05 §2). Gains from repair rounds are "often modest" once cost counts (Olausson et al.). The report says: if the vocabulary does not fit the budget, make the vocabulary smaller.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Agent Skill with a small core, references on demand, schemas, examples and a bundled validator | ✅ | ✅ | ✅ progressive load and feedback | ✅ | ✅ | ✅ open format |
| B. An AGENTS.md snippet only | ✅ | ✅ | ⚠️ no validator | ⚠️ | ✅ | ✅ |
| C. The whole specification in the prompt | ✅ | ✅ | ❌ over budget | ⚠️ | ✅ | ⚠️ |

**Decision.** Use option A. `SKILL.md` and the vocabulary card together stay at 4,500 tokens or fewer, which leaves 500 tokens of headroom under the recommendation. The repair loop applies automatic fixes, then gives the model at most three rounds. It stops early when a round does not reduce the error count. Then it degrades each failed block to its plain Markdown fallback and tells the user. Section 6.7 gives the package, the budget and the loop.

A draft of the vocabulary card holds all v1 blocks in 2,154 characters, about 620 tokens at 3.5 characters for each token. Thus the budget is realistic.

**Consequences.** Positive: agents get the vocabulary, the schemas and the feedback in one package. Negative: the bundled validator needs Node.js 20 or later in the agent sandbox.

**Confidence:** Medium. **Reversibility:** Easy. **Change it if:** experiment X1 shows that a fourth round adds more than 5 points of validity.

### AGT-09: Chunk at headings and around rich blocks, and prefix each chunk with a context line from metadata

**Context.** Contextual Retrieval cut top-20 failures by 35% with context, and by 49% with contextual BM25 (Report: Search tools index Markdown folders). It used a model to write the context, but Tavola metadata can supply a context line at no model cost. Every major Markdown chunker splits at headings, and no chunk size is best for all data sets (Note 05 §3). No current tool returns block ids.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Structure chunks, a deterministic context line and index text for each block type | ✅ | ✅ plain headings drive it | ✅ one anchor for each chunk | ✅ | ✅ | ✅ testable profile |
| B. Fixed-size chunks, as qmd uses (about 900 tokens) | ✅ | ✅ | ❌ no block anchors | ✅ | ✅ | ✅ |
| C. Context written by a model | ⚠️ sends text to a model | ✅ | ✅ | ✅ | ❌ about $1.02 per million tokens | ❌ not deterministic |

**Decision.** Use option A, and make the profile normative with conformance tests: an input file and its expected chunk records. A chunk never crosses a heading or a rich block boundary. A section chunk over 400 words splits at paragraph boundaries. A dataset over 50 rows splits into row groups with the header in each group. Section 6.8 gives the rules, the index text, the context line and the metadata fields.

The prototype chunker made four chunks from the example file. One chunk held only the top heading, so the profile now drops heading-only chunks.

**Consequences.** Positive: each hit maps to one anchor, and the context line repeats document facts in each chunk. Negative: tools that use the profile must parse Tavola structure, not only split text.

**Confidence:** Medium, because the retrieval gain on Tavola files is not measured. **Reversibility:** Easy, because indexes can be rebuilt. **Change it if:** experiment X3 shows that a different chunk rule gives a lower failure rate.

### AGT-10: Address sections, blocks and paragraphs with `#id`, and quotes with the WICG text directive

**Context.** RFC 7763 leaves fragment identifiers to each Markdown variant (Report: Use layered anchors). GitHub slugs change when a heading changes. Chrome 80–81, Safari 16.1 and Firefox 131 support the text directive `#:~:text=`. A Tavola link must work in a plain Markdown viewer, in the Tavola viewer and in an HTML export.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. `#id`, plus `:~:text=` for quotes and `:~:tavola-row=` for dataset rows | ✅ | ✅ `#slug` works on GitHub | ✅ | ✅ browsers highlight quotes | ✅ | ✅ reuses a browser syntax |
| B. A new Tavola syntax, such as `#id/q=…` | ✅ | ❌ | ✅ | ❌ browsers fail | ✅ | ⚠️ |
| C. RFC 5147 character or line positions | ✅ | ✅ | ❌ break on edits | ❌ | ✅ | ⚠️ |

**Decision.** Use option A. A target is an explicit id first, then a heading slug. A quote uses the text directive syntax after `:~:`. A dataset row range uses the directive `tavola-row`, which browsers ignore. In an HTML export, a browser highlights the quote, or it scrolls to the id. Section 6.9 gives the grammar.

**Consequences.** Positive: one link form works in each surface. Negative: a link to a slug breaks when a heading changes, so tools write explicit ids (AGT-12) and store quotes (AGT-11).

**Confidence:** Medium. **Reversibility:** Hard, because links will exist outside Tavola files. **Change it if:** browser vendors drop the text directive. Then keep the grammar and resolve quotes in the viewer.

### AGT-11: Store citations as W3C Web Annotation selectors with a target hash, and re-anchor them with five outcomes

**Context.** The W3C model allows several selectors for one segment, and `refinedBy` puts a quote inside a fragment (Note 05 §5). Hypothesis re-anchors by position, then context, then a fuzzy quote match. A content hash shows that a passage changed, but it is not an identity. Anthropic's citations cite custom content blocks by index.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. W3C `SpecificResource`: a fragment selector refined by quote and position selectors, plus a target hash | ✅ | ✅ outside the file | ✅ survives edits | ✅ | ✅ | ✅ W3C Recommendation |
| B. The fragment link only | ✅ | ✅ | ⚠️ fails when an id goes | ✅ | ✅ | ✅ |
| C. A vendor location format, such as character offsets | ✅ | ✅ | ❌ breaks on edits | ⚠️ | ✅ | ❌ |

**Decision.** Use option A. The re-anchor procedure gives one of five outcomes: `exact`, `moved`, `changed`, `relocated` or `orphaned`. A tool that sends a Tavola file to the Claude API sends each chunk as a custom content block. Then each `content_block_location` maps to one chunk anchor. Section 6.10 gives the JSON form and the procedure.

**Consequences.** Positive: a citation still shows its quote when its target disappears. Negative: the quote text depends on the index text of each block type, so WS2 must keep that text stable.

**Confidence:** Medium, because no study gives orphan rates (Note 05 §5). **Reversibility:** Hard. **Change it if:** experiment X4 shows more than 10% orphans after ten revisions.

### AGT-12: Require rich block ids at write time, and persist section and paragraph ids when a tool first links to them

**Context.** Author ids survive edits, slugs do not, and UUIDs are hard for agents to read (Note 05 §5). Each visible id marker adds text in a plain Markdown viewer (Note 01 §7). Charts must already name datasets by id. WS1 owns the id syntax, and WS5 decides who writes ids and when.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Required block ids; section and paragraph ids written when first linked | ✅ | ✅ few markers | ✅ stable block anchors | ✅ | ✅ | ✅ |
| B. Ids on every heading and paragraph | ✅ | ❌ markers everywhere | ✅ | ❌ noisy | ✅ | ✅ |
| C. No stored ids: slugs and quotes only | ✅ | ✅ | ❌ breaks on edits | ✅ | ✅ | ❌ |
| D. UUIDs | ✅ | ❌ unreadable | ⚠️ hard for agents | ❌ | ✅ | ✅ |

**Decision.** Use option A. The author or the agent writes the `id` of each rich block. When an id is absent, the fix of `id.missing` derives one from the title. An editor or agent that creates a link to a section or paragraph writes its id into the file, if it may edit the file. A read-only tool cites by slug, quote and hash instead. No tool regenerates an id after a heading changes. In CI, `tavola check --base <ref>` reports ids that a change removed. Section 6.11 gives the id algorithm.

**Consequences.** Positive: blocks always have stable anchors. Negative: section links stay fragile until a tool writes an id.

**Confidence:** Medium. **Reversibility:** Hard, because ids enter files. **Change it if:** the syntax tests of WS1 show that agents often omit block ids.

### AGT-13: Ship a thin TypeScript reference indexer on SQLite FTS5 and sqlite-vec, with an MCP server

**Context.** Open question 3 asks whether semantic search ships with a reference tool. qmd, ck and semtools already index Markdown folders, keep the index outside the files and serve MCP, but they return files or chunks, not block anchors (Report: Ship a search profile). Anthropic advises no retrieval for collections under about 200,000 tokens. A full product would need about 2 GB of models in the qmd design.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Thin TypeScript indexer and MCP server that shares the validator core | ✅ read-only | ✅ index outside files | ✅ anchors and quotes | ✅ | ✅ one parser | ✅ proof of the profile |
| B. Guidance and chunker plugins only | ✅ | ✅ | ❌ no tool returns anchors | ⚠️ | ✅ | ⚠️ |
| C. A full search product with bundled models | ⚠️ | ✅ | ✅ | ✅ | ❌ about 2 GB of models | ❌ competes with qmd |
| D. A Python indexer | ✅ | ✅ | ✅ | ✅ | ⚠️ a second parser | ✅ |

**Decision.** Use option A. The indexer keeps one SQLite file in the user cache folder. It updates by file hash and chunk hash, and the embedding model is replaceable. With no model, it serves keyword search only. The MCP server has six tools: `search`, `get`, `outline`, `resolve_citation`, `validate` and `status`. Section 6.12 gives the schema, the tools and the result format.

In a local test with 100,000 chunks and 384-dimension vectors, sqlite-vec 0.1.9 found the 50 nearest vectors in 55 ms on one 2.3 GHz Xeon core. FTS5 returned the top 50 keyword hits in 1 ms, and the fused hybrid query took 56 ms.

**Answer to open question 3:** ship both a normative search profile with conformance tests and a thin reference indexer with an MCP server. Treat the indexer as proof that the profile works, not as a product.

**Consequences.** Positive: retrieval agents get anchors and quotes from the first release. Negative: brute-force vector search limits the reference tool to about 100,000 chunks.

**Confidence:** High. **Reversibility:** Easy. **Change it if:** qmd or ck adopt the profile and return anchors. Then reduce the reference tool to conformance tests.

## 6. Specification sketch

### 6.1 Validator stages, interfaces, exit codes and speed

| # | Stage | Input | Checks | Skip rule for later stages |
|---|---|---|---|---|
| 1 | Parse | Bytes | UTF-8, size limits, CommonMark 0.31.2 and GFM tree with byte positions, front matter, fences | A body that does not parse skips stages 3 to 5 |
| 2 | Structure | Tree | Front matter fields, block names, id syntax and uniqueness, raw HTML | A block with a bad name skips stages 3 to 5 |
| 3 | Schema | Block bodies, front matter | YAML subset, JSON Schema of the block type and version | A body that fails its schema skips stages 4 and 5 |
| 4 | References | Typed blocks | Datasets, columns, anchors, assets and extension pins | A broken reference skips stage 5 for that block |
| 5 | Content | Typed data | CSV shape, cell types, constraints, chart and diagram sense, placeholders | None |
| 6 | Safety | Raw text and tree | Unicode controls, link schemes, deceptive links, hidden content, limits | Never skipped |
| 7 | Accessibility | Tree and theme | Descriptions, alternative text, contrast | None |
| 8 | Deck fit | Tree and layout table | Text budget, blocks on a slide, slide titles | Runs only for deck files |

Deck-fit rules run when the front matter marks the file for the deck view (a WS3 field), or with `--profile deck`.

| Surface | Calls | Output | Fixes | Configuration source |
|---|---|---|---|---|
| CLI `tavola check` | Core | `text`, `agent`, `json`, `jsonl` or `sarif` | `--fix`, `--diff` | Flags and `tavola-check.json` |
| LSP server `tavola lsp` | Core, for changed blocks | LSP diagnostics | Quick fixes and `source.fixAll.tavola` | Editor settings and `tavola-check.json` |
| CI action | CLI | SARIF 2.1.0 and exit code | None | `tavola-check.json` |
| MCP tool `validate` | Core | JSON and agent text | None | Server configuration |
| Agent Skill script | Bundled CLI | `agent` | `--fix` | Skill defaults |
| Viewer | Core | Fallback decisions and a problem panel | None | Viewer policy |

```text
tavola check [options] <path>...        files, folders, or "-" for standard input
  --format text|agent|json|jsonl|sarif  default: text
  --fix                                 apply machineApplicable fixes in place (up to 10 passes)
  --diff                                print the fixes as a unified diff, and change nothing
  --degrade                             replace each rich block that still has errors with its fallback
  --fail-on error|warning|note          default: error
  --profile doc|deck                    default: from the front matter
  --config <file>                       default: tavola-check.json in the nearest parent folder
  --base <git-ref>                      compare ids with a base revision (rule id.removed)
  --max-diagnostics <n>                 default: 20 for agent, no limit for other formats
tavola lsp                              LSP 3.17 server on standard input and output
tavola rules [--format json|sarif]      print the rule registry
tavola explain <rule>                   print the long help for one rule

Exit codes
  0  no diagnostic at or above the --fail-on level
  1  one or more diagnostics at or above the --fail-on level
  2  usage or configuration error, or an input path that cannot be read
  3  internal error in the validator (the report names the stage)
```

| Speed target | Value | Basis |
|---|---|---|
| CLI, one 20 KB file | 50 ms or less of check time | micromark parsed about 0.8 MB/s; 392 YAML bodies took 21 ms with ajv 8.20.0 (local test) |
| CLI, one 100 KB file | 250 ms or less | 127 ms parse plus 21 ms for bodies (local test) |
| LSP, after an edit | 100 ms or less at the 95th percentile, for files up to 1 MB | Re-check only the top-level blocks whose hash changed |
| CI, 1,000 files of 20 KB | 15 s or less on four cores | Linear scale of the CLI figures |
| Worst case | Linear time; stop at the WS4 size limit | No backtracking regular expressions; YAML aliases off |

### 6.2 Diagnostic object, JSON Schema, examples and mappings

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://docs.tavola.example/schemas/1.0/diagnostic.schema.json",
  "title": "Tavola diagnostic",
  "type": "object",
  "required": ["rule", "severity", "message", "location"],
  "additionalProperties": false,
  "properties": {
    "rule": { "type": "string", "pattern": "^[a-z][a-z0-9]*\\.[a-z0-9]+(-[a-z0-9]+)*$", "maxLength": 48 },
    "severity": { "enum": ["error", "warning", "note"] },
    "message": { "type": "string", "minLength": 1, "maxLength": 300 },
    "location": { "$ref": "#/$defs/location" },
    "related": { "type": "array", "maxItems": 10, "items": { "$ref": "#/$defs/related" } },
    "help": { "type": "string", "maxLength": 300 },
    "url": { "type": "string", "format": "uri" },
    "fixes": { "type": "array", "maxItems": 5, "items": { "$ref": "#/$defs/fix" } },
    "fingerprint": { "type": "string", "pattern": "^[0-9a-f]{16}$" }
  },
  "$defs": {
    "location": {
      "type": "object",
      "required": ["byteStart", "byteEnd", "startLine", "startColumn", "endLine", "endColumn"],
      "additionalProperties": false,
      "properties": {
        "uri": { "type": "string" },
        "byteStart": { "type": "integer", "minimum": 0 },
        "byteEnd": { "type": "integer", "minimum": 0 },
        "startLine": { "type": "integer", "minimum": 1 },
        "startColumn": { "type": "integer", "minimum": 1 },
        "endLine": { "type": "integer", "minimum": 1 },
        "endColumn": { "type": "integer", "minimum": 1 },
        "block": { "type": "string", "pattern": "^[a-z][a-z0-9]*(-[a-z0-9]+)*$", "maxLength": 64 },
        "pointer": { "type": "string", "pattern": "^(/([^~/]|~[01])*)*$" },
        "snippet": { "type": "string", "maxLength": 120 }
      }
    },
    "related": {
      "type": "object",
      "required": ["message", "location"],
      "additionalProperties": false,
      "properties": {
        "message": { "type": "string", "minLength": 1, "maxLength": 200 },
        "location": { "$ref": "#/$defs/location" }
      }
    },
    "fix": {
      "type": "object",
      "required": ["applicability", "description", "edits"],
      "additionalProperties": false,
      "properties": {
        "applicability": { "enum": ["machineApplicable", "maybeIncorrect", "hasPlaceholders"] },
        "description": { "type": "string", "minLength": 1, "maxLength": 200 },
        "edits": { "type": "array", "minItems": 1, "maxItems": 20, "items": { "$ref": "#/$defs/edit" } }
      }
    },
    "edit": {
      "type": "object",
      "required": ["byteStart", "byteEnd", "newText"],
      "additionalProperties": false,
      "properties": {
        "byteStart": { "type": "integer", "minimum": 0 },
        "byteEnd": { "type": "integer", "minimum": 0 },
        "newText": { "type": "string" }
      }
    }
  }
}
```

The schema has no `oneOf`, `not` or recursion, so it stays inside the subset that vendor structured outputs accept (Report: The validator must check content). Field rules:

- `byteEnd` and `endColumn` are exclusive.
- The edits of one fix use offsets in the original bytes, do not overlap, and apply together or not at all.
- At most one fix in `fixes` is `machineApplicable`.
- `fingerprint` is the first 16 hexadecimal digits of SHA-256 over the rule id, the block id, the JSON Pointer and the snippet. It holds no line number, so it survives edits above the problem.
- The report envelope is `{"format": "tavola-diagnostics", "version": "1.0", "files": [{"uri", "sha256", "diagnostics"}], "summary": {"errors", "warnings", "notes", "fixable"}}`.

**Example 1** checks this input file, `q4-review.tav.md`. The file is deliberately wrong on line 33.

````markdown
---
tavola: "1.0"
title: "Q4 2026 revenue review"
description: "Revenue by quarter for 2026, with the main risks."
date: "2026-12-10"
language: en-AU
---

# Q4 2026 revenue review

## Revenue by quarter

Revenue rose in each quarter of 2026. ^p-rev-rise

```dataset
id: sales-2026
columns:
  quarter: string
  revenue: {type: number, unit: AUD}
csv: |
  quarter,revenue
  Q1,120
  Q2,135
  Q3,141
  Q4,158
```

```chart
id: revenue-2026
type: bar
data: sales-2026
x: quarter
y: revenu
title: "Revenue by quarter, 2026"
description: "Revenue rose in each quarter of 2026."
```
````

```json
{
  "rule": "ref.column-unknown",
  "severity": "error",
  "message": "Chart `revenue-2026` uses column `revenu`, but dataset `sales-2026` has no column with that name.",
  "location": {
    "uri": "q4-review.tav.md",
    "byteStart": 478, "byteEnd": 484,
    "startLine": 33, "startColumn": 4, "endLine": 33, "endColumn": 10,
    "block": "revenue-2026", "pointer": "/y", "snippet": "revenu"
  },
  "related": [
    {
      "message": "Dataset `sales-2026` defines its columns here.",
      "location": {
        "uri": "q4-review.tav.md",
        "byteStart": 281, "byteEnd": 344,
        "startLine": 17, "startColumn": 1, "endLine": 19, "endColumn": 37,
        "block": "sales-2026", "pointer": "/columns",
        "snippet": "columns:\n  quarter: string\n  revenue: {type: number, unit: AUD}"
      }
    }
  ],
  "help": "Use one of these columns: `quarter`, `revenue`.",
  "url": "https://docs.tavola.example/rules/ref.column-unknown",
  "fixes": [
    {
      "applicability": "maybeIncorrect",
      "description": "Replace `revenu` with `revenue`.",
      "edits": [ { "byteStart": 478, "byteEnd": 484, "newText": "revenue" } ]
    }
  ],
  "fingerprint": "b479174268055d35"
}
```

**Example 2** checks `wrapped.tav.md`, an agent answer that wraps the whole file in a fence. The file has 11 lines: the line ```` ```markdown ````, then front matter, a heading and one paragraph, then a closing fence of three backticks.

```json
{
  "rule": "fence.document-wrapper",
  "severity": "error",
  "message": "Lines 1 and 11 wrap the whole file in a `markdown` code fence, so viewers show the file as one code block.",
  "location": {
    "uri": "wrapped.tav.md",
    "byteStart": 0, "byteEnd": 11,
    "startLine": 1, "startColumn": 1, "endLine": 1, "endColumn": 12,
    "snippet": "```markdown"
  },
  "related": [
    {
      "message": "This fence closes the wrapper.",
      "location": {
        "uri": "wrapped.tav.md",
        "byteStart": 169, "byteEnd": 172,
        "startLine": 11, "startColumn": 1, "endLine": 11, "endColumn": 4,
        "snippet": "```"
      }
    }
  ],
  "help": "Delete the first and the last fence lines of the file.",
  "url": "https://docs.tavola.example/rules/fence.document-wrapper",
  "fixes": [
    {
      "applicability": "machineApplicable",
      "description": "Delete the wrapper fences.",
      "edits": [
        { "byteStart": 0, "byteEnd": 12, "newText": "" },
        { "byteStart": 169, "byteEnd": 173, "newText": "" }
      ]
    }
  ],
  "fingerprint": "b08231835fa0e6f6"
}
```

| Tavola field | LSP 3.17 `Diagnostic` | SARIF 2.1.0 `result` |
|---|---|---|
| `rule` | `code` | `ruleId`, `ruleIndex` into `tool.driver.rules` |
| `severity` | `severity`: error 1, warning 2, note 3 | `level`: `error`, `warning`, `note` |
| `message` and `help` | `message`, with the help on a new line after "Help:" | `message.text`, with the help appended |
| `location` bytes | Converted to `range` with 0-based lines in the negotiated position encoding; UTF-8 when the client offers it | `region.byteOffset` and `region.byteLength` |
| `location` lines and columns | Converted to 0-based values | `startLine`, `startColumn`, `endLine`, `endColumn`; `run.columnKind` is `unicodeCodePoints` |
| `location.block` and `pointer` | Kept in `data` | `logicalLocations[0]`: `name` is the block id, `fullyQualifiedName` is the id plus the pointer |
| `location.snippet` | Not mapped | `region.snippet.text` |
| `related` | `relatedInformation` | `relatedLocations` |
| `url` | `codeDescription.href` | `rules[].helpUri` |
| `fixes` | Kept in `data`; the code action returns one `quickfix` for each fix; `isPreferred` marks the `machineApplicable` fix | `fixes[].artifactChanges[].replacements` with `deletedRegion` and `insertedContent`; the level goes in `properties.applicability` |
| `fingerprint` | Kept in `data` | `partialFingerprints["tavolaFingerprint/v1"]` |
| Source | `source` is `tavola` | `tool.driver.name` is `tavola-check` |

Safety rules also set `properties["security-severity"]` on their SARIF rule entry, so that GitHub code scanning shows them as security alerts. The LSP server prefers pull diagnostics (`textDocument/diagnostic`) and falls back to `textDocument/publishDiagnostics`.

### 6.3 Rule catalogue: 40 example rules

✅ marks a rule whose fix is `machineApplicable`, which `--fix` applies with no review. The owner column names the workstream that owns the underlying rule content.

| Rule id | Stage | Severity | Problem | Fix | Owner |
|---|---|---|---|---|---|
| `syntax.encoding` | Parse | error | The file is not valid UTF-8 | None | WS1 |
| `syntax.raw-html` | Parse | warning | Raw HTML that viewers show as text | `maybeIncorrect` for six inline tags, such as `<br>` and `<b>` | WS1, WS4 |
| `syntax.yaml-feature` | Parse | error | A YAML anchor, alias, tag or second document | None | WS1 |
| `syntax.yaml-implicit-type` | Parse | warning | An unquoted value that YAML 1.1 reads as another type, such as `NO` or `1.10`, in a string field | ✅ quote the source text | WS1, WS5 |
| `fence.document-wrapper` | Parse | error | The whole file is inside one fence | ✅ when front matter is inside and no text is outside; else `maybeIncorrect` | WS5 |
| `fence.unclosed` | Parse | error | A fence has no closing fence | ✅ at the end of the file; `maybeIncorrect` elsewhere | WS5 |
| `fence.length-collision` | Parse | error | A nested fence of the same family closes the outer block early (LatentMD E1 and E3) | ✅ lengthen the outer fence pair | WS5 |
| `fence.premature-close` | Parse | error | A stray closing fence follows a Markdown example (LatentMD E1) | `maybeIncorrect` | WS5 |
| `fence.info-params` | Parse | error | Text after the block name, such as `chart {type=bar}`, which parsers drop | `maybeIncorrect`: move it into the body | WS1 |
| `meta.front-matter-missing` | Structure | warning | No front matter, so search tools cannot filter the file | `hasPlaceholders` | WS1 |
| `meta.field-required` | Structure | error | A required field, such as `description`, is absent | `hasPlaceholders` | WS1 |
| `id.missing` | Structure | error | A rich block has no `id` | ✅ derive the id from the title | WS5 |
| `id.duplicate` | Structure | error | Two targets have the same id; a warning when an id equals another heading's slug | `maybeIncorrect` | WS1, WS5 |
| `id.removed` | Structure | warning | An id in the base revision is gone (only with `--base`) | None | WS5 |
| `schema.body-parse` | Schema | error | The body is not valid YAML or JSON | None | WS1 |
| `schema.required` | Schema | error | A required property, such as `y`, is absent | `hasPlaceholders` | WS2 |
| `schema.enum` | Schema | error | A value is not in the allowed list, such as `type: bars` | `maybeIncorrect`: nearest value | WS2 |
| `schema.unknown-property` | Schema | warning | A property that the schema does not define, which viewers ignore | `maybeIncorrect`: nearest name | WS2 |
| `ref.dataset-unknown` | References | error | `data` names no dataset in the file | `maybeIncorrect`: nearest id | WS2 |
| `ref.column-unknown` | References | error | A field names no column of the dataset | `maybeIncorrect`: nearest column | WS2 |
| `ref.anchor-unknown` | References | warning | An internal link names no id or slug | `maybeIncorrect`: nearest anchor | WS5 |
| `ref.extension-unpinned` | References | error | An extension block has no pin with a version and a SHA-256 hash | None | WS6, WS4 |
| `content.csv-width` | Content | error | A CSV row has more or fewer cells than the header | None | WS2 |
| `content.value-type` | Content | error | A cell does not parse as its column type, such as `1,200` in a number column | `maybeIncorrect` for thousands separators | WS2 |
| `content.field-type` | Content | error | A chart puts a column of the wrong type on an axis, such as a string `y` | None | WS2 |
| `content.fill-marker` | Content | error | A `{{fill: …}}` placeholder is still in the file | None | WS5 |
| `content.diagram-near-duplicate` | Content | warning | Two diagram node ids differ only in case or one character, so Mermaid draws two nodes | `maybeIncorrect` | WS2 |
| `safety.bidi-control` | Safety | error | A bidirectional control from U+202A to U+202E or U+2066 to U+2069 | `maybeIncorrect`: remove | WS4 |
| `safety.tag-character` | Safety | error | A Unicode tag character outside an emoji flag sequence | ✅ remove | WS4 |
| `safety.invisible-character` | Safety | warning | A zero-width or other invisible character where no script needs it | `maybeIncorrect`: remove | WS4 |
| `safety.link-scheme` | Safety | error | A link scheme other than `https`, `http` or `mailto` | None | WS4 |
| `safety.link-text-mismatch` | Safety | error | Link text that shows a host other than the real destination | None | WS4 |
| `safety.hidden-comment` | Safety | warning | An HTML comment with text that readers do not see but agents read | `maybeIncorrect`: delete | WS4 |
| `limit.exceeded` | Any | error | A file, block, row or edge count exceeds a WS4 limit | None | WS4 |
| `a11y.description-weak` | Accessibility | warning | A description under five words, or equal to the title | None | WS2 |
| `a11y.image-alt` | Accessibility | warning | An image with no alternative text, or with its file name as the text | `hasPlaceholders` | WS3 |
| `a11y.contrast` | Accessibility | warning | A theme colour pair below WCAG 2.2 contrast: 4.5:1 for text, 3:1 for graphics | None | WS3 |
| `deck.text-budget` | Deck fit | warning | The text on a slide exceeds the budget of its layout | None | WS3 |
| `deck.blocks-per-slide` | Deck fit | warning | A slide holds more rich blocks than its layout allows | None | WS3 |
| `deck.title-duplicate` | Deck fit | warning | Two slides have the same title | None | WS3 |

Six rules have safe automatic fixes. Rules that come from an extension schema use the category of the base rule and add the extension name to the message, for example `schema.required` for `acme.waterfall`.

### 6.4 Message template and agent format

| Part | Template | Limit |
|---|---|---|
| `message` | `<Subject with its name> <problem phrase> <detail>.` | One sentence, 25 words or fewer, present tense |
| `help` | `<Imperative verb> <object>: <up to five valid values, nearest first>.` | One sentence, 20 words or fewer |
| Literal text | Backticks around each id, key, value or syntax from the file, exactly as written | — |
| Problem phrases | `has no`, `is not closed`, `appears twice`, `is not allowed`, `needs`, `is longer than`, `has more … than`, `is not valid` | No other phrase in a rule of the core set |
| Banned | "invalid" alone, "illegal", "you", blame, a rule id as the only help | — |

The agent format puts each diagnostic on three or four lines. It sorts errors first, then other diagnostics by position, and it stops at `--max-diagnostics`.

```text
error[ref.column-unknown] q4-review.tav.md:33:4 (block revenue-2026, /y)
  Chart `revenue-2026` uses column `revenu`, but dataset `sales-2026` has no column with that name.
  help: Use one of these columns: `quarter`, `revenue`.
  fix (maybeIncorrect): Replace `revenu` with `revenue`.
error[fence.document-wrapper] wrapped.tav.md:1:1
  Lines 1 and 11 wrap the whole file in a `markdown` code fence, so viewers show the file as one code block.
  help: Delete the first and the last fence lines of the file.
  fix (machineApplicable): Delete the wrapper fences.
2 errors, 0 warnings. 1 fix is machine-applicable: run `tavola check --fix`.
```

### 6.5 Fence repair procedure

The procedure applies the WS1 fence rules to agent output. It works on the lines of one container: the document, a block quote or a list item. A fence line has up to three spaces of indent, then three or more backticks or tildes. A bare fence has no info string.

```mermaid
flowchart TD
  A["Agent output"] --> W{"Whole file in a fence?"}
  W -->|Yes| U["Step 1: delete the wrapper fences"]
  W -->|No| P["Step 2: pair fences by intent"]
  U --> P
  P --> RB{"Rich block holds a fence line?"}
  RB -->|Yes| C1["Step 3: close the block after its last valid body line"]
  RB -->|No| E1{"Stray bare fence on the last line?"}
  C1 --> E1
  E1 -->|Yes| C2["Step 4: re-nest it in the Markdown example"]
  E1 -->|No| L["Step 5: lengthen outer fences"]
  C2 --> L
  L --> EOF["Step 6: close blocks still open at the end"]
  EOF --> V["Check the result with the parser"]
```

| Step | Condition | Edit | Rule and applicability |
|---|---|---|---|
| 1 Wrapper | The first non-blank line is a fence with the info string `markdown`, `md`, `tavola` or none. The last non-blank line is a bare fence of the same family and of equal or greater length. Front matter starts the inner text, or a heading starts it and no text is outside. | Delete both fence lines, and any plain prose of up to three lines outside them | `fence.document-wrapper`: `machineApplicable` with front matter and no outside text; else `maybeIncorrect` |
| 2 Intent pairs | Always | No edit. Scan the fence lines. A fence with an info string opens a level. A bare fence closes the top level if its family matches and its length is equal or greater; else it opens a level. | — |
| 3 Rich block closer | A rich block with a YAML body holds a fence line | Insert a closing fence at the latest blank line before that fence line where the body still parses as a YAML mapping | `fence.unclosed`: `maybeIncorrect` |
| 4 Stray close | The only open level is a bare fence on the last line, and a Markdown example closed earlier at depth 0 | Lengthen the example's opening fence to one more than the longest inner run, and close it at the end of the file | `fence.premature-close`: `maybeIncorrect` |
| 5 Collision | A pair holds a fence line of the same family that is as long as the pair's fences or longer | Set both fences of the pair to one more than the longest inner run; work from the innermost pair outwards | `fence.length-collision`: `machineApplicable` |
| 6 End of file | A level is still open at the end of the file | Append a closing fence of the same family and length | `fence.unclosed`: `machineApplicable`, because CommonMark already ends the block there |

The prototype results:

| Case | LatentMD class | Steps | Result |
|---|---|---|---|
| T1 whole file wrapped, front matter inside | Wrapper | 1 | Front matter, headings, paragraph |
| T2 wrapper with chat text before and after | Wrapper | 1 (`maybeIncorrect`) | Chat text gone |
| T3 Markdown example holds a `python` block | E3 | 5 | One example block |
| T4 wrapper with a heading inside, inner block open | E1 | 1, 6 | Heading and one code block |
| T5 chart cut off at the end of the file | E2 | 6 | Chart closed |
| T6 chart without a closing fence, then prose and code | E2 | 3 | Chart, prose, code block, prose |
| T7 and T8 tilde or four-backtick outer fences | E0 | None | No change |
| T9 wrapper with a chart inside | Wrapper | 1 | Chart block intact |
| T10 stray close after a Markdown example | E1 | 4 | One example block |
| T11 Markdown example with leaked text after an inner block | E1 | 5 | One example block |

Each step reports a diagnostic. Thus the agent learns which pattern it broke, and the skill can teach that pattern. The procedure is idempotent: a second run on the output finds nothing in all 11 cases.

### 6.6 Content checks: v1 and later

| Check | v1 | Method | Severity |
|---|---|---|---|
| A chart names a dataset that exists | Yes | Id table | error |
| A chart field names a column that exists | Yes | Typed header | error |
| A column type fits its encoding, such as a number for `y` and a date for a time axis | Yes | Typed header | error |
| Each CSV row has the width of the header | Yes | RFC 4180 parse | error |
| Each cell parses as its declared type, with no type guesses | Yes | Frictionless Table Schema v2 type rules | error |
| Frictionless constraints: `required`, `unique`, `minimum`, `maximum`, `enum` | Yes | Constraint check | error |
| Ids are unique, and internal links resolve | Yes | Id and slug table | error, warning |
| Diagram node ids that differ only in case or one character | Yes | Edit distance | warning |
| Validator placeholders are gone | Yes | Pattern `{{fill:` | error |
| A description repeats the title or has fewer than five words | Yes | String compare | warning |
| A number in prose matches an aggregate of the nearby dataset (sum, mean, minimum, maximum, first, last, change) | Later, opt-in, after X6 | Numbers with the column unit in the same section; flag a value within 10% of an aggregate that does not equal it at the stated precision | note |
| A description matches what the chart shows | Not in the validator | Needs a model; offer it as an agent review step | — |
| A diagram matches the prose | Not in the validator | Needs a model | — |
| Text fits a slide in pixels | Later, in the exporter | Needs font metrics; v1 uses count budgets | — |
| The data is true | Never | Needs outside sources | — |

### 6.7 Agent Skill package and repair loop

```text
tavola/                             skill name: tavola (matches the folder name)
├── SKILL.md                        2,000 tokens or fewer: when to use, workflow, repair loop
├── references/
│   ├── vocabulary-card.md          2,500 tokens or fewer: every v1 block with a minimal valid example
│   ├── chart.md                    1,500 tokens or fewer each: fields, one complete example, common mistakes
│   ├── dataset.md
│   ├── diagram.md
│   ├── front-matter.md
│   ├── deck.md                     slide rules from WS3
│   ├── citations.md                anchors, quotes and MCP tools, for retrieval agents
│   └── rules.md                    rule id and one-line fix, generated from the registry
├── assets/
│   ├── front-matter.schema.json    JSON Schemas inside the vendor subset
│   ├── chart.schema.json
│   ├── dataset.schema.json
│   ├── diagram.schema.json
│   ├── diagnostic.schema.json
│   ├── report.tav.md               complete examples, 2,000 tokens or fewer each
│   └── deck.tav.md
└── scripts/
    └── tavola-check.mjs            the CLI as one bundled file: Node.js 20 or later, no network
```

| Item | Budget | When the agent loads it |
|---|---|---|
| `name` and `description` | 100 tokens or fewer | At start, for all skills |
| `SKILL.md` body plus `references/vocabulary-card.md` | 4,500 tokens or fewer | When the skill activates |
| Each other reference file | 1,500 tokens or fewer | On demand |
| Each example file | 2,000 tokens or fewer | On demand |
| Schemas and the script | No token budget; 16 KB or less for each schema | Read by tools, not by the model |

The release pipeline counts tokens with the tokenizers of two model families. It fails the release if the core exceeds 4,500 tokens. The fix for an overrun is a smaller vocabulary, not a longer budget.

````markdown
---
name: tavola
description: Write, check and repair Tavola documents (.tav.md), which are Markdown files with charts, data tables and diagrams. Use when the user asks for a report, brief or deck as a Tavola file, or asks to check or cite one.
license: Apache-2.0
compatibility: Needs Node.js 20 or later to run scripts/tavola-check.mjs. Needs no network.
metadata:
  tavola-version: "1.0"
---

# Write Tavola files

1. Read references/vocabulary-card.md before you write.
2. Write the whole file with a file tool. Do not put the file in a code fence.
3. Run `node scripts/tavola-check.mjs --fix --format agent FILE`.
4. If the exit code is 1, fix each error at the line that it names. Edit only those lines.
5. Run the check again. Stop after three rounds of your own edits, or when a round does not reduce the errors.
6. If errors remain, run the check with `--degrade`, then tell the user which blocks changed and why.
7. If the exit code is 2 or 3, stop and report the tool problem. Do not change the file to satisfy a broken tool.
````

```mermaid
flowchart TD
  W["Write the file"] --> C["Check with --fix"]
  C --> Q{"Exit code"}
  Q -->|"0"| H["Hand over, with warnings"]
  Q -->|"2 or 3"| T["Stop and report the tool problem"]
  Q -->|"1"| N{"Three rounds done, or no progress?"}
  N -->|No| E["Edit only the named lines"]
  E --> C
  N -->|Yes| G["Degrade the failed blocks"]
  G --> C2["Check again"]
  C2 --> R["Hand over, and list each fallback"]
```

The `--degrade` option replaces each rich block that still has errors with its plain Markdown fallback:

- A chart with a valid dataset becomes a GFM table of its data, under its title and description.
- A dataset becomes a GFM table if its rows parse, or a `csv` code block if they do not.
- A diagram becomes a `text` code block of its Mermaid text, under its title.
- Any other block becomes a code block with the info string `yaml`.

Each replacement is a `maybeIncorrect` edit, so the agent must report it. The degraded file always passes the core rules, because plain tables and code blocks have no rich block checks.

The draft vocabulary card below holds all v1 rich blocks, the front matter and the eight rules that agents break most often. It measures 2,154 characters, which is about 620 tokens.

`````markdown
# Tavola v1 vocabulary card

A Tavola file is CommonMark plus GFM, saved as UTF-8 with the suffix `.tav.md`.
Rich blocks are fenced code blocks with a block name. All parameters go in the body.

## File skeleton

````markdown
---
tavola: "1.0"
title: "Q4 2026 revenue review"
description: "Revenue by quarter for 2026, with the main risks."
date: "2026-12-10"
language: en-AU
topic: [revenue, forecast]
readers: [executives]
---

# Q4 2026 revenue review

## Revenue by quarter

Revenue rose in each quarter of 2026. ^p-rev-rise
````

## Rich blocks

````markdown
```dataset
id: sales-2026
title: "Sales by quarter, 2026"
columns:
  quarter: string
  revenue: {type: number, unit: AUD}
csv: |
  quarter,revenue
  Q1,120
  Q2,135
```

```chart
id: revenue-2026
type: bar            # bar | line | area | scatter
data: sales-2026     # the id of a dataset block
x: quarter           # a column of the dataset
y: revenue           # a number column
title: "Revenue by quarter, 2026"
description: "Revenue rose in each quarter of 2026."
```

```diagram
id: order-flow
type: flowchart      # flowchart | sequence | architecture
title: "Order flow"
description: "A web order goes to the API, then to the payment service."
mermaid: |
  flowchart LR
    web["Web shop"] --> api["Order API"]
    api --> pay["Payment service"]
```
````

## Rules that agents break most often

1. Do not wrap the file in a code fence.
2. Close every fence. Use four backticks for a block that shows other fences.
3. Give every rich block a unique `id`: lowercase letters, digits and hyphens.
4. Quote strings that YAML can misread: `"1.10"`, `"NO"`, `"2026-12-10"`, `"12:30"`.
5. Use only columns that the dataset declares. Types: string, number, integer, boolean, date.
6. Write a `title` and a one-sentence `description` for each chart and diagram.
7. Do not use raw HTML, `:::` lines or text after the block name.
8. Run the validator. Fix each error at its location. Stop after three rounds.

## Links and citations

- Link to a section, block or paragraph: `review.tav.md#revenue-2026`.
- Quote a passage: `review.tav.md#revenue-by-quarter:~:text=rose%20in%20each%20quarter`.
`````

### 6.8 Search profile

**Chunk rules.** The keywords MUST, SHOULD and MAY in this subsection are normative.

1. A chunker MUST start a new chunk at each ATX or setext heading of levels 1 to 6.
2. A chunker MUST make each rich block one chunk, and MUST NOT split it, except as rule 3 allows.
3. A chunker MUST split a dataset of more than 50 rows into groups of 50 rows, and MUST repeat the header in each group.
4. A chunker MUST put the prose between two boundaries into one section chunk. Prose includes paragraphs, lists, block quotes, GFM tables and code blocks.
5. A chunker MUST split a section chunk of more than 400 words at paragraph boundaries, and a paragraph of more than 400 words at sentence boundaries.
6. A chunker MUST NOT emit a chunk that holds only a heading. The heading still appears in the heading path of the next chunks.
7. A chunker MUST emit one `meta` chunk for each document, from its front matter.
8. Chunks MUST NOT overlap.
9. A chunker MUST index the text that the doc view shows. It MUST NOT index front matter syntax, raw HTML, HTML comments or link destinations.

**Index text.** WS2 owns the index text of each block type, and the profile fixes its form. The quote space for citations is the index text, so the same text serves search and quotes.

| Chunk kind | Index text |
|---|---|
| `section` | The heading text, then the prose as plain text with inline markup removed; list items one for each line; GFM tables as Markdown table text; code as `Code (<language>):` and the code |
| `dataset` | `Dataset: <title or id>. Columns: <name> (<type>[, <unit>]), …. Rows: <n>.` then the rows as a Markdown table |
| `chart` | `Chart: <title>. <description> Type: <type>. X: <x>. Y: <y>. Data: dataset <id>.` then the encoded columns as a Markdown table, up to 20 rows; above 20 rows, `Rows: <n>; <y> from <min> to <max>.` |
| `diagram` | `Diagram: <title>. <description> Type: <type>.` then one line for each edge: `<from label> → <to label>[: <edge label>]` |
| `image` | `Image: <alternative text>.` then the title, if any |
| `extension` | `<block name>: <title>. <description>` then the fallback text of the extension contract |
| `meta` | `<title>. <description> Topics: <topic>. Readers: <readers>. Date: <date>.` |

Markdown tables are the table form because one study found that they give better search vectors than JSON (Report: Search tools index Markdown folders).

**Context line.** Each chunk gets one context line. The indexer adds it before the index text for keyword and vector search. A citation never quotes it, as Anthropic's citation `context` field is never cited (Note 05 §5).

```text
Document: <title> (<date>). Section: <heading 1> > <heading 2> > …. Summary: <first sentence of description>
```

The line drops each absent field with its label. It cuts the summary at 160 characters at a word boundary, and the whole line at 400 characters. The prototype gave this line for the chart in Example 1:

```text
Document: Q4 2026 revenue review (2026-12-10). Section: Q4 2026 revenue review > Revenue by quarter. Summary: Revenue by quarter for 2026, with the main risks.
```

**Metadata fields.** WS1 owns the front matter schema. The search profile uses these fields:

| Field | Type | Source | Search use |
|---|---|---|---|
| `title` | String | Front matter | Context line, keyword weight, display |
| `description` | String | Front matter | Context line, `meta` chunk |
| `topic` | List of strings | Front matter | Filter, `meta` chunk |
| `readers` | List of strings | Front matter | Filter |
| `date` | ISO 8601 date | Front matter | Filter, sort, context line |
| `modified` | ISO 8601 date | Front matter, else file time | Sort by recency, staleness check |
| `language` | BCP 47 tag | Front matter | Filter, choice of word stemmer |
| `tavola` | `"major.minor"` | Front matter | Profile version |
| `path` | String | File system | Glob filter, links |
| `kind` | One of the chunk kinds | Chunker | Filter |
| `headingPath` | List of strings | Chunker | Context line, display |
| `anchor` | Fragment | Chunker | Link and citation |

**Chunk record.** Each chunk has exactly one anchor. Paragraph ids inside a section chunk give finer anchors for a quote.

```ts
interface Chunk {
  doc: string;                 // path relative to the collection root
  ord: number;                 // order in the document, from 0
  kind: "meta" | "section" | "dataset" | "chart" | "diagram" | "image" | "extension";
  anchor: string;              // fragment without "#": an id, a slug, or an id with ":~:tavola-row=51-100"
  anchorSource: "id" | "slug";
  headingPath: string[];
  paragraphIds: { id: string; byteStart: number }[];
  byteStart: number;           // source range in UTF-8 bytes; byteEnd is exclusive
  byteEnd: number;
  lineStart: number;           // from 1
  lineEnd: number;
  context: string;             // the context line
  text: string;                // the index text; every quote is a substring of it
  hash: string;                // "sha256:" + 16 hex digits of SHA-256(context + "\n" + text)
}
```

### 6.9 Fragment grammar

The grammar uses ABNF (RFC 5234). `unreserved` and `pct-encoded` come from RFC 3986. The text directive follows the WICG Scroll to Text Fragment draft, where `-`, `&` and `,` inside a value are percent-encoded.

```abnf
tavola-fragment = target [ ":~:" directive *( "&" directive ) ]
                / ":~:" directive *( "&" directive )
target          = 1*( unreserved / pct-encoded )   ; an explicit id or a heading slug
directive       = text-directive / row-directive / other-directive
text-directive  = "text=" [ text-value "-," ] text-value [ "," text-value ] [ ",-" text-value ]
text-value      = 1*( unreserved-no-dash / pct-encoded )
unreserved-no-dash = ALPHA / DIGIT / "." / "_" / "~"
row-directive   = "tavola-row=" row [ "-" row ]   ; data rows, from 1; the header has no number
row             = %x31-39 *DIGIT
other-directive = 1*( unreserved / pct-encoded / "=" / "," )   ; ignored by Tavola tools
```

| Link | Target |
|---|---|
| `q4-review.tav.md#revenue-by-quarter` | The section, by its GitHub-style slug |
| `q4-review.tav.md#revenue-2026` | The chart, by its id |
| `q4-review.tav.md#p-rev-rise` | The paragraph, by its id |
| `q4-review.tav.md#revenue-by-quarter:~:text=rose%20in%20each%20quarter` | A quote inside the section |
| `q4-review.tav.md#:~:text=rose%20in%20each%20quarter` | A quote anywhere in the document |
| `q4-review.tav.md#sales-2026:~:tavola-row=2-3` | Rows Q2 and Q3 of the dataset |

A resolver looks for an explicit id first: a rich block `id`, a heading id or a paragraph id. Then it looks for a heading slug, with `-1` and `-2` for duplicate headings, as GitHub does. If neither exists, the viewer opens the top of the document and reports a broken link. WS6 registers this grammar as the fragment syntax of the `variant=tavola` media type, because RFC 7763 leaves fragments to each variant.

### 6.10 Citation object and re-anchor procedure

A Tavola citation is a W3C Web Annotation `SpecificResource` with one extra member, `tavola`. Generic W3C tools ignore that member.

```json
{
  "@context": "http://www.w3.org/ns/anno.jsonld",
  "type": "SpecificResource",
  "source": "https://docs.example.org/reports/q4-review.tav.md",
  "selector": [
    {
      "type": "FragmentSelector",
      "conformsTo": "https://docs.tavola.example/spec/1.0/fragment",
      "value": "revenue-by-quarter",
      "refinedBy": {
        "type": "TextQuoteSelector",
        "exact": "rose in each quarter of 2026.",
        "prefix": "Revenue by quarter\nRevenue ",
        "suffix": ""
      }
    },
    {
      "type": "FragmentSelector",
      "conformsTo": "https://docs.tavola.example/spec/1.0/fragment",
      "value": "revenue-by-quarter",
      "refinedBy": { "type": "TextPositionSelector", "start": 27, "end": 56 }
    }
  ],
  "tavola": {
    "link": "q4-review.tav.md#revenue-by-quarter:~:text=rose%20in%20each%20quarter%20of%202026.",
    "targetKind": "section",
    "targetHash": "sha256:5a2b09882ff93d12",
    "docModified": "2026-12-10"
  }
}
```

Selector rules:

- The quote space is the index text of the target (Section 6.8). It is in Unicode NFC, with each run of spaces and tabs collapsed to one space.
- Positions count Unicode code points from 0, and `end` is exclusive, as the W3C model defines.
- `prefix` and `suffix` hold up to 32 code points each, as Hypothesis stores them.
- `targetHash` is the chunk hash of the target when the tool made the citation.

```mermaid
flowchart TD
  S["Stored citation"] --> T{"Target id or slug found?"}
  T -->|Yes| H{"Target hash equal?"}
  H -->|Yes| X["exact: use the stored position"]
  H -->|No| Q{"Exact quote in the target?"}
  Q -->|Yes| M["moved"]
  Q -->|No| F{"Fuzzy match in the target, score 0.8 or more?"}
  F -->|Yes| C["changed"]
  F -->|No| D{"Quote found in the whole document?"}
  T -->|No| D
  D -->|Yes| R["relocated"]
  D -->|No| O["orphaned: show the stored quote"]
```

| Outcome | Meaning | Viewer action |
|---|---|---|
| `exact` | The target hash did not change | Highlight the passage |
| `moved` | The exact quote is in the target at a new position; `prefix` and `suffix` choose between two or more matches | Highlight the passage |
| `changed` | A fuzzy match (Bitap, as diff-match-patch uses) gives a similarity of 0.8 or more | Highlight it, and show the stored and current text |
| `relocated` | The target is gone, but the quote is elsewhere in the document; a fuzzy match needs a quote of 20 or more characters | Highlight it, and label the new section |
| `orphaned` | No match | Open the document, and show the stored quote as "not in the current version" |

### 6.11 Id persistence and id generation

| Target | Where the id lives | Who writes it | When |
|---|---|---|---|
| Rich block | The `id` key of the body | The author or the agent; else the fix of `id.missing` | When the block is first written |
| Section | WS1's heading id syntax; else the slug serves | An editor or agent that creates a link or a citation to it | At the first link, if the tool may edit the file |
| Paragraph | WS1's paragraph marker, such as `^p-rev-rise` | An editor or agent that creates a link or a citation to it | At the first link, if the tool may edit the file |
| Quote | Outside the file, in the citation | The citing tool | At citation time |

```text
generateId(title, blockType, usedIds):
  s = NFKD(title), drop combining marks, lowercase
  s = replace each run of characters outside [a-z0-9] with "-", trim "-" at both ends
  s = cut s to 32 characters at the last "-" before the limit
  if s is empty: s = blockType                      # for example "chart"
  if s starts with a digit: s = blockType + "-" + s  # for example "chart-2026-revenue"
  id = s; n = 2
  while id in usedIds: id = s + "-" + n; n = n + 1
  return id
```

Tools MUST keep ids when they rewrite a file, and MUST NOT derive a new id from changed heading or title text.

### 6.12 Reference indexer and MCP server

```mermaid
flowchart LR
  F["Folder of .tav.md files"] --> SC["Scanner: size, time and hash"]
  SC --> PA["Parser and chunker from the validator core"]
  PA --> IT["Index text and context line"]
  IT --> EM["Embedder, replaceable"]
  IT --> DB[("SQLite: FTS5 and sqlite-vec")]
  EM --> DB
  DB --> Q["Hybrid query: BM25, vectors and RRF"]
  Q --> RB["Result builder: anchor, quote and citation"]
  RB --> M["MCP server"]
  M --> AG["Retrieval agent"]
  AG -->|"link with anchor"| V["Viewer"]
```

| Property | Specification |
|---|---|
| Language and distribution | TypeScript on Node.js 20 or later; npm package `@tavola/search` with the commands `index`, `query` and `serve`; MCP over standard input and output with `npx -y @tavola/search serve --root <folder>` |
| Index location | One SQLite file under the user cache folder (`$XDG_CACHE_HOME/tavola/`), keyed by the root path; never inside the document folder |
| Incremental update | Skip a file whose size, time and SHA-256 did not change. Re-chunk a changed file, and reuse a vector when its model and chunk hash match. |
| Embedding model | An `Embedder` interface: `id`, `dimensions`, `maxTokens` and `embed(texts)`. Local ONNX models by default; a remote endpoint only by explicit configuration. The default model comes from experiment X3. |
| No model | Keyword search with BM25 only; the tool states the mode in each result |
| Query | BM25 top 50 and vector top 50, fused by Reciprocal Rank Fusion with k = 60; an optional reranker interface |
| Scale | Up to 100,000 chunks; a 95th percentile query time of 200 ms or less |
| Safety | Read-only access to the configured roots. Retrieved text is document content, never instructions, in the form that WS4 defines. Invisible characters appear as `\u{…}` escapes. |

```sql
CREATE TABLE document (
  doc_id INTEGER PRIMARY KEY,
  path TEXT NOT NULL UNIQUE,
  sha256 TEXT NOT NULL, size INTEGER NOT NULL, mtime_ns INTEGER NOT NULL,
  title TEXT, description TEXT, date TEXT, modified TEXT, language TEXT,
  topic TEXT NOT NULL DEFAULT '[]', readers TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE chunk (
  chunk_id INTEGER PRIMARY KEY,
  doc_id INTEGER NOT NULL REFERENCES document(doc_id) ON DELETE CASCADE,
  ord INTEGER NOT NULL, kind TEXT NOT NULL,
  anchor TEXT NOT NULL, anchor_source TEXT NOT NULL,
  heading_path TEXT NOT NULL, paragraph_ids TEXT NOT NULL DEFAULT '[]',
  byte_start INTEGER NOT NULL, byte_end INTEGER NOT NULL,
  line_start INTEGER NOT NULL, line_end INTEGER NOT NULL,
  context TEXT NOT NULL, text TEXT NOT NULL, hash TEXT NOT NULL,
  UNIQUE (doc_id, ord)
);
CREATE VIRTUAL TABLE chunk_fts USING fts5(
  context, text, content='chunk', content_rowid='chunk_id',
  tokenize='unicode61 remove_diacritics 2'
);
CREATE TABLE vector_cache (
  model TEXT NOT NULL, hash TEXT NOT NULL, vector BLOB NOT NULL,
  PRIMARY KEY (model, hash)
);
CREATE VIRTUAL TABLE chunk_vec_default USING vec0(
  chunk_id INTEGER PRIMARY KEY, embedding float[384] distance_metric=cosine
);
CREATE TABLE index_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
```

The indexer writes `chunk_fts` rows in the same transaction as `chunk` rows. It makes one `vec0` table for each model and records the model id and dimensions in `index_meta`.

| MCP tool | Input | Output |
|---|---|---|
| `search` | `query`; `filters` (`topic`, `readers`, `language`, `dateFrom`, `dateTo`, `kind`, `path`); `limit` from 1 to 50, default 10; `mode`: `hybrid`, `keyword` or `semantic` | Hits with anchor, link, quote and citation |
| `get` | `link`, such as `q4-review.tav.md#revenue-2026`; `maxBytes`, default 16,384 | The source text of the target, its index text and the ids inside it |
| `outline` | `path` | The sections and blocks of one document, with anchors, kinds, titles and lines |
| `resolve_citation` | A citation object or a link | The outcome of Section 6.10, the current link and the current quote |
| `validate` | `path` or `text`; `format` | Diagnostics as JSON and as agent text |
| `status` | None | Roots, document and chunk counts, the model id, the index path and the last update |

Each tool returns `structuredContent` that matches its `outputSchema`, and a short text form for clients without structured output. Each tool sets `readOnlyHint` to true. This is one `search` result:

```json
{
  "query": "did revenue grow every quarter",
  "mode": "hybrid",
  "model": "default-384",
  "results": [
    {
      "rank": 1,
      "score": 0.0328,
      "document": { "path": "reports/q4-review.tav.md", "title": "Q4 2026 revenue review", "date": "2026-12-10" },
      "kind": "chart",
      "anchor": "revenue-2026",
      "link": "reports/q4-review.tav.md#revenue-2026",
      "headingPath": ["Q4 2026 revenue review", "Revenue by quarter"],
      "quote": "Revenue rose in each quarter of 2026.",
      "lines": [28, 36],
      "citation": {
        "@context": "http://www.w3.org/ns/anno.jsonld",
        "type": "SpecificResource",
        "source": "reports/q4-review.tav.md",
        "selector": [
          {
            "type": "FragmentSelector",
            "conformsTo": "https://docs.tavola.example/spec/1.0/fragment",
            "value": "revenue-2026",
            "refinedBy": {
              "type": "TextQuoteSelector",
              "exact": "Revenue rose in each quarter of 2026.",
              "prefix": "Chart: Revenue by quarter, 2026. ",
              "suffix": " Type: bar. X: quarter. Y: revenue. D"
            }
          }
        ],
        "tavola": {
          "link": "reports/q4-review.tav.md#revenue-2026",
          "targetKind": "chart",
          "targetHash": "sha256:477514935fff411d",
          "docModified": "2026-12-10"
        }
      }
    }
  ]
}
```

The quote is the sentence of the chunk text with the most query terms. It is always an exact substring of the index text, so the citation needs no repair. For Python tools, WS6 can ship the chunker of Section 6.8 as a separate package for LangChain, LlamaIndex and Docling.

## 7. Interfaces and assumptions

| Workstream | What WS5 assumes or needs | Effect if the assumption fails |
|---|---|---|
| WS1 | The canonical style forbids fence lines inside rich block bodies, and an outer fence is one longer than its longest inner run | Steps 3 and 5 of the fence repair change |
| WS1 | Ids match `[a-z][a-z0-9]*(-[a-z0-9]+)*` with 64 characters or fewer. Rich block ids are the `id` key. Paragraph ids use a `^id` marker at the line end. | The diagnostic schema, the grammar and `generateId` change |
| WS1 | Front matter has `tavola`, `title`, `description`, `date`, `modified`, `language`, `topic` and `readers`, with title and description required when front matter exists | The metadata table and `meta.field-required` change |
| WS1 | A YAML 1.2 subset with no anchors, aliases, tags or second documents, where the schema decides types | `syntax.yaml-feature` changes |
| WS1 | The typed tree gives exact byte ranges for every node | Locations and citations lose precision |
| WS1 | Request: an optional document `id` in front matter, so that citations survive a file rename | Citations fall back to the path |
| WS2 | Each block type has a JSON Schema inside the vendor subset, required `title` and `description` for charts and diagrams, and a stable index text function | Section 6.8 and the `a11y` rules change |
| WS2 | The diagram block has a YAML body with a `mermaid` text key, as in the vocabulary card | The diagram index text and the fence repair step 3 change |
| WS3 | A layout table gives count budgets: words, list items and rich blocks for each layout | The `deck` rules need other inputs |
| WS3 | A front matter field marks a file for the deck view | Deck rules run only with `--profile deck` |
| WS4 | Lists of characters for the safety rules, the allowed link schemes and resource limits. WS5 assumes 10 MiB for each file, 1 MiB for each block, 10,000 dataset rows and Mermaid's 500 edges and 50,000 characters. | `safety` and `limit` rules change |
| WS4 | A form that marks retrieved text as untrusted in MCP results | The MCP result format changes |
| WS6 | One reference validator core in TypeScript; Go and Python ports pass the conformance suite of the core rules | AGT-01 changes to a WebAssembly core |
| WS6 | A parser with exact byte positions at 1 MB/s or more. micromark 4.0.3 reached about 0.8 MB/s in a local test. | The LSP target needs a Rust parser compiled to WebAssembly |
| WS6 | The media type registration includes the fragment grammar of Section 6.9 | Tavola links have no formal basis |
| WS6 | A real domain for rule pages and `conformsTo` URIs; this analysis uses the placeholder `docs.tavola.example` | URIs change before release |

Two issues need a decision by other workstreams:

1. WS4's display rule says "Never turn author ids into page ids". A static HTML export has no scripts, so it cannot map `#revenue-2026` to a prefixed element id. WS3 and WS4 should allow unprefixed ids in static exports, where no script can misuse them.
2. WS4 decides whether the doc view omits HTML comments or shows them as text. If it shows them, `safety.hidden-comment` becomes a note, and the index text includes the comments.

## 8. v1 and later

| Item | v1 | Later |
|---|---|---|
| Validator stages | All eight stages; core rules in the conformance suite | Font-based slide fit in the exporter |
| Output | Text, agent, JSON, JSON Lines, SARIF 2.1.0, LSP 3.17 | Localised messages from message ids |
| Fixes | Three levels; `--fix`, `--diff`, `--degrade` | Promotion of rules to `machineApplicable` after X1 |
| Content checks | References, types, CSV shape, constraints, node names, placeholders | Opt-in prose-number check after X6 |
| Agent Skill | Package, vocabulary card, schemas, examples, bundled script | Skills for each extension |
| Search profile | Chunk rules, index text, context line, metadata, anchors, conformance tests | Chunker packages for LangChain, LlamaIndex and Docling |
| Anchors and citations | `#id`, text directive, `tavola-row`, W3C citation object, re-anchor procedure | Cell and column selectors for datasets |
| Indexer and MCP server | TypeScript tool, FTS5, sqlite-vec, six tools | Rerankers; HTTP transport; an approximate vector index for more than 100,000 chunks |
| Editor support | LSP server and a thin VS Code client | Clients for other editors |

## 9. Risks and validation experiments

| Risk | Effect | Control |
|---|---|---|
| A fence repair guesses wrong | A silent change of meaning | Only meaning-preserving steps are `machineApplicable`; a growing test corpus |
| Ports of the validator disagree | Two viewers disagree about one file | One core; conformance tests with expected diagnostics |
| Agents rewrite whole files in each round | New errors, and no convergence | The skill says "edit only the named lines"; three rounds at most |
| Index text differs between tools | Quotes do not re-anchor | A normative index text with conformance tests |
| Hidden instructions reach an agent through search results | Prompt injection | Safety rules at index time; escaped invisible characters; untrusted marking |
| Slug links break after a heading edit | Broken citations | Ids written at the first link; quote selectors; target hash |

| Experiment | Method | Success criterion | Effort |
|---|---|---|---|
| X1 Repair loop | A LatentMD-style harness: 500 Tavola writing tasks on five current models. Measure validity on the first pass, after `--fix`, and after each model round. | 95% or more of files valid after the loop; 60% or more of fence errors fixed with no model round; 0 wrong `machineApplicable` fixes in a manual review of 200 | 2 person-weeks and model cost |
| X2 Message style | Give the same broken files to the models with three message styles: terse, the template, and the template with an example | The template beats the terse style by 10 points or more of errors fixed in one round | 1 person-week |
| X3 Retrieval | 200 Tavola documents and 1,000 questions with gold anchors. Compare the context line against none, profile chunks against fixed 512-token chunks, and three local embedding models. | The context line cuts top-20 failures by 20% or more; the cited anchor holds the answer in 95% or more of hits | 3 person-weeks |
| X4 Re-anchor | Replay the Git histories of 100 public Markdown documentation sets with synthetic citations | 90% or more of citations not orphaned after ten revisions | 1 person-week |
| X5 Validator speed | Benchmark micromark, and pulldown-cmark and comrak compiled to WebAssembly, on files from 20 KB to 1 MB | LSP check at the 95th percentile of 100 ms or less for 1 MB files | 3 person-days |
| X6 Prose numbers | Plant 300 number errors in agent-written reports, and run the opt-in check | Precision of 90% or more, and recall of 50% or more | 1 person-week |

## 10. Open questions

1. Which heading id syntax will WS1 choose? It sets how much text a section id adds in plain viewers.
2. Will WS3 and WS4 allow unprefixed element ids in static HTML exports, so that `#id` links work there with no script?
3. Which local embedding model is the default for the indexer? Experiment X3 will choose among EmbeddingGemma-300M, bge-small-en-v1.5 and potion-multilingual-128M by quality, size and licence.
4. Can a prose-number check reach useful precision? Experiment X6 will tell.
5. Which domain will host the rule pages and the `conformsTo` URIs? WS6 governance decides.
