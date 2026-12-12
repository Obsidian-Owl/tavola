# Agent authoring reliability and retrieval: making Tavola easy for agents to write, search, quote and cite

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


State of the evidence as of 10 December 2026. "(summary only)" marks a source seen only through an abstract or search-result summary, not read in full.

## 1. Authoring reliability: which formats LLMs generate reliably, and what schemas, grammars and examples contribute

### Takeaway
Strong models generate familiar formats (Markdown, JSON, YAML, CSV) with high content-level accuracy. Markdown fails at the syntax-boundary level, though. Fences nested inside fences break in roughly 4 of 10 otherwise-correct outputs, and prompt hints or one-shot examples only partly help. Grammar-constrained decoding gives guaranteed syntax only for JSON Schema in vendor APIs. It does not guarantee correct values, and it does not cover Markdown. Niche or novel syntaxes (TOML for small models, TOON, Mermaid) are markedly less reliable than familiar ones.

### Cited Findings

**Prompt format affects performance, and no format is best for every model**
- He et al. (Microsoft, arXiv Nov 2024) compared plain-text, Markdown, JSON and YAML prompt templates on GPT-3.5 and GPT-4 models. The benchmarks were MMLU, NER Finance, HumanEval, FIND, CODEXGLUE and HumanEval-X. GPT-3.5-turbo's performance "varies by up to 40%" on a code-translation task depending on the template. The authors conclude there is "no single format excelling universally." — [arXiv abstract](https://arxiv.org/abs/2411.10541); [full text](https://arxiv.org/html/2411.10541)
- The best format was model-specific:
  - GPT-3.5 variants peaked with JSON on MMLU (59.7) and HumanEval (59.8).
  - GPT-4-1106-preview peaked with Markdown on MMLU (81.2) and HumanEval (86.6).
  - GPT-4-32k-0613's HumanEval score ranged from 21.95 (JSON) to 76.2 (plain text).

  — [full text](https://arxiv.org/html/2411.10541)
- Consistency across templates was low for GPT-3.5. At temperature 0 on MMLU, it gave the same answer under Markdown and JSON templates only 16% of the time. GPT-4 models were more robust (coefficient of mean deviation below 0.036 for GPT-4-1106-preview). Only GPT models were tested, and HTML and XML were excluded. This study is about the format of the prompt (input), not of generated output. — [full text](https://arxiv.org/html/2411.10541)
- An October 2025 test by Improving Agents on how well a model reads tables asked 1,000 questions across 11 formats:
  - Markdown key-value ("Markdown-KV") scored highest at 60.7%, followed by XML at 56.0% and natural language at 49.6%. CSV scored 44.3%.
  - Markdown-KV used the most tokens.
  - The test used one dataset and one small GPT-4.1 variant, and sources disagree on which variant.

  — [GIGAZINE report](https://gigazine.net/gsc_news/en/20251007-ai-table-format) (secondary)

**Format restrictions and reasoning: contested results**
- Tam et al. ("Let Me Speak Freely?", arXiv Aug 2024; EMNLP 2024 Industry track) report a "significant decline" in LLM reasoning under format restrictions such as JSON or XML. Stricter constraints generally caused more degradation on reasoning tasks. — [arXiv](https://arxiv.org/abs/2408.02442); [ACL Anthology](https://aclanthology.org/2024.emnlp-industry.91)
- dottxt's rebuttal re-ran three tasks with Llama-3-8B-Instruct and found structured output at least as good as unstructured:

  | Task | Unstructured | Structured |
  |---|---|---|
  | GSM8K | 0.77 | 0.78 |
  | Last Letter | 0.73 | 0.77 |
  | Shuffled Objects | 0.41 | 0.44 |

  It attributed the original gap to three causes: mismatched prompts, a JSON-mode prompt that never showed the schema, and an LLM-based answer parser. It recommends putting a reasoning field before the answer and including the schema plus a matching example in the prompt. — [dottxt, "Say What You Mean"](https://blog.dottxt.ai/say-what-you-mean.html)
- An independent replication found that the rebuttal's result held for Llama-3-8B but not for GPT-4o-mini. — [Dylan Castillo](https://dylancastillo.co/posts/say-what-you-mean-sometimes.html) (summary only)
- "Thinking Before Constraining" (arXiv Jan 2026, revised May 2026, listed as EMNLP) lets the model reason freely and switches to constrained decoding only after a trigger token. It reports accuracy gains of up to 27% over natural generation. — [arXiv](https://arxiv.org/abs/2601.07525)

**Structured-output benchmarks**
- StructEval (arXiv May 2025; v3 April 2026) covers 18 formats and 44 task types, and evaluates 12 models.
  - The 5 text formats are JSON, CSV, TOML, XML and YAML.
  - The 13 renderable formats include Markdown, Mermaid, HTML, React, SVG, LaTeX, TikZ, Typst and Vega.
  - Best average: GPT-4o at 76.02. o1-mini scored 75.58. The best open model was Qwen3-4B at 67.04.

  — [arXiv full text](https://arxiv.org/html/2505.20139v2); [abstract](https://arxiv.org/abs/2505.20139)
- StructEval per-format results:
  - JSON: above 85 for most models (GPT-4o 99.36).
  - CSV: reaches 100.
  - YAML: mostly high (Gemini-1.5-pro 97.58).
  - Markdown: about 92–94 for the top models. Text→Markdown is among the easiest tasks (above 0.95).
  - TOML: very weak for small open models (Llama-3.1-8B 6.76, Phi-3-mini 0.00).
  - Mermaid: best 43.46 (GPT-4.1-mini), and most models scored below 15. Every model scored below 0.5 on Text→Mermaid.

  — [arXiv full text](https://arxiv.org/html/2505.20139v2)
- JSONSchemaBench (arXiv Jan 2025) uses 10,000 real-world JSON schemas to compare constrained-decoding frameworks: Guidance, Outlines, llama.cpp, XGrammar, OpenAI and Gemini. It measures efficiency, coverage of constraint types and output quality. — [arXiv](https://arxiv.org/abs/2501.10868)
- SOB (arXiv April 2026) finds near-perfect schema compliance, but correct values are much rarer. Best exact leaf-value accuracy was 83.0% from text sources, 67.2% from images and 23.7% from audio. — [arXiv](https://arxiv.org/abs/2604.25359) (summary only)
- "Why Does Structured Output Fail?" (arXiv Oct 2026) ran 3,997 attempts with Pydantic schemas enforced only through the prompt, across nine OpenAI and Anthropic configurations.
  - The most common failure was JSON wrapped in a Markdown code fence.
  - Of 681 fenced failures, only 48.0% passed validation once the fence was removed. Most of the rest also broke field-length limits.
  - Retrying with validation-error feedback was proposed but not tested.

  — [arXiv](https://arxiv.org/abs/2610.33949)
- A January 2026 benchmark compared TOON (Token-Oriented Object Notation) with JSON, XML and YAML. TOON gave "markedly more compact outputs and lower emissions, but lower structural correctness when models lack native support." Larger models narrowed the gap. — [arXiv PDF](https://arxiv.org/pdf/2601.12014)
- MDEval (arXiv Jan 2025; WWW 2025) is a benchmark of about 20,000 instances measuring the "Markdown Awareness" of generated text. It correlates with human judgments at Spearman 0.791. Fine-tuning weaker open models on its data brings them close to GPT-4o. — [arXiv](https://arxiv.org/abs/2501.15000)

**Markdown-specific failures: fence boundaries (LatentMD, arXiv September 2026)**
- Scope: 4,179 prompts across 9 LLMs, including GPT-4o, Gemini-2.5-Flash, Claude-Sonnet-4, Llama-3.1-70B, Qwen3-32B and Gemma-3-27B, for about 37,600 generations. — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
- Headline result: 38.0% of valid outputs were "content-correct but boundary-broken" when checked against CommonMark 0.31.2. Among content-correct outputs, 57.2% failed boundary checks. — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
- Error taxonomy: premature closure, unclosed fence, and latent delimiter collision. — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
- Cause: failures come mainly from "same-family symmetric-delimiter collisions" (``` inside ```), not from nesting itself. — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
  - Switching the outer fence from backticks to tildes raised the boundary-correct rate from 7.2% to 37.0%.
  - Requiring a 4-character outer fence raised it from 10.3% to 32.4%.
- Wrapping behavior: — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
  - Unprompted, models wrapped about 37% of whole responses in a fence.
  - 19.0% of responses ignored an explicit "do not wrap" instruction.
  - When a full-response wrapper was required, boundary failure reached 95.5%.
- Prompting only partly helps: — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
  - The instruction "use at least 4 backticks for the outermost fence" cut mean failure from 96% to 65%.
  - A general rule ("outer fences must use more characters than inner fences") cut 23 percentage points.
  - A one-shot example of correct nesting cut only 8 points.
  - Most models almost always used a 3-backtick outer fence. Only GPT-4o adapted fence length non-trivially.
- Across models and formats: — [arXiv PDF](https://arxiv.org/pdf/2609.06993v1)
  - Claude-Sonnet-4 had the highest content correctness (93.0%) and 30.6% latent failures. GPT-4o: 80.0% and 43.3%. Gemini-2.5-Flash: 76.1% and 49.9%. Gemma-3-27B: 76.0% and 73.8%.
  - JSON, whose delimiters are asymmetric, parsed 100% of the time across all models and nesting depths.
  - Python triple-quoted strings failed in an analogous way.
  - Neither scale nor frontier status removed the failure.
  - The same bug has been filed against OpenAI ChatKit, Google Gemini CLI and VS Code.

**Grammar-constrained decoding in vendor APIs**
- OpenAI Structured Outputs (6 August 2024): — [OpenAI](https://openai.com/index/introducing-structured-outputs-in-the-api/)
  - gpt-4o-2024-08-06 with Structured Outputs scored 100% on complex JSON-schema-following evals, against below 40% for gpt-4-0613. Training alone reached 93%.
  - Each schema is compiled to a context-free grammar, and invalid tokens are masked at every step.
  - First use of a schema adds latency: typically under 10 seconds, up to about a minute.
  - Only a subset of JSON Schema is supported. It does not prevent errors in values, and output can be cut off at `max_tokens`.
- llguidance's changelog lists "LLGuidance shipped in OpenAI for JSON Schema" (2025-05-20) and cites about 50 μs of CPU per token for a 128k-token vocabulary. — [guidance-ai/llguidance](https://github.com/guidance-ai/llguidance) (summary only)
- Anthropic structured outputs, as of December 2026: — [Claude docs, structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs)
  - Marked "stable" on the Claude API, Amazon Bedrock, Google Cloud and Microsoft Foundry.
  - Two modes: JSON outputs (`output_config.format` with `json_schema`) and strict tool use (`strict: true`).
  - Constrained decoding "guarantees schema-valid output without retries."
  - Not supported: recursive schemas, `oneOf` and `not`.
  - `additionalProperties` must be `false`, and `minItems` may only be 0 or 1.
  - Grammars are compiled on first use and cached for 24 hours.
- On the Claude API, Citations cannot be combined with structured outputs; the request returns a 400 error. — [Claude docs, citations](https://platform.claude.com/docs/en/build-with-claude/citations)

**Vocabularies that agents learn from examples**
- The Agent Skills specification defines a `SKILL.md` file made of YAML front matter plus a Markdown body. — [Agent Skills specification](https://agentskills.io/specification)
  - Required fields:
    - `name`: at most 64 characters (lowercase letters, digits and hyphens), matching the directory name.
    - `description`: at most 1,024 characters. It should say what the skill does and when to use it, with keywords.
  - Optional fields: `license`, `compatibility` (at most 500 characters), `metadata`, and `allowed-tools` (experimental).
  - Progressive disclosure: about 100 tokens of metadata load at startup. The body loads on activation (under 5,000 tokens recommended), and resources load only when needed.
  - Keep `SKILL.md` under 500 lines and file references one level deep.
  - `skills-ref validate` checks the front matter.
- AGENTS.md is plain Markdown with no required fields. The nearest file in the directory tree takes precedence. It is used by "over 60k open-source projects" and stewarded by the Agentic AI Foundation under the Linux Foundation. — [agents.md](https://agents.md/)
- Anthropic's "Writing effective tools for agents" (11 September 2025): — [Anthropic Engineering](https://www.anthropic.com/engineering/writing-tools-for-agents)
  - Resolving UUIDs to meaningful names or 0-indexed IDs "significantly" improves precision by reducing hallucinations. No figure is given.
  - A concise response format used about a third of the tokens of a detailed one (72 vs 206).
  - Return actionable errors rather than opaque codes or tracebacks, and use unambiguous parameter names.
  - Iterate on tools using evaluations built from realistic tasks.

### Inferences
- Content-level Markdown is a near-solved problem for strong models, but syntax is not. The riskiest construct is a fenced block inside a fenced block, which is exactly what agent-written documents that embed code, or explain the format itself, will contain. Tavola rich blocks written as fences (for example ```chart) inherit this risk.
- The LatentMD control results suggest asymmetric or named delimiters are much more robust than repeated symmetric ones. In those tests, JSON parsed 100% of the time, and switching to a different delimiter family helped.
- Reliability tracks familiarity. JSON, YAML, CSV and Markdown are generated well, while novel compact formats (TOON) and diagram DSLs (Mermaid) are not. A "small vocabulary" should therefore reuse syntaxes models already know rather than invent new micro-syntaxes.
- Constrained decoding guarantees syntax only where a JSON Schema exists. It does not help with free-form Markdown, does not guarantee correct values (SOB), and on the Claude API it is incompatible with Citations. A JSON Schema per block payload would let tool-calling agents produce syntactically valid blocks, but semantic checks are still needed.
- Format sensitivity differs by model, and examples help less than expected (a one-shot example gave only −8 points in LatentMD). Examples should therefore be paired with a validator rather than relied on alone.

### Gaps
- Not found: measured error rates for Markdown tables (column-count mismatches, broken pipes) or list-indentation errors in LLM output. LatentMD covers only fences, and StructEval reports aggregate scores.
- Not found: reliability data for generating Markdoc `{% %}` tags, MDX, or generic-directive (`:::`) syntax.
- Not found: a controlled comparison of token counts for one document expressed as Markdown, JSON and YAML, apart from the TOON and table-format studies.
- Not re-verified: the internals and benchmark numbers of XGrammar, Outlines, llama.cpp GBNF and llguidance.
- SOB and the Castillo replication were seen only in summaries.

## 2. Validation and diagnostics: feedback for people and agents, and whether feedback loops work

### Takeaway
Mature tools converge on one diagnostic shape: a precise location, a stable rule ID, a severity, a short plain-language message, optional longer help, and an optional fix rated by how safe it is to apply automatically. The same object can be rendered for people or emitted as JSON. Evidence on feedback loops is consistent: repair works when the feedback comes from a reliable external checker, and does not work when the model judges itself. Gains are moderate and taper with repeated iterations. Passing a validator (render- or schema-valid) is not the same as being correct.

### Cited Findings

**Diagnostic design precedents**
- Elm: Evan Czaplicki's "Compiler Errors for Humans" (30 June 2015, Elm 0.15.1) began Elm's effort to make compiler errors helpful. "Compilers as Assistants" (November 2015, Elm 0.16) continued it, and Elm 0.19.1 extended it to syntax errors. — [Elm news](https://elm-lang.org/news/compiler-errors-for-humans); [Compilers as Assistants](https://elm-lang.org/blog/compilers-as-assistants); [InfoQ](https://www.infoq.com/news/2020/01/elm-learn-syntax-error-message) (summary only; the post's text was not retrieved)
- Rust compiler diagnostics: — [rustc dev guide](https://rustc-dev-guide.rust-lang.org/diagnostics.html)
  - Levels are error, warning, note and help. Errors carry codes with long-form explanations via `--explain`.
  - Primary and secondary spans can carry labels.
  - Fixes belong in `help`, not in the error text.
  - Suggestions carry an Applicability level: `MachineApplicable`, `HasPlaceholders`, `MaybeIncorrect` or `Unspecified`. Authors should choose conservatively.
  - Style rules: lowercase, no trailing period, code in backticks, and "The word 'illegal' is illegal."
  - `--error-format json` emits one JSON object per line (`message`, `code`, `level`, `spans`, `children`) plus a `rendered` human-readable string.
- LSP 3.17 `Diagnostic`: — [LSP 3.17 specification](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/)
  - `range` and `message` are required.
  - Optional fields: `severity` (Error, Warning, Information, Hint; treat a missing value as Error), `code`, `codeDescription` (a link), `source`, `tags` (Unnecessary, Deprecated), `relatedInformation`, and `data`. `data` is preserved into the later `textDocument/codeAction` request.
  - Push model: `textDocument/publishDiagnostics`, where each new set replaces the previous one.
  - Pull model: `textDocument/diagnostic`, so the client decides which documents to check and when.
- SARIF 2.1.0 (OASIS), as used by GitHub code scanning: — [GitHub Docs](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning)
  - Rules carry `id`, `shortDescription`, `fullDescription` and `help` (text or Markdown).
  - Results carry `ruleId` (stable across runs), `level`, `message.text` and `locations` (artifact URI plus a start/end line and column region).
  - `partialFingerprints` lets tools recognize the same result across runs and file changes.
- JSON Schema 2020-12 output: — [JSON Schema 2020-12 core](https://json-schema.org/draft/2020-12/json-schema-core)
  - Four formats: Flag, Basic, Detailed and Verbose.
  - Each unit carries `keywordLocation`, `absoluteKeywordLocation` and `instanceLocation` (JSON Pointers), an error or annotation, and nested results. The top level carries `valid`.
  - The wording of messages is "not defined by this specification." Implementations should write for their audience or offer templating.
- Markdoc: — [Markdoc validation](https://markdoc.dev/docs/validation)
  - `validate(ast, config)` returns errors with `type`, `lines`, `location` (start and end line) and `error {id, level, message}`. Example: id `missing-closing`, level `critical`, "Node 'callout' is missing closing."
  - Schemas declare `required` attributes and custom `validate()` functions for tags and attributes.
  - `markdoc check` supports `--json` and exits with 1 on any `error` or `critical` diagnostic.
- markdownlint results carry `lineNumber`, `detail`, `context`, `range` and an optional `fixInfo` (`lineNumber`, `editColumn`, `deleteCount`, `insertText`). About 32 of 60 rules support automatic fixes. — [DeepWiki overview](https://deepwiki.com/DavidAnson/markdownlint); [package source diff](https://socket.dev/npm/package/markdownlint/diff/0.17.0) (secondary)
- Vale: — [Vale JSON output docs](https://www.mintlify.com/errata-ai/vale/reference/output/json); [Vale README](https://cdn.jsdelivr.net/gh/vale-cli/vale@v3/README.md) (summary only)
  - `--output=JSON` returns alerts keyed by file.
  - Severities are `error`, `warning` and `suggestion`.
  - `MinAlertLevel` sets the reporting threshold, and each rule's severity can be overridden.
- The Agent Skills standard ships a reference validator, `skills-ref validate`, alongside its vocabulary. — [Agent Skills specification](https://agentskills.io/specification)

**Evidence on validator and feedback loops**
- Self-Debug (Chen et al., arXiv April 2023) teaches models, with a few examples, to debug their own code from execution results and their own explanation of it. — [arXiv](https://arxiv.org/abs/2304.05128)
  - Spider (text-to-SQL, no unit tests): +2–3%, and +9% on the hardest problems.
  - TransCoder and MBPP: up to +12%.
  - It matches or beats baselines that sample more than 10 times as many candidates.
- Olausson et al. ("Is Self-Repair a Silver Bullet for Code Generation?", ICLR 2024) found that, once its cost is counted, self-repair's gains are "often modest" and vary across data subsets. The bottleneck is the quality of feedback. Feedback from a stronger model, or from humans, substantially increases the gains. — [arXiv](https://arxiv.org/abs/2306.09896)
- Kamoi et al. (TACL 2024) found no evidence that models self-correct successfully from prompted feedback alone, except on tasks unusually suited to it. Self-correction works when reliable external feedback is available, or after large-scale fine-tuning. — [arXiv](https://arxiv.org/abs/2406.01297)
- DIAGRAM-FAIL-BENCH (NeurIPS 2026) has 630 Mermaid tasks across 21 diagram types. — [NeurIPS 2026](https://neurips.cc/virtual/2026/173008)
  - Documentation improves renderability, but outputs can "render while violating task-critical structural constraints."
  - Repair from raw execution feedback closes much of the gap across three model families.
  - On a 70-task subset, iterating with a black-box verifier raised the same model's executable success from 51.43% to 60.00%.
  - A retrieval-augmented repair reference reached 95.71%. It used a different model and harness, so the authors treat it as descriptive rather than causal.
- GenAIScript (Microsoft) has a Mermaid repairer that feeds parser errors back to the model. Its author reports that "in most cases" the model fixes the syntax error from the error message alone. This is an anecdote, not a measurement. — [GenAIScript blog](https://microsoft.github.io/genaiscript/blog/mermaids) (summary only)
- "Schema-Validated LLM Workflows" (arXiv November 2026) built a 5,400-row matrix across six Python stacks. — [arXiv](https://arxiv.org/abs/2611.27106)
  - Overall schema validity was 0.684.
  - PydanticAI, LangGraph and DSPy stayed near the ceiling for validity, with quality of 0.91–0.94. The plain SDK, Agno and CrewAI scored substantially lower.
  - Schema-valid outputs were still often flagged for task errors.
- OpenAI reports that training alone gave 93% schema adherence, and deterministic constrained decoding was needed to reach 100%. — [OpenAI](https://openai.com/index/introducing-structured-outputs-in-the-api/)

### Inferences
- A Tavola diagnostic can follow the common shape: a stable rule ID, a severity, a plain-language message, and a location. The location would combine a line and column range with a structural path such as a block ID or a JSON Pointer into a block payload. A diagnostic could also carry optional help text, a docs link, related locations and a fix with an applicability level. One such object maps directly to an LSP `Diagnostic`, a SARIF `result` and a JSON report, so the same validator can serve editors, CI and agents.
- For LLM consumers, messages should not depend on looking up a code elsewhere. Each should say what is wrong, where, and what valid input looks like (ideally with a tiny example), and keep "help" separate from the error, as Rust does. This is an inference from the Rust and Elm style guides and Anthropic's guidance on actionable errors. No controlled study was found.
- Deterministic, machine-applicable fixes avoid LLM round-trips for mechanical errors such as a missing closing fence or a fence that needs lengthening. markdownlint and Rust show this is standard practice.
- Validity is not correctness (SOB, DIAGRAM-FAIL-BENCH, Schema-Validated LLM Workflows). "Check before sharing" will add the most value if it checks meaning-level constraints, not just parsing: for example, that a chart references columns that exist, that diagram edges refer to defined nodes, and that IDs are unique.

### Gaps
- Not found: a controlled study comparing diagnostic message styles (prose like Elm's, terse codes, with or without examples) by how often LLMs then repair the error.
- Not verified this session: the remark-lint and vfile-message format, and the detailed structure of LSP `CodeAction` quick fixes.
- Not found: evidence on the best number of repair iterations for document formats, as opposed to code.

## 3. Retrieval over document libraries: structure-aware chunking, hybrid search, reranking, tables and charts, chunk size and metadata

### Takeaway
The best-documented improvements come from three changes:
- Giving each chunk its document context (Anthropic's Contextual Retrieval cut retrieval failures by 35–49%).
- Combining BM25 with embeddings.
- Reranking (67% fewer failures combined).

Every major Markdown chunker splits at headings and carries the heading path as metadata. No chunk size is best across datasets. Table serialization noticeably changes retrieval results. For charts, captions perform about as well as more complex setups, but precise numeric lookups remain hard.

### Cited Findings
- Anthropic Contextual Retrieval (19 September 2024): — [Anthropic](https://www.anthropic.com/news/contextual-retrieval)
  - Method: Claude 3 Haiku writes 50–100 tokens of chunk-specific context, which is prepended to the chunk before embedding and before building the BM25 index.
  - Results on the top-20 failure rate (1 − recall@20):

    | Configuration | Failure rate | Reduction |
    |---|---|---|
    | Baseline | 5.7% | — |
    | Contextual embeddings | 3.7% | 35% |
    | Plus contextual BM25 | 2.9% | 49% |
    | Plus reranking | 1.9% | 67% |

  - Reranking used Cohere's reranker, cutting 150 candidates to 20.
  - Passing 20 chunks beat passing 10 or 5. Gemini and Voyage embeddings did best.
  - One-time cost: about $1.02 per million document tokens with prompt caching.
  - For knowledge bases under about 200,000 tokens (about 500 pages), put the whole base in the prompt and skip retrieval.
- LangChain's `MarkdownHeaderTextSplitter` splits on configured header levels (`headers_to_split_on`). It attaches the enclosing header values as metadata, for example {'Header 1': 'Foo', 'Header 2': 'Baz'}, and strips headers from chunk text by default (`strip_headers=True`). The docs recommend a second size-based split with `split_documents()` so per-section metadata is kept. — [LangChain docs](https://docs.langchain.com/oss/python/integrations/splitters/markdown_header_metadata_splitter) (summary only)
- Unstructured's `chunk_by_title` always starts a new chunk at a Title element. It has a hard limit (`max_characters`), a soft limit (`new_after_n_chars`), and `combine_text_under_n_chars` to merge small sections. — [Unstructured docs](https://docs.unstructured.io/open-source/core-functionality/chunking) (summary only)
- Docling's chunkers: — [Docling chunking](https://docling-project.github.io/docling/concepts/chunking/)
  - `HierarchicalChunker` makes one chunk per document element and attaches headings and captions as metadata.
  - `HybridChunker` splits oversized chunks and merges small neighbors that share headings, using the embedding model's tokenizer.
  - Tables that span chunks repeat their header row (`repeat_table_header`, on by default).
  - `contextualize()` returns metadata-enriched text intended for embedding.
- Late chunking (Günther et al., Jina AI, arXiv September 2024; v3 July 2025) embeds the full text with a long-context model and pools token embeddings per chunk afterwards. Chunk embeddings keep surrounding context, and the method needs no extra training. The abstract reports no specific figures. — [arXiv](https://arxiv.org/abs/2409.04701)
- Chunk size (Fraunhofer IAIS, arXiv May 2025): — [arXiv](https://arxiv.org/abs/2505.21700) (summary only)
  - Tested 64–1,024-token chunks on six long-document QA datasets with two embedding models.
  - There is no universal optimum: SQuAD was best at 64 tokens, TechQA improved sharply from 128 to 512, and Natural Questions kept improving up to 1,024.
  - Embedding models differ in how sensitive they are to chunk size.
- Semantic chunking (Qu et al., arXiv October 2024): its computational cost "is not matched by consistent performance gains" over fixed-size chunking. — [arXiv](https://arxiv.org/abs/2410.13070)
- Metadata enrichment: — (summary only for all three)
  - "Utilizing Metadata for Better RAG" (arXiv January 2026): metadata helps, but the gain depends on the field. Company and year are strong disambiguators, and section titles give modest gains. Adding metadata and content vectors into one embedding performed about as well as prefixing. — [arXiv](https://arxiv.org/abs/2601.11863)
  - arXiv 2610.26951 embeds each paragraph as "title\n\nparagraph," arguing this raises both the chance of retrieving the right paper and the amount of gold evidence retrieved. — [arXiv](https://arxiv.org/pdf/2610.26951)
  - On one enterprise corpus, LLM-generated metadata improved retrieval. — [arXiv](https://arxiv.org/abs/2512.05411)
- Hybrid retrieval: T²-RAGBench, a financial text-and-table benchmark that converts its contexts to Markdown, found hybrid BM25 (combined dense and sparse retrieval) best among the methods it tested. — [arXiv](https://arxiv.org/abs/2506.12071) (summary only)
- Tables: — (summary only for both)
  - TARGET (arXiv May 2025) serializes tables to Markdown by default and found Markdown better than JSON for embedding. Dense table and row embeddings beat BM25, but results varied by task. — [arXiv](https://arxiv.org/abs/2505.11545)
  - arXiv 2604.24040 shows that equivalent serializations (CSV, TSV, HTML, Markdown, DDL) produce noticeably different embeddings and retrieval results. — [arXiv](https://arxiv.org/abs/2604.24040)
- Charts: — (summary only for both)
  - Chart-MRAG Bench (arXiv 2502.14864; ACL 2026) found that unified multimodal embeddings struggle to retrieve specific numbers from charts. Keeping charts and text in separate stores gave Recall@5 of 42.53% and Recall@10 of 61.10%. Caption-based retrieval was nearly equal (41.53% at R@5), and the authors call it practical because it is much simpler. — [arXiv](https://arxiv.org/abs/2502.14864)
  - A PwC study (arXiv 2511.16654) found that embedding images directly beat LLM-written summaries by 13 points of mAP@5. It used only 40 financial QA pairs. — [arXiv](https://arxiv.org/abs/2511.16654)

### Inferences
- Headings are the one structural signal every chunker relies on: LangChain, Unstructured, Docling and qmd (section 4). Tavola sections should therefore be ordinary Markdown headings, and rich blocks should behave as atomic units with captions, so that existing chunkers do not cut them mid-way.
- Tavola's front matter (title, topic, audience, date) plus the heading path could supply the kind of chunk context that Contextual Retrieval generates with an LLM, deterministically and at no LLM cost. Docling's `contextualize()` and qmd's contexts work this way. The size of the benefit is unmeasured.
- Chart blocks whose data lives in the file as text, with a title and caption, should be findable by keyword (BM25) and by meaning, and quotable down to the value. The evidence favors captions over image-only representations for numbers. The underlying data should be kept for exact values.
- A canonical serialization for table data, and repeated header rows when tables are split, are likely to reduce retrieval variance.
- Because chunk-size optima vary, the format should expose structure and let tools choose sizes, rather than fix a chunking policy.

### Gaps
- Not found: a controlled measurement of heading-aware versus fixed-size chunking specifically on Markdown corpora.
- Not found: evidence comparing retrieval over a chart's data specification (Vega-Lite-like) with retrieval over its caption.
- Not gathered: independent comparisons of rerankers.

## 4. Out-of-the-box semantic search over a folder of files

### Takeaway
By late 2026, several open-source local tools index a folder of Markdown "as is." They chunk by heading, combine BM25 with vectors, keep the index in a separate cache, and expose MCP servers. The leading examples are qmd, ck and semtools. IDE agents differ. Cursor reports a 12.5% accuracy gain when semantic search supplements grep, while Claude Code deliberately uses grep-style agentic search with no index. "No extra preparation" in practice requires: plain-text files with an extension the tools already match, real headings, front matter, and identifiers tools can return. Every surveyed tool keeps embeddings out of the source files.

### Cited Findings
- qmd ("Query Markup Documents," GitHub user tobi; about 32.0k stars when fetched in December 2026): — [GitHub tobi/qmd](https://github.com/tobi/qmd)
  - Indexing: folders are registered as collections, matched by a glob that defaults to `**/*.md`.
  - Search modes: BM25 keyword search through SQLite FTS5, and vector search through sqlite-vec. Hybrid `query` mode expands the query, fuses keyword and vector results with Reciprocal Rank Fusion, then reranks with an LLM.
  - Models are local GGUF files, downloaded on first use: EmbeddingGemma-300M (about 300 MB), a Qwen3 0.6B reranker (about 640 MB) and a 1.7B query-expansion model (about 1.1 GB).
  - The index is one SQLite file at `~/.cache/qmd/index.sqlite`.
  - Chunks target about 900 tokens with 15% overlap. Candidate split points are scored, with headings first, then code fences, horizontal rules and blank lines.
  - Results carry a 6-character docid, a `qmd://` path, title, score and snippet, and can return line ranges.
  - Typed front-matter metadata under `qmd.metadata` can be filtered with JSON filters.
  - It runs as an MCP server with `query`, `get`, `multi_get`, `status` and `metadata` tools.
- semtools (run-llama): — [GitHub run-llama/semtools](https://github.com/run-llama/semtools)
  - `search` runs locally on files or stdin with no index, using static model2vec embeddings (`minishlab/potion-multilingual-128M`).
  - Optional workspaces cache embeddings under `~/.semtools/workspaces/`.
  - `parse` converts PDF, DOCX and PPTX through the LlamaParse API, which requires a key.
- ck ("seek"): — [GitHub BeaconBay/ck](https://github.com/BeaconBay/ck)
  - A grep-compatible CLI with `--sem` and `--hybrid` modes; hybrid uses Reciprocal Rank Fusion.
  - It builds its index automatically in a sidecar `.ck/` directory that is "safe to delete," or elsewhere via `CK_INDEX_DIR`.
  - Updates are incremental: hashes of each chunk's text decide what is re-embedded, with 80–90% cache hits reported for typical changes.
  - Chunking uses tree-sitter. Markdown is chunked by headings, sections and code blocks; unrecognized text files are indexed as plain text.
  - Embeddings are computed locally (FastEmbed; `bge-small` by default), and `ck --serve` runs an MCP server.
- mgrep (Mixedbread) syncs a cloud-backed store with `mgrep watch`. It self-reports "~2x fewer tokens" with Claude Code at similar or better judged quality on a 50-task benchmark. — [mixedbread-ai/mgrep README](https://cdn.jsdelivr.net/gh/mixedbread-ai/mgrep@main/README.md) (self-reported; summary only)
- Obsidian Smart Connections bundles a local embedding model, needing no API key. It stores an embedding for every note and block in the vault's `.smart-env/` folder. A community write-up warns that embeddings encode semantic content and are a privacy consideration. — [Smart Connections](https://github.com/brianpetro/obsidian-smart-connections); [README](https://cdn.jsdelivr.net/gh/brianpetro/obsidian-smart-connections@main/README.md) (summary only)
- Cursor: — [Cursor blog: semsearch](https://cursor.com/blog/semsearch); [Cursor docs](https://cursor.com/docs/agent/tools/search.md); [Cursor: secure codebase indexing](https://cursor.com/blog/secure-codebase-indexing) (summary only)
  - "Improving agent with semantic search" (6 November 2025) reports 12.5% higher average accuracy answering codebase questions when semantic search is combined with grep, against grep alone (6.5–23.5% depending on the model).
  - The gain is largest on codebases with 1,000 or more files. In online A/B tests, code retention rose 0.3%.
  - A January 2026 post says semantic search becomes available only once at least 80% of indexing is done. Reusing teammates' indexes cut the median time-to-first-query from 7.87 seconds to 525 milliseconds.
- GitHub Copilot: — [VS Code docs](https://code.visualstudio.com/docs/copilot/reference/workspace-context); [Visual Studio docs](https://learn.microsoft.com/en-us/visualstudio/ide/copilot-context-overview); [GitHub Docs](https://docs.github.com/en/copilot/concepts/context/repository-indexing) (summary only)
  - Builds a remote embedding index for repositories hosted on GitHub or Azure DevOps, and a local index otherwise.
  - Semantic indexing of non-GitHub repositories uploads data to GitHub and needs an organization policy.
  - Agents fall back to text search and grep while no index is available.
  - Local-index file limits differ between sources (2,500 vs 750 files) and are unverified.
- Claude Code, per secondary write-ups of Boris Cherny's public remarks (Latent Space podcast, May 2025, and later posts): an early version used RAG with Voyage embeddings. The team settled on agentic search (glob, grep, read), which reportedly outperformed RAG and avoids problems with security, privacy, index freshness and reliability. — [labuladong](https://labuladong.online/en/interview/agent/coding-agent-rag/); [vadim-blog](https://vadim-blog.vercel.app/2026/claude-code-no-indexing) (secondary; primary interview not read)
- Embedded vector stores: — [Actian comparison](https://www.actian.com/blog/developer/comparing-embedded-vector-databases/); [palema substack](https://palema.substack.com/p/vector-databases-lance-vs-chroma) (secondary or vendor sources)
  - sqlite-vec is a SQLite C extension that adds vector search through virtual tables. A 2026 comparison says it offers only brute-force search.
  - LanceDB is embedded and offers native BM25-plus-vector hybrid search.
  - Chroma is the common embedded default for Python, and v1.0 was rebuilt in Rust.
  - txtai has pluggable backends: Faiss by default, plus HNSW, Annoy and sqlite-vec.
- Metadata in hosted retrieval services:
  - Amazon Bedrock Knowledge Bases read a sidecar `<file>.metadata.json` placed next to each document, holding `metadataAttributes` (string, number or Boolean values, at most 10 KB), and use them for filtering. — [AWS docs](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-metadata.html); [AWS blog](https://aws.amazon.com/blogs/machine-learning/amazon-bedrock-knowledge-bases-now-supports-metadata-filtering-to-improve-retrieval-accuracy) (summary only)
  - OpenAI file search filters on key-value `attributes` attached to vector-store files, for example `{"type":"in","key":"category",...}`. — [OpenAI docs](https://developers.openai.com/api/docs/guides/tools-file-search)
- Anthropic recommends skipping retrieval entirely for knowledge bases under about 200,000 tokens. — [Anthropic](https://www.anthropic.com/news/contextual-retrieval)

### Inferences
- The file properties these tools actually depend on:
  - UTF-8 plain text, with an extension the tools already match (qmd defaults to `*.md`; ck indexes unknown text as plain text without Markdown-aware chunking).
  - Ordinary Markdown headings, which drive the chunk splits.
  - YAML front matter, which some tools read for metadata.
  - Identifiers tools can return. Today these are file paths plus line ranges or docids; no tool knows block IDs.
- If Tavola uses a new extension, it may need configuration in each tool. That tension with "no extra preparation" is a design decision.
- Embeddings belong outside the files:
  - Every tool surveyed keeps them in a cache: `~/.cache`, `.ck/`, `.smart-env/`, or remote indexes.
  - Tools re-embed incrementally using content hashes.
  - Embeddings are tied to a specific model, add bulk, produce noisy diffs, and can leak semantic content. That last point conflicts with "plain text first" and with the safety goals.
- Whether to ship a reference search tool:
  - Against shipping one: mature tools exist with MCP servers, and grep-style agentic search works well for many tasks. Small libraries may not need retrieval at all.
  - For shipping one: no generic tool returns Tavola block-level anchors or knows Tavola block semantics, such as charts with captions and data.
  - A middle path would be a thin adapter or reference MCP server on the same SQLite FTS5 plus sqlite-vec stack that qmd uses, together with guidance and conformance tests for existing tools.

### Gaps
- Not verified this session: the search capabilities of the reference MCP filesystem server (it is believed to match filenames only).
- Not found: an independent benchmark comparing retrieval quality across qmd, ck and semtools.
- Not established: Copilot's current local-index limits.
- Not read: the primary Claude Code interview sources.

## 5. Citations and stable anchors

### Takeaway
Citation APIs point into whatever unit the caller provides:
- Anthropic: character offsets, page numbers or block indices.
- OpenAI file search: file-level annotations only.

So passage-level precision depends on the document format supplying stable, addressable units.

Identifier schemes trade stability against effort:
- Generated heading slugs (GitHub, Pandoc) change when the heading text changes or duplicates move.
- Author-assigned IDs (Obsidian `^id`) survive edits but must be written by someone.
- UUIDs (Logseq) are stable but unreadable.
- Content hashes change with any edit, which makes them better integrity checks than identities.

The W3C model of several selectors at once, with an ID or position plus a quote and its context, combined with Hypothesis-style fuzzy re-anchoring, is the established way to make quotes robust.

### Cited Findings
- Anthropic Citations (stable, December 2026): — [Claude docs, citations](https://platform.claude.com/docs/en/build-with-claude/citations)
  - Document types and how each can be cited:

    | Document type | Chunking | Citation location |
    |---|---|---|
    | Plain text | Sentences | `char_location`: 0-indexed character indices |
    | PDF | Sentences; images cannot be cited | `page_location`: 1-indexed pages |
    | Custom content | Blocks used as given, no further chunking | `content_block_location`: 0-indexed, exclusive end |

  - Custom content is recommended "for bullet points or transcripts" and other fine-grained control.
  - `cited_text` does not count toward output tokens, nor toward input tokens when passed back.
  - Citations are "guaranteed to contain valid pointers." In Anthropic's evaluations they are "significantly more likely to cite the most relevant quotes" than prompt-based approaches.
  - Optional `title` and `context` fields are shown to the model but never cited. `context` can carry metadata as text or JSON.
  - Citations cannot be combined with structured outputs.
- OpenAI file search returns `file_citation` annotations with `file_id`, `filename` and `index`. The guide documents no location within the file. — [OpenAI docs](https://developers.openai.com/api/docs/guides/tools-file-search)
- W3C Web Annotation Data Model (Recommendation, 23 February 2017): — [W3C](https://www.w3.org/TR/annotation-model/)
  - Selector types:
    - TextQuoteSelector: `exact`, `prefix` and `suffix`.
    - TextPositionSelector: `start` and `end`, counted in Unicode code points.
    - FragmentSelector: a `value` plus `conformsTo`, for example RFC 5147 for text/plain or RFC 7111 for CSV.
    - Also CssSelector, XPathSelector, RangeSelector and DataPositionSelector, and `refinedBy` for chaining selectors.
  - Several selectors may describe the same segment.
  - Quotes tolerate edits better than offsets: "Any edits or dynamically transcluded content may change the selection."
  - Text should be normalized (markup removed, entities decoded) before a selector is recorded.
- Hypothesis fuzzy anchoring (22 April 2013) stores three selectors per annotation: a RangeSelector, a TextPositionSelector, and a TextQuoteSelector with 32 characters of prefix and suffix. — [Hypothesis blog](https://web.hypothes.is/blog/fuzzy-anchoring/)
  - Re-anchoring falls back in order: range, then position, then fuzzy matching on context (prefix and suffix), then fuzzy matching on the quote alone.
  - Fuzzy matching uses diff-match-patch (Bitap and Myers diff).
  - No orphan-rate numbers were reported.
- URL text fragments: — [WICG draft](https://wicg.github.io/scroll-to-text-fragment/); [caniuse](https://caniuse.com/url-scroll-to-text-fragment); [web-features explorer](https://web-platform-dx.github.io/web-features-explorer/features/scroll-to-text-fragment)
  - Syntax: `#:~:text=[prefix-,]start[,end][,-suffix]`.
  - Each text parameter must match within one block element; a `start,end` pair selects the range from the first `start` match to the next `end` match.
  - `-`, `&` and `,` must be percent-encoded.
  - The directive is hidden from `window.location`, and activation requires a user gesture.
  - Only `text/html` and `text/plain` documents are allowed.
  - Status: a WICG Draft Community Group Report (13 December 2023), not a W3C Standard.
  - Support: Chrome since about version 80–81, Safari since 16.1 (per web-features; MDN lists 18.4 for the FragmentDirective API), and Firefox since 131 (1 October 2024).
- GitHub heading anchors: — [GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax)
  - Text is lowercased, spaces become hyphens, other punctuation and whitespace are removed, and markup is stripped.
  - Duplicate headings get `-1`, `-2` and so on.
  - Editing a heading, or reordering headings with the same text, changes their anchors.
  - Custom anchors use `<a name="...">`.
- Pandoc's default identifier algorithm: — [Pandoc manual](https://pandoc.org/MANUAL.html); [Ben Nadel's walkthrough](https://www.bennadel.com/blog/4537-generating-pandoc-heading-identifiers-in-coldfusion.htm) (summary only)
  - Strips formatting, lowercases, and drops punctuation; for example "Maître d'hôtel" becomes `maître-dhôtel`.
  - Removes everything up to the first letter, and falls back to `section` if nothing remains.
  - Duplicate headings get `-1`, `-2`.
  - The `gfm_auto_identifiers` and `ascii_identifiers` extensions are variants.
- Obsidian: — [Obsidian help](https://obsidian.md/help/links)
  - Link syntax: `[[Note#Heading]]`, `[[Note#Heading#Subheading]]` and `[[Note#^block-id]]`.
  - Block IDs may contain only letters, digits and dashes. In a paragraph the ID goes at the end of the line after a space. For quotes, callouts and tables it goes on its own line between blank lines.
  - Block references are Obsidian-specific.
  - Links update automatically when files are renamed.
- Logseq writes an `id::` property holding a UUID when a block reference is created, and references it as `((uuid))`. Custom IDs reportedly do not work. — [Logseq forum](https://discuss.logseq.com/t/confused-by-how-logseq-treats-the-id-property/1558); [Logseq forum](https://discuss.logseq.com/t/what-are-id-links-vs-block-ids-vs-page-ids/1318)
- RFC 5147 (April 2008): fragment identifiers for text/plain. — [RFC 5147](https://www.rfc-editor.org/rfc/rfc5147.html)
  - `char=` and `line=` select positions or ranges, counted from zero as positions between characters or lines.
  - Optional integrity checks `length=` and `md5=` detect that the resource changed. If a check fails, clients should not interpret the fragment.
- RFC 7763 (March 2016, Informational) defines text/markdown. — [RFC 7763](https://www.rfc-editor.org/rfc/rfc7763.html)
  - `charset` is required; `variant` is optional.
  - On fragments it says: "[MARKDOWN] does not define any fragment identifiers, but some variants do."
  - It defines only a zero-based `line` parameter, borrowed from RFC 5147. Rendered HTML and PDF have their own fragment identifiers.
  - RFC 7764 provides guidance and the Markdown variants registry. — [RFC 7764](https://www.rfc-editor.org/rfc/rfc7764.html)
- Hashes as change detectors:
  - ck decides what to re-embed from hashes of each chunk's text, so a hash changes whenever its text changes. — [ck](https://github.com/BeaconBay/ck)
  - SARIF uses `partialFingerprints` to recognize the same result after files change. — [GitHub Docs](https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/sarif-support-for-code-scanning)
- Anthropic's tool guidance: semantic names or small indices beat UUIDs for agent precision. — [Anthropic](https://www.anthropic.com/engineering/writing-tools-for-agents)

### Inferences
- How the identifier strategies compare across edits (synthesized from the sources above):

  | Strategy | Survives text edits | Survives moves and reorders | Readable by agents | Cost |
  |---|---|---|---|---|
  | Author-assigned IDs (Obsidian `^id`, HTML anchors) | Yes | Yes | Yes, if short | An author or agent must write them; uniqueness must be validated |
  | Generated heading slugs (GitHub, Pandoc) | No, if the heading changes | No, for duplicates | Yes | Free |
  | Generated UUIDs (Logseq) | Yes, once written into the file | Yes | Poor (Anthropic's guidance) | The ID must be persisted in the file |
  | Content hashes | No, changes on any edit | Yes | Poor | Free; best for integrity and staleness checks (compare RFC 5147 `md5=`) |
  | Quote selectors (W3C TextQuote, text fragments) | Mostly, with fuzzy re-anchoring | Yes | Yes | Long; can be ambiguous without prefix and suffix |

- A layered scheme fits the evidence:
  - Stable IDs for sections and blocks: author-written where provided, otherwise generated and then persisted.
  - Slugs as a human-friendly fallback.
  - Quote-plus-context selectors for spans smaller than a block.
  - An optional hash or length check so tools can detect that a cited passage has changed.
- Because RFC 7763 leaves fragment syntax to each variant, Tavola is free to define its own fragment grammar, for example `#section-id` and `#block-id`. It could also register a variant under RFC 7764. A rendered HTML view also gets `#:~:text=` quote links in all major browsers at no extra cost.
- The citation APIs reward block structure. Sending each Tavola block as a custom-content block yields `content_block_location` citations that map one-to-one to block IDs. Plain-text citations give character offsets that must be mapped back to source positions. OpenAI's file-level citations need Tavola-aware tools to add the in-file anchor.

### Gaps
- Not verified this session: Roam's block UID format, Notion's block anchors, and Pandoc's explicit `{#id}` heading-attribute syntax.
- Not found: empirical data on how often anchors survive across real document revisions (Hypothesis reports no orphan rates).

## 6. Self-describing metadata

### Takeaway
YAML front matter between `---` lines is the de facto carrier of metadata in Markdown ecosystems: Hugo, Docusaurus, Obsidian, Agent Skills and qmd all use it. Field names differ by ecosystem, but schema.org and Dublin Core give portable meanings for topic (`about`/`subject`), `audience`, and the creation, publication and modification dates. Both recommend ISO 8601 dates. Dublin Core recommends controlled vocabularies for subject. Library research shows keyword search loses a quarter to a third or more of hits without controlled terms. Search tools mostly use metadata as flat, typed key-value filters and for sorting by recency.

### Cited Findings
- Dublin Core: — [DCMI Metadata Terms](https://www.dublincore.org/specifications/dublin-core/dcmi-terms/)
  - The 15 original elements: Contributor, Coverage, Creator, Date, Description, Format, Identifier, Language, Publisher, Relation, Rights, Source, Subject, Title, Type.
  - DCMI Metadata Terms (2020-01-20) adds:
    - `audience`: "agents… for whom the resource is intended or useful".
    - `abstract`.
    - Dates: `created`, `modified`, `issued` and `valid`.
    - `educationLevel`.
  - Recommended practice:
    - Dates follow ISO 8601-1, or profiles such as W3CDTF or EDTF.
    - Subjects should "preferably refer to a subject in a controlled vocabulary," using a URI where possible.
- schema.org `CreativeWork`: — [schema.org](https://schema.org/CreativeWork)
  - `about` (a Thing), `audience` (an Audience) and `abstract`.
  - Dates: `datePublished`, `dateModified` and `dateCreated` (Date or DateTime).
  - `keywords` (DefinedTerm, Text or URL) and `inLanguage` (BCP 47).
  - `author`, `headline`, `identifier`, `isPartOf` and `hasPart`, `citation`, `version`, `license` and `educationalLevel`.
  - `sameAs` (a URL that "unambiguously indicates the item's identity," with Wikidata as an example) can pin an `about` topic to a knowledge-base entry.
- Hugo front matter: — [Hugo docs](https://gohugo.io/content-management/front-matter/)
  - Fields include `title`, `date`, `lastmod`, `publishDate`, `expiryDate`, `description`, `summary`, `keywords`, `draft`, `slug`, `aliases`, `weight`, `params`, and taxonomies such as `tags`.
  - Formats: YAML (`---`), TOML (`+++`), JSON, or Org-mode keywords.
- Docusaurus docs front matter: — [Docusaurus docs](https://docusaurus.io/docs/api/plugins/@docusaurus/plugin-content-docs)
  - Fields include `id`, `title`, `description`, `keywords`, `tags`, `slug`, `image` and `draft`.
  - `last_update` holds a date and an author.
  - `unlisted` docs stay reachable by link but are hidden, unindexed and left out of sitemaps.
- Obsidian properties: — [Obsidian help](https://obsidian.md/help/properties)
  - Stored as YAML front matter.
  - Types: text, list, number, checkbox, date (`YYYY-MM-DD`) and date & time (`2020-08-21T10:30:00`).
  - Default properties: `tags`, `aliases` and `cssclasses`.
  - A property's type applies across the whole vault.
- Agent Skills requires `name` and `description`. The description must say what the skill does and when to use it, with keywords, because agents choose skills from this text. — [Agent Skills specification](https://agentskills.io/specification)
- How tools use metadata:
  - qmd filters on typed `qmd.metadata` front matter. — [qmd](https://github.com/tobi/qmd)
  - Bedrock filters on sidecar `metadataAttributes` (string, number or Boolean). — [AWS docs](https://docs.aws.amazon.com/bedrock/latest/userguide/kb-metadata.html)
  - OpenAI filters on file `attributes`. — [OpenAI docs](https://developers.openai.com/api/docs/guides/tools-file-search)
  - MCP resource annotations carry `audience` (`user` or `assistant`), `priority` (0–1) and `lastModified` (ISO 8601). Clients can use them to filter, prioritize and sort by recency. — [MCP spec 2025-06-18](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)
  - Anthropic's Citations `context` field can hold document metadata that the model sees but never cites. — [Claude docs](https://platform.claude.com/docs/en/build-with-claude/citations)
- Which metadata helps retrieval: company and year fields disambiguate strongly, while section titles give modest gains. — [arXiv 2601.11863](https://arxiv.org/abs/2601.11863) (summary only)
- Controlled vocabulary versus keywords: — [Gross & Taylor 2005](https://core.ac.uk/download/232790619.pdf); [2015 follow-up abstract](https://katalog.lib.cas.cz/KNAV/EdsRecord/edb,100014947); [critique](https://journals.lib.washington.edu/index.php/nasko/article/view/15233/12691) (summary only)
  - Gross and Taylor (College & Research Libraries, 2005) found that more than a third of records retrieved by keyword searches would be lost without subject headings.
  - The 2015 follow-up (Gross, Taylor and Joudrey) found a quarter to a third lost across disciplines, and repeated the test with enriched metadata such as tables of contents and summaries.
  - A critique notes that the method counts lost hits, not their relevance.

### Inferences
- A small required set maps cleanly to schema.org and DCMI and is already familiar from Hugo, Docusaurus and Obsidian:
  - title, a description or abstract, topic (`about`/`subject`), audience, language, and author.
  - Dates: published (or created) and modified.
- ISO 8601 dates (`YYYY-MM-DD`, or a full timestamp) are the common denominator across DCMI, Obsidian and MCP.
- Topic and audience would benefit from a hybrid: a free-text description for embeddings and for agents choosing documents (as with Agent Skills), plus optional controlled terms. The controlled terms could carry URIs such as Wikidata `sameAs` to gain the recall benefits library science measures. A suggested list for audience, with free text allowed, balances predictability and flexibility.
- Search tools filter on flat, typed key-value pairs, and Bedrock limits metadata to 10 KB of strings, numbers and Booleans. Keeping Tavola front matter flat and typed makes it easy to export to sidecars and filter APIs.
- MCP's annotation `audience` means user versus assistant, not a human readership. Tavola's "audience" therefore needs its own field name and meaning.

### Gaps
- Not verified this session: JSON-LD 1.1 specifics and Jekyll front matter conventions.
- Not found: evidence on which front-matter fields LLM retrieval agents use for ranking, as opposed to filtering, or on how controlled and free-text audience fields compare for LLM retrieval.

## 7. How agents consume documents today

### Takeaway
Agents read Markdown. Conversion tools that turn PDF, Office documents and web pages into Markdown are among the most-used pieces of agent infrastructure (MarkItDown shows about 200k GitHub stars), so a Markdown-compatible format can be read with no converter. llms.txt is widely published, but logs show AI crawlers rarely fetch it. MCP resources provide URI-addressed, typed and annotated access to documents. Documents that agents read are an indirect prompt-injection channel.

### Cited Findings
- Microsoft MarkItDown converts PDF, PowerPoint, Word, Excel, images, audio, HTML, CSV, JSON, XML, ZIP, YouTube URLs and EPUB to Markdown. — [GitHub microsoft/markitdown](https://github.com/microsoft/markitdown)
  - Its rationale: LLMs "natively 'speak' Markdown," which is "highly token-efficient."
  - It ships `markitdown-mcp` and showed about 200.7k stars when fetched.
  - It warns that it "performs I/O with the privileges of the current process" and that untrusted inputs should be sanitized.
- Docling is slower but richer in structure (tables, formulas, OCR) than MarkItDown, according to practitioner comparisons. Its `DoclingDocument` model feeds structure-aware chunkers (see section 3). — [Nils Durner](https://ndurner.github.io/markitdown-docling-document-parsing); [dev.to comparison](https://dev.to/dmaxdev/markitdown-vs-docling-vs-marker-pdf-to-markdown-for-llms-571o) (summary only)
- Jina Reader returns cleaned Markdown when `r.jina.ai/` is prefixed to any URL. Firecrawl adds crawling, search and structured JSON on top of "LLM-ready markdown," rendering pages with headless Chromium. — [Simon Willison on Jina Reader](https://www.simonwillison.net/2024/Jun/16/jina-ai-reader); [Firecrawl vs Jina (vendor)](https://www.firecrawl.dev/alternatives/firecrawl-vs-jina-ai) (summary only)
- llms.txt (Jeremy Howard, 3 September 2024): — [llmstxt.org](https://llmstxt.org/)
  - Structure: an H1 with the project name (the only required part), a blockquote summary, and H2 sections listing `[name](../../../../research_notes/Tavola%20file%20format%20design%20research/url)` links with notes.
  - Each page can have a Markdown companion at the page URL with `.md` appended, discoverable via `rel="alternate" type="text/markdown"`.
  - Generators include Mintlify, GitBook, Yoast, `docusaurus-plugin-llms` and `vitepress-plugin-llms`, and Lighthouse checks for the file.
  - Documentation sites now put an llms.txt pointer at the top of each page; the fetched agentskills.io and modelcontextprotocol.io pages both begin "Fetch the complete documentation index at: …/llms.txt". — [Agent Skills spec](https://agentskills.io/specification); [MCP spec](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)
- llms.txt adoption: — [PPC Land](https://ppc.land/llms-txt-adoption-rises-8-8x-but-97-of-files-get-zero-ai-requests/); [OtterlyAI](https://otterly.ai/blog/the-llms-txt-experiment/); [Digital Applied](https://www.digitalapplied.com/blog/llms-txt-in-practice-adoption-evidence-2026) (secondary or vendor; summary only)
  - Originality.ai counted 4,088 files in June 2025 and 36,120 by May 2026, among more than 3 million monitored sites (8.8x growth).
  - Logs from about 900 domains showed 1,227 llms.txt requests, none from GPTBot, ClaudeBot or PerplexityBot.
  - OtterlyAI counted 84 requests for `/llms.txt` among more than 62,100 AI bot visits over 90 days.
- MCP resources (spec 2025-06-18): — [MCP spec](https://modelcontextprotocol.io/specification/2025-06-18/server/resources)
  - Each resource is identified by a URI and carries `name`, `title`, `description`, `mimeType` and `size`.
  - Resource templates use RFC 6570 URI templates.
  - Clients can subscribe to changes, and servers can announce `list_changed`.
  - Annotations: `audience`, `priority` and `lastModified`.
  - Standard URI schemes are `file://`, `https://` and `git://`; custom schemes are allowed.
  - The model is application-driven: the host decides how resources enter context.
- Prompt injection (covered in depth by another researcher): — [OWASP LLM01:2025](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
  - OWASP LLM01:2025 lists indirect injection through files and websites.
  - Such injections "do not need to be human-visible/readable."
  - RAG "does not fully mitigate" them.
  - It recommends segregating and clearly marking untrusted content.

### Inferences
- A Markdown-compatible Tavola file that degrades gracefully, with rich blocks still readable as text, meets agents where they already are: no conversion step and no special reader.
- An llms.txt-style index for a document library is cheap to generate. Low crawler uptake means discovery should not depend on it, but local agents and tools can use it as a table of contents.
- MCP resources and URI templates are a natural way to give each document, section and block a URI. They should be clearly distinguished from MCP's user/assistant `audience` annotation.
- Hidden or invisible content (HTML comments, zero-width characters, white-on-white text) is the main injection carrier OWASP describes. A "check before sharing" validator could flag it; this needs coordination with the security research.

### Gaps
- Not found: primary sources for most llms.txt adoption figures, which came from secondary write-ups.
- Not found: measurements of how agents behave differently when given raw Markdown versus converted HTML or PDF for the same content.

## 8. Implications for Tavola

### Takeaway
The evidence favors five things, leaving final choices to the architecture phase:
- Reusing syntaxes models already know well.
- Avoiding repeated symmetric delimiters for nested rich blocks, or detecting and auto-fixing them.
- A validator that emits one diagnostic object usable by people, editors, CI and agents.
- Keeping headings, captions and data as text so existing heading-aware search tools work unmodified.
- Stable, readable section and block IDs backed by quote selectors and change checks.

On the open question, mature local search tools exist and grep-style agentic search is often enough. A reference tool's distinct value would be returning Tavola-native anchors, which no generic tool does today.

### Cited Findings
Key evidence (details and sources in sections 1–7):
- 38% of otherwise-correct LLM Markdown is boundary-broken. Asymmetric delimiters (JSON) parse 100% of the time, and prompt hints only partly help. — [LatentMD](https://arxiv.org/pdf/2609.06993v1)
- Familiar formats score high and niche ones low (Text→Mermaid below 0.5 for every model). — [StructEval](https://arxiv.org/html/2505.20139v2)
- A novel compact format loses correctness unless models already know it. — [TOON study](https://arxiv.org/pdf/2601.12014)
- Constrained decoding gives 100% schema-valid JSON, but only within a subset of JSON Schema, and on the Claude API it is incompatible with Citations. — [OpenAI](https://openai.com/index/introducing-structured-outputs-in-the-api/); [Claude structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs); [Claude citations](https://platform.claude.com/docs/en/build-with-claude/citations)
- Reliable external feedback enables repair; feedback from the model judging itself does not. Gains are moderate, and outputs can render while still being wrong. — [Kamoi et al.](https://arxiv.org/abs/2406.01297); [Self-Debug](https://arxiv.org/abs/2304.05128); [DIAGRAM-FAIL-BENCH](https://neurips.cc/virtual/2026/173008)
- Chunk context cuts retrieval failures by 35–67%. — [Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval)
- Local tools already index `*.md` by heading, keep embeddings in caches and serve MCP. — [qmd](https://github.com/tobi/qmd); [ck](https://github.com/BeaconBay/ck)
- The citation APIs cite characters, pages or caller-defined blocks. — [Claude citations](https://platform.claude.com/docs/en/build-with-claude/citations)
- text/markdown leaves fragment syntax to variants. — [RFC 7763](https://www.rfc-editor.org/rfc/rfc7763.html)

### Inferences

**Predictable for agents**
1. Reuse well-trained syntaxes:
   - CommonMark/GFM for prose.
   - Familiar data syntaxes for block payloads: YAML or JSON key-value data, CSV or Markdown tables.
   - Avoid TOML-like niche syntaxes and new compact notations as the primary authoring form.
2. Treat delimiter design as a reliability decision. Options:
   - (a) Named, asymmetric block delimiters with explicit closers. These are robust per the LatentMD controls, but plain Markdown viewers show them raw.
   - (b) Standard fences for rich blocks, with rules (no same-family nested fences inside a block; outer fences longer than inner) that the validator enforces and fixes automatically.
   - (c) Tilde or alternative-family outer fences.

   Each trades compatibility with "any Markdown is valid Tavola" and with plain renderers against generation robustness. An experiment in the LatentMD style on candidate syntaxes would settle it.
3. Diagrams are the weakest generation target. Options: a small, version-pinned diagram vocabulary or subset; examples per diagram type; validation that checks structure (edges refer to nodes) as well as renderability.
4. Package the vocabulary as an Agent Skill:
   - A `SKILL.md` under about 5,000 tokens.
   - `references/` with one page per block type, each giving a minimal valid example and common mistakes.
   - `scripts/` holding the validator.

   Pair it with an AGENTS.md snippet. Examples alone are weak for syntax safety, so the skill should tell agents to run the validator.
5. Publish JSON Schemas for front matter and block payloads, kept within the API-supported subset (no recursion, `oneOf` or `not`). Agents can then use strict tool use or structured outputs to emit blocks. Keep free-text reasoning outside the constrained part.

**Check before sharing**
1. Define one diagnostic object:
   - Rule ID, severity, a plain-language message, a location (line and column range plus a block ID or JSON Pointer path), help text, a docs link, related locations, and an optional fix with an applicability level.
   - Render it both as human text and as JSON, mappable to LSP and SARIF.
2. Write messages that are self-contained for LLMs: what is wrong, where, and the expected form with a short example. Keep help text separate from the error.
3. Check meaning, not just syntax: referenced columns and nodes exist, IDs are unique, required captions are present, and so on.
4. Provide deterministic fixes for mechanical errors such as unclosed blocks or fence length. Keep rule IDs stable and add fingerprints so CI can track issues.
5. Optionally flag hidden content as a security hint, coordinated with the security workstream.

**Searchable by meaning**
1. For zero-preparation indexing:
   - Plain UTF-8 text.
   - Ordinary headings for sections.
   - Captions or titles and textual data inside chart, table and diagram blocks.
   - Front matter with typed fields.
   - A file extension that existing tools match. If Tavola adopts a new extension, document the one-line configuration for qmd, ck and others.
2. Specify how a tool should build chunk context deterministically: document title, description and date plus the heading path. This approximates Contextual Retrieval without LLM cost.
3. Keep embeddings out of documents. Either leave caching to tools, or define an optional, deletable sidecar cache keyed by content hash and embedding-model ID.
4. Reference tool or guidance only:
   - (a) Guidance plus conformance tests against popular tools (qmd, ck, semtools, Docling and LangChain chunkers).
   - (b) A thin reference indexer and MCP server on SQLite FTS5 plus sqlite-vec that returns block-level anchors and citation-ready text.
   - (c) Tavola-aware chunkers contributed to existing tools.

   Evidence for each: (a) suits small libraries and grep-first agents, (b) is the only route to anchor-precise results, and (c) spreads the format. These can be combined.

**Precise citations**
1. Use layered anchors:
   - Stable, short, readable IDs for sections and blocks: author-written where present, otherwise generated and then persisted in the file.
   - Generated slugs (GitHub or Pandoc rules) as a fallback.
   - W3C-style quote selectors for spans smaller than a block.
   - An optional hash or length check to detect a changed citation target.
2. Define Tavola's own fragment grammar, since RFC 7763 leaves it to variants, and consider registering a variant under RFC 7764. The rendered HTML view can also support `#:~:text=` links.
3. Document how to feed Tavola to citation APIs:
   - Send blocks as Anthropic custom-content blocks; block indices then map to block IDs.
   - Or send plain text and map character offsets back to source positions.
   - Retrieval tools should add in-file anchors to file-level citations such as OpenAI's.

**Self-describing**
1. Use YAML front matter with a small set of fields mapped to schema.org and DCMI:
   - title, description or abstract, topic (`about`), audience, language (BCP 47), author.
   - Dates: published (or created) and modified, in ISO 8601.

   Publish the JSON-LD mapping.
2. Topic: free text plus optional controlled terms, which may carry URIs. Audience: a suggested vocabulary with free text allowed. Keep metadata flat and typed so it exports to Bedrock-style sidecars and filter APIs.

**Agent consumption**
1. The raw file must read well as plain Markdown, since that is how agents ingest everything today.
2. Optionally generate an llms.txt-style index for a library. Expose documents, sections and blocks as MCP resources or URI templates.

### Gaps
Open questions for the architecture phase:
- File extension and media type: `.md` with a variant, or a new extension. This trades compatibility against "no extra preparation."
- Rich-block delimiter syntax: needs a LatentMD-style generation experiment across current models.
- ID scheme: whether IDs are required on every block or only on cited ones, and whether to generate and persist them automatically.
- Whether to ship a reference search tool, and what it would cost to maintain: qmd's local models alone are about 2 GB.
- Unmeasured: the retrieval benefit of deterministic metadata and heading-path chunk prefixes on a Tavola corpus.
- Unmeasured: the repair success of Tavola diagnostics with current models.
