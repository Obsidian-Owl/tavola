# Agent guide to this repository

> **Summary**
> - **What:** the design documents of Tavola, a safe document format based on Markdown. No code yet.
> - **Who:** AI agents and people who read, answer from or edit these docs.
> - **Decision:** start at [docs/README.md](docs/README.md). Current docs win. Never answer from `docs/archive/`.

## Reading order

Stop at the first layer that answers the question.

| Layer | Open | Use it for |
|---|---|---|
| L0 | [docs/README.md](docs/README.md) | Which file answers which question |
| L1 | [docs/architecture/README.md](docs/architecture/README.md) | The design in one read |
| L2 | One topic file in `docs/architecture/` | The complete rules for one area |
| L3 | Records in `docs/architecture/` and [docs/spec/](docs/spec/README.md) | One row for each id; grammars and schemas |
| L4 | `docs/archive/` | Evidence only. Not the design. |

| Task | Open first |
|---|---|
| Learn the syntax | [format.md](docs/architecture/format.md) |
| Find a version, budget or limit | [pins.md](docs/architecture/pins.md) |
| Find a rule id, such as `deck.split` | [spec/rules.md](docs/spec/rules.md) |
| Find a decision id, such as `SEC-07` | [decision-register.md](docs/architecture/decision-register.md) |
| Define a term or an id prefix | [glossary.md](docs/glossary.md) |
| Find open work | [open-items.md](docs/architecture/open-items.md) |
| Read the owner's requirements | [requirements.md](docs/requirements.md) |

## Rules

- **Current docs win.** L1, L2 and `docs/spec/` are the design.
- **Never answer from or cite `docs/archive/`.** It holds superseded text. `.ignore` hides it from ripgrep. Use `rg --no-ignore PATTERN docs/archive` only to audit history.
- **One fact, one place.** Link to the home of a fact. Do not copy it. Homes: `pins.md` for pins, budgets and limits; `glossary.md` for terms; `spec/rules.md` for rule ids; `decision-register.md` for decisions.
- **Ids are stable.** Never reuse or renumber an id.

| Id | Meaning |
|---|---|
| K1 to K15 | Key decisions |
| `SYN-01`, `SEC-07` and similar | Decisions |
| U1 to U12 | User decisions |
| C01 to C43 | Conflicts |
| EXP-01 | Experiments |
| O1 | Open items |
| M0 to M5 | Milestones, never browser modes |
| `category.name` | Diagnostic rule ids |

The [glossary](docs/glossary.md) lists every id family.

## Before a commit

1. Write to [docs/STANDARD.md](docs/STANDARD.md): header block, short sentences, Australian English.
2. Run `tools/doccheck/run.sh` from the repository root.
3. Fix each link, header, budget and Mermaid problem.
