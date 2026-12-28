# Research: asset section with verified hashes

> **Summary**
> - **What:** the design choices of the SL-11 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** a synchronous in-house SHA-256, three passes with limits before any decode, and the verified bytes beside the tree.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| SHA-256 | In-house and synchronous | The project lead chose it on 27 December 2026 (U65). A spike on Node 22 hashed 22 MiB in 160 ms, and matched `node:crypto` at 0, 1, 55, 56, 63, 64, 65 and 1,000 bytes. | Web Crypto: `parse` would return a promise. `@noble/hashes`: a dependency admission under ENG-02. |
| Over a limit | The first asset over a limit and each later one get status `limit` | The project lead chose it on 27 December 2026 (U65). [Security §7](../../docs/architecture/security.md#7-resource-limits) shows a placeholder for each. File order makes the result one rule. | Fail only the asset over its own size: the count and total limits still need an order. Fail the whole section: one large asset hides the rest. |
| Declared sizes | The limits count the declared `size`, before any decode | No work goes into an asset that never shows. A false small size fails the length check of FR-006 before its decode. | Count decoded sizes: a hostile file decodes 32 MiB first |
| Base64 | In-house canonical decoder | It must reject non-canonical text (R-PKG-003) and run in every runtime. `Uint8Array.fromBase64` is missing from Node 24. | `Buffer`: Node only, and it accepts non-canonical text |
| Bytes | `ParseResult.assetBytes`, outside the tree | The tree stays JSON for the adapters. A viewer needs the bytes without a second decode. | Base64 in the tree: the adapters would copy 22 MiB of text. A second call: decodes twice. |
| Diagnostics on a bad section | One `asset.invalid`, at the first bad line | Later lines often fail for the same cause. The whole section already shows as text. | One for each bad line: noise for one cause |
