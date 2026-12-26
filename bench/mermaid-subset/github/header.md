# EXP-08 header test

GitHub should draw this diagram, with its `id` header and its accessible title and description.

```mermaid
---
id: approval-flow
---
flowchart LR
  accTitle: Approval flow
  accDescr: A request goes to review, then to approved or to changes requested.
  A["Request"] --> B{"Review"}
  B -->|yes| C(["Approved"])
  B -->|no| D["Changes requested"]
```
