# Open items

**Status:** current. **Purpose:** the open items O1 to O43, each with one owner role, one due milestone and the gate that needs it. **Owner:** specification editor.

Each open item has one owner role and one due milestone. If the owner role cannot close an item by its due milestone, it records a new date here. A closed item names the file that closes it. The [roadmap](roadmap.md) gives the milestones.

The Gates column names the exit criterion or platform gate of [roadmap §2](roadmap.md#2-exit-criteria-and-platform-gates) that needs the answer, or "None". An item with "None" does not block a milestone. To find one row, search for `^| O17 |`.

| Id | Question | Owner role | Due | Gates | Status |
|---|---|---|---|---|---|
| O1 | Which two scatter shapes do colour groups 7 and 8 use? The first half of the old item, the scene colour roles, closed with C26: scene paint uses the theme colour roles ([scene format](../spec/scene-format.md)). | Specification editor | M0 | None | Open |
| O2 | Where do the `syntax.*` and `deck.*` rule ids live? | Agent tools lead | M0 | None | Closed: [docs/spec/rules.md](../spec/rules.md) holds them |
| O3 | Does a front matter key mark a file for deck fit checks? | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O4 | WebKit can run sandboxed frames on the page thread. If it does, does the renderer use restricted mode or pre-rendered diagrams? | Security lead | M2 | M2 exit: safety claim or restricted mode | Open |
| O5 | Do files with Mark of the Web get stricter defaults? | Security lead | M2 | None | Open |
| O6 | Does the viewer web app accept a `?src=` URL, and what does it show before the fetch? The fetch loads the file itself, so the file is not external data. It needs a `connect-src` for that one URL, which the standalone mode CSP does not have in v1 (C39). Standalone mode still never fetches data for a block. | Renderer lead | M2 | None | Open |
| O7 | Which default embedding model does the indexer use? It needs an open licence and a size limit (REV-10). | Agent tools lead | M1 | None | Open |
| O8 | How does an agent sign for a person? | Security lead | After v1 | None | Open |
| O9 | Does the JDF series agreement offer OWFa 1.0? | Specification editor | M5 | None | Open |
| O10 | Can the folder form read sibling files outside an opened workspace? Until this closes, the format allows embedded assets only. v1 ships the single-file form only. If this closes "yes", the folder form enters the format in 1.x (C52). | Security lead | M0 | M0 exit: draft 0.1 rules | Open |
| O11 | Who runs the extension prefix registry, and how? | Specification editor | M1 | None | Open |
| O12 | How does the security response process meet the 7-day advisory rule (C06)? | Security lead | M1 | M1 platform gate: advisory path | Open |
| O13 | Which legal entity holds the Apple and Windows code-signing identities and the Apple developer account (ENG-17, X-ENG-2)? | Specification editor | M0 | M2 platform gate: signed binaries | Open |
| O14 | How can the public standalone viewer show reader-approved live data in 1.x? In v1 it never fetches, and an external data block shows static data and a note (C39). The v1.1 managed viewer build does not wait for this item. | Security lead | 1.x | None | Open |
| O15 | Which domain holds the schema `$id` values, rule pages and package paths (U10)? | Specification editor | M0 | M0 exit: project domain | Open |
| O16 | What was the body byte limit? EXP-06 measured it. | Core lead | M0 | M0 exit: body byte limit | Closed: 512 KiB ([EXP-06 report](../../features/002-parse-speed/report.md#3-body-byte-limit)). O20 can still change it. |
| O17 | Does EXP-08 choose dagre or ELK? What SVG-to-scene conversion cost is too high, so that the Diagram frame returns PNG bytes for all diagrams ([components §5](components.md#5-the-mermaid-block), C62)? | Renderer lead | M0 | M2 exit: bundle chunk budgets | Open |
| O18 | Must Tavola mode require `topics` and `audience`? Until then, the design covers the self-describing requirement only in part. | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O19 | Does the project owner confirm two decisions that have no U row? First, Go and Python wrappers ship in v1, built in M1 (REV-05). Second, the safety claim in embedded mode needs a `frame-src` rule in the host page, else restricted mode (REV-08). Does the project owner also confirm C39? | Specification editor; the project owner decides | M0 | None | Closed: [U13 and U14](decision-register.md#owner-decisions-u) answer the C39 and wrapper questions. The owner gave no answer on REV-08, which stands as decided. |
| O20 | Which reference laptop and reference phone do the time budgets use? | Specification editor | M0 | M2 exit: time budgets | Open |
| O21 | Which GitHub plan does the project use, and does it give enough fuzz minutes (X-ENG-7)? | Specification editor | M1 | M1 platform gate: fuzz targets | Open |
| O22 | Do the six unscheduled analysis experiments run, and in which milestone? [Experiments §3](experiments.md#3-experiments-not-in-this-plan) says what each one tests. | Specification editor | M0 | None | Open |
| O23 | How do extension trust levels work without signatures (PKG-13, C51)? | Security lead | M2 | None | Open |
| O24 | How does an organisation configure its trust store for signature keys? | Security lead | M2 | None | Open |
| O25 | Which command starts the MCP server? | Agent tools lead | M4 | None | Open |
| O26 | Which URL does a fragment's `conformsTo` value use? It waits for O15. | Specification editor | M1 | None | Open |
| O27 | Which Apple uniform type identifier does a Tavola file use? It waits for O15. | Specification editor | M1 | None | Open |
| O28 | Does RFC 8785 canonical JSON work for the two sample extensions (C42)? | Renderer lead | M4 | M4 exit: two sample extensions | Open |
| O29 | Does the rule `export.alt-absent` (error) still hold? `a11y.image-alt` gives only a warning for an image with no alt text, and the schemas already require the text alternatives of charts and diagrams. | Agent tools lead | M0 | None | Open |
| O30 | Organisation fetch proxy, private-network data sources and an organisation-wide external-link confirmation: which keys does the policy file add, and how do viewers apply them (C55)? | Security lead | v1.1 | None | Open |
| O31 | Does the VS Code client, `@tavola/vscode`, ship in M2? | Agent tools lead | M2 | None | Open |
| O32 | Which fonts does a theme get? A theme names fonts only (`font.heading`, `font.body`, `font.mono`). SEC-03 loads fonts only from the viewer origin, never from the file. Options: the reader's installed fonts with a generic fallback, or font files that the viewer ships. The answer also sets how the frames, the `static` pre-render and the PDF get the fonts ([browser §5.1](browser.md#51-directives-for-each-browser-mode) `font-src`). | Renderer lead | M2 | None | Open |
| O33 | What does a viewer show for a file that is not valid UTF-8 (`syntax.encoding`), and what Tavola tree does `@tavola/core` build from it? | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O34 | Which extensions run under a policy file that has no `extensions` section? Today the default is `allow` ([data policy §6.5](data-policy.md#65-extension-rules)). Options: keep `allow`, or `prompt`. Decide before SL-30 builds the policy gate. | Security lead | M2 | None | Open |
| O35 | Which slug rule closes the GitHub gap of EXP-02? GitHub keeps the space before an id comment, and it ignores explicit ids when it adds a suffix ([EXP-02 report](../../features/011-plain-tools-yaml/report.md#4-slugs-s-003)). Options: apply GitHub's rule or write no space, plus drop the explicit-id step of the slug suffix rule. The answer also corrects the glossary "Slug" row, format §7 and fragment rule 2. | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O36 | Does the hazard table of tavola-grammar §8 add the whole YAML 1.1 timestamp pattern? PyYAML and go-yaml read plain dates and times as timestamps ([EXP-18 report](../../features/011-plain-tools-yaml/report.md#6-yaml-values-s-005)). | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O37 | Obsidian Live Preview shows the comments and the asset section, so 4 of 7 parser set-ups hide them ([EXP-02 report](../../features/011-plain-tools-yaml/report.md#2-display-s-001)). Does pins §11 name the Obsidian reading view only? Does the comment form change, or the 5 of 7 control of RK5? | Specification editor | M0 | M0 exit: draft 0.1 rules | Open |
| O38 | Does W06 stay, given that Prettier writes `***` as `---`? Which doc tells mdformat users to add the front matter plugin ([EXP-02 report](../../features/011-plain-tools-yaml/report.md#3-save-s-002))? | Specification editor | M0 | None | Open |
| O39 | Can pinned Mermaid lay out a diagram in a Worker, with no DOM? Can that Worker also draw the PNG fallback of C62? U45 runs all third-party code in a Worker, so a DOM shim or `OffscreenCanvas` may be needed. A new drawing library needs a conflict log row against C62. Mermaid MUST NOT move back to the frame window (LC3). | Renderer lead | M2 | SL-07, SL-24 | Open |
| O40 | Lint cannot name every HTML sink: `script.text`, `script.textContent`, `script.src`, `javascript:` URLs, `Attr.value` and computed keys. The strict host CSP blocks them with `require-trusted-types-for 'script'` and a `script-src` with no `'unsafe-inline'`. Which check guards a host page that has neither? | Security lead | M2 | SL-21 | Open |
| O43 | The `browser` export of `decode-named-character-reference`, a helper of micromark, decodes through `innerHTML`. Trusted Types blocks that sink, and it is an HTML sink in the bundle. Which build rule makes each browser bundle of `@tavola/core` take the default export, and which test proves it ([SL-09 research](../../features/013-core-parse/research.md#1-decisions))? | Security lead | M2 | SL-21 | Open |
