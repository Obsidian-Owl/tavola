# Renderer interface

**Status:** current. **Purpose:** the module interface of the renderer `@tavola/view`: the `render` function, its options and the view object that it returns. **Owner:** [browser](../architecture/browser.md).

The [browser](../architecture/browser.md) file is the home of the browser modes, the isolation options and the rules that the renderer applies. This file gives the exact TypeScript form. The keywords MUST, SHOULD and MAY are normative.

## 1. Module interface

```ts
export type ViewName = "doc" | "deck";
export type Isolation = "frames" | "frame" | "origin";

export interface RenderOptions {
  view?: ViewName;                        // default "doc"
  theme?: string | ThemeFile;             // a theme name or a theme file; never a URL
  policy?: OrganisationPolicy;            // default: no policy, so each declared data source gets "prompt"
  isolation?: Isolation;                  // default "frames"
  rendererOrigin?: string;                // required when isolation is "origin"
  idMode?: "prefixed" | "plain";          // default "prefixed"
  slide?: string;                         // heading id of the slide that the deck view opens
  onDiagnostics?: (diagnostics: Diagnostic[]) => void;
  onLink?: (link: ClassifiedLink, event: MouseEvent) => boolean; // return false to cancel
  onPolicyDecision?: (report: PolicyDecision) => void;
}

export interface TavolaView {
  readonly tree: Root;                    // the Tavola tree
  readonly diagnostics: readonly Diagnostic[];
  readonly sourceSha256: string;
  setView(view: ViewName): void;
  goTo(fragment: string): boolean;        // "#id" or "#:~:text=..."
  present(options?: { presenter?: boolean }): Promise<void>;
  printReady(): Promise<void>;            // loads every bundle chunk and draws every block
  destroy(): void;
}

export declare function render(
  element: Element,
  source: string | Uint8Array | Blob,
  options?: RenderOptions,
): Promise<TavolaView>;
```

## 2. Types from other files

| Type | Definition |
|---|---|
| `Root` | The root node of the Tavola tree ([tree types](tree-types.md)) |
| `Diagnostic` | One diagnostic object ([diagnostic object](diagnostic.md)) |
| `ThemeFile` | One theme file, one DTCG resolver file ([theme schema](schemas/theme.schema.json)) |
| `OrganisationPolicy` | One organisation policy ([policy schema](schemas/policy.schema.json)) |
| `PolicyDecision` | One decision report, the `decision` definition of the [policy schema](schemas/policy.schema.json) |
| `ClassifiedLink` | The link target and its link kind: in-document, library, web or mail ([security §3](../architecture/security.md#3-links)) |

## 3. Options

| Option | Rule |
|---|---|
| `view` | `doc` or `deck`. The default is `doc`. |
| `theme` | A theme name (`name` or `prefix.name`) or one theme file. It MUST NOT be a URL, and the renderer never fetches a theme. The renderer treats it as a forced theme ([themes §3](../architecture/themes-and-pdf.md#3-theme-names-and-resolution)). A theme file that fails its checks gives the built-in theme. |
| `policy` | The organisation policy in embedded mode ([data policy §6.3](../architecture/data-policy.md#63-where-the-policy-comes-from)). With no policy, no rule matches, so each declared data source gets `prompt` ([data policy §6.2](../architecture/data-policy.md#62-precedence)). |
| `isolation` | `frames`, `frame` or `origin` ([browser §4.3](../architecture/browser.md#43-isolation-options)). The default is `frames`. |
| `rendererOrigin` | An `https:` web origin. `isolation: "origin"` needs it. |
| `idMode` | The form of the DOM ids. The browser mode sets it (C05): embedded mode always uses `prefixed`, with the `tav-` prefix, and ignores this option. The standalone viewer and the pre-render build pass `plain`, which keeps the author ids. |
| `slide` | The heading id of the first slide to show. The deck view only. |
| `onDiagnostics` | The renderer calls it with the diagnostics of the validator stages that it runs, and with `policy.unknown-key` for the `policy` option ([data policy §6.1](../architecture/data-policy.md#61-rules-and-actions)). |
| `onLink` | The renderer calls it on a click on a link, after the link rules of [security §3](../architecture/security.md#3-links). A return value of `false` cancels the navigation. The callback cannot open a target that the link rules block. |
| `onPolicyDecision` | The renderer calls it with each decision report ([data policy §6.4](../architecture/data-policy.md#64-decision-report)). |

## 4. The view object

| Member | Rule |
|---|---|
| `tree` | The Tavola tree that `@tavola/core` made from the source |
| `diagnostics` | Every diagnostic that the renderer reported for this source |
| `sourceSha256` | The SHA-256 of the source bytes, as 64 lowercase hex digits. A pre-render records the same value in `tavola-source-sha256`. |
| `setView` | Changes to the doc view or the deck view. |
| `goTo` | Goes to a fragment of the [fragment grammar](fragment.md): an id, a text directive, or both. It returns `false` when the target does not resolve. |
| `present` | Starts the deck view in fullscreen. With `presenter: true`, the main window also opens the presenter window ([browser §7](../architecture/browser.md#7-interaction-and-presentation)). |
| `printReady` | Loads every bundle chunk and draws every block. The promise resolves when the view is ready for print. |
| `destroy` | Removes the view from the element. |

## 5. The element

The `<tavola-view>` element wraps `render`. Its attributes map to the options of §3.

```html
<tavola-view src="reports/q4.tavola.md" view="doc"></tavola-view>
```

| Attribute | Values | Rule |
|---|---|---|
| `src` | A URL | The element fetches it once ([browser §4.2](../architecture/browser.md#42-embedded-mode)). |
| `view` | `doc`, `deck` | Default `doc`. |
| `slide` | A heading id | Deck view only. |
| `theme` | A built-in or installed theme name | Never a URL. |
| `isolation` | `frames`, `frame`, `origin` | Default `frames` ([browser §4.3](../architecture/browser.md#43-isolation-options)). |
| `renderer-origin` | An HTTPS web origin | Only with `isolation="origin"`. |

The element dispatches four events: `tavola-ready`, `tavola-diagnostics`, `tavola-navigate` and `tavola-error`. A listener MAY cancel `tavola-navigate`.

## 6. Renderer rules

| Rule | Detail |
|---|---|
| Browser mode | A call from a host page runs in embedded mode ([browser §4.2](../architecture/browser.md#42-embedded-mode)). The host page controls the policy. |
| Source | `source` holds the file itself, as text or bytes. `render` never takes a URL. The `<tavola-view>` element fetches its `src` once ([browser §4.2](../architecture/browser.md#42-embedded-mode)). |
| No fetch from the file | No option or member turns a URL in the file into a fetch. The one exception is an approved declared data source ([data policy §2](../architecture/data-policy.md#2-who-fetches)). |
| Trusted code | The renderer belongs to trusted viewer code ([security §1](../architecture/security.md#1-trust-boundaries)). |
