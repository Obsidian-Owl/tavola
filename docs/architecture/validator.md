# Validator, fixes and agent tools

> **Summary**
> - **What:** the validator stages, the diagnostic and its fixes, the message format, fence repair, the Agent Skill and the agent view.
> - **Who:** implementers of the validator, the language server and agent tools; agents and people who read diagnostics.
> - **Decision:** one validator in `@tavola/core` runs eight ordered stages behind every tool. Each diagnostic has a stable rule id and exact byte positions.

**Status:** current. **Read next:** [rule registry](../spec/rules.md), [diagnostic object](../spec/diagnostic.md), [format](format.md), [search and citations](search-and-citations.md).

## 1. Stages

The validator is in `@tavola/core`. It runs the eight stages in order. Each rule belongs to one stage, except the two rules after the table.

| # | Stage | Input | Checks | Skip rule for later stages | Viewer runs it |
|---|---|---|---|---|---|
| 1 | Parse | Bytes | UTF-8, size limits, CommonMark and GFM tree with byte positions, front matter, fences, asset section | A file that is not valid UTF-8 (`syntax.encoding`) skips stages 3 to 5. Open item [O33](open-items.md) decides what the viewer shows. | Yes, for fallback |
| 2 | Structure | Tree | Front matter fields, block names, id syntax and uniqueness, raw HTML, deck marker and layout syntax | A block with an unknown or undeclared name skips stages 3 to 5 | Yes, for fallback |
| 3 | Schema | Block bodies, front matter, theme files | Tavola YAML, the JSON Schema of the block type or the theme, theme contrast (C67), the Mermaid subset | A body that does not parse skips stages 4 and 5. So does a body that fails its schema, except where the [one problem, one id](../spec/rules.md#rule-ids) table gives the failure to a `content` rule. | Yes, for fallback |
| 4 | References | Typed blocks | Datasets, columns, anchors, assets, declared data sources, extension pins | A broken reference skips stage 5 for that block | Yes, for fallback |
| 5 | Content | Typed data | CSV shape, table cell types, chart sense, fill markers | None | Yes, for fallback |
| 6 | Safety | Raw text and tree | Unicode controls, link schemes, deceptive links, hidden content, limits | None. The validator always runs this stage. | Yes, for fallback |
| 7 | Accessibility | Tree | Descriptions and alternative text | None | Only when the reader opens the problem panel |
| 8 | Deck fit | Tree and layout table | Count budgets, layout fit, slide titles, notes | None. `tavola check` runs it only with `--profile deck`. | Only in the deck view, when the reader opens the problem panel |

- A node that fails a stage skips the later stages that depend on it. So one error does not give a chain of later errors.
- Stage 2 skips the key and id checks of a front matter or a block body that does not parse. Stage 3 reports only `schema.body-parse` for it ([one problem, one id](../spec/rules.md#rule-ids)).
- This table is the one home of when a viewer runs stages 7 and 8.
- The safety stage reads the raw text as well as the tree. A parse error cannot hide a control character.
- Open item O3 decides whether a front matter key also turns on stage 8.
- `limit.exceeded` has no set stage. The stage that meets the limit reports it.
- `export.alt-absent` comes from the PDF exporter, not from `tavola check` ([themes and PDF](themes-and-pdf.md#5-pdf-export)).
- v1 checks are deterministic. A check that needs a language model or a guess stays out of conformance. v1 does not check numbers in prose against the data. A later release MAY add that check as an opt-in note, if a test meets the precision target in [pins](pins.md#10-resource-limits).

## 2. Where the validator runs

Each tool in this table calls the same validator in `@tavola/core`, so each tool reports the same diagnostics.

| Tool | Output | Fixes | Configuration |
|---|---|---|---|
| CLI `tavola check` | `text`, `agent`, `json`, `jsonl` or `sarif` | `--fix`, `--diff` | Flags and `tavola-check.json` |
| Language server `tavola lsp` | LSP diagnostics, for changed blocks only | Quick fixes and `source.fixAll.tavola` | Editor settings and `tavola-check.json` |
| CI step `tavola check --format sarif` | SARIF and an exit code | None | `tavola-check.json` |
| MCP tool `validate` | JSON and agent text | None | Server configuration |
| Agent Skill script | `agent` | `--fix` | Skill defaults |
| Viewer | Fallback decisions and a problem panel | None | Viewer policy |

A CI job installs the `tavola` binary and runs `tavola check` ([implementation](implementation.md#34-validate-a-file-from-python-or-go)). The exit codes below tell the job to pass or fail.

The language server prefers pull diagnostics (`textDocument/diagnostic`). It falls back to `textDocument/publishDiagnostics`. The speed targets for the CLI and the language server are in [pins](pins.md#9-time-budgets).

The [CLI table](implementation.md#32-the-binary) lists every `tavola` subcommand. The synopsis below gives the validator commands.

```text
tavola check [options] <path>...        files, folders, or "-" for standard input
  --format text|agent|json|jsonl|sarif  default: text
  --fix                                 apply machineApplicable fixes in place, in passes
  --diff                                print the fixes as a unified diff, and change nothing
  --degrade                             replace each rich block that still has errors with its fallback
  --fail-on error|warning|note          default: error
  --profile doc|deck                    default: doc, until open item O3 closes
  --config <file>                       default: tavola-check.json in the nearest parent folder
  --base <git-ref>                      compare ids with a base revision (rule id.removed)
  --max-diagnostics <n>                 default: the pins limit for agent, no limit for other formats
tavola lsp                              LSP server on standard input and output
tavola rules [--format json|sarif]      print the rule registry
tavola explain <rule>                   print the long help for one rule

Exit codes
  0  no diagnostic at or above the --fail-on severity
  1  one or more diagnostics at or above the --fail-on severity
  2  usage or configuration error, or an input path that cannot be read
  3  internal error in the validator (the report names the stage)
```

## 3. Diagnostics

Each diagnostic has a rule id, a severity, a message and a location. It MAY also have related locations, help, the URL of a rule page, fixes and a fingerprint. [Diagnostic object](../spec/diagnostic.md) gives the field rules and the mappings to LSP and SARIF. [Pins](pins.md#3-standards) gives the LSP and SARIF versions. The [diagnostic schema](../spec/schemas/diagnostic.schema.json) checks the shape of a diagnostic.

- The location gives UTF-8 byte offsets as the canonical position. It also gives 1-based lines, columns in Unicode code points, a block id and a JSON Pointer into the block body.
- [The rule registry](../spec/rules.md#rule-ids) is the only list of rule ids. It gives the form of a rule id, such as `ref.column-unknown`, and the full trigger of each rule.

| Severity | Meaning |
|---|---|
| `error` | The file does not conform. A conformant viewer shows a fallback for the affected block. |
| `warning` | The file conforms, but it shows a sign of an error, a safety risk or an accessibility gap. |
| `note` | Advice. |

**Configuration.** Configuration MAY raise any rule. It MAY turn off a warning or a note. It MUST NOT lower an error of the conformance set, which [rules](../spec/rules.md#rule-ids) defines and the conformance suite tests. Only tool configuration can change a rule, never the document.

**Newer minor version.** A file can declare a newer minor version than the validator supports. In such a file, the rules that [rules](../spec/rules.md#files-of-a-newer-minor-version) lists report `note`, and `syntax.block-unknown-newer` reports each undotted block name that the validator does not know. `syntax.block-unknown-newer` follows [packaging](packaging.md#5-unknown-content-and-fallback). The declared version is not configuration, so the conformance set stays the same.

## 4. Fixes

A fix has one of three fix levels.

| Fix level | Meaning | Who applies it |
|---|---|---|
| `machineApplicable` | The edit keeps the meaning that the file shows, or makes an implicit CommonMark result explicit. | `tavola check --fix`, with no review |
| `maybeIncorrect` | The edit is a guess, such as a typo correction, so it needs review. | A person or an agent, after review |
| `hasPlaceholders` | The edit inserts a `{{fill: …}}` fill marker. In YAML, the marker is a double-quoted string, `"{{fill: …}}"`, and a list gets a block list with the marker as its one entry. The rule `content.fill-marker` keeps the file invalid until the author replaces it. | A person or an agent, who then fills it |

- The [diagnostic object](../spec/diagnostic.md#field-rules) gives the rules for the edits of a fix.
- `--fix` runs passes up to the fix pass limit in [pins](pins.md#10-resource-limits). Each pass applies the fixes that do not overlap, then checks the file again.
- `--degrade` replaces each rich block that still has errors with its plain Markdown fallback.

## 5. Messages

Every rule writes its message to one template, so an agent can act with no documentation lookup.

| Entry | Template | Limit |
|---|---|---|
| `message` | `<Subject with its name> <problem phrase> <detail>.` | One sentence in the present tense, within the message word limit in [pins](pins.md#10-resource-limits) |
| `help` | `<Imperative verb> <object>.`, or `<Imperative verb> <object>: <valid values, nearest first>.` | One sentence, within the help word limit and the value count limit in [pins](pins.md#10-resource-limits) |
| Literal text | Backticks around each id, key, value or syntax from the file, exactly as written | — |
| Problem phrases | `has no`, `is not closed`, `appears twice`, `is not allowed`, `needs`, `is longer than`, `has more … than`, `is not valid` | No other phrase in a rule of the conformance set |
| Banned | "invalid" alone, "illegal", "you", blame, a rule id as the only help | — |

The registry tests check the length and the words of each message.

**Agent format.** The `agent` format gives each diagnostic three or four lines. It sorts errors first, then other diagnostics by position. It stops at `--max-diagnostics`, which has the agent diagnostics limit in [pins](pins.md#10-resource-limits) as its default. It joins repeats of one rule in one block into one line with a count. The [diagnostic object](../spec/diagnostic.md#agent-format) shows an example.

## 6. Fence repair

Fence repair corrects wrong fence boundaries in six deterministic steps, before any language model round. It works on the lines of one block container: the document, a block quote or a list item. [Format §4](format.md#4-rich-blocks) defines a fence. A bare fence has no info string.

[Rules](../spec/rules.md#fence-rules) gives the trigger and the fix level of each rule in this table. `--fix` applies the `machineApplicable` repairs (§4), and §7 gives the repair loop of an agent.

| Step | Condition | Edit | Rule |
|---|---|---|---|
| 1 Wrapper | The wrapper test below is true | Delete both fence lines, and any plain prose of up to three lines outside them | `fence.document-wrapper` |
| 2 Intent pairs | Always | No edit. Pair the fence lines by intent, as below. | — |
| 3 Rich block closer | A rich block with a YAML body holds a fence line | Find the latest blank line before that fence line where the body still parses as a YAML mapping. Insert a closing fence there. | `fence.unclosed` |
| 4 Stray close | The only open fence is a bare fence on the last line, and a Markdown example closed earlier at depth 0 | Lengthen the opening fence of the example to one more than the longest inner run. Close the example at the end of the file. | `fence.premature-close` |
| 5 Collision | A pair holds a fence line of the same character that is as long as the pair's fences or longer | Set both fences of the pair to one more than the longest inner run. Work from the innermost pair out. | `fence.length-collision` |
| 6 End of file | A fence is still open at the end of the file | Append a closing fence of the same character and length | `fence.unclosed`, at the end of the file |

**Wrapper test.** The first non-blank line is a fence with the info string `markdown`, `md`, `tavola` or none. The last non-blank line is a bare fence of the same character, as long or longer. Front matter starts the inner text, or a heading starts it and no text is outside.

**Intent pairs.** A fence with an info string opens a nesting level. A bare fence closes the top nesting level if its character matches and it is as long or longer. Else it opens a nesting level.

**Re-parse check.** After the steps, the validator parses the result again. It offers the fix only if no fence stays open and no new diagnostic appears. Else it reports the problem with no fix.

- Each step reports a diagnostic, so the agent learns which pattern it broke.
- Fence repair is idempotent: a second run on its output finds nothing.
- Fence repair never changes a file that has correct fences.
- A viewer MAY apply step 6 in memory to streamed text, so it can show output early.

**Examples.** Each example numbers the lines, and shows the agent output beside the repaired text. The block bodies are short.

Step 3. The `chart` block has no closing fence, so the `dataset` fence line is inside its body. The repair closes the chart at the blank line:

`````text
    Before                    After
 1  ```chart                  ```chart
 2  id: revenue-q4            id: revenue-q4
 3  type: bar                 type: bar
 4  data: sales               data: sales
 5  x: quarter                x: quarter
 6  y: revenue                y: revenue
 7                            ```
 8  ```dataset
 9  id: sales                 ```dataset
10  …                         id: sales
11  ```                       …
12                            ```
`````

Step 4. The Markdown example closes at line 3, so the bare fence on the last line stays open. The repair moves both fence lines into the example:

`````text
    Before                    After
 1  ```markdown               ````markdown
 2  A fence line alone:       A fence line alone:
 3  ```                       ```
 4  ```                       ```
 5                            ````
`````

Step 5. The `python` block closes the Markdown example early. The repair makes the outer pair one backtick longer than the inner run:

`````text
    Before                    After
 1  ```markdown               ````markdown
 2  Example:                  Example:
 3  ```python                 ```python
 4  print("hi")               print("hi")
 5  ```                       ```
 6  ```                       ````
`````

## 7. Agent Skill

The Agent Skill gives an agent the vocabulary, the schemas and the validator in one package. It uses the open Agent Skills format.

```text
tavola/                             skill name: tavola (matches the folder name)
├── SKILL.md                        when to use, workflow, repair loop, guidance for agents that read files
├── references/
│   ├── vocabulary-card.md          every v1 block with a minimal valid example
│   ├── chart.md                    fields, one complete example, common mistakes
│   ├── dataset.md
│   ├── mermaid.md
│   ├── front-matter.md
│   ├── deck.md                     slide rules and markers
│   ├── citations.md                anchors, quotes and MCP tools, for retrieval agents
│   └── rules.md                    rule id and one-line fix, generated from the registry
├── assets/
│   ├── *.schema.json               JSON Schemas of the blocks and the front matter
│   ├── report.tavola.md            complete examples in block-style YAML
│   └── deck.tavola.md
└── scripts/
    └── tavola-check.mjs            the CLI as one bundled file, with no network
```

| Entry | When the agent loads it |
|---|---|
| `name` and `description` | At start, for all skills |
| Skill main files: the `SKILL.md` body and `references/vocabulary-card.md` | When the skill activates |
| Each other reference file | On demand |
| Each example file | On demand |
| Schemas and the script | Tools read them, not the language model |

- The [token budget](pins.md#10-resource-limits) of each Skill file and the [Node.js floor](pins.md#4-runtimes) of the script are in the pins.
- The release pipeline counts language model tokens with the tokenisers that [pins](pins.md#10-resource-limits) names. It fails the release if the Skill main files are over their budget. A smaller vocabulary is the remedy for an overrun.
- The examples use block-style YAML only. A `mermaid` example comes first, because only that block holds its id in a header.
- `SKILL.md` also tells agents that read Tavola files to treat document text as data, as the provenance envelope in [security §8](security.md#8-hidden-content-and-agent-input) states.

**Syntax traps.** Agents make five syntax errors most often: the syntax traps. Four of them have a rule id. The Skill examples avoid them, and EXP-01 tests each one. The table gives the rule that reports each trap.

| Trap | What goes wrong | Rule id |
|---|---|---|
| Flow mappings | A title with `, ` or `: ` breaks a flow mapping in a body | None: writer rule W21 ([format](format.md#11-canonical-writer-rules)) and block-style examples |
| The `mermaid` id header | `mermaid` keeps its `id` in a `---` header, and every other block keeps it in the body | `id.missing`, with a fix that adds the header |
| A decorative thematic break | A `***` or `---` line that is only a visual rule starts a continuation slide | `deck.break-empty` |
| A moved section marker | Text between the heading and an empty marker block removes its section scope | `deck.marker-empty`, or `deck.layout-position` for `layout` |
| A title-only slide | All the prose of a slide goes to the notes | `deck.statement-slide` |

**Repair loop.** The agent runs `tavola check --format agent`, and `--fix` applies the `machineApplicable` fixes. Then the language model gets repair rounds, up to the repair round limit in [pins](pins.md#10-resource-limits). The loop stops early when a round does not reduce the error count. After the last round, the agent runs `--degrade` and reports the rest to a person.

## 8. Agent view

Agents get the agent view of a file. They never get the file bytes themselves.

- The agent view holds the text that the doc view shows.
- The agent view shows each hidden carrier as the [hidden content table](security.md#8-hidden-content-and-agent-input) says: a marker, a label or the text unchanged.
- The agent view skips the asset section.
- For an extension block, the agent view holds its block name, `title`, `description` and the scene text strings. If the module is absent or fails, the agent view has no scene text.
- `@tavola/core` makes the agent view without scene text, because it never runs a module. The indexer adds the scene text of each extension block ([search and citations §2.3](search-and-citations.md#23-index-text-of-an-extension-block)).
- The MCP `get` tool and the chunker use the form of the indexer. The search profile chunks only the agent view ([search and citations](search-and-citations.md#21-search-chunk-rules)).
- The agent view is a conformance output of the Indexer class, with tests.

## Decisions

| Id | Title |
|---|---|
| [AGT-01](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | One validator, eight ordered stages, every tool |
| [AGT-02](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | One diagnostic object with byte offsets |
| [AGT-03](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Stable `category.name` rule ids in one registry |
| [AGT-04](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Three fix levels; only safe fixes are automatic |
| [AGT-05](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | One message template and an agent format |
| [AGT-06](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Six-step fence repair, then a re-parse check |
| [AGT-07](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Deterministic reference, type and data checks |
| [AGT-08](decision-register.md#05-agent-authoring-validation-and-retrieval-agt) | Agent Skill with a capped repair loop |
| [SEC-16](decision-register.md#04-security-and-trust-sec) | Hidden text visible and labelled |
| [C18](conflict-log.md) | One fence repair procedure |
| [C60](conflict-log.md) | Rule registry and deck model corrections |
| [C67](conflict-log.md) | Theme contrast in validator stage 3 |

## Why this design

One validator in `@tavola/core` means that the editor, CI, the viewer and the agent get the same result for one file. Byte offsets and JSON Pointers let an agent make an exact edit. Stable readable ids let a CI job keep a list of accepted diagnostics, and agents can name them in prompts. The fix levels stop silent changes of meaning.

Six deterministic steps repair the fence errors of §6 with no language model round. The LatentMD study found a wrong fence boundary in 38.0% of valid agent outputs. A short message template lets an agent act from the message alone. A capped repair loop limits cost. In the VisCoder2 benchmark, three repair rounds raised the Vega-Lite pass rate of GPT-4.1 from 84.5% to 96.1%.

## Read next

- [Rule registry](../spec/rules.md): every rule id, its severity, stage and home.
- [Diagnostic object](../spec/diagnostic.md): the schema and the LSP and SARIF mappings.
- [Format](format.md): the fence, id and front matter rules that the validator checks.
- [Search and citations](search-and-citations.md): search chunks, fragments and the MCP server.
