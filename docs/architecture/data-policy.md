# External data and organisation policy

> **Summary**
> - **What:** how a file declares external data, when the renderer fetches it, how the reader gives consent, and how an organisation policy decides first.
> - **Who:** renderer and host page developers, security teams, organisation admins and authors who use live data.
> - **Decision:** a file only requests a declared data source and never grants itself access. Four policy layers decide. v1 ships the policy schema, policy gate and decision report. v1.1 adds policy enforcement.

**Status:** current. **Read next:** [security](security.md), [browser](browser.md), [policy schema](../spec/schemas/policy.schema.json), [decision register](decision-register.md).

## 1. How a data source loads

The policy gate of the renderer decides each declared data source with the flow below. In v1, only embedded mode reaches the policy layers. In v1.1, a managed viewer build also reaches them (§6.3).

```mermaid
flowchart TD
  accTitle: How the policy gate decides a declared data source
  accDescr: Outside embedded mode the block shows static data, and an image shows its image box. In embedded mode, locked admin rules, then reader choice, then organisation rules decide. Live data shows only after approval and every check.
  A["Block or image uses a declared data source"] --> M{"Embedded mode?"}
  M -->|"no"| S["Static data or image box (section 5)"]
  M -->|"yes"| Y1{"Locked admin rule matches?"}
  Y1 -->|"no"| Y2{"Reader choice for this data source?"}
  Y2 -->|"no"| Y3{"Organisation rule or default?"}
  Y3 -->|"no"| P["Action: prompt"]
  Y1 -->|"yes"| ACT{"Action"}
  Y2 -->|"yes"| ACT
  Y3 -->|"yes"| ACT
  P --> ACT
  ACT -->|"deny"| B["Static data or image box, and a 'Blocked' note"]
  ACT -->|"prompt"| Q{"Reader uses Load live data, then approves?"}
  ACT -->|"allow"| F["Renderer fetches the exact URL"]
  Q -->|"no"| S
  Q -->|"yes"| F
  F --> V{"Response passes every check?"}
  V -->|"no"| S
  V -->|"yes"| LIVE["Live data and its note (section 5)"]
```

The block always shows its static data first, and an image shows its image box (§3). Live data replaces them only after approval and after every check passes.

## 2. Who fetches

| Program | Fetches a declared data source? |
|---|---|
| Renderer in embedded mode | Yes, after approval, through its fetcher |
| Public standalone viewer | No in v1 (C39, U13). The block shows its static data and the note "Live data is off in this viewer". |
| Managed viewer build (v1.1) | Yes, from the web origins that its locked policy approves, after the policy layers (§6.3) |
| Pre-rendered page, PDF export | No. They show the static data. |
| `@tavola/core`, validator, indexer, MCP server, agent view | No. They use the static data. |

- The fetcher and the policy gate belong to the renderer, in trusted viewer code. `@tavola/core` has no I/O, so it MUST NOT fetch (C44).
- [Browser §5.1](browser.md#51-directives-for-each-browser-mode) gives the CSP of the public standalone viewer, which has no `connect-src`. Live data that the reader approves in it is open item O14, for 1.x.
- No code path goes from a URL in the file to `fetch`, except a declared data source with approval.

## 3. Declare a data source

A file declares each data source in the front matter key `sources`. The key holds a map from a data source name to one declaration.

```yaml
sources:
  fx:
    url: "https://api.example.com/v2/fx/latest.csv"
    format: csv
    purpose: "Latest AUD exchange rates for the rates table"
    blocks:
      - fx-rates
  partner-logo:
    url: "https://cdn.example.com/brand/partner-logo.png"
    format: image
    purpose: "Partner logo for the title of the report"
```

| Field | Rule |
|---|---|
| Data source name | A Tavola id (C59). The [limits in pins](pins.md#10-resource-limits) cap the number of data sources in the map. |
| `url` | Required. An exact `https:` URL with no fragment, within the length limit in [pins](pins.md#10-resource-limits). It MUST pass the network host check of `safety.source-host`. |
| `format` | Required. `csv`, `json` or `image`. |
| `purpose` | Required. Plain text within the length limits in [pins](pins.md#10-resource-limits). The prompt shows it as "The author says". |
| `blocks` | Required for `csv` and `json`; not allowed for `image`. A list of block ids that the data source refreshes. |
| `max-bytes` | Optional. The largest response the renderer accepts. The default and the ceiling are in [pins](pins.md#10-resource-limits). |
| `cache-minutes` | Optional. How long the renderer keeps validated data. The default and the ceiling are in [pins](pins.md#10-resource-limits). |

- Each `blocks` entry MUST name a dataset, or a chart with inline `data.fields`, in the same file. The response MUST fit those fields.
- A `source` key on a `dataset` is provenance text only. It never names a data source.
- An image uses a data source when its destination equals the `url` of an `image` data source exactly.
- A remote image never loads unless an `image` data source has its exact URL (C49). Until it loads, it shows its [image box](../glossary.md#23-browser-trust-and-data).
- The validator reports a broken `blocks` entry with `ref.source-block-unknown`, and an undeclared remote image with `ref.remote-image-undeclared`.
- A data source URL that fails the network host check gives [`safety.source-host`](../spec/rules.md#safety-rules). That rule is the one home of the check. The schema checks only the `https:` form.

## 4. Fetch rules

The renderer's fetcher sends one request for each approved data source.

| Entry | Rule |
|---|---|
| Method | `GET`, with no body |
| Credentials | `credentials: "omit"`: no cookies and no `Authorization` header |
| Redirects | `redirect: "error"` |
| Referrer | `referrerPolicy: "no-referrer"` |
| Cache | `cache: "no-store"` for the network request |
| Request mode | `mode: "cors"` |
| `Accept` header | `text/csv`, `application/json`, or the five raster image types |
| Time limit | The fetch time limit in [pins](pins.md#10-resource-limits) |
| Network host check | Reject a URL that fails the check of [`safety.source-host`](../spec/rules.md#safety-rules) |

A public name can resolve to a private address. The network host check cannot see this in a browser. Private Network Access covers that case where the browser has it.

The renderer checks each response before it shows any value:

1. The status is 200, and the media type matches `format`.
2. The size is `max-bytes` or less.
3. The Tavola CSV or JSON parser reads the body, under the same limits as file data.
4. The data fits the `fields` of each named block. An image passes the size and magic-byte checks of an embedded asset.
5. Each value becomes text or a typed number. The renderer never parses a value as Markdown or HTML.

If a check fails, the block keeps its static data and shows a note. The renderer caches validated data for each document key and URL. It never writes fetched data into the file without an author action.

## 5. Consent

When the action is `prompt`, the block shows its static data, or the image its image box, and a "Load live data" control. The consent prompt appears only after the reader uses that control. It appears on the block or the image box, never for the whole file. It shows these four facts:

- the full URL, with its path and query, so the reader can see a per-reader token;
- the network host;
- the purpose, labelled "The author says";
- what the request sends: the reader's IP address and the time.

The prompt does not show the signature state (C59).

| Reader answer | Effect |
|---|---|
| Load once | Fetch now. Ask again next time. |
| Always for this document | Fetch now. Remember the answer for this document key and this exact URL. |
| Cancel | Keep the static data. |

- The document key of a signed file is the signer key plus the front matter `id`. For an unsigned file, it is the SHA-256 of the file. An edit to an unsigned file thus asks again.
- The prompt offers no "always for this network host" answer. A network host could then follow the reader across files. Only a policy rule can allow a network host.
- A locked `prompt` rule offers no "remember" answer.
- In embedded mode, consent controls accept only events with `isTrusted` true.

| Outcome | What a block shows | What an image shows |
|---|---|---|
| A policy rule or the reader allows it, and every check passes | Live data, with a note that gives the full URL and the time of the fetch | The image, with the same note |
| A policy rule denies it | Static data and "Blocked by your organisation's policy" | Its image box and the same note |
| The reader denies or cancels it | Static data | Its image box |
| A check fails | Static data and a note that names the failed check | Its image box and the same note |
| No fetch, outside embedded mode ([§2](#2-who-fetches)) | Static data, and the note of §2 for the public standalone viewer | Its image box, and the same note |

## 6. Organisation policy

Organisation policy is viewer configuration, never file content. A file cannot change it. The [policy schema](../spec/schemas/policy.schema.json) defines the policy file. In v1 the policy file has two sections, `external-data` and `extensions` ([C55](conflict-log.md)). A fetch proxy, private-network data sources and one confirmation rule for all external links are open item [O30](open-items.md). The trust store for signature keys is open item [O24](open-items.md).

```json
{
  "tavola-policy": 1,
  "id": "example-corp-2027-01",
  "external-data": {
    "default": "prompt",
    "rules": [
      { "match": "https://data.example.com/v2/", "action": "allow" },
      { "match": "https://tracker.example.net/", "action": "deny", "locked": true },
      { "match": "https://metrics.corp.example/", "action": "prompt", "locked": true }
    ]
  },
  "extensions": {
    "default": "deny", "rules": [{ "match": "acme.", "action": "allow" }]
  }
}
```

### 6.1 Rules and actions

| Entry | Rule |
|---|---|
| `match` | An exact `https://` network host with an optional path prefix. Never a wildcard. |
| Choice between rules | Within one policy layer (§6.2), the longest match wins. On a tie, `deny` beats `prompt`, and `prompt` beats `allow`. |
| `allow` | Fetch with no prompt. |
| `deny` | Block with no prompt. |
| `prompt` | Ask on the block each time the reader asks for live data. |
| `locked` | An admin rule. The reader cannot override it. |
| `default` | The action when no rule matches. |
| Unknown keys | Viewers ignore them, so 1.x can add keys. Each mode that loads a policy file reports `policy.unknown-key` (warning) for each unknown key at any level, with its JSON Pointer (U31). |
| Where the warning shows | "Document info" shows it. The renderer passes it to `onDiagnostics`. `tavola ext install` prints it. The decision report repeats the pointers in `ignored` (§6.4). |
| Size | The rule count and the `match` length have limits in [pins](pins.md#10-resource-limits). |

### 6.2 Precedence

The policy gate decides each data source by four policy layers, highest first. The first policy layer that gives an action decides. With no rule and no reader choice, the action is `prompt`.

| Policy layer | Comes from | In v1 | In v1.1 |
|---|---|---|---|
| 1 Admin rules | Rules with `locked: true` | The policy gate applies them first, and the reader cannot change them. The report says `unverified`. | The managed viewer build enforces them. The report says `enforced`. |
| 2 Reader choice | Viewer settings and remembered prompt answers | The policy gate applies it. | Same |
| 3 Organisation defaults | Rules without `locked`, then `default` | The policy gate applies the rule or `default` action: `allow`, `deny` or `prompt`. | Same |
| 4 Document request | The `sources` declaration | A request only. It never grants access. | Same |

### 6.3 Where the policy comes from

| Where the viewer runs | v1 | v1.1 |
|---|---|---|
| Embedded mode | The host page's `policy` option. The host page decides trust. The host page's CSP `connect-src` is a second check. | The same |
| Standalone mode | No data policy, because the public standalone viewer never fetches. The viewer applies the extension rules of a policy file that the reader imports (§6.5, [C68](conflict-log.md)). | A managed viewer build (below) |
| Pre-rendered mode | None. A `static` page never fetches. | None |
| A browser that the organisation manages | The block and allow lists of the browser, as a second check | The browser force-installs the managed viewer build and blocks other viewer web origins. |

**Policy source in the report.** The `origin` field of the decision report (§6.4) names the policy source that decided. `host` is the host page's `policy` option. `settings` is policy layer 2, reader choice: the viewer settings and the remembered prompt answers. `managed-build` is the policy of a managed viewer build.

**Managed viewer build (v1.1).** Each managed viewer build serves one organisation and holds its policy. The organisation serves it from its own web origin. [Browser §5.1](browser.md#51-directives-for-each-browser-mode) gives its CSP. EXP-21 tests it.

### 6.4 Decision report

The policy gate reports each decision. The host page gets the report through the `onPolicyDecision` callback, and "Document info" shows it.

| Field | Value |
|---|---|
| `policy` | The policy `id`, the SHA-256 of the policy file, and `ignored`: the JSON Pointer of each unknown key (§6.1), or an empty list. The list holds at most the [pins](pins.md#10-resource-limits) count, and the diagnostics hold the rest. |
| `origin` | The policy source (§6.3): `host`, `settings` or `managed-build` |
| `source`, `url` | The data source name and its exact URL |
| `rule` | The `match` of the rule that decided, or none |
| `layer` | The policy layer, 1 to 4 |
| `action` | `allow`, `deny` or `prompt` |
| `enforcement` | `unverified` or `enforced` for policy layer 1; `none` for other policy layers |

The Browser Viewer tests compare the network log with the reports.

### 6.5 Extension rules

The same policy file can hold an `extensions` section. The installer, `tavola ext install`, and the viewer apply it before a module runs. In v1, embedded mode reads it from the host page's `policy` option. The standalone viewer reads it from a policy file that the reader imports ([C68](conflict-log.md)).

| Entry | Rule |
|---|---|
| `match` | An exact extension name such as `acme.waterfall`, a prefix with a final dot such as `acme.` or `x.`, or a pin digest `sha256:<64 hex>`. `x` is the private prefix. |
| Choice between rules | A digest rule beats a name rule, and a name rule beats a prefix rule. On a tie, `deny` beats `allow`. |
| `action` | `allow` or `deny` |
| `locked` | As for external data |
| `default` | `allow` or `deny`. With no `extensions` section, the action is `allow`. |

A rule decides only whether a module runs. It never changes what the module can do: every module runs in the same sandbox ([C56](conflict-log.md)). v1 has only these policy file rules. 1.x adds publisher signatures, and open item O23 decides the extension trust levels (C51).

## 7. What v1 ships

| Entry | v1 | v1.1 |
|---|---|---|
| Policy schema with `locked` | Yes | Same |
| One policy gate with the four fixed policy layers | Yes | Same |
| Decision report and `onPolicyDecision` | Yes | Adds the `enforced` value |
| A store of reader choices, keyed by rule | Yes | Same |
| Locked rules that a managed viewer build enforces | No | Yes |
| Managed viewer build, with a build-time `connect-src` | No | Yes |
| Policy conformance tests of the managed viewer build (EXP-21) | No | Yes |

The v1 design makes policy enforcement possible. Policy enforcement adds only the managed viewer build, which holds the locked rules, and the `enforced` value.

## Decisions

The [decision register](decision-register.md) and the [conflict log](conflict-log.md) hold each record.

| Id | Title |
|---|---|
| [SEC-06](decision-register.md#04-security-and-trust-sec) | Checked raster images; remote images need consent |
| [SEC-07](decision-register.md#04-security-and-trust-sec) | Exact declared HTTPS `GET` sources |
| [SEC-08](decision-register.md#04-security-and-trust-sec) | Static data first; four policy layers |
| [SEC-11](decision-register.md#04-security-and-trust-sec) | Only pinned extensions run |
| [SEC-19](decision-register.md#04-security-and-trust-sec) | The safety claim and its limits |
| [PKG-13](decision-register.md#06-packaging-governance-and-implementation-pkg) | Organisation policy for extensions |
| [C25](conflict-log.md) | Dataset `source` is provenance text only |
| [C39](conflict-log.md) | Public standalone viewer never fetches in v1 |
| [C44](conflict-log.md) | The renderer fetches, never `@tavola/core` |
| [C68](conflict-log.md) | Extension rules in standalone mode |
| [U11](decision-register.md#owner-decisions-u) | Policy design in v1, enforcement in v1.1 |
| [U13](decision-register.md#owner-decisions-u) | Public standalone viewer fetches no data in v1 |
| [U31](decision-register.md#owner-decisions-u) | Warn on unknown policy keys |

## Why this design

A fixed URL lets the author learn only the reader's IP address and the time. The author cannot add reader data to the request. Readers learn to ignore prompts that appear on every open. Thus a prompt appears on the block, after the static data, only when the reader asks for live data. Organisation rules remove prompts for approved data sources, and admin rules stop a reader who would approve a known tracker. The policy is outside the file, so a hostile file cannot grant itself access, and v1.1 adds policy enforcement with no format change.

## Read next

- [Security](security.md): trust boundaries, the safety claim, links and images.
- [Browser](browser.md): browser modes and the CSP of each browser mode.
- [Validator](validator.md) and [rules](../spec/rules.md): the diagnostics for data sources.
- [Pins](pins.md#10-resource-limits): data source count, response size, fetch time and cache limits.
