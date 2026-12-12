# Tavola v1 validation experiments

**Status:** current. **Purpose:** the validation experiments EXP-01 to EXP-21 and X-ENG-1 to X-ENG-8, with criteria and milestones. **Owner:** specification editor.

This file gives the question, the analysis ids, the success criterion, the effort and the milestone of each experiment. The Milestone column is the one home of the milestone of each experiment: the milestone in which the experiment runs and reports. [Roadmap §2](roadmap.md#2-exit-criteria-and-platform-gates) names the results that gate an exit. The [roadmap](roadmap.md#1-milestones) lists the same ids for each step, and `tools/doccheck` checks that the two agree. [Pins](pins.md#9-time-budgets) holds each product budget and limit that an experiment checks. The success criterion of an experiment is the one home of its other targets.

The analyses proposed 46 experiments. This plan merges 40 of them into 20, and §3 lists the other six. Owner decision U11 adds EXP-21. The "Analysis ids" column names the analysis experiments that each one replaces. A REV id names the review finding that changed it.

## 1. Product experiments

| ID | Question | Analysis ids | Success criterion | Effort | Milestone |
|---|---|---|---|---|---|
| EXP-01 | Do agents write valid Tavola: fences, ids, front matter, chart, dataset and markers? | SYN E1, CMP E1 and E2, VIE X1, AGT X1 and X2; research experiments 1 and 2; REV-14 | The agent reliability targets of [pins §11](pins.md#11-quality-targets-for-v1) hold, within the repair round limit of [pins §10](pins.md#10-resource-limits). Marker placement is right in 95% or more. No `machineApplicable` fix in 200 is wrong. The test counts each of the five [author warning](validator.md#7-agent-skill) traps. | 4 person-weeks plus model cost | M0 |
| EXP-02 | Do common viewers and editors hide id comments and the asset section, and keep them on save? | SYN E2, E-PKG-1, E-PKG-4; REV-09 | GitHub, GitLab, VS Code and Obsidian do not show them. A save in VS Code, Obsidian, Prettier or mdformat does not change them. The report lists each tool that escapes raw HTML, and what it shows. The test also records the GitHub slug of a heading with an id comment, and checks that it equals the Tavola slug. | 5 days | M0 |
| EXP-03 | Can a Diagram frame, a Scene frame or an image leak data or run script? | SEC experiment 3, E-BRW-1; research experiment 3; REV-01, REV-02 | No DNS query or connection reaches a canary host on leak channels LC1 to LC18. The test covers Chromium, Firefox and WebKit, each CSP case of the host page, and host pages with and without `frame-src`. Channel LC18 opens each image as a document, by the context menu and by a drag. The experiment also specifies the start-up probe for frame navigation. | 15–20 days, then 2 days each quarter | M1, M2 |
| EXP-04 | Do readers understand the data prompt, the policy notes and the signature states? | SEC experiment 4; research experiment 4; U11 | 80% of readers say correctly what the viewer sends. 20% or fewer approve an attacker network host. 80% can tell a pre-approved or blocked data source from a prompted one. | 10 days | M2 |
| EXP-05 | Does the search profile retrieve and cite well with the default model? | AGT X3; research experiment 5; REV-10 | The context line cuts top-20 failures by 20% or more. The cited anchor holds the answer in 95% or more of hits. The default embedding model (O7) meets its size limit. | 3 person-weeks | M4 |
| EXP-06 | Is the core fast enough in the browser, the editor and the native binary? | E-BRW-3, AGT X5, E-PKG-2; REV-05 | The core meets the parse, LSP and binary speed budgets in [pins §9](pins.md#9-time-budgets) on the reference devices. The result sets the SEC-17 body byte limit. The slowest supported device parses a file at the limit within its budget in pins §9. | 2 weeks | M0, first |
| EXP-07 | Is a long report fast in the browser? | CMP E7, E-BRW-2, E-PKG-8 | The first screen of a long report meets its budget in [pins §9](pins.md#9-time-budgets) on the reference phone. A text-only file loads no drawing engine. Each bundle chunk is within its [budget](pins.md#8-bundle-chunk-budgets). | 1 week | M2 |
| EXP-08 | Does the Mermaid subset fit real diagrams, and does the scene converter keep them correct? | CMP E3, SYN E5; REV-01 | 70% or more of public flowcharts and sequences pass unchanged. GitHub draws the `id` header. On 50 grouped diagrams, dagre is not worse than ELK. On the same 50, the scene keeps every node, edge and label of the Mermaid SVG. If not, the frame makes a PNG. | 6 days | M0 |
| EXP-09 | Do the deck rules and the layout override match what authors want and what fits? | VIE X2, X3, X5; U12 | The experience target of [pins §11](pins.md#11-quality-targets-for-v1) holds. 2% or fewer of in-budget slides overflow. The presenter window stays in sync in 10 of 10 talks. Each of the eight layouts holds its test slides. A mismatch falls back to the automatic layout with `deck.layout-mismatch`. Authors pick the intended layout in 90% of tries. | 12 days | M3 |
| EXP-10 | Is the PDF accessible? | VIE X4 | 90% or more of files pass the veraPDF checks for structure, titles and alt text. | 3 days | M3 |
| EXP-11 | Can screen reader users read charts, tables and placeholders? | CMP E5 | The screen reader target of [pins §11](pins.md#11-quality-targets-for-v1) holds. 5 of 5 users understand the placeholder. Users can tell the 8 colour groups apart. | 4 days | M2 |
| EXP-12 | Is the extension runtime practical and contained? | CMP E6, SEC-E2, E-PKG-7; REV-06 | A waterfall extension runs in less than 20 ms, and its size is less than 200 KiB. The extension call limits stop a hostile module in three browser engines and in the native binary. The viewer checks the pin before it loads a module. | 2 weeks | M1 |
| EXP-13 | Does the v1 signature verify, and does line 2 keep the C2PA A.9 shape? | SEC-E4; REV-11 | The Ed25519 DSSE signature verifies in the browser and in the native binary. One changed byte gives `invalid`. A sample C2PA manifest on line 2 gives `not_checked`, and c2patool still reads it. | 3 days | M4 |
| EXP-14 | Do hidden-text rules give false alarms in real multilingual text? | SEC-E5; REV-03 | The rules give errors in 1% of files or fewer. The test includes each carrier in the hidden-content table. | 4 days | M5 |
| EXP-15 | Does pre-rendered mode match the live render, and do crawlers index it? | E-BRW-4, E-BRW-5, E-BRW-6; REV-07 | The display plans are identical. Text directives work in three browser engines. Search engines index all 20 test pages. The publish action fails on a stale source hash. | 1 week plus 30 days | M3 |
| EXP-16 | Can readers open a file that they get by email? | E-BRW-7 | 8 of 10 readers open the deck view within 2 minutes. | 3 days | M5 |
| EXP-17 | Do citations survive edits? | AGT X4 | The re-anchor outcome of 90% or more of citations is not `orphaned` after ten revisions. | 1 week | M4 |
| EXP-18 | Do generic YAML tools read canonical Tavola YAML with the same values, and is the formatter stable? | SYN E4, SYN E6; REV-05 | js-yaml, PyYAML and go-yaml give identical values for 200 canonical cases. A second format run changes no byte. | 5 days | M0 |
| EXP-19 | Is the name free? | E-PKG-6 | No mark blocks the name in Australia, the US or the EU. | 2 weeks | M0 |
| EXP-20 | Do real brand palettes pass the contrast gate? | VIE X6 | 80% or more pass, or pass after one colour change. | 2 days | M3 |
| EXP-21 | Can an organisation enforce its policy in managed browsers? | U11, C39 | A managed viewer build, generated for one organisation, applies every locked rule in Chromium, Edge and Firefox with enterprise policies. The reader cannot change a locked rule. Each decision report shows `enforced`. The network log matches the reports, and it shows requests only to the origins in the build's `connect-src`. | 2 weeks | v1.1 |

## 2. Platform experiments

The engineering platform adds eight experiments. Each one must pass before its milestone exits ([roadmap §2.2](roadmap.md#22-platform-gates)).

| ID | Risk | Method | Success criterion | Effort | Milestone |
|---|---|---|---|---|---|
| X-ENG-1 | macOS notarisation rejects a single executable application (SEA) with the V8 JIT entitlements. | Sign the SEA with Developer ID and the hardened runtime. Notarise it with `notarytool`. Download it with quarantine on macOS 15 and 26. | `spctl -a -vv` accepts it. `tavola version` runs with no warning. | 2 days | M1 |
| X-ENG-2 | The project has no Windows signature path. | Apply to SignPath Foundation. In parallel, check Azure Artifact Signing for the legal entity (O13). | One path signs a test binary that SmartScreen accepts. | 1 week elapsed | M1 |
| X-ENG-3 | puppeteer-core inside the SEA cannot print a tagged PDF. | Bundle puppeteer-core into the binary. Print the example file with `tagged` and `outline`. | The PDF has a structure tree and an outline. veraPDF finds no PDF/UA-1 failure from Chromium. | 2 days | M1 |
| X-ENG-4 | CI misses the pull request time budget. | Measure 50 pull requests. | The 90th percentile meets the "Pull request to `ci-ok`" budget in [pins §9](pins.md#9-time-budgets). If not, shard Playwright or add Turborepo. | 1 day | M2 |
| X-ENG-5 | Visual tests are not stable. | Run the visual suite 20 times in the pinned container. | The flake rate is less than 0.5%. | 2 days | M3 |
| X-ENG-6 | Builds differ across runners. | Build the unsigned binary and the release folder on two runners on two days. | The SHA-256 values are the same. | 1 day | M2 |
| X-ENG-7 | Fuzz minutes exceed the free limit. | Measure one month of the fuzz rotation. | The rotation uses the fuzz minutes in [pins §10](pins.md#10-resource-limits) or fewer (O21). | 1 day | M1 |
| X-ENG-8 | The A/B speed test fails at random. | Run the A/B job 100 times on a change that does nothing. | The false failure rate is less than 2%. | 1 day | M1 |

## 3. Experiments not in this plan

Six analysis experiments have no slot yet. They are SEC-E3 (Vega in Wasm), E-PKG-5 (an independent parser from the specification text), CMP E4 (scene converter parity), SYN E3 (built-in name collisions), AGT X6 (a check of numbers in prose against the data) and E-PKG-3 (the OS types of a name with two dots, such as `a.tavola.md`). Open item O22 decides whether each one runs. Canonical fuel across Wasm runtimes moves to 1.x with C33.
