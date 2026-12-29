import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BUILT_IN_THEMES, parse, validateTheme } from "@tavola/core";
import { expect, test } from "vitest";
import type { Root } from "@tavola/schemas";
import { compileTheme } from "../../src/theme/compile-theme.ts";
import {
  BUILT_IN_FILES,
  pickTheme,
  THEME_NAME,
  THEME_NAME_LIMIT,
} from "../../src/theme/pick-theme.ts";

const SCHEMA = join(import.meta.dirname, "../../../../docs/spec/schemas/theme.schema.json");

/** A DTCG colour token of a hex value, as the theme file holds it. */
function toColour(hex: string): Record<string, unknown> {
  const components = [1, 3, 5].map(
    (at) => Math.round((Number.parseInt(hex.slice(at, at + 2), 16) / 255) * 10_000) / 10_000,
  );
  return { $value: { colorSpace: "srgb", components, hex } };
}

test("a title band that only the light context sets keeps its light colours in dark", () => {
  const theme = JSON.parse(readFileSync(SCHEMA, "utf8")).examples[0];
  const { light, dark } = theme.modifiers.mode.contexts;
  light[0].color["title-band"] = toColour("#000000");
  light[0].color["title-band-text"] = toColour("#ffffff");
  dark[0].color["title-band-text"] = toColour("#000000");
  const result = validateTheme(new TextEncoder().encode(JSON.stringify(theme)));
  expect(result.diagnostics).toEqual([]);
  const { properties } = compileTheme(result.contexts ?? { light: {} });
  expect(properties["--tav-color-title-band"]).toBe("#000000");
  expect(properties["--tav-color-title-band-text"]).toBe("#ffffff");
});

test("a title band that only the dark context sets is not drawn", () => {
  const theme = JSON.parse(readFileSync(SCHEMA, "utf8")).examples[0];
  theme.modifiers.mode.contexts.dark[0].color["title-band"] = toColour("#000000");
  const result = validateTheme(new TextEncoder().encode(JSON.stringify(theme)));
  const { properties } = compileTheme(result.contexts ?? { light: {} });
  expect(properties["--tav-color-title-band"]).toBeUndefined();
});

/** The tree of a file whose front matter names a theme, as a JSON string in YAML. */
function toTree(theme: string): Root {
  const text = `---\ntavola: "1.0"\ntheme: ${JSON.stringify(theme)}\n---\n\nText.\n`;
  return parse(new TextEncoder().encode(text)).tree;
}

test("only a theme name of the front matter pattern reaches the status message", () => {
  expect(pickTheme(toTree("x-brand"), new Map()).fallback?.message).toContain("`x-brand`");
  for (const hostile of ["x-\u202ebrand", "x-brand\nmore", `x-${"a".repeat(70)}`]) {
    const message = pickTheme(toTree(hostile), new Map()).fallback?.message ?? "";
    expect(message).toBe("The theme of this file has no built-in theme or theme asset.");
  }
});

test("the view has a resolver file for each built-in theme name of core, and no other", () => {
  expect(new Set(BUILT_IN_FILES.keys())).toEqual(new Set(BUILT_IN_THEMES));
});

test("the status line name check matches the theme name of the front matter schema", () => {
  const file = join(import.meta.dirname, "../../../../docs/spec/schemas/front-matter.schema.json");
  const theme = JSON.parse(readFileSync(file, "utf8")).properties.theme;
  expect(THEME_NAME_LIMIT).toBe(theme.maxLength);
  // The view writes the schema's groups as non-capturing groups: the same language.
  expect(THEME_NAME.source.replaceAll("(?:", "(")).toBe(theme.pattern);
});

test("the chart and diagram configs quote each font name, so a name with a digit stays valid CSS", () => {
  const theme = JSON.parse(readFileSync(SCHEMA, "utf8")).examples[0];
  theme.sets.base.sources[0].font.body.$value = ["Source Serif 4", "serif"];
  const result = validateTheme(new TextEncoder().encode(JSON.stringify(theme)));
  expect(result.diagnostics).toEqual([]);
  const compiled = compileTheme(result.contexts ?? { light: {} });
  expect(compiled.vegaLite.light.font).toBe('"Source Serif 4", serif');
  expect(compiled.vegaLite.light.title.font).toBe('"Inter", "Arial", sans-serif');
  expect(compiled.mermaid.light.fontFamily).toBe('"Source Serif 4", serif');
});
