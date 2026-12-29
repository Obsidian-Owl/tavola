# Plan: a DTCG theme styles every page

> **Summary**
> - **What:** a theme check in `@tavola/core`, a theme rule hook in the validator, a theme compiler and two built-in themes in `@tavola/view`, and viewer code that applies a checked theme.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** the check runs in core, so `tavola check` and the parse Worker give the same answer. The page gets only resolved, typed design tokens, and sets them through the CSSOM.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md), [themes and PDF §4](../../docs/architecture/themes-and-pdf.md#4-theme-compiler).

## 1. Approach

`packages/core/src/theme/` holds the theme check. `validateTheme(bytes)` decodes UTF-8 and parses JSON, then runs `findSchemaMismatches("theme", value)`. It then checks rules 2, 6, 7 and 9, which the schema cannot state. It resolves each `mode` context: the base set, then the context, then aliases, with a chain limit of 16. After that it checks rule 11 and the FR-003 pairs. It returns `{ contexts, diagnostics }`. `contexts` holds `light` and maybe `dark`, each a flat map from design token path to a typed value.

`packages/core/src/validate/theme-rules.ts` follows the theme name with `getThemeSource` from `packages/core/src/theme/`, which the viewer shares. It runs `validateTheme` on the asset bytes in the Schema stage, after `reportSchemas`. Each finding sits on the asset entry, with its JSON pointer. `reportThemeName` runs in the References stage, after `reportAssets`, and gives `theme.unknown`. The context gains the asset bytes from `parse`.

`packages/view/src/theme/` holds the compiler and the built-in themes. `compileTheme(contexts)` maps the resolved design tokens through two fixed lists to CSS custom properties. Two builders map them to Vega-Lite `config` and Mermaid `themeVariables`. Core resolves the defaults. Each colour gives its checked `hex` to CSS, Vega-Lite and Mermaid (O63). A font list gives a quoted family list with generic names left bare. `tavola.resolver.json` holds the values of the SL-21 style sheet. `tavola-contrast.resolver.json` meets 7:1 for text.

The parse Worker follows the name with `getThemeSource` from core, runs `validateTheme` on the asset, compiles the theme and posts it. `viewer.ts` fills one constructed `CSSStyleSheet` with a single `:root` rule. It sets each custom property with `setProperty` and adopts the sheet. A toolbar group of three radio buttons sets `data-tav-mode`. The style sheet moves to the `--tav-color-*` names, and reads every new design token through `var()`.

`build-viewer.ts` reads four `woff2` files from `@fontsource-variable/*` dev dependencies. It writes one `@font-face` rule for each, with a `data:` URL, into the hashed inline style. The viewer head gains an HTML comment with the OFL-1.1 notice and source link of each font.

| Token addition (FR-004) | Default | CSS custom property | Vega-Lite | Mermaid |
|---|---|---|---|---|
| `font.display` | `{font.heading}` | `--tav-font-display` | — | — |
| `size.display` | 48 px | `--tav-size-display` | — | — |
| `size.radius` | 10 px | `--tav-size-radius` | `bar.cornerRadiusEnd` | — |
| `weight.heading`, `weight.display` | 650, 700 | `--tav-weight-heading`, `-display` | — | — |
| `color.title-band`, `-end`, `-text` | None; `{color.title-band}`; `{color.text}` | `--tav-color-title-band`, `-end`, `-text` | — | — |
| `color.positive`, `negative`, `caution` | `{color.accent}` each | `--tav-color-positive`, `-negative`, `-caution` | — | — |

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: The core gains the theme check, which the validator and the parse Worker call. The view compiles the checked tokens into a constructed style sheet under the new typed-theme control.
  F["Theme asset in the file"] --> K["core: validateTheme"]
  K --> VA["validate: theme rules"]
  K --> W["parse Worker"]
  W --> V["view: compileTheme, constructed sheet"]
  V --> P["Doc view page"]
```

| Item | Value |
|---|---|
| CALM change | The `view` node gains the control `typed-theme` under VIE-14: a theme reaches the page only as typed custom properties through the CSSOM. Its home is themes and PDF §4. The `view` node gains decision U80. |
| Decision records | U80: the five design token additions, the four bundled fonts, OFL-1.1 for those fonts only (amends engineering §4 step 2), and the close of O32: the viewer ships the font files. |
| Docs | Themes and PDF §2 and §4 rows, the theme schema, pins §15 ranges, open items O32, engineering §4 step 2, rules for `theme.contrast` pairs, the generated user docs, and the roadmap row. |
| Impact | `packages/core/` and `packages/view/` (high risk), `docs/spec/schemas/`, `calm/`, `conformance/cases/val/`, `knip.json` and the lockfile |

## 3. Test strategy

Cases are JSON files in `conformance/cases/val/`. A case input holds a front matter `theme` key and an asset section with the theme in base64. A one-off script wrote each case with its hash line. The harness checks each hash, so a hand edit to a theme fails its case.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-004 | 3 | `tools/factory/test/scenarios/theme-rules.test.ts` |
| S-005 | 3 | `tools/factory/test/scenarios/theme-compiler.test.ts` |
| S-006 to S-012 | 5 | `packages/view/test/browser/viewer-theme.spec.ts` |

Unit tests in `packages/core/test/unit/` cover contrast ratios, alias loops and colour space rules.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Four font packages as dev dependencies | S-009, U80 | Font files in the repository would need REUSE rows and manual updates |
| A constructed style sheet | S-006, S-008, FR-007 | `element.style` writes a `style` attribute, which SL-21 FR-001 bans |
| The check in core, not view | S-001, S-007 | Two checks would drift, and `tavola check` needs it without a page |
| A toolbar colour scheme switch | S-006, VIE-12 | `prefers-color-scheme` alone gives the reader no choice |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `validateTheme` | Theme file | `validate`; the names lexicon keeps `check*` for factory gates |
| `compileTheme` | Theme compiler | none |
| `typed-theme` | Theme file | `typed-dom` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No theme store, no forced theme, no font loader. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Each output has one fixed mapping, and core resolves the defaults once. |
| Appetite: forecast of code and config | Forecast about 1,410 of 1,410. Measured before review: 2,044. The brief sized the two built-in theme files at about 170 lines. They grew to 706, because each colour holds its components and `hex` in both contexts. The simplest cut was a light context only for `tavola-contrast`. It was not taken, because readers who need high contrast also use dark mode. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
