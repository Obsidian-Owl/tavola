# Spec: M1 decisions

> **Summary**
> - **What:** record the project lead's answers to O7, O11, O12, O21, O26 and O27, and prepare the IANA template.
> - **Who:** the leads that own each item, and the project lead, who reviews this spec.
> - **Decision:** owner decisions U56 to U62, a root `SECURITY.md` and an IANA template in this folder.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [open items](../../docs/architecture/open-items.md).

## 1. Journey

```mermaid
journey
  accTitle: An M1 item closes
  accDescr: The agent researches each item and puts it to the project lead on a card. The project lead answers. The agent records the answer as an owner decision and updates the item.
  title An M1 item closes
  section Ask
    Research the item: 4: Agent
    Answer the card: 5: Project lead
  section Record
    Add the owner decision: 4: Agent
    Close the item, or fix its form: 4: Agent
```

## 2. Rules

The slice changes records only, so it has no scenario tests. The review panel and the project lead prove FR-001 to FR-008. `doccheck` proves the links and anchors.

| Id | Rule |
|---|---|
| FR-001 | Each answer MUST have one owner decision, U56 to U62, that quotes the item it answers. |
| FR-002 | O7, O11, O12 and O21 MUST close, each with a link to its decision. |
| FR-003 | O26 and O27 MUST stay open until O15 sets the domain. Each MUST link the decision that fixes its form. |
| FR-004 | [Pins §6, §9 and §10](../../docs/architecture/pins.md#6-libraries) MUST name the embedding model and its size limit, and the fuzz rotation and its runner. |
| FR-005 | [Packaging §6.1](../../docs/architecture/packaging.md#61-names) MUST say who runs the prefix registry, and how. |
| FR-006 | [Engineering §8](../../docs/architecture/engineering.md#8-releases) MUST allow one release approval while one maintainer works alone. |
| FR-007 | A root `SECURITY.md` MUST give the report path, the scope and the supported versions. It MUST link the times in pins, not copy them. |
| FR-008 | The [IANA template](iana-template.md#2-template) MUST fill each field of RFC 7763 §6.1, and MUST NOT be sent by this slice. |

## 3. Non-goals

- No choice of the project domain (O15).
- No fuzz targets, registry file, registry checks or indexer code.
- No submission to IANA.

## 4. Edge cases

- If O15 picks a domain that is not owned yet, O26, O27 and the IANA template still wait.
- Until the first fuzz targets exist, the rotation runs those that exist, up to five.

## 5. Open questions

None.
