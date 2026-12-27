# Plan: [FEATURE NAME]

> **Summary**
> - **What:** [the approach in one line]
> - **Who:** [the implementer and the reviewer]
> - **Decision:** [the main design choice that the reviewer approves]

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

[Three to six sentences: what changes, and why this way.]

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: [one sentence that names each changed node and relationship]
  A["[node]"] --> B["[node]"]
```

| Item | Value |
|---|---|
| CALM change | [nodes, relationships, flows or controls; or "none"] |
| Decision records | [ids, or "none"] |
| Impact | [output of `mise run factory:impact`, when it exists] |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | [3, 5 or 6] | [path] |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| [new dependency, interface, option, layer] | [S-00N] | [option] |

## 5. Names

Follow [names](../../docs/factory/names.md#2-the-lexicon). Add a glossary row before a new word.

| New public name | Glossary term | Existing names searched |
|---|---|---|
| [`validateDocument`] | [document] | [the symbols that `mise run factory:names TERM` lists, or "none"] |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | [pass, or the reason] |
| Anti-abstraction: the framework directly, one model for each concept | [pass, or the reason] |
| Appetite: forecast of code and config | [forecast] of [appetite]; if over: reason, simplest cut considered. Also tests, test data and review fixes. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
