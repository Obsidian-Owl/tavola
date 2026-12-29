/**
 * Mock of the SL-22 theme compiler (themes-and-pdf §2 to §4). It reads one DTCG resolver file,
 * checks the rules of §2, resolves the light and dark contexts, and compiles one fixed table to
 * CSS custom properties, a Vega-Lite config and Mermaid themeVariables (§4, VIE-11).
 */

import { type Expressive, checkExpressiveColours, readExpressive } from "./expressive.ts";

export type Tokens = Record<string, string>; // design token path -> 6-digit hex (colours only)

export interface Theme {
  name: string;
  /** "asset" when the file's x- theme asset passed every check (§3 step 3), else "built-in". */
  source: "asset" | "built-in";
  errors: string[];
  light: Tokens;
  dark: Tokens | undefined;
  fonts: { heading: string[]; body: string[]; mono: string[] };
  docBase: number;
  spaceUnit: number;
  deckTitle: number;
  deckBody: number;
  deckMin: number;
  measure: number;
  /** EXP-23 exploratory items 2 and 5 (X tiers only). */
  x?: Expressive;
}

/** themes-and-pdf §2 rule 11: the roles that MUST be present after the light context resolves. */
const REQUIRED_COLOURS = [
  "color.text",
  "color.text-muted",
  "color.background",
  "color.surface",
  "color.border",
  "color.accent",
  "color.link",
  "color.focus",
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `chart.category-${n}`),
];

/**
 * The built-in `tavola` theme (themes-and-pdf §3 step 4). The spec gives only the example values of
 * §4; the other values come from the doc view style sheet on main (viewer default).
 */
const BUILT_IN: Theme = {
  name: "tavola",
  source: "built-in",
  errors: [],
  light: {
    "color.text": "#1b1f24",
    "color.text-muted": "#4b5563",
    "color.background": "#ffffff",
    "color.surface": "#f1f3f6",
    "color.border": "#8c939d",
    "color.accent": "#1f5fbf",
    "color.link": "#1f5fbf",
    "color.focus": "#1f5fbf",
    "chart.category-1": "#1f5fbf",
    "chart.category-2": "#c2410c",
    "chart.category-3": "#2e7d4f",
    "chart.category-4": "#7e3fa6",
    "chart.category-5": "#b4233a",
    "chart.category-6": "#5b6b7f",
    "chart.category-7": "#0e7c86",
    "chart.category-8": "#8a6100",
  },
  dark: {
    "color.text": "#e6eaf0",
    "color.text-muted": "#a9b0bb",
    "color.background": "#14171c",
    "color.surface": "#1d2128",
    "color.border": "#6b7380",
    "color.accent": "#6ea8fe",
    "color.link": "#6ea8fe",
    "color.focus": "#6ea8fe",
    "chart.category-1": "#6ea8fe",
    "chart.category-2": "#f0915a",
    "chart.category-3": "#5cc98a",
    "chart.category-4": "#c09af0",
    "chart.category-5": "#f2788c",
    "chart.category-6": "#a3b1c2",
    "chart.category-7": "#4fd0d8",
    "chart.category-8": "#e0b44a",
  },
  // themes-and-pdf §2 font.mono default; body/heading: the system list of the viewer on main (O32 option 1).
  fonts: {
    heading: ["Segoe UI", "system-ui", "Helvetica Neue", "Arial", "sans-serif"],
    body: ["Segoe UI", "system-ui", "Helvetica Neue", "Arial", "sans-serif"],
    mono: ["Consolas", "Menlo", "monospace"],
  },
  docBase: 18,
  spaceUnit: 8,
  deckTitle: 48,
  deckBody: 32,
  deckMin: 24,
  measure: 70,
};

interface RawToken {
  type: string | undefined;
  value: unknown;
}

/** Flatten DTCG groups to token paths, carrying `$type` down from the group (DTCG format). */
function flatten(group: unknown, prefix: string, inherited: string | undefined, out: Map<string, RawToken>): void {
  if (typeof group !== "object" || group === null) return;
  const record = group as Record<string, unknown>;
  const type = typeof record.$type === "string" ? record.$type : inherited;
  if ("$value" in record) {
    out.set(prefix, { type, value: record.$value });
    return;
  }
  for (const [key, child] of Object.entries(record)) {
    if (key.startsWith("$")) continue;
    flatten(child, prefix === "" ? key : `${prefix}.${key}`, type, out);
  }
}

function sourcesOf(list: unknown): unknown[] {
  return Array.isArray(list) ? list : [];
}

const HEX = /^#[0-9a-f]{6}$/i;
const FONT_NAME = /^[A-Za-z0-9 -]{1,64}$/;

/** WCAG 2 relative luminance of a 6-digit hex colour. */
function luminance(hex: string): number {
  const channel = (offset: number): number => {
    const c = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return ((l1 ?? 0) + 0.05) / ((l2 ?? 0) + 0.05);
}

/** Mix `a` into `b` by `share` in sRGB (themes-and-pdf §2: the `color.highlight` default). */
export function mix(a: string, b: string, share: number): string {
  const part = (hex: string, offset: number): number => Number.parseInt(hex.slice(offset, offset + 2), 16);
  let out = "#";
  for (const offset of [1, 3, 5]) {
    const value = Math.round(part(a, offset) * share + part(b, offset) * (1 - share));
    out += value.toString(16).padStart(2, "0");
  }
  return out;
}

/** Resolve one context: base set, then the mode context, then aliases (§2 rules 2 and 4). */
function resolveContext(file: Record<string, unknown>, context: string, errors: string[]): Map<string, RawToken> {
  const tokens = new Map<string, RawToken>();
  const sets = file.sets as Record<string, { sources?: unknown }> | undefined;
  for (const source of sourcesOf(sets?.base?.sources)) flatten(source, "", undefined, tokens);
  const modifiers = file.modifiers as Record<string, { contexts?: Record<string, unknown> }> | undefined;
  for (const source of sourcesOf(modifiers?.mode?.contexts?.[context])) flatten(source, "", undefined, tokens);
  // §2 rule 4: aliases resolve after the mode context applies.
  for (let pass = 0; pass < 8; pass++) {
    for (const [path, token] of tokens) {
      if (typeof token.value === "string") {
        const alias = /^\{([^}]+)\}$/.exec(token.value);
        if (alias !== null) {
          const target = tokens.get(alias[1] ?? "");
          if (target === undefined) errors.push(`theme.value: ${path} names an absent token`);
          else tokens.set(path, { type: token.type ?? target.type, value: target.value });
        }
      }
    }
  }
  return tokens;
}

function hexOf(token: RawToken | undefined, path: string, errors: string[]): string | undefined {
  if (token === undefined) return undefined;
  const value = token.value as { hex?: unknown; colorSpace?: unknown; components?: unknown; alpha?: unknown };
  if (token.type !== "color" || typeof value !== "object" || value === null) {
    errors.push(`theme.value: ${path} is not a colour`);
    return undefined;
  }
  // §2 rule 6: a 6-digit hex fallback and no alpha below 1.
  if (typeof value.hex !== "string" || !HEX.test(value.hex)) {
    errors.push(`theme.value: ${path} has no 6-digit hex`);
    return undefined;
  }
  if (value.alpha !== undefined && value.alpha !== 1) errors.push(`theme.value: ${path} has an alpha`);
  // §2 rule 7: each sRGB channel times 255, rounded, equals the hex byte.
  if (value.colorSpace === "srgb" && Array.isArray(value.components)) {
    value.components.forEach((component, index) => {
      const byte = Number.parseInt(String(value.hex).slice(1 + index * 2, 3 + index * 2), 16);
      if (Math.round(Number(component) * 255) !== byte) errors.push(`theme.value: ${path} channel ${index} differs from its hex`);
    });
  }
  return value.hex.toLowerCase();
}

function colourTokens(tokens: Map<string, RawToken>, errors: string[]): Tokens {
  const out: Tokens = {};
  for (const [path, token] of tokens) {
    // §2 rule 5: only color, dimension, fontFamily and number.
    if (!["color", "dimension", "fontFamily", "number"].includes(token.type ?? "")) errors.push(`theme.value: ${path} has type ${token.type}`);
    if (token.type === "color") {
      const hex = hexOf(token, path, errors);
      if (hex !== undefined) out[path] = hex;
    }
  }
  // §2 optional token defaults.
  out["color.link-visited"] ??= out["color.link"] ?? "#000000";
  if (out["color.accent"] !== undefined && out["color.background"] !== undefined)
    out["color.highlight"] ??= mix(out["color.accent"], out["color.background"], 0.25);
  out["chart.sequential-low"] ??= out["color.surface"] ?? "";
  out["chart.sequential-high"] ??= out["chart.category-1"] ?? "";
  out["chart.diverging-low"] ??= out["chart.category-2"] ?? "";
  out["chart.diverging-mid"] ??= out["color.surface"] ?? "";
  out["chart.diverging-high"] ??= out["chart.category-1"] ?? "";
  out["diagram.node-fill"] ??= out["color.surface"] ?? "";
  out["diagram.node-stroke"] ??= out["color.accent"] ?? "";
  out["diagram.node-text"] ??= out["color.text"] ?? "";
  out["diagram.edge"] ??= out["color.text-muted"] ?? "";
  out["diagram.group-fill"] ??= out["color.background"] ?? "";
  out["diagram.group-stroke"] ??= out["color.border"] ?? "";
  return out;
}

/** §2 contrast gate, run on the hex values of one context. */
function checkContrast(t: Tokens, context: string, errors: string[]): void {
  const pair = (fg: string, bg: string, minimum: number): void => {
    const a = t[fg];
    const b = t[bg];
    if (a === undefined || b === undefined) return;
    const ratio = contrast(a, b);
    if (ratio < minimum) errors.push(`theme.contrast (${context}): ${fg} on ${bg} is ${ratio.toFixed(2)}:1, below ${minimum}:1`);
  };
  for (const bg of ["color.background", "color.surface", "color.highlight"]) pair("color.text", bg, 4.5);
  for (const fg of ["color.text-muted", "color.link", "color.link-visited"]) pair(fg, "color.background", 4.5);
  for (const fg of ["color.accent", "color.focus", "color.border"]) pair(fg, "color.background", 3);
  for (let n = 1; n <= 8; n++) {
    pair(`chart.category-${n}`, "color.background", 3);
    pair(`chart.category-${n}`, "color.surface", 3);
  }
  pair("diagram.node-text", "diagram.node-fill", 4.5);
}

function dimension(tokens: Map<string, RawToken>, path: string, fallback: number, range: [number, number], errors: string[]): number {
  const token = tokens.get(path);
  if (token === undefined) return fallback;
  const value = token.value as { value?: unknown; unit?: unknown };
  // §2 rule 8: px only, within the range of pins §15.
  if (token.type !== "dimension" || value?.unit !== "px" || typeof value.value !== "number") {
    errors.push(`theme.value: ${path} is not a px dimension`);
    return fallback;
  }
  if (value.value < range[0] || value.value > range[1]) errors.push(`theme.value: ${path} is outside ${range[0]} to ${range[1]} px`);
  return value.value;
}

function fontList(tokens: Map<string, RawToken>, path: string, fallback: string[], errors: string[]): string[] {
  const token = tokens.get(path);
  if (token === undefined) return fallback;
  const list = Array.isArray(token.value) ? token.value : [token.value];
  // §2 rule 9: font names match ^[A-Za-z0-9 -]{1,64}$.
  for (const name of list) if (typeof name !== "string" || !FONT_NAME.test(name)) errors.push(`theme.value: ${path} has a bad font name`);
  return list.filter((name): name is string => typeof name === "string");
}

/**
 * themes-and-pdf §3: resolve the front matter theme name. The mock has no installed or forced
 * themes, so only step 3 (an `x-` asset in the file) and step 4 (built-in `tavola`) apply.
 */
export function resolveTheme(name: unknown, assets: ReadonlyMap<string, Uint8Array>): Theme {
  if (typeof name !== "string" || !name.startsWith("x-")) {
    return { ...BUILT_IN, errors: name === undefined || name === "tavola" ? [] : [`theme.unknown: ${String(name)}`] };
  }
  const bytes = assets.get(`assets/${name}.resolver.json`);
  if (bytes === undefined) return { ...BUILT_IN, errors: [`theme.unknown: ${name}`] };
  const errors: string[] = [];
  let file: Record<string, unknown>;
  try {
    file = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return { ...BUILT_IN, errors: ["theme.value: the theme file is not JSON"] };
  }
  // §2 rule 2: one base set, one mode modifier, base then mode.
  const order = JSON.stringify(file.resolutionOrder);
  if (order !== JSON.stringify([{ $ref: "#/sets/base" }, { $ref: "#/modifiers/mode" }])) errors.push("theme.value: resolutionOrder is not base then mode");
  const lightRaw = resolveContext(file, "light", errors);
  const contexts = (file.modifiers as Record<string, { contexts?: Record<string, unknown> }> | undefined)?.mode?.contexts ?? {};
  const darkRaw = "dark" in contexts ? resolveContext(file, "dark", errors) : undefined;
  const light = colourTokens(lightRaw, errors);
  const dark = darkRaw === undefined ? undefined : colourTokens(darkRaw, errors);
  for (const role of REQUIRED_COLOURS) if (light[role] === undefined) errors.push(`theme.required-token: ${role}`);
  for (const role of ["font.heading", "font.body"]) if (!lightRaw.has(role)) errors.push(`theme.required-token: ${role}`);
  checkContrast(light, "light", errors);
  if (dark !== undefined) checkContrast(dark, "dark", errors);
  // EXP-23 exploratory items 3 and 4: band and status roles, with their contrast pairs.
  if (EXP_X) {
    checkExpressiveColours(light, "light", errors);
    if (dark !== undefined) checkExpressiveColours(dark, "dark", errors);
  }
  const theme: Theme = {
    name,
    source: "asset",
    errors,
    light,
    dark,
    fonts: {
      heading: fontList(lightRaw, "font.heading", BUILT_IN.fonts.heading, errors),
      body: fontList(lightRaw, "font.body", BUILT_IN.fonts.body, errors),
      mono: fontList(lightRaw, "font.mono", BUILT_IN.fonts.mono, errors),
    },
    docBase: dimension(lightRaw, "size.doc-base", 18, [14, 24], errors),
    spaceUnit: dimension(lightRaw, "size.space-unit", 8, [4, 16], errors),
    deckTitle: dimension(lightRaw, "size.deck-title", 48, [36, 72], errors),
    deckBody: dimension(lightRaw, "size.deck-body", 32, [24, 72], errors),
    deckMin: dimension(lightRaw, "size.deck-min", 24, [24, 72], errors),
    measure: typeof lightRaw.get("layout.doc-measure")?.value === "number" ? (lightRaw.get("layout.doc-measure")?.value as number) : 70,
  };
  // EXP-23 exploratory items 2 and 5.
  if (EXP_X) theme.x = readExpressive(lightRaw, theme.fonts.heading, errors);
  // §2: an error in any rule makes the viewer use the built-in theme (VIE-14).
  if (errors.length > 0) return { ...BUILT_IN, errors };
  return theme;
}

const GENERIC = new Set(["serif", "sans-serif", "monospace", "system-ui", "cursive", "fantasy", "ui-monospace", "ui-serif", "ui-sans-serif"]);

/** A CSS font list: names quoted, generic families bare. */
export function cssFontList(list: string[]): string {
  return list.map((name) => (GENERIC.has(name) ? name : `"${name}"`)).join(", ");
}

/** The colours of the context that shows now (§4: one config for each context). */
export function contextOf(theme: Theme, scheme: "light" | "dark"): Tokens {
  return scheme === "dark" && theme.dark !== undefined ? theme.dark : theme.light;
}

/**
 * §4 compiler, CSS column: write each custom property through the CSSOM, never as CSS text from
 * the file (VIE-14). Each colour role becomes a light-dark() pair.
 */
export function applyCss(theme: Theme, root: HTMLElement): void {
  const style = root.style;
  const dark = theme.dark ?? theme.light;
  const colour = (cssName: string, token: string): void => {
    const a = theme.light[token];
    const b = dark[token];
    if (a !== undefined && b !== undefined) style.setProperty(cssName, `light-dark(${a}, ${b})`);
  };
  for (const role of ["text", "text-muted", "background", "surface", "border", "accent", "link", "link-visited", "focus", "highlight"])
    colour(`--tav-color-${role}`, `color.${role}`);
  for (let n = 1; n <= 8; n++) colour(`--tav-chart-category-${n}`, `chart.category-${n}`);
  style.setProperty("--tav-font-heading", cssFontList(theme.fonts.heading));
  style.setProperty("--tav-font-body", cssFontList(theme.fonts.body));
  style.setProperty("--tav-font-mono", cssFontList(theme.fonts.mono));
  style.setProperty("--tav-size-doc-base", `${theme.docBase}px`);
  style.setProperty("--tav-space-unit", `${theme.spaceUnit}px`);
  style.setProperty("--tav-size-deck-title", `${theme.deckTitle}px`);
  style.setProperty("--tav-size-deck-body", `${theme.deckBody}px`);
  style.setProperty("--tav-size-deck-min", `${theme.deckMin}px`);
  // §4 table: layout.doc-measure in ch, as the compiler example writes it (70ch).
  // AUDIT (EXP-23 FR-009): was `rch`, a unit the spec does not name, measured in the browser default
  // font. view.css registers the property as a <length>, so the ch computes once at the root, in the body font.
  style.setProperty("--tav-layout-doc-measure", `${theme.measure}ch`);
  // §2 last row: with no dark context, the theme uses the light colour scheme only.
  style.setProperty("color-scheme", theme.dark === undefined ? "light" : "light dark");
}

/** §4 compiler, Vega-Lite column, for one context. Viewer defaults fill the keys the table leaves open. */
export function vegaConfig(theme: Theme, scheme: "light" | "dark", sizes: { label: number; title: number }): Record<string, unknown> {
  const t = contextOf(theme, scheme);
  const body = theme.fonts.body.join(", ");
  const heading = theme.fonts.heading.join(", ");
  const categories = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => t[`chart.category-${n}`]);
  return {
    background: t["color.background"],
    font: body,
    title: { color: t["color.text"], font: heading },
    view: { stroke: null },
    axis: {
      titleColor: t["color.text"],
      labelColor: t["color.text-muted"],
      domainColor: t["color.text-muted"],
      tickColor: t["color.text-muted"],
      gridColor: t["color.border"],
      gridOpacity: 0.35,
      labelFontSize: sizes.label,
      titleFontSize: sizes.label,
      titleFontWeight: 600,
      labelPadding: 6,
      titlePadding: 10,
    },
    axisX: { grid: false, tickSize: 4 },
    axisY: { domain: false, ticks: false },
    legend: {
      titleColor: t["color.text"],
      labelColor: t["color.text-muted"],
      labelFontSize: sizes.label,
      titleFontSize: sizes.label,
      symbolType: "circle",
    },
    range: {
      category: categories,
      ramp: [t["chart.sequential-low"], t["chart.sequential-high"]],
      heatmap: [t["chart.sequential-low"], t["chart.sequential-high"]],
      diverging: [t["chart.diverging-low"], t["chart.diverging-mid"], t["chart.diverging-high"]],
    },
    mark: { color: t["chart.category-1"] },
    bar: { stroke: t["color.background"], strokeWidth: 0 },
    line: { strokeWidth: 2.5 },
    point: { size: 48, filled: true },
    arc: { stroke: t["color.background"], strokeWidth: 1 },
    text: { color: t["color.text"], fontSize: sizes.label },
    aria: false,
  };
}

/** §4 compiler, Mermaid column. */
export function mermaidVariables(theme: Theme, scheme: "light" | "dark"): Record<string, unknown> {
  const t = contextOf(theme, scheme);
  return {
    textColor: t["color.text"],
    titleColor: t["color.text"],
    background: t["color.background"],
    edgeLabelBackground: t["color.background"],
    primaryColor: t["diagram.node-fill"],
    mainBkg: t["diagram.node-fill"],
    actorBkg: t["diagram.node-fill"],
    noteBkgColor: t["diagram.node-fill"],
    primaryBorderColor: t["diagram.node-stroke"],
    nodeBorder: t["diagram.node-stroke"],
    actorBorder: t["diagram.node-stroke"],
    primaryTextColor: t["diagram.node-text"],
    nodeTextColor: t["diagram.node-text"],
    actorTextColor: t["diagram.node-text"],
    noteTextColor: t["diagram.node-text"],
    lineColor: t["diagram.edge"],
    defaultLinkColor: t["diagram.edge"],
    signalColor: t["diagram.edge"],
    actorLineColor: t["diagram.edge"],
    clusterBkg: t["diagram.group-fill"],
    clusterBorder: t["diagram.group-stroke"],
    fontFamily: theme.fonts.body.join(", "),
    darkMode: scheme === "dark",
  };
}
