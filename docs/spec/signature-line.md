# Signature line

**Status:** current. **Purpose:** the exact grammar of the optional signature line, and the one v1 scheme, Ed25519 over DSSE. **Owner:** [security](../architecture/security.md).

The [security](../architecture/security.md#9-signature) file is the home of the rules for trust, display and the five signature states.

## 1. Grammar

ABNF (RFC 5234), with RFC 7405 `%s` for case-sensitive strings. `ALPHA`, `DIGIT` and `SP` come from RFC 5234 Appendix B.1.

```abnf
signature-line = "# " ( tavola-block / c2pa-block )        ; line 2 only, without its line end; line 1 is "---"
tavola-block   = %s"-----BEGIN TAVOLA SIGNATURE-----" SP sig-payload SP %s"-----END TAVOLA SIGNATURE-----"
c2pa-block     = %s"-----BEGIN C2PA MANIFEST-----" SP sig-payload SP %s"-----END C2PA MANIFEST-----"
sig-payload    = 1*65536b64url-char                         ; at most 64 KiB
b64url-char    = ALPHA / DIGIT / "-" / "_"                  ; base64url, RFC 4648 section 5, no padding
```

Line 2 ends with `EOL`, the one line-end rule of [Tavola grammar §7](tavola-grammar.md#7-common-rules). The `front-matter` rule there adds it, so `signature-line` does not include it. This grammar decides whether line 2 is a signature line. The `signature-candidate` rule of the Tavola grammar only finds the lines to test.

| Rule | Detail |
|---|---|
| One line at most | A file MUST have zero or one signature line. Only line 2 can be a signature line. |
| Delimiters | The four delimiter strings MUST NOT appear on any other line of the file. |
| Other line 2 | A line 2 that does not match `signature-line` is a normal YAML comment, with the label `hidden: comment`. A payload over 65,536 characters does not match. |
| No front matter | Before it hashes, a signer MUST add an empty front matter (`---` LF `---` LF) to a file that has none. The signature line then goes between the two lines. |
| `TAVOLA SIGNATURE` | The payload is the base64url form of the UTF-8 JSON envelope in section 3. |
| `C2PA MANIFEST` | v1 reserves this label. A v1 viewer reports `not_checked` for it. A signer that writes it MUST set the `c2pa.hash.data` exclusion to exactly line 2 and its line end. |

The line shape follows Annex A.9 of [C2PA](../architecture/pins.md#3-standards): one comment line inside the front matter, between BEGIN and END delimiters. Thus a `C2PA MANIFEST` line can take the same place, and C2PA verification can come in 1.x with no change to the file layout.

## 2. Signed content

| Entry | Definition |
|---|---|
| Signed content | The file bytes without line 2 and its line end. No other change: the verifier does not normalise line ends, Unicode or white space. |
| Content hash | The SHA-256 of the signed content, as 64 lowercase hex digits |

The signed content holds the front matter, the body and the asset section. Thus the signature covers each asset hash and each extension pin.

## 3. The v1 scheme

**Envelope.** The payload decodes to one JSON object. A verifier ignores unknown fields.

| Field | Value |
|---|---|
| `tavola_signature` | `1` |
| `format` | `"ed25519"` |
| `statement` | The exact statement bytes, in base64 (RFC 4648 section 4, with padding) |
| `public_key` | The 32-byte Ed25519 public key, in base64 |
| `signature` | The 64-byte Ed25519 signature, in base64 |

**Statement.** The statement is a UTF-8 JSON object with three fields:

| Field | Value |
|---|---|
| `type` | `"tavola-statement/v1"` |
| `content_sha256` | The content hash (section 2) |
| `created` | The time of signature that the signer claims, in RFC 3339 form. It is a claim, not a trusted time. |

**Signature.** The signer signs the DSSE v1 pre-authentication encoding (PAE) of the statement with pure Ed25519 (RFC 8032).

```text
PAE       = "DSSEv1" SP LEN(type) SP type SP LEN(body) SP body
type      = "application/vnd.tavola.statement+json"
body      = the exact statement bytes
LEN(s)    = the byte length of s, in ASCII decimal digits, with no leading zeros
signature = Ed25519-Sign(private key, PAE)
```

**Key fingerprint.** `SHA256:`, then the unpadded base64 form of the SHA-256 of the 32 public key bytes.

## 4. Verification

A verifier runs these steps in order. The first step that decides gives the state.

| Step | Check | On failure |
|---|---|---|
| 1 | Line 2 matches `signature-line`. | `unsigned` |
| 2 | The label is `TAVOLA SIGNATURE`. | `not_checked`, reason "v1 does not check C2PA" |
| 3 | The payload decodes to a JSON object with `tavola_signature` equal to `1`. | `invalid` |
| 4 | `format` is `"ed25519"`. | `not_checked`, reason "unknown format" |
| 5 | The Ed25519 signature over the PAE of the decoded statement bytes is valid. The verifier checks this before it parses the statement. | `invalid` |
| 6 | The statement parses, its `type` is `"tavola-statement/v1"`, and its `content_sha256` equals the content hash of the file. | `invalid` |
| 7 | The bytes of each asset match the SHA-256 in its asset header line. | `invalid` |
| 8 | The verifier looks up the key fingerprint in the trust stores of the reader and the organisation. | `valid_unknown` if no trust store holds it. Otherwise `valid_trusted`. |

## 5. Example

The example key is the Ed25519 key whose 32-byte seed is the SHA-256 of the text `tavola-example-key-do-not-use`. Do not use it for real files. Its public key is `N2TgL8mH2Z7jm3nTjPcSFy+zoRzlTq9vQpmb8z2eP+k=`, and its fingerprint is `SHA256:CikPRerzfNeAEgG+e1GGahpQkIW8EJXixNTvFJ7fb6k`. The content hash is `0e73321e10a105dfc5c7a3d7ab582a720644166d99ec77233a9ce04c445ed057`. A Node.js check of this file returned a valid signature, and the content hash matched.

````markdown
---
# -----BEGIN TAVOLA SIGNATURE----- eyJ0YXZvbGFfc2lnbmF0dXJlIjoxLCJmb3JtYXQiOiJlZDI1NTE5Iiwic3RhdGVtZW50IjoiZXlKMGVYQmxJam9pZEdGMmIyeGhMWE4wWVhSbGJXVnVkQzkyTVNJc0ltTnZiblJsYm5SZmMyaGhNalUySWpvaU1HVTNNek15TVdVeE1HRXhNRFZrWm1NMVl6ZGhNMlEzWVdJMU9ESmhOekl3TmpRME1UWTJaRGs1WldNM056SXpNMkU1WTJVd05HTTBORFZsWkRBMU55SXNJbU55WldGMFpXUWlPaUl5TURJMkxURXlMVEV4VkRBNU9qTXdPakF3V2lKOSIsInB1YmxpY19rZXkiOiJOMlRnTDhtSDJaN2ptM25UalBjU0Z5K3pvUnpsVHE5dlFwbWI4ejJlUCtrPSIsInNpZ25hdHVyZSI6IncxUVd0UkVTdG1aTVY4emVPQmF4YkVUcXl5NXVWNnNsNHY5MWo2UzRLeWMwSmJ2YmJmVTQ0clB0QnRmLzVDNE16MVBiMy9QOTI3WVJHdnlqWnlKUUJRPT0ifQ -----END TAVOLA SIGNATURE-----
tavola: "1.0"
title: Daily FX rates
description: The AUD exchange rates at 09:00 AEST on 11 December 2026.
date: 2026-12-11
---

# Daily FX rates

The rates are for 09:00 AEST on 11 December 2026.
````
