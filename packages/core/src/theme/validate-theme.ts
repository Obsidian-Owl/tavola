/**
 * `validateTheme`: the bytes of a theme file to its resolved `mode` contexts and its diagnostics
 * (themes and PDF §2, feature 031 FR-001). It does no I/O, and it does not throw for bad input.
 */
import { findSchemaMismatches, type SchemaMismatch } from "@tavola/schemas";
import { decodeUtf8 } from "../parse/decode-utf8.ts";
import { findContrastFaults } from "./contrast.ts";
import {
  type RawToken,
  findKey,
  toList,
  collectTokens,
  resolveTokens,
  ThemeFault,
} from "./resolve-theme.ts";
import type { ThemeContexts, ThemeDiagnostic, ThemeResult, ThemeTokens } from "./theme-types.ts";

/** The design tokens that rule 11 requires in each context. */
const REQUIRED = [
  "color.text",
  "color.text-muted",
  "color.background",
  "color.surface",
  "color.border",
  "color.accent",
  "color.link",
  "color.focus",
  ...Array.from({ length: 8 }, (_slot, at) => `chart.category-${at + 1}`),
  "font.heading",
  "font.body",
];

const CONTEXTS_POINTER = "/modifiers/mode/contexts";

function toValueDiagnostic(message: string, help: string, pointer: string): ThemeResult {
  return { diagnostics: [{ rule: "theme.value", message, help, pointer }] };
}

/** Read UTF-8 JSON. Undefined when the bytes are not UTF-8 or not JSON. */
function parseJson(bytes: Uint8Array): { value: unknown } | undefined {
  const decoded = decodeUtf8(bytes);
  if (decoded.firstBadByte !== undefined) return undefined;
  try {
    return { value: JSON.parse(decoded.text) };
  } catch {
    return undefined;
  }
}

/** Rule 7: each `srgb` channel times 255, rounded, equals its `hex` byte. */
function findHexMismatch(tokens: ReadonlyMap<string, RawToken>): RawToken | undefined {
  for (const token of tokens.values()) {
    if (token.type !== "color" || findKey(token.raw, "colorSpace") !== "srgb") continue;
    const hex = String(findKey(token.raw, "hex"));
    const matches = toList(findKey(token.raw, "components")).every((component, at) => {
      const channel = typeof component === "number" ? Math.round(component * 255) : 0;
      return channel === Number.parseInt(hex.slice(1 + at * 2, 3 + at * 2), 16);
    });
    if (!matches) return token;
  }
  return undefined;
}

/** The documents of the base set and of each named context, each with its pointer. */
function listDocuments(theme: unknown, names: readonly string[]): [unknown, string][] {
  const base = toList(findKey(theme, "sets", "base", "sources")).map(
    (source, at): [unknown, string] => [source, `/sets/base/sources/${at}`],
  );
  const contexts = names.flatMap((name) =>
    toList(findKey(theme, "modifiers", "mode", "contexts", name)).map(
      (document, at): [unknown, string] => [document, `${CONTEXTS_POINTER}/${name}/${at}`],
    ),
  );
  return [...base, ...contexts];
}

/** Rule 7 on every document before any merge, so a colour that a context hides is still checked. */
function findWrittenHexMismatch(theme: unknown, names: readonly string[]): RawToken | undefined {
  for (const [document, pointer] of listDocuments(theme, names)) {
    const tokens = new Map<string, RawToken>();
    collectTokens(document, pointer, tokens);
    const mismatched = findHexMismatch(tokens);
    if (mismatched !== undefined) return mismatched;
  }
  return undefined;
}

/** The raw tokens of the base set, then of one context, later ones winning. */
function readContext(theme: unknown, name: string): Map<string, RawToken> {
  const tokens = new Map<string, RawToken>();
  for (const [document, pointer] of listDocuments(theme, [name]))
    collectTokens(document, pointer, tokens);
  return tokens;
}

/**
 * Rule 11 and the contrast gate for one resolved context. Each diagnostic points at its token:
 * where the theme writes it, else where the context would hold it.
 */
function findContextDiagnostics(
  name: string,
  tokens: ThemeTokens,
  written: ReadonlyMap<string, RawToken>,
): ThemeDiagnostic[] {
  const toPointer = (path: string): string =>
    written.get(path)?.pointer ?? `${CONTEXTS_POINTER}/${name}/0/${path.replaceAll(".", "/")}`;
  const missing = REQUIRED.filter((path) => tokens[path] === undefined);
  if (missing.length > 0) {
    return missing.map((path) => ({
      rule: "theme.required-token",
      message: `The \`${name}\` context of the theme has no \`${path}\` design token.`,
      help: `Add \`${path}\` to the base set or to the \`${name}\` context.`,
      pointer: toPointer(path),
    }));
  }
  return findContrastFaults(tokens).map((fault) => ({
    rule: "theme.contrast",
    message:
      `The colour \`${fault.foreground}\` on \`${fault.background}\` in \`${name}\` has a contrast ` +
      `of ${fault.ratio.toFixed(2)}:1, and it needs ${fault.minimum}:1.`,
    help: `Change one colour of the pair until it reaches ${fault.minimum}:1.`,
    pointer: toPointer(fault.foreground),
  }));
}

/**
 * The `theme.value` diagnostic of the first theme schema mismatch. The message names only what
 * the schema gives, never a key of the file, which can hold any text; the pointer holds the place.
 */
function describeMismatch(mismatch: SchemaMismatch): ThemeResult {
  const { keyword, pointer, property } = mismatch;
  if (keyword === "required" && property !== undefined) {
    return toValueDiagnostic(
      `The theme file has no \`${property}\` where the theme schema needs it.`,
      `Add \`${property}\` as the theme schema gives it.`,
      pointer,
    );
  }
  return toValueDiagnostic(
    "A value of the theme file is not allowed by the theme schema.",
    "Correct the value to match the theme schema.",
    property === undefined ? pointer : `${pointer}/${property}`,
  );
}

/** The longest string or key that a theme file may hold (themes and PDF §2 rule 1). */
const STRING_LIMIT = 4096;

/**
 * Whether any string or key of parsed JSON is longer than the limit. It runs before the schema,
 * so no schema pattern reads a long string. It walks with its own stack, so depth cannot throw.
 */
function hasLongString(value: unknown): boolean {
  const pending: unknown[] = [value];
  while (pending.length > 0) {
    const next = pending.pop();
    if (typeof next === "string") {
      if (next.length > STRING_LIMIT) return true;
    } else if (typeof next === "object" && next !== null) {
      for (const [key, child] of Object.entries(next)) {
        if (key.length > STRING_LIMIT) return true;
        pending.push(child);
      }
    }
  }
  return false;
}

/** Check a theme file and resolve its contexts (FR-001). */
export function validateTheme(bytes: Uint8Array): ThemeResult {
  const parsed = parseJson(bytes);
  if (parsed === undefined) {
    return toValueDiagnostic(
      "The theme file is not valid JSON in UTF-8.",
      "Write the theme file as one JSON object in UTF-8.",
      "",
    );
  }
  if (hasLongString(parsed.value)) {
    return toValueDiagnostic(
      `A string of the theme file is longer than ${STRING_LIMIT.toLocaleString("en-AU")} characters.`,
      "Shorten each name, alias and value of the theme file.",
      "",
    );
  }
  const [mismatch] = findSchemaMismatches("theme", parsed.value);
  if (mismatch !== undefined) return describeMismatch(mismatch);
  const theme = parsed.value;
  const names = ["light", "dark"].filter(
    (name) => findKey(theme, "modifiers", "mode", "contexts", name) !== undefined,
  );
  const mismatched = findWrittenHexMismatch(theme, names);
  if (mismatched !== undefined) {
    return toValueDiagnostic(
      "The `srgb` components of a colour are not equal to its `hex` value.",
      "Make each component times 255, rounded, equal the related `hex` byte.",
      mismatched.pointer,
    );
  }
  const resolved: Partial<Record<string, ThemeTokens>> = {};
  const written: Partial<Record<string, Map<string, RawToken>>> = {};
  for (const name of names) {
    const tokens = readContext(theme, name);
    written[name] = tokens;
    try {
      resolved[name] = resolveTokens(tokens);
    } catch (fault) {
      if (!(fault instanceof ThemeFault)) throw fault;
      return toValueDiagnostic(fault.message, fault.help, fault.pointer);
    }
  }
  const diagnostics = names.flatMap((name) =>
    findContextDiagnostics(name, resolved[name] ?? {}, written[name] ?? new Map()),
  );
  if (diagnostics.length > 0) return { diagnostics };
  const contexts: ThemeContexts = { light: resolved.light ?? {} };
  if (resolved.dark !== undefined) contexts.dark = resolved.dark;
  return { contexts, diagnostics: [] };
}
