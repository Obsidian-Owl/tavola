# Report: plain tools and YAML (EXP-02 and EXP-18)

> **Summary**
> - **What:** GitHub and GitLab hide the Tavola comments. VS Code and the Obsidian reading view hide them in the 2 files that ran. Obsidian Live Preview shows them. GitHub and GitLab heading ids differ from Tavola slugs. PyYAML and go-yaml read plain dates as timestamps.
> - **Who:** the specification editor, who takes the proposed fixes to SL-08, and the project lead, who reviews this report.
> - **Decision:** SL-08 decides four open items: O35 to O38 of [open items](../../docs/architecture/open-items.md).

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions).

## 1. Runs

| Run | Where | Harness commit | Result lines |
|---|---|---|---|
| Cloud | The cloud container, on 26 December 2026, with Node.js 22.24.0, Python 3.13 and Go 1.27.5 | `be32398` on `test/exp-02-18-plain-tools` | 1,461, in `bench/plain-tools/results-cloud.jsonl` |
| Apps | The project lead's Mac, on 27 December 2026 (Sydney time), by computer use and Claude's browser | `0a7fcec` on `test/exp-02-18-plain-tools` | 14, in `bench/plain-tools/results-device.jsonl` |

The screenshots are in `bench/plain-tools/evidence/` on the harness branch. They show the app window only. The tool versions are in the [ledger](plan.md#4-complexity-ledger). GitHub rendered each file through the contents API on the harness branch.

## 2. Display (S-001)

| Tool | View | Files that hide every probe | Verdict |
|---|---|---|---|
| GitHub | File view | 5 of 5 | Pass |
| VS Code stand-in: markdown-it with HTML and links on | Preview set-up | 5 of 5 | Pass |
| GitLab | File view, in a private project | 5 of 5 | Pass |
| VS Code | Markdown preview | 2 of 5: the heading file and the example file with its asset section | Pass, in part. The stand-in hides them in the other 3, but it does not prove pins §11. |
| Obsidian 1.16.2 | Reading view | 2 of 5: the heading file and the file with two assets | Pass, in part. The rich block, table and example files did not run. |
| Obsidian 1.16.2 | Live Preview | 0 of 2 | Fail. Each id comment and the whole asset section show as dimmed source text. |

S-001 holds for each tool but Obsidian Live Preview. It holds in part for VS Code and the Obsidian reading view, because the real apps opened 2 of the 5 files. Live Preview is Obsidian's default editing view, so an Obsidian user sees the comments while editing. Pins §11 says Obsidian hides them. O37 asks whether pins §11 names the reading view only.

## 3. Save (S-002)

| Tool | Id comments kept | Asset section kept | Other changes |
|---|---|---|---|
| Prettier 3.10.3 | 18 of 18 | 2 of 2 | It writes `***` as `---`, against W06. It pads table cells to one width. |
| mdformat 1.0.0 | 18 of 18 | 2 of 2 | It breaks the front matter in 5 of 5 files. The first `---` becomes a thematic break, and the YAML becomes a heading. |
| VS Code | 2 of 2 | 1 of 1 | Pass, in part: 1 of 5 files. The project lead added `!` to one line of the file with two assets and saved. Only that line changed. |
| Obsidian 1.16.2 | 2 of 2 | 1 of 1 | Pass, in part: 1 of 5 files. The same edit in Live Preview gave the same bytes as the VS Code save. |

All four tools keep each comment byte for byte. So S-002 passes for Prettier and mdformat on 5 of 5 files. It passes in part for VS Code and Obsidian, which saved 1 of 5 files. The two formatters change other Tavola text, and O38 holds both faults:

- Prettier: a Prettier save breaks W06. Options: keep W06, and advise users not to run Prettier on Tavola files. Or change W06 to allow `---`, and say why its hazard no longer applies.
- mdformat: it needs the `mdformat-frontmatter` plugin to keep front matter, and its defaults do not load it. Proposed fix: Tavola docs tell users to add that plugin. O38 picks the doc that holds the advice.

## 4. Slugs (S-003)

S-003 fails. GitHub keeps the space before the id comment in its id, so `## Revenue <!-- id: revenue -->` gets the GitHub id `revenue-`. Tavola trims the text first, and gets the slug `revenue`.

| Heading, in file order | Slug by format §7 | GitHub id and GitLab id |
|---|---|---|
| `# Slug set`, the control, outside the ten of FR-004 | `slug-set` | `slug-set` |
| `## Revenue <!-- id: revenue -->` | `revenue` | `revenue-` |
| `## Q4: revenue, costs & margin! <!-- id: q4-margin -->` | `q4-revenue-costs--margin` | `q4-revenue-costs--margin-` |
| `## Café über Straße 東京 <!-- id: cafe -->` | `café-über-straße-東京` | `café-über-straße-東京-` |
| `## Some *emphasis* here <!-- id: emphasis -->` | `some-emphasis-here` | `some-emphasis-here-` |
| ``## The `parse` call <!-- id: parse-call -->`` | `the-parse-call` | `the-parse-call-` |
| `## A [link](https://example.com) inside <!-- id: link-head -->` | `a-link-inside` | `a-link-inside-` |
| `## Trailing space    <!-- id: trailing -->` | `trailing-space` | `trailing-space----` |
| `## Revenue` | `revenue-1` | `revenue` |
| `## Revenue <!-- id: revenue-two -->` | `revenue-2` | `revenue--1` |
| `## Parse call` | `parse-call-1` | `parse-call` |

All ten headings of FR-004 differ, and the control is equal. GitLab gives the same 11 ids as GitHub. Claude's browser read the `href` of each heading anchor in the GitLab file view, on 27 December 2026 and again during review. The GitLab result line in `results-device.jsonl` lists them.

The differences have two causes:

1. GitHub keeps the space before the id comment. This gives the trailing `-` in the first seven rows after the control.
2. Format §7 moves a slug that equals another node's explicit id to a `-N` suffix. GitHub knows no explicit ids, so it does not. This gives the last three rows. The second of them has cause 1 too.

So a link `#revenue` opens the first heading in a Tavola viewer, but the plain `## Revenue` heading on GitHub and GitLab. Format §7 requires the space before the comment. O35 holds the choice between these options:

- Apply GitHub's rule, with the space. This fixes cause 1 only.
- Have the canonical writer omit the space. This fixes cause 1 only.
- Drop the explicit-id step from the slug suffix rule, so slugs count only earlier slugs. This fixes cause 2, and needs one of the first two options as well. A slug can then equal an explicit id, so the fragment rules must say which one wins.

The result also makes these statements false, and O35 corrects them:

- The [glossary](../../docs/glossary.md#21-format-and-packaging) row "Slug" says a slug is the GitHub id of a heading.
- The [format](../../docs/architecture/format.md#7-ids) row "Heading slug" and its namespace example, and rule 2 of [fragment resolution](../../docs/spec/fragment.md#fragment-resolution), expect GitHub to agree.
- The format section "Why this design" says current GitHub links still work.

## 5. Escaped HTML (S-004)

S-004 passes: the report lists each set-up of FR-003 and what it shows. 4 of the 7 set-ups hide the comments. That misses the RK5 control of [roadmap §3](../../docs/architecture/roadmap.md#3-main-risks), which asks for a comment form that 5 of 7 hide. O37 asks whether the comment form or the control changes.

| Set-up of FR-003 | What it shows |
|---|---|
| GitHub, GitLab | Nothing, in 5 of 5 files |
| The VS Code preview, the Obsidian reading view | Nothing, in the 2 of 5 files that ran. Section 2 has each row. |
| Obsidian Live Preview | Each comment as dimmed source text. It is an editor view, so it shows the source and does not escape the HTML. |
| markdown-it 15.1.1 with its defaults | Each id comment as text at the end of its heading, and the whole asset section as one paragraph of base64 |
| micromark 4.0.3 with its defaults | The same as markdown-it |

The set-ups that turn raw HTML off show the most, as RK5 expects. Any tool built on these defaults, such as a static site generator, shows the comments.

## 6. YAML values (S-005)

S-005 fails for two of three readers. js-yaml 5.6.1 gives the Tavola values for 200 of 200 cases. PyYAML 6.0.5 and go-yaml v4.0.0 give them for 86 of 200.

js-yaml passes because its 5.x `load` uses `CORE_SCHEMA`, the YAML 1.2 core schema, by default. Its dates come only from the separate `YAML11_SCHEMA`. The source is `dist/js-yaml.mjs` of js-yaml 5.6.1, where the load options set `schema: CORE_SCHEMA`.

Each reader gave this typed JSON for `date: 2026-12-11`:

| Reader | Output |
|---|---|
| js-yaml 5.6.1 | `{"date": "2026-12-11"}` |
| PyYAML 6.0.5 | `{"date": {"$timestamp": "2026-12-11"}}` |
| go-yaml v4.0.0 | `{"date": {"$timestamp": "2026-12-11T00:00:00Z"}}` |

Each of the 228 failed reader-case pairs is a plain scalar that matches the YAML 1.1 timestamp pattern. The harness tags each date or time `$timestamp`. Each reader fails the same 114 cases, in three forms:

| Form | Example | Cases, each reader | PyYAML gives | go-yaml gives |
|---|---|---|---|---|
| Date | `2026-12-11` | 64 | A date, tagged `$timestamp` | A time at midnight UTC |
| Date and time, with `T` and an offset | `2026-12-11T09:30:00+10:00` | 35 | A time with the offset | A time with the offset |
| Date and time, with a space and no offset | `2026-12-11 09:30:00` | 15 | A time with no zone | A time in UTC |

The failures fall on `date`, `title`, `description`, `series`, list items of `topics` and `audience`, an author name and three extension keys. The harness lists each pair with its path, the value it gave and the value expected.

The hazard table of [tavola-grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml) does not list these forms, so W02 writes them plain. The example file has `date: 2026-12-11` too.

| Reader | Cases the same | Cases the same with timestamps quoted |
|---|---|---|
| js-yaml 5.6.1 | 200 of 200 | 200 of 200 |
| PyYAML 6.0.5 | 86 of 200 | 200 of 200 |
| go-yaml v4.0.0 | 86 of 200 | 200 of 200 |

Proposed fix (FR-010): add the whole YAML 1.1 timestamp pattern to the hazard table. It also matches forms that the cases did not test, such as a space before the offset, a lower-case `t` and one-digit months. W02 then quotes each match, and `syntax.yaml-implicit-type` warns on it. O36 holds the choice.

## 7. Format stability (S-006)

S-006 passes. The throw-away writer formats 200 canonical cases and 20 non-canonical inputs. The second run changes no byte in 220 of 220. The first run changes each of the 20 non-canonical inputs, and none of the 200 canonical cases.

The writer is not the canonical writer. SL-12 builds that, and it can reuse the two-run check.

## 8. Method notes

- A probe is an id, or 16 characters of base64 ([research](research.md#1-decisions), row "Comment probe"). A pass means that no probe shows in the visible text or the accessibility tree.
- The cases weight the hazard forms at 60%. So the counts in section 6 show which forms fail, not how often real files fail.
