# EXP-23 mock audit (FR-009)

**What:** an audit of every style rule and renderer behaviour of the T1/T2 mock, against `docs/spec/` and `docs/architecture/` on `main` (0210572). The audit session never opened `builds/*/R*/` or `needs/`.

**Result:** 220 items. 116 are Valid, 98 are Valid-default and 6 are Invalid. All 6 Invalid items were removed or neutralised in the source. The 8 briefs were rebuilt (`node build.mjs`) and all T1 and T2 screens were shot again (`shoot.cjs`).

## 1. Totals

| Class | Style rules (`view.css`, RULES §1) | Behaviours (RULES §2) | All |
|---|---|---|---|
| Valid | 67 | 49 | 116 |
| Valid-default | 94 | 4 | 98 |
| Invalid | 3 | 3 | 6 |
| All | 164 | 56 | 220 |

The audit added 3 style rules to `view.css`: the `@property` registration, `html { font-family }` and an AUDIT comment. They are the fix for B6 and are not counted above. RULES.md §1 was not regenerated, so its rows 40, 100 and 101 and its rows B6, B9 and B48 are now out of date. This file records the change.

## 2. Invalid items and the changes made

| # | Rule | Citation given | Why it is invalid | Change made |
|---|---|---|---|---|
| 1 | §1 #40 `.tav-doc blockquote`: heading font, `1.25rem` size, 1.45 line height (UNSURE 9) | views-and-deck §3 "Block quote"; "Size viewer default" | views-and-deck §3 says only "Block quote". `main` draws a block quote at body size in muted text. B3 is the only document brief with a plain block quote, so the pull-quote style changed that one quote only. That makes it a style tuned to one brief. | Removed `font-family`, `font-size` and `line-height`. The border rule and text role stay. |
| 2 | §1 #100 `.tav-kpi-change[data-tone="good"]::before` `light-dark(#1d7a4a, #6fd19b)` (UNSURE 2) | kpi.schema `tone` | The colours come from no theme token or role, and they skip the contrast gate of themes-and-pdf §2. The theme compiler table (§4, VIE-11) is the only source of view colours. | Rule removed. The dot uses `text-muted`, from rule #99. |
| 3 | §1 #101 `.tav-kpi-change[data-tone="bad"]::before` `light-dark(#b3261e, #ff8a80)` (UNSURE 2) | kpi.schema `tone` | Same as #2. | Rule removed. |
| 4 | §2 B6: `--tav-layout-doc-measure` written as `<n>rch` (UNSURE 5) | themes-and-pdf §2 `layout.doc-measure` (number, in ch) | The spec says ch, and the compiler example writes `70ch`. `rch` is the ch of the root element. The root had no font family, so the measure was taken from the browser default serif, not from any theme font. | `theme.ts` now writes `ch`. `view.css` registers the property as `<length>` (initial `0px`), so the ch is computed once at the root. The root takes `font.body`. The measure is now 70 ch in the body font, on one column edge. The measure got wider in sans briefs, for example B1 went from about 650 px to 818 px. B5 did not change. |
| 5 | §2 B48: the title slide title starts at 1.25 × `size.deck-title` (70 px for B4) (UNSURE 6) | pins §14; views-and-deck §6 | pins §14 gives one Title size, and the theme token `size.deck-title` sets it. Nothing allows a larger title on the title slide. | `deck.ts`: every slide title starts at `size.deck-title`. The shrink steps (1, 0.875 and 0.75 of the token, as pins §14 gives for 48) stay. |
| 6 | §2 B9 (part): chart label size of 22 px in the deck view | pins §14; viewer default | pins §14: "Tables, code, chart labels" are 24 px, with a 24 px minimum. So 22 px is below a stated minimum. | `rich.ts`: the deck label is 24 px. The other B9 values stay Valid-default (see §3). |

Re-shot screens checked by eye: B3 T1 1440 light shows the quote at body size. B1 T1 1440 dark and B4 T1 1440 light show grey tone dots. B4 slide 1 shows the smaller title. The B1, B3 and B6 measures were checked in the page: the root, h1, h2 and p all have the same computed `max-width`.

## 3. Valid-default calls

These are kept. In each case the spec leaves the value open, the value applies to every document, and colours come from theme roles.

- **Type scale, spacing, radii and line heights** (most of the 94 style rules). These are close to `main`'s `doc-view.css`, for example h1 2.4 rem against 2.2 rem, and the description at 1.2 rem against 1.15 rem. Nothing is per brief. views-and-deck §8 says one versioned style sheet, so viewer constants are expected.
- **Callout fill and rule** (UNSURE 1): `surface` and `accent`. No role names callouts. The accent role table lists `[!slide]` blocks, section slides and the current contents entry, so the accent rule on callouts stretches that list. It is generic, and `main` colours callouts too, with worse fixed colours. Kept, but it is the weakest call. A strict reading would use `border`.
- **Tile, card and slide-cell fills** (UNSURE 3): `surface`. This is the nearest panel role, it is the same for all documents, and it is contrast-gated against `text`.
- **Grid count lowered at medium width** (UNSURE 4). layout-blocks §2 says `columns` "asks for" a count, and pins §15 defines the three widths. Kept.
- **Vega-Lite config values** (UNSURE 7, B9): grid opacity, hidden y domain, label sizes, line width and point size. Each key is in the allowed `config` set of engine-config §2.1. Area opacity 0.22 or 0.85 and scatter size 90 use the allowed mark key `opacity`.
- **Focus ring off script-only focus targets** (UNSURE 8): allowed.
- **KPI value on a slide at 2 × `size.deck-title`** (§1 #150). pins §14 sets no size for visuals. It is generic, but it only shows in B4 and it is large (112 px). Watch it in the re-run (FR-019).
- **B7 fonts:** fonts are named only, and none ships, which is O32 option 1. This is valid, but see §5: the container's fontconfig changes what is drawn.
- **B19 area `order` dropped** (spec conflict 1). It is correctly reported as a spec conflict. It makes no visual gain: without the change, the area would break.
- **B20 line end labels only with 2 or more series.** The spec gives end labels with no condition. The mock draws less than the spec, which does not flatter.
- **B54 map ramp `surface` to `category-1`** (spec conflict 2). The mock does not use B3's own sequential tokens, which does not flatter.

Citation notes, not errors: #68 cites "FR-008 on main" and #75 cites U54, which are not `docs/spec` sections. Both are plausible defaults. The comment on #134 says "centred" but the rule bottom-aligns, which the spec allows.

## 4. T2 and the Tavola files

- **T2 scope is correct.** Only B3, B5 and B7 have injections. B3 adds `acme.map` (N10), and its stepped legend is N14. B5 replaces the `math` fence with `acme.math` (N03). B7 adds `acme.map` (N10). For the other five briefs, T2 HTML equals T1 apart from the tier flag. All three embedded sources are byte-equal to T1.
- **The extensions use the scene types only:** rect, text, line and group, with role paints or rgba values mixed from role colours. There are no gradients, images or fonts. They return an `accessible` output and `indexText`. The B3 map data is the same seven values as the file's suburb chart. Small departures in the request shape do not change the drawing: a `baseSize` field, and no `formatVersion` or `bodySource`.
- **The Tavola files were not changed for the mock.** Each `builds/Bn/T/doc.tavola.md` and `theme.resolver.json` has one commit, 0645cf4, which comes before the mock commit 0fb0e1a. The working tree was clean before the audit.
- **No per-brief branch in the renderer.** The only brief-dependent code is `view: "deck"` for B4 in `build.mjs` (renderer-api §3, spec edge case) and the T2 injection list.

## 5. Findings outside the rule table

1. **The container font setup is kinder than "fallback fonts".** `/etc/fonts/conf.d/56-prefer-inter.conf` maps unknown sans names, and `sans-serif`, to Inter. B1 (IBM Plex Sans) and B8 (Manrope) are drawn in Inter, not in Liberation Sans as RULES B7 and the READMEs say. Inter, Inter Display and JetBrains Mono are installed, so B2, B4, B6 body and B7 get their brand fonts. A typical Mac reader under O32 option 1 would see Arial or Helvetica. This is not a mock rule, so it was not changed. The README and RULES text about fallbacks is wrong and should be corrected. The R builds face the same container only if they also ship no web fonts. The audit did not check this, because it did not open the R builds.
2. **The B4 deck screens show the strongest slides.** `shoot.cjs` shoots slides 1, 6 and 8: the title, the KPI tiles and the pricing cards. The audit drew all 10 slides. The diagram slides (5 and 9) and the chart slide (7) are clearly weaker: small diagrams in a large empty region, and a chart that fills about half its region. This choice is in the screen script, not the renderer, so it was not changed. Recommendation: shoot slides by a fixed rule that includes one visual slide (for example 1, 7 and 8), or tile all slides.
3. **Under-drawing (does not flatter):** `config.bar.strokeWidth: 0` drops the 1 px background boundary between stack segments that components §8 requires. No brief has a stacked bar. Single-series lines get no end label.
4. Escape closes the chart detail panel. This is outside the components §4 table, but it is harmless and has no visual effect.

## 6. Verdict

Before this audit, the mock flattered Tavola a little. The three style gains were a pull-quote that only B3 used, green and red tone colours that no theme supplies, and a larger title-slide title. A smaller fourth was a measure tied to the browser serif. One rule went the other way: chart labels below the deck minimum, which helped fit. All of these are now removed. In the screens, each change is small.

After the fixes, the renderer itself does not flatter Tavola. Every colour comes from theme roles. Nothing branches per brief. Motion is absent, as the spec requires. Interaction stays within components §4 and the scene format. The remaining Valid-default choices are ordinary viewer constants that a v1 style sheet would ship for every document.

Two things outside the renderer still favour T1, and the judging should deal with them:
- the container's Inter-first fontconfig (§5.1);
- the B4 slide choice (§5.2).

Fix both, or state them in `report.md`, before the T1 scores are taken as the projection.
