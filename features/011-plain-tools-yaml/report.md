# Report: plain tools and YAML (EXP-02 and EXP-18)

> **Summary**
> - **What:** GitHub, GitLab, VS Code and the Obsidian reading view hide the Tavola comments. Obsidian Live Preview shows them. GitHub and GitLab anchors differ from Tavola slugs. PyYAML and go-yaml read plain dates as timestamps.
> - **Who:** the specification editor, who takes the proposed fixes to SL-08, and the project lead, who reviews this report.
> - **Decision:** SL-08 decides four fixes: the slug rule, a timestamp hazard, the mdformat advice and the Obsidian wording of pins §11.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions).

## 1. Runs

| Run | Where | Harness commit | Result lines |
|---|---|---|---|
| Cloud | The cloud container, on 26 December 2026, with Node.js 22.24.0, Python 3.13 and Go 1.27.5 | `be32398` on `test/exp-02-18-plain-tools` | 1,461 |
| Apps | The project lead's Mac, on 27 December 2026 (Sydney time), by computer use and Claude's browser | `37e1dcf` | 14, with screenshots in `evidence/` |

The tool versions are in the [ledger](plan.md#4-complexity-ledger). GitHub rendered each file through the contents API on the harness branch.

## 2. Display (S-001)

| Tool | View | Files that hide every probe | Verdict |
|---|---|---|---|
| GitHub | File view | 5 of 5 | Pass |
| VS Code stand-in: markdown-it with HTML and links on | Preview set-up | 5 of 5 | Pass. The real app agrees. |
| GitLab | File view, in a private project | 5 of 5 | Pass |
| VS Code | Markdown preview | 2 of 2 checked: the heading file and the example file with its asset section | Pass |
| Obsidian 1.16.2 | Reading view | 2 of 2 checked: the heading file and the file with two assets | Pass |
| Obsidian 1.16.2 | Live Preview | 0 of 2 checked | Fail. Each id comment and the whole asset section show as dimmed text. |

## 3. Save (S-002)

| Tool | Id comments kept | Asset section kept | Other changes |
|---|---|---|---|
| Prettier 3.10.3 | 18 of 18 | 2 of 2 | It writes `***` as `---`, against W06. It pads table cells to one width. |
| mdformat 1.0.0 | 18 of 18 | 2 of 2 | It breaks the front matter in 5 of 5 files. The first `---` becomes a thematic break, and the YAML becomes a heading. |
| VS Code | 2 of 2 | 1 of 1 | None. The project lead added `!` to one line and saved. Only that line changed. |
| Obsidian 1.16.2 | 2 of 2 | 1 of 1 | None. The same edit in Live Preview gave the same bytes as the VS Code save. |

All four tools keep each comment byte for byte. mdformat needs the `mdformat-frontmatter` plugin to keep front matter, and its defaults do not load it.

So S-001 holds for each tool but Obsidian Live Preview. Live Preview is Obsidian's default editing view, so an Obsidian user sees the comments while editing. Pins §11 says Obsidian hides them, so SL-08 decides whether to name the reading view only.

## 4. Slugs (S-003)

S-003 fails. GitHub keeps the space before the id comment in its slug, so `## Revenue <!-- id: revenue -->` gets the anchor `revenue-`. Tavola trims the text first, and gets `revenue`.

| Heading | Tavola slug | GitHub anchor |
|---|---|---|
| `## Revenue <!-- id: revenue -->` | `revenue` | `revenue-` |
| `## Trailing space    <!-- id: trailing -->` | `trailing-space` | `trailing-space----` |
| `## Revenue`, after the heading above | `revenue-1` | `revenue` |
| `## Parse call`, after `## The parse call <!-- id: parse-call -->` | `parse-call-1` | `parse-call` |

All 10 headings with or after an id comment differ. The H1 with no comment is the one control, and it is equal. GitLab gives the same 11 anchors as GitHub. The harness has each row.

So a link `#revenue` works in a Tavola viewer but not on GitHub or GitLab. Two fixes exist. Tavola can apply GitHub's rule, with the space, or a writer can omit the space. Format §7 requires the space, so either fix changes a rule. SL-08 decides.

## 5. Escaped HTML (S-004)

| Set-up | What it shows |
|---|---|
| markdown-it 15.1.1 with its defaults | Each id comment as text at the end of its heading, and the whole asset section as one paragraph of base64 |
| micromark 4.0.3 with its defaults | The same as markdown-it |
| GitHub, VS Code stand-in | Nothing |

The set-ups that turn raw HTML off show the most, as RK5 expects. Any tool built on these defaults, such as a static site generator, shows the comments.

## 6. YAML values (S-005)

S-005 fails for two of three readers. js-yaml 5.6.1 gives the Tavola values for 200 of 200 cases. PyYAML 6.0.5 and go-yaml v4.0.0 give them for 86 of 200.

Every difference is one form: a plain scalar in the YAML 1.1 timestamp form, such as `date: 2026-12-11`. PyYAML gives a date object, and go-yaml gives a `time.Time`. The hazard table of [tavola-grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml) does not list this form, so W02 writes it plain. The example file has `date: 2026-12-11` too.

| Reader | Cases the same | Cases the same with timestamps quoted |
|---|---|---|
| js-yaml 5.6.1 | 200 of 200 | 200 of 200 |
| PyYAML 6.0.5 | 86 of 200 | 200 of 200 |
| go-yaml v4.0.0 | 86 of 200 | 200 of 200 |

Proposed fix (FR-010): add the YAML 1.1 timestamp form to the hazard table. W02 then quotes it, and `syntax.yaml-implicit-type` warns on it. SL-08 decides.

## 7. Format stability (S-006)

S-006 passes. The throw-away writer formats 200 canonical cases and 20 non-canonical inputs. The second run changes no byte in 220 of 220. The first run changes each of the 20 non-canonical inputs, and none of the 200 canonical cases.

The writer is not the core writer. SL-09 builds that, and it can reuse the two-run check.

## 8. Method notes

- A probe is an id, or 16 characters of base64 ([research](research.md#1-decisions), row "Comment probe"). A pass means that no probe shows in the visible text or the accessibility tree.
- The cases weight the hazard forms at 60%. So the counts in section 6 show which forms fail, not how often real files fail.
