# External data and organisation policy

> **Summary**
> - **What:** how a file declares external data, when the renderer fetches it, how the reader gives consent, and how an organisation policy decides first.
> - **Who:** renderer and host page developers, security owners, organisation admins and authors who use live data.
> - **Decision:** a file only requests a declared source. It never grants itself access. Four layers decide: locked admin rules, reader choice, organisation defaults, then the document request. The design and hooks are v1. Enforcement ships in v1.1.

**Status:** current. **Read next:** [security](security.md), [browser](browser.md), [policy schema](../spec/schemas/policy.schema.json), [decision register](decision-register.md).

## 1. How a source loads

The renderer decides each declared source with the flow below. Only embedded mode reaches the policy layers in v1.

```mermaid
flowchart TD
  A["Block or image uses a declared source"] --> M{"Embedded mode?"}
  M -->|"no"| S["Static data and a note"]
  M -->|"yes"| L1{"Locked admin rule matches?"}
  L1 -->|"no"| L2{"Reader choice for this source?"}
  L2 -->|"no"| L3{"Organisation rule or default?"}
  L3 -->|"no"| P["Action: prompt"]
  L1 -->|"yes"| ACT{"Action"}
  L2 -->|"yes"| ACT
  L3 -->|"yes"| ACT
  P --> ACT
  ACT -->|"deny"| B["Static data and a 'Blocked' note"]
  ACT -->|"prompt"| Q{"Reader approves on the block?"}
  ACT -->|"allow"| F["Renderer fetches the exact URL"]
  Q -->|"no"| S
  Q -->|"yes"| F
  F --> V{"Response passes every check?"}
  V -->|"no"| S
  V -->|"yes"| LIVE["Live data, labelled with network host and time"]
```

The block always shows its static data first. Live data replaces it only after approval and after every check passes.

## 2. Who fetches

| Component | Fetches a declared source? |
|---|---|
| Renderer in embedded mode | Yes, after approval, through its fetcher |
| Renderer in standalone mode | No in v1. The block shows its static data and the note "Live data is off in this viewer". |
| Pre-rendered page, PDF export | No. They show the static data. |
| `@tavola/core`, validator, indexer, MCP server, agent view | No. They use the static data. |

- The fetcher is part of the trusted viewer code. `@tavola/core` has no I/O, so it MUST NOT fetch.
- Standalone mode keeps its content security policy (CSP) `default-src 'none'` with no `connect-src`. Live data in standalone mode is open item O14.
- No code path goes from a URL in the file to `fetch`, except an approved declared source.

## 3. Declare a source

A file declares each source in the front matter key `sources`. The key holds a map from a source name to one declaration.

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
| Source name | A Tavola id. The map holds at most the source count limit in [pins](pins.md). |
| `url` | Required. An exact `https:` URL of 2,048 characters or fewer, with no user name, port or fragment. |
| `format` | Required. `csv`, `json` or `image`. |
| `purpose` | Required. Plain text, 10 to 200 characters. The prompt shows it as "The author says". |
| `blocks` | Required for `csv` and `json`; not allowed for `image`. A list of block ids that the source refreshes. |
| `max_bytes` | Optional. The largest response the renderer accepts. The default and the ceiling are in [pins](pins.md). |
| `cache_minutes` | Optional. How long the renderer keeps validated data. The default and the ceiling are in [pins](pins.md). |

- Each `blocks` entry MUST name a rich block in the same file that has `fields`. The response MUST fit those fields.
- A `source` key on a `dataset` is provenance text only. It never names a declared source.
- An image uses a declared source when its destination equals the `url` of an `image` source exactly.
- A remote image never loads unless an `image` source has its exact URL. It shows as a box with its alt text and its network host.
- The validator reports a broken `blocks` entry with `ref.source-block-unknown` (error), and an undeclared remote image with `ref.remote-image-undeclared` (warning).
- A source URL with an IP literal, `localhost`, a port or a special-use name gives `safety.source-host` (error).

## 4. Fetch rules

The renderer's fetcher sends one request for each approved source.

| Item | Rule |
|---|---|
| Method | `GET`, with no body |
| Credentials | `credentials: "omit"`: no cookies and no `Authorization` header |
| Redirects | `redirect: "error"` |
| Referrer | `referrerPolicy: "no-referrer"` |
| Cache | `cache: "no-store"` for the network request |
| Mode | `mode: "cors"` |
| `Accept` header | `text/csv`, `application/json`, or the five raster image types |
| Time limit | The fetch time limit in [pins](pins.md) |
| Host check | Reject IP literals, `localhost`, explicit ports and the names `.local`, `.internal`, `.lan` and `.home.arpa` |

A public name can resolve to a private address. The host check cannot see this in a browser. Private Network Access covers that case where the browser has it.

The renderer checks each response before it shows any value:

1. The status is 200, and the media type matches `format`.
2. The size is `max_bytes` or less.
3. The Tavola CSV or JSON parser reads the body, under the same limits as file data.
4. The data fits the `fields` of each named block. An image passes the size and magic-byte checks of an embedded asset.
5. Each value becomes text or a typed number. The renderer never parses a value as Markdown or HTML.

If a check fails, the block keeps its static data and shows a note. The renderer caches validated data for each document key and URL. It never writes fetched data into the file without an author action.

## 5. Consent

The consent prompt appears on the block, never for the whole file. It shows these items:

- the full URL, with its path and query, so the reader can see a per-reader token;
- the network host;
- the purpose, labelled "The author says";
- what the request sends: the reader's IP address and the time.

| Reader answer | Effect |
|---|---|
| Load once | Fetch now. Ask again next time. |
| Always for this document | Fetch now. Remember the answer for this document key and this exact URL. |
| Cancel | Keep the static data. |

- The document key of a signed file is the signer key plus the front matter `id`. For an unsigned file, it is the SHA-256 of the file. An edit to an unsigned file thus asks again.
- The prompt offers no "always for this network host" answer. A network host could then follow the reader across documents. Only a policy rule can allow a network host.
- A locked `prompt` rule offers no "remember" answer.
- In embedded mode, consent controls accept only events with `isTrusted` true.

| Outcome | What the block shows |
|---|---|
| Allowed with no prompt | Live data, with a note and the full URL |
| Denied by a policy rule | Static data and "Blocked by your organisation's policy" |
| Denied or cancelled by the reader | Static data |
| Failed check | Static data and a note that names the failed check |

## 6. Organisation policy

Organisation policy is viewer configuration, never file content. A file cannot change it. The [policy schema](../spec/schemas/policy.schema.json) defines the file.

```json
{
  "tavola_policy": 1,
  "id": "example-corp-2027-01",
  "external_data": {
    "default": "prompt",
    "rules": [
      { "match": "https://data.example.com/v2/", "action": "allow" },
      { "match": "https://tracker.example.net/", "action": "deny", "locked": true },
      { "match": "https://metrics.corp.example/", "action": "prompt", "locked": true }
    ]
  }
}
```

### 6.1 Rules and actions

| Item | Rule |
|---|---|
| `match` | An exact `https://` network host with an optional path prefix. Never a wildcard. |
| Choice between rules | The longest match wins. On a tie, `deny` beats `prompt`, and `prompt` beats `allow`. |
| `allow` | Fetch with no prompt. |
| `deny` | Block with no prompt. |
| `prompt` | Ask on the block each time. |
| `locked` | An admin rule. The reader cannot override it. |
| `default` | The action when no rule matches. |
| Unknown keys | Viewers ignore them. |

### 6.2 Precedence

The renderer decides each source by four layers, highest first. The first layer that gives an action decides. With no rule and no reader choice, the action is `prompt`.

| Layer | Source | In v1 | In v1.1 |
|---|---|---|---|
| 1 Admin rules | Rules with `locked: true` | Applied first, with no reader control. Reported `unverified`. | Enforced from a managed source. Reported `enforced`. |
| 2 Reader choice | Viewer settings and remembered prompt answers | Applied | Applied |
| 3 Organisation defaults | Rules without `locked`, then `default` | Pre-approval with no prompt | Same |
| 4 Document request | The `sources` declaration | A request only. It never grants access. | Same |

### 6.3 Policy source in each mode

| Mode | v1 | v1.1 |
|---|---|---|
| Embedded mode | The host page's `policy` option. Enforcement equals host trust. The host page's CSP `connect-src` is a backstop. | The same |
| Standalone mode | None. It never fetches. | A managed viewer build: the organisation embeds its policy and serves the viewer from its own origin. Live data in this mode depends on O14. |
| Pre-rendered mode | None. A `static` page never fetches. | None |
| Managed browsers | Browser URL block and allow lists as a backstop | The browser force-installs the managed viewer build and blocks other viewer origins. |

### 6.4 Decision report

The renderer reports each decision. The host page gets the report through the `onPolicyDecision` callback, and "Document info" shows it.

| Field | Value |
|---|---|
| `policy` | The policy `id` and the SHA-256 of the policy file |
| `origin` | `host`, `settings` or `managed-build` |
| `source`, `url` | The source name and its exact URL |
| `rule` | The `match` of the rule that decided, or none |
| `layer` | 1 to 4 |
| `action` | `allow`, `deny` or `prompt` |
| `enforcement` | `unverified` or `enforced` for layer 1; `none` for other layers |

Browser Viewer conformance tests compare the network log with the reports.

### 6.5 Extension rules

The same policy file can hold an `extensions` section. The installer, `tavola ext install`, and the viewer apply it before a module runs.

| Item | Rule |
|---|---|
| `match` | An exact extension name such as `acme.waterfall`, a registered prefix with a final dot such as `acme.`, or a pin digest `sha256:<64 hex>` |
| Choice between rules | A digest rule beats a name rule, and a name rule beats a prefix rule. On a tie, `deny` beats `allow`. |
| `action` | `allow` or `deny` |
| `locked` | As for external data |
| `default` | `allow` or `deny`. With no `extensions` section, the action is `allow`. |

A rule decides only whether a module runs. It never changes what the module can do: every module runs in the same sandbox. Publisher signatures and trust levels that rest on them move to 1.x.

## 7. What v1 ships

| Item | v1 | v1.1 |
|---|---|---|
| Policy schema with `locked` | Yes | Same |
| One decision function with the four fixed layers | Yes | Same |
| Decision report and `onPolicyDecision` | Yes | Adds the `enforced` value |
| Settings store keyed by rule | Yes | Same |
| Managed source for locked rules | No | Yes |
| Policy conformance tests in managed browsers (EXP-21) | No | Yes |

The v1 design makes enforcement possible. Enforcement adds only a managed source and the `enforced` value.

## Decisions

| Id | Rule in this file |
|---|---|
| [SEC-06](decision-register.md) | Remote images are external data and need consent |
| [SEC-07](decision-register.md) | Exact HTTPS `GET` sources, declared in front matter, with a `blocks` list |
| [SEC-08](decision-register.md) | Static data first; four policy layers; v1 hooks, v1.1 enforcement |
| [SEC-11](decision-register.md) | Trust decides whether code runs, never what it can do |
| [SEC-19](decision-register.md) | Promise 2: nothing loads without approval; locked rules come first |
| [PKG-13](decision-register.md) | Organisation policy applies to extensions; signatures move to 1.x |
| [C25](conflict-log.md) | `source` on a dataset is provenance text; `blocks` links a declaration |
| [C39](conflict-log.md) | Standalone mode never fetches in v1 |
| [U11](decision-register.md) | Organisation pre-approval and admin rules; enforcement after v1 |

## Why this design

A fixed URL lets the author learn only the reader's IP address and the time. The author cannot add reader data to the request. Readers learn to ignore prompts that appear on every open. Thus a prompt appears on the block, after the static data, only when the reader asks for live data. Organisation rules remove most prompts, and admin rules stop a reader who would approve a known tracker. Policy lives outside the file, so a hostile file cannot grant itself access, and v1.1 adds enforcement with no format change.

## Read next

- [Security](security.md): trust boundaries, the safety claim, links and images.
- [Browser](browser.md): browser modes and the CSP of each mode.
- [Validator](validator.md) and [rules](../spec/rules.md): the diagnostics for sources.
- [Pins](pins.md): source count, response size, fetch time and cache limits.
