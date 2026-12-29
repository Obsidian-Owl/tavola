/**
 * The theme of a file (themes and PDF §3, feature 031 FR-006): a built-in name, then an `x-`
 * theme asset in the file, else the built-in `tavola` theme. It runs in the parse Worker.
 */
import { type ThemeContexts, validateTheme } from "@tavola/core";
import type { Root } from "@tavola/schemas";
import tavolaContrast from "./tavola-contrast.resolver.json" with { type: "json" };
import tavola from "./tavola.resolver.json" with { type: "json" };

/** The theme that the viewer applies, and why it is not the named one, when it is not. */
export interface PickedTheme {
  name: string;
  contexts: ThemeContexts;
  /** The rule and message of the first problem that put the built-in theme in its place. */
  fallback?: { rule: string; message: string };
}

const BUILT_IN: Readonly<Record<string, unknown>> = {
  tavola,
  "tavola-contrast": tavolaContrast,
};

function readBuiltIn(name: string): ThemeContexts {
  const result = validateTheme(new TextEncoder().encode(JSON.stringify(BUILT_IN[name])));
  if (result.contexts === undefined) throw new Error(`the built-in theme ${name} fails its checks`);
  return result.contexts;
}

/** The `theme` value of the front matter, when it is a string. */
function findThemeName(tree: Root): string | undefined {
  const first = tree.children[0];
  const fields: unknown = first?.type === "frontmatter" ? Reflect.get(first, "fields") : undefined;
  const name =
    typeof fields === "object" && fields !== null ? Reflect.get(fields, "theme") : undefined;
  return typeof name === "string" ? name : undefined;
}

/** The bytes of the `x-` theme asset of a name, when the file holds one that parsed. */
function findAssetBytes(
  tree: Root,
  assetBytes: ReadonlyMap<string, Uint8Array>,
  name: string,
): Uint8Array | undefined {
  if (!name.startsWith("x-")) return undefined;
  const path = `assets/${name}.resolver.json`;
  const entry = tree.assets?.find((asset) => asset.path === path);
  return entry?.status === "ok" ? assetBytes.get(path) : undefined;
}

/** The built-in `tavola` theme, with the problem that put it in place of the named theme. */
function fallBack(rule: string, message: string): PickedTheme {
  return { name: "tavola", contexts: readBuiltIn("tavola"), fallback: { rule, message } };
}

/** Pick the theme of a parsed file, with the bytes of its assets. */
export function pickTheme(tree: Root, assetBytes: ReadonlyMap<string, Uint8Array>): PickedTheme {
  const name = findThemeName(tree) ?? "tavola";
  if (Object.hasOwn(BUILT_IN, name)) return { name, contexts: readBuiltIn(name) };
  const bytes = findAssetBytes(tree, assetBytes, name);
  if (bytes === undefined)
    return fallBack("theme.unknown", `The theme \`${name}\` has no built-in theme or theme asset.`);
  const result = validateTheme(bytes);
  const [problem] = result.diagnostics;
  if (problem !== undefined) return fallBack(problem.rule, problem.message);
  if (result.contexts === undefined) return fallBack("theme.value", "");
  return { name, contexts: result.contexts };
}
