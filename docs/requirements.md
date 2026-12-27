# Tavola: elevator pitch and key features

> **Summary**
> - **What:** the owner's requirements for Tavola: the pitch, the users, the features, the v1 scope and the principles.
> - **Who:** everyone who designs, builds or reviews Tavola.
> - **Decision:** these requirements are the input to the design. The [traceability](architecture/traceability.md) file maps each one to the design.

**Status:** current, owner's requirements. **Read next:** [architecture overview](architecture/README.md), [traceability](architecture/traceability.md).

The text below the date line is the project owner's input, word for word. The sentence rules of [STANDARD §5](STANDARD.md#5-rules-for-sentences-asd-ste100) do not apply to it.

Dec 10, 2026 · @Daniel McCarthy

## Elevator pitch

Tavola is an open document format for the agent era. It reads and writes like Markdown, looks like a modern web page or slide deck, and is safe to open from anyone because nothing in the file can run. It is the open alternative to HTML pages and hosted artifacts for documents that agents write for people: as good to read, safe to open, and yours to keep and share on any host.

Agents write it reliably, people read it as a polished doc or present it as a deck, and a library of Tavola files can be searched by meaning out of the box. In Italian, a *tavola* is a board, a table and the illustrated plate in a book: a surface where words and pictures sit together.

## The problem

AI can now produce rich, visual documents, but no existing format is a good home for keeping and sharing them.

- **Markdown** is safe and easy for agents to write, but too plain for charts, diagrams or a presentation.
- **HTML** is rich, but it can carry scripts, trackers and phishing, so sharing an agent-written page is a security risk.
- **Hosted artifacts** from AI vendors are rich and access-controlled, but they live on the vendor's servers, and readers need that vendor's account.
- **Word and PowerPoint** are visual, but hard for agents to edit precisely and hard to search across.
- **None of them** is designed for agents to find and cite knowledge across a library of documents.

## Who it's for

Tavola serves six users, and AI agents count as two of them: one that writes documents and one that reads them.

| User | Who they are | What they need |
| --- | --- | --- |
| Authors | Analysts, consultants and engineers writing reports, briefs and decks | Write in plain text they already know and get a polished visual result without design work |
| Writing agents | LLMs and agents producing documents for people | A small, predictable vocabulary they can generate reliably and check before handing over |
| Retrieval agents | Agents answering questions from a library of documents | Find, quote and cite the exact passage that answers a question |
| Readers | Executives, clients and colleagues receiving a document | Open anything without risk, and read it as a doc or present it as a deck on any device |
| Security and platform owners | CISOs, IT and compliance teams | Confidence that documents cannot run code or leak data |
| Extension builders | Teams adding domain-specific visuals, such as a map or a financial waterfall | A way to add new components without weakening the safety model |

## Key features

Each feature is written as what a user gets, not how it is built.

### Writing (people and agents)

- **Markdown at heart.** Any existing Markdown file is already a valid Tavola document, so people and agents start from what they know.
- **Rich blocks by name.** Authors ask for a chart, diagram or table and describe its content; they never write layout code or styling.
- **Check before sharing.** Authors and agents can validate a document and get plain-language feedback on anything that will not render.
- **Predictable for agents.** A small, documented vocabulary with examples that drop straight into prompts and skills.

### Visuals (readers)

- **Charts and data tables** built from data in the document, with sorting and hover detail.
- **Diagrams** such as flows, sequences and architectures, written as text and drawn by the viewer.
- **Doc and deck from one file.** The same document scrolls as a page or presents as slides, with no second copy to keep in sync.
- **Consistent look.** Documents take on a theme, such as a company brand, without the author styling each block.

### Finding and reusing knowledge (retrieval agents)

- **Searchable by meaning.** A folder of Tavola files can be searched semantically by pointing a search tool at it, with no extra preparation.
- **Precise citations.** Every section and block can be linked to and quoted, so an agent's answer points to the exact passage.
- **Self-describing.** Each document states its topic, audience and date, so search tools and agents can filter and rank.

### Safety (security owners and readers)

- **Safe to open from anyone.** Nothing in a document can run code, so opening an unknown file carries no more risk than opening a text file.
- **Self-contained by default.** A document reaches nothing outside itself; any external data source must be declared, and approved by the reader or by the reader's organisation.
- **Organisation control.** Organisation admins can set data-source policy that readers cannot override: allow, deny, or require a reader prompt. Enforcement can come after v1, but the v1 design must make it possible.
- **Your host, your access.** Tavola makes a file safe to open, and a valid signature from a key you trust shows who signed it. Where you keep the file decides who can open it.
- **Share like a document, not a website.** Send it by email, Teams or Slack, where HTML is often blocked, and readers open the polished doc or deck in the Tavola viewer in their browser, with nothing to install.

### Extending (extension builders)

- **New components, same safety.** Teams can add component types, which run in a sandbox with no network access and no access to the reader's data.
- **Graceful fallback.** A viewer without an extension still shows the document, with a readable placeholder in place of the missing component.

## v1 scope

Version 1 focuses on the three visuals that most often push people from Markdown to slides or HTML, inside a safety model that is on from day one.

- **In v1:** Markdown-compatible writing; charts and data tables; diagrams; layout blocks: grids with cards, KPI tiles, titled callouts, collapsible sections and a contents list; doc and deck views of one file; no network access by default; sandboxed extensions. Documents render in browsers easily and securely; PDF is the only export at launch.
- **Out of scope:** PowerPoint and Word export. The format must not be shaped by any office suite.
- **Later:** tabs. (The five GitHub alert types, such as `> [!NOTE]`, are in v1.)

**Principles**

1. Safe by construction: richness comes from trusted components, never from code in the file.
2. Plain text first: readable in any editor, diffable in git, useful even without a viewer.
3. Agents are first-class users, as writers and as readers.
4. One source, many views: doc, deck and search index all come from the same file.
5. Browser first: the format renders in browsers easily and securely. The browser is the primary display surface, and HTML is never an export.

**Open questions**

- [x] Should readers be able to verify who produced a document and that it is unchanged (signing)? **Decided (12 Dec 2026):** yes, as optional signing in v1. Signing is separate from safety: an unsigned file is equally safe to open.
- [x] Which exports matter at launch: PDF, PowerPoint, HTML? **Decided (11 Dec 2026):** PDF only. Browsers render documents directly, so HTML is not an export. PowerPoint is out of scope.
- [x] Does semantic search ship with a reference search tool, or only with guidance for existing ones? **Decided (12 Dec 2026):** both. A search profile for existing tools, and a thin reference indexer with an MCP server that returns anchors to exact sections and blocks.
