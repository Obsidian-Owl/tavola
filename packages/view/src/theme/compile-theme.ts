/**
 * The theme compiler (themes and PDF §4, feature 031 FR-005). One fixed table turns the resolved
 * design tokens into CSS custom properties, a Vega-Lite `config` and Mermaid `themeVariables`.
 * No output depends on a library default.
 */
import type { ThemeColor, ThemeContexts, ThemeTokens, ThemeValue } from "@tavola/core";

/** The Vega-Lite `config` of one context. The chart code takes it as given. */
export interface ChartThemeConfig {
  background: string;
  font: string;
  title: { color: string; font: string };
  axis: {
    labelColor: string;
    titleColor: string;
    domainColor: string;
    tickColor: string;
    gridColor: string;
  };
  legend: { titleColor: string; labelColor: string };
  range: { category: string[]; ramp: string[]; heatmap: string[]; diverging: string[] };
  bar: { cornerRadiusEnd: number };
}

/** The Mermaid `themeVariables` of one context, for `theme: "base"`. */
export type DiagramThemeVariables = Record<string, string | boolean>;

export interface CompiledTheme {
  /** `light dark` when the theme has a dark context, else `light`. */
  colorScheme: "light dark" | "light";
  /** Each CSS custom property and its value. A colour role is a `light-dark()` pair. */
  properties: Record<string, string>;
  vegaLite: { light: ChartThemeConfig; dark?: ChartThemeConfig };
  mermaid: { light: DiagramThemeVariables; dark?: DiagramThemeVariables };
}

/** The colour roles that become CSS custom properties, with their token paths. */
const COLOUR_PROPERTIES: readonly [string, string][] = [
  ...[
    "text",
    "text-muted",
    "background",
    "surface",
    "border",
    "accent",
    "link",
    "link-visited",
    "focus",
    "highlight",
    "title-band",
    "title-band-end",
    "title-band-text",
    "positive",
    "negative",
    "caution",
  ].map((role): [string, string] => [`--tav-color-${role}`, `color.${role}`]),
  ...Array.from({ length: 8 }, (_slot, at): [string, string] => [
    `--tav-chart-category-${at + 1}`,
    `chart.category-${at + 1}`,
  ]),
];

/** The other CSS custom properties: the context-free values of the light context. */
const VALUE_PROPERTIES: readonly [string, string][] = [
  ["--tav-font-heading", "font.heading"],
  ["--tav-font-body", "font.body"],
  ["--tav-font-mono", "font.mono"],
  ["--tav-font-display", "font.display"],
  ["--tav-weight-heading", "weight.heading"],
  ["--tav-weight-display", "weight.display"],
  ["--tav-size-doc-base", "size.doc-base"],
  ["--tav-size-deck-title", "size.deck-title"],
  ["--tav-size-deck-body", "size.deck-body"],
  ["--tav-size-deck-min", "size.deck-min"],
  ["--tav-size-display", "size.display"],
  ["--tav-size-radius", "size.radius"],
  ["--tav-space-unit", "size.space-unit"],
  ["--tav-layout-doc-measure", "layout.doc-measure"],
];

/** Font names that CSS reads as keywords, so they stay unquoted. */
const GENERIC_FONTS = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "math",
  "emoji",
  "fangsong",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "-apple-system",
]);

/** The colour spaces that CSS writes with their own function. Others use `color()`. */
const FUNCTION_SPACES: Readonly<Record<string, string>> = {
  hsl: "hsl",
  hwb: "hwb",
  lab: "lab",
  lch: "lch",
  oklab: "oklab",
  oklch: "oklch",
};
/** A component as CSS reads it: a finite number or `none`. Else undefined. */
function toComponent(component: number | "none"): string | undefined {
  if (component === "none") return "none";
  return Number.isFinite(component) ? String(component) : undefined;
}

/** The CSS notation of a colour: `hex` for `srgb`, else the notation of its space (FR-005). */
function toCssColour(color: ThemeColor): string {
  if (color.colorSpace === "srgb") return color.hex;
  const parts = color.components.map((component) => toComponent(component));
  if (parts.some((part) => part === undefined)) return color.hex;
  const name = FUNCTION_SPACES[color.colorSpace];
  return name === undefined
    ? `color(${color.colorSpace} ${parts.join(" ")})`
    : `${name}(${parts.join(" ")})`;
}

/** A font list for CSS: each name quoted, except the generic family keywords. */
function toCssFonts(names: readonly string[]): string {
  return names.map((name) => (GENERIC_FONTS.has(name) ? name : `"${name}"`)).join(", ");
}

/** The CSS value of a context-free token. */
function toCssValue(value: ThemeValue, path: string): string {
  if (value.type === "fontFamily") return toCssFonts(value.names);
  if (value.type === "dimension") return `${value.value}px`;
  if (value.type === "number")
    return path === "layout.doc-measure" ? `${value.value}ch` : String(value.value);
  return toCssColour(value);
}

function getHex(tokens: ThemeTokens, path: string): string {
  const value = tokens[path];
  if (value?.type !== "color") throw new Error(`the theme has no colour ${path}`);
  return value.hex;
}

function getFonts(tokens: ThemeTokens, path: string): string {
  const value = tokens[path];
  if (value?.type !== "fontFamily") throw new Error(`the theme has no font ${path}`);
  return value.names.join(", ");
}

function getNumber(tokens: ThemeTokens, path: string): number {
  const value = tokens[path];
  if (value?.type !== "dimension" && value?.type !== "number")
    throw new Error(`the theme has no ${path}`);
  return value.value;
}

function buildChartConfig(tokens: ThemeTokens): ChartThemeConfig {
  const hex = (path: string): string => getHex(tokens, path);
  const sequential = [hex("chart.sequential-low"), hex("chart.sequential-high")];
  return {
    background: hex("color.background"),
    font: getFonts(tokens, "font.body"),
    title: { color: hex("color.text"), font: getFonts(tokens, "font.heading") },
    axis: {
      labelColor: hex("color.text-muted"),
      titleColor: hex("color.text"),
      domainColor: hex("color.text-muted"),
      tickColor: hex("color.text-muted"),
      gridColor: hex("color.border"),
    },
    legend: { titleColor: hex("color.text"), labelColor: hex("color.text-muted") },
    range: {
      category: Array.from({ length: 8 }, (_slot, at) => hex(`chart.category-${at + 1}`)),
      ramp: sequential,
      heatmap: [...sequential],
      diverging: [
        hex("chart.diverging-low"),
        hex("chart.diverging-mid"),
        hex("chart.diverging-high"),
      ],
    },
    bar: { cornerRadiusEnd: getNumber(tokens, "size.radius") },
  };
}

function buildDiagramVariables(tokens: ThemeTokens, isDark: boolean): DiagramThemeVariables {
  const hex = (path: string): string => getHex(tokens, path);
  const fill = hex("diagram.node-fill");
  const stroke = hex("diagram.node-stroke");
  const text = hex("diagram.node-text");
  const edge = hex("diagram.edge");
  return {
    darkMode: isDark,
    fontFamily: getFonts(tokens, "font.body"),
    textColor: hex("color.text"),
    titleColor: hex("color.text"),
    background: hex("color.background"),
    edgeLabelBackground: hex("color.background"),
    primaryColor: fill,
    mainBkg: fill,
    actorBkg: fill,
    noteBkgColor: fill,
    primaryBorderColor: stroke,
    nodeBorder: stroke,
    actorBorder: stroke,
    primaryTextColor: text,
    nodeTextColor: text,
    actorTextColor: text,
    noteTextColor: text,
    lineColor: edge,
    defaultLinkColor: edge,
    signalColor: edge,
    actorLineColor: edge,
    clusterBkg: hex("diagram.group-fill"),
    clusterBorder: hex("diagram.group-stroke"),
  };
}

/** Compile the resolved contexts of a checked theme (FR-005). */
export function compileTheme(contexts: ThemeContexts): CompiledTheme {
  const { light, dark } = contexts;
  const properties: Record<string, string> = {};
  for (const [name, path] of COLOUR_PROPERTIES) {
    const lightValue = light[path];
    if (lightValue?.type !== "color") continue;
    const darkValue = dark?.[path];
    properties[name] =
      darkValue?.type === "color"
        ? `light-dark(${toCssColour(lightValue)}, ${toCssColour(darkValue)})`
        : toCssColour(lightValue);
  }
  for (const [name, path] of VALUE_PROPERTIES) {
    const value = light[path];
    if (value !== undefined) properties[name] = toCssValue(value, path);
  }
  const compiled: CompiledTheme = {
    colorScheme: dark === undefined ? "light" : "light dark",
    properties,
    vegaLite: { light: buildChartConfig(light) },
    mermaid: { light: buildDiagramVariables(light, false) },
  };
  if (dark !== undefined) {
    compiled.vegaLite.dark = buildChartConfig(dark);
    compiled.mermaid.dark = buildDiagramVariables(dark, true);
  }
  return compiled;
}
