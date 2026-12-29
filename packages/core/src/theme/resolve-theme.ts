/**
 * Resolve one `mode` context of a theme that passed its schema: the base set, then the context,
 * then the defaults of themes and PDF §2, then each alias (rule 4).
 */
import type { ThemeColor, ThemeTokens, ThemeValue } from "./theme-types.ts";

/** A token as the file writes it: its type, its raw `$value` and the pointer of its token object. */
export interface RawToken {
  type: ThemeValue["type"];
  raw: unknown;
  pointer: string;
}

/** The type of each token group. The schema fixes it, so a token's `$type` can only repeat it. */
const GROUP_TYPES: Readonly<Record<string, ThemeValue["type"]>> = {
  color: "color",
  chart: "color",
  diagram: "color",
  font: "fontFamily",
  size: "dimension",
  layout: "number",
  weight: "number",
};

/** The longest alias chain that resolves. A longer chain is a fault of the theme. */
const ALIAS_LIMIT = 16;
const ALIAS = /^\{([a-z0-9.-]+)\}$/;

/** The defaults of the optional design tokens of themes and PDF §2, as raw `$value`s. */
const DEFAULTS: readonly [string, ThemeValue["type"], unknown][] = [
  ["color.link-visited", "color", "{color.link}"],
  ["color.positive", "color", "{color.accent}"],
  ["color.negative", "color", "{color.accent}"],
  ["color.caution", "color", "{color.accent}"],
  ["font.mono", "fontFamily", ["Consolas", "Menlo", "monospace"]],
  ["font.display", "fontFamily", "{font.heading}"],
  ["size.doc-base", "dimension", { value: 18, unit: "px" }],
  ["size.space-unit", "dimension", { value: 8, unit: "px" }],
  ["size.deck-title", "dimension", { value: 48, unit: "px" }],
  ["size.deck-body", "dimension", { value: 32, unit: "px" }],
  ["size.deck-min", "dimension", { value: 24, unit: "px" }],
  ["size.display", "dimension", { value: 48, unit: "px" }],
  ["size.radius", "dimension", { value: 10, unit: "px" }],
  ["weight.heading", "number", 650],
  ["weight.display", "number", 700],
  ["layout.doc-measure", "number", 70],
  ["chart.sequential-low", "color", "{color.surface}"],
  ["chart.sequential-high", "color", "{chart.category-1}"],
  ["chart.diverging-low", "color", "{chart.category-2}"],
  ["chart.diverging-mid", "color", "{color.surface}"],
  ["chart.diverging-high", "color", "{chart.category-1}"],
  ["diagram.node-fill", "color", "{color.surface}"],
  ["diagram.node-stroke", "color", "{color.accent}"],
  ["diagram.node-text", "color", "{color.text}"],
  ["diagram.edge", "color", "{color.text-muted}"],
  ["diagram.group-fill", "color", "{color.background}"],
  ["diagram.group-stroke", "color", "{color.border}"],
];

/**
 * The ranges of the theme schema for sizes, weights and the measure. The schema checks a literal
 * value; this table checks the value an alias resolves to. A low bound of 0 for the measure is
 * exclusive.
 */
const RANGES: readonly [string, number, number][] = [
  ["size.doc-base", 14, 24],
  ["size.deck-title", 36, 72],
  ["size.deck-body", 24, 72],
  ["size.deck-min", 24, 72],
  ["size.space-unit", 4, 16],
  ["size.display", 32, 96],
  ["size.radius", 0, 16],
  ["weight.heading", 100, 900],
  ["weight.display", 100, 900],
  ["layout.doc-measure", 0, Number.POSITIVE_INFINITY],
];

/** The defaults that apply only when the theme sets a title band. */
const BAND_DEFAULTS: readonly [string, unknown][] = [
  ["color.title-band-end", "{color.title-band}"],
  ["color.title-band-text", "{color.text}"],
];

/** The tokens of one token document, by path, each with the pointer of its token object. */
export function collectTokens(
  document: unknown,
  pointer: string,
  tokens: Map<string, RawToken>,
): void {
  if (typeof document !== "object" || document === null) return;
  for (const [group, members] of Object.entries(document)) {
    const type = GROUP_TYPES[group];
    if (type === undefined || typeof members !== "object" || members === null) continue;
    for (const [name, token] of Object.entries(members)) {
      if (name.startsWith("$") || typeof token !== "object" || token === null) continue;
      const tokenPointer = `${pointer}/${group}/${name}`;
      tokens.set(`${group}.${name}`, {
        type,
        raw: Reflect.get(token, "$value"),
        pointer: tokenPointer,
      });
    }
  }
}

/** A fault of one token: the message, the help and the pointer of the token. */
export class ThemeFault extends Error {
  readonly pointer: string;
  readonly help: string;
  constructor(message: string, help: string, pointer: string) {
    super(message);
    this.pointer = pointer;
    this.help = help;
  }
}

/** The value at a path of keys in parsed JSON, or undefined where a step is not an object. */
export function findKey(value: unknown, ...keys: readonly string[]): unknown {
  let current = value;
  for (const key of keys) {
    if (typeof current !== "object" || current === null) return undefined;
    current = Reflect.get(current, key);
  }
  return current;
}

/** Parsed JSON as a list. A value that is not an array is an empty list. */
export function toList(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

/** A raw `$value` that the theme schema has checked, as a typed value. */
function toValue(type: ThemeValue["type"], raw: unknown): ThemeValue {
  if (type === "color") {
    return {
      type,
      colorSpace: String(findKey(raw, "colorSpace")),
      components: toList(findKey(raw, "components")).map((component): number | "none" =>
        typeof component === "number" ? component : "none",
      ),
      hex: String(findKey(raw, "hex")).toLowerCase(),
    };
  }
  if (type === "dimension") return { type, value: Number(findKey(raw, "value")) };
  if (type === "fontFamily")
    return { type, names: (typeof raw === "string" ? [raw] : toList(raw)).map(String) };
  return { type, value: Number(raw) };
}

/** 25% of `accent` mixed into `background`, in sRGB: the `color.highlight` default. */
function mixHighlight(accent: ThemeColor, background: ThemeColor): ThemeColor {
  const channels = [1, 3, 5].map((at) => {
    const mixed =
      0.25 * Number.parseInt(accent.hex.slice(at, at + 2), 16) +
      0.75 * Number.parseInt(background.hex.slice(at, at + 2), 16);
    return Math.round(mixed);
  });
  const hex = `#${channels.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;
  return {
    type: "color",
    colorSpace: "srgb",
    components: channels.map((channel) => Math.round((channel / 255) * 10_000) / 10_000),
    hex,
  };
}

/** The fault of an alias whose chain loops or runs past the limit of rule 4. */
function toChainFault(path: string, pointer: string): ThemeFault {
  return new ThemeFault(
    `The alias of \`${path}\` is not valid, because its chain loops or has more than ${ALIAS_LIMIT} steps.`,
    "Point the alias at a design token with a value.",
    pointer,
  );
}

/** The fault of an alias whose target is absent or of another type, or undefined. */
function findTargetFault(
  path: string,
  target: string,
  token: RawToken,
  value: ThemeValue | undefined,
): ThemeFault | undefined {
  if (value === undefined) {
    return new ThemeFault(
      `The alias \`{${target}}\` of \`${path}\` has no design token to point at.`,
      "Point the alias at a design token of the theme.",
      token.pointer,
    );
  }
  if (value.type === token.type) return undefined;
  return new ThemeFault(
    `The alias \`{${target}}\` of \`${path}\` is not valid, because it names a \`${value.type}\` token.`,
    `Point the alias at a \`${token.type}\` token.`,
    token.pointer,
  );
}

/**
 * Resolve every token of one context. It throws a `ThemeFault` for an alias that loops, runs
 * past the chain limit, names no token or names a token of another type.
 */
export function resolveTokens(tokens: Map<string, RawToken>): ThemeTokens {
  const all = new Map(tokens);
  for (const [path, type, raw] of DEFAULTS) {
    if (!all.has(path)) all.set(path, { type, raw, pointer: "" });
  }
  if (all.has("color.title-band")) {
    for (const [path, raw] of BAND_DEFAULTS) {
      if (!all.has(path)) all.set(path, { type: "color", raw, pointer: "" });
    }
  }
  const resolved: ThemeTokens = {};
  // The aliases from each resolved token to its value, so a cached target still counts (rule 4).
  const depths = new Map<string, number>();
  const resolve = (path: string, chain: string[]): ThemeValue | undefined => {
    const known = resolved[path];
    if (known !== undefined) return known;
    const token = all.get(path);
    if (token === undefined) return path === "color.highlight" ? findHighlight(chain) : undefined;
    const target = typeof token.raw === "string" ? ALIAS.exec(token.raw)?.[1] : undefined;
    const value =
      target === undefined
        ? toValue(token.type, token.raw)
        : resolveAlias(path, token, target, chain);
    if (value !== undefined) resolved[path] = value;
    return value;
  };
  // One alias: its target, with the faults of rule 4 and the depth of its chain.
  const resolveAlias = (
    path: string,
    token: RawToken,
    target: string,
    chain: string[],
  ): ThemeValue | undefined => {
    if (chain.includes(path) || chain.length >= ALIAS_LIMIT)
      throw toChainFault(path, token.pointer);
    const value = resolve(target, [...chain, path]);
    // A default that names an absent required token stays absent; rule 11 reports that token.
    if (value === undefined && token.pointer === "") return undefined;
    const fault = findTargetFault(path, target, token, value);
    if (fault !== undefined) throw fault;
    const depth = (depths.get(target) ?? 0) + 1;
    if (depth > ALIAS_LIMIT) throw toChainFault(path, token.pointer);
    depths.set(path, depth);
    return value;
  };
  // The `color.highlight` default, when the theme has none: 25% accent on the background.
  const findHighlight = (chain: string[]): ThemeValue | undefined => {
    const accent = resolve("color.accent", chain);
    const background = resolve("color.background", chain);
    if (accent?.type !== "color" || background?.type !== "color") return undefined;
    const value = mixHighlight(accent, background);
    resolved["color.highlight"] = value;
    return value;
  };
  for (const path of all.keys()) resolve(path, []);
  if (resolved["color.highlight"] === undefined) findHighlight([]);
  findRangeFault(resolved, all);
  return resolved;
}

/** Throw for a resolved size, weight or measure outside its range, such as an alias to a deck size. */
function findRangeFault(resolved: ThemeTokens, tokens: ReadonlyMap<string, RawToken>): void {
  for (const [path, low, high] of RANGES) {
    const value = resolved[path];
    if (value === undefined || !("value" in value)) continue;
    const isLow = path === "layout.doc-measure" ? value.value <= low : value.value < low;
    if (!isLow && value.value <= high) continue;
    throw new ThemeFault(
      `The value ${value.value} of \`${path}\` is outside its range in the theme schema.`,
      `Give \`${path}\` a value in its range, or point its alias at one.`,
      tokens.get(path)?.pointer ?? "",
    );
  }
}
