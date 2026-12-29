/**
 * The theme of a file (themes and PDF §3, feature 031 FR-006): a built-in name, then an `x-`
 * theme asset in the file, else the built-in `tavola` theme. It runs in the parse Worker, and it
 * follows the name with the same `findThemeSource` as the validator.
 */
import { findThemeSource, type ThemeContexts, validateTheme } from "@tavola/core";
import type { Root } from "@tavola/schemas";
import tavolaContrast from "./tavola-contrast.resolver.json" with { type: "json" };
import tavola from "./tavola.resolver.json" with { type: "json" };

/** The theme that the viewer applies, and why it is not the named one, when it is not. */
export interface PickedTheme {
  contexts: ThemeContexts;
  /** The rule and message of the first problem that put the built-in theme in its place. */
  fallback?: { rule: string; message: string };
}

const BUILT_IN: Readonly<Record<string, unknown>> = {
  tavola,
  "tavola-contrast": tavolaContrast,
};

/** The theme name pattern of the front matter schema: only such a name reaches the status line. */
const THEME_NAME = /^(?:[a-z][a-z0-9]{1,15}\.)?[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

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

/** The built-in `tavola` theme, with the problem that put it in place of the named theme. */
function fallBack(rule: string, message: string): PickedTheme {
  return { contexts: readBuiltIn("tavola"), fallback: { rule, message } };
}

/** The theme name for the status line: only a name of the front matter pattern is shown. */
function describeName(name: string | undefined): string {
  const isShown = name !== undefined && name.length <= 64 && THEME_NAME.test(name);
  return isShown ? `The theme \`${name}\`` : "The theme of this file";
}

/** Pick the theme of a parsed file, with the bytes of its assets. */
export function pickTheme(tree: Root, assetBytes: ReadonlyMap<string, Uint8Array>): PickedTheme {
  const name = findThemeName(tree);
  const source = findThemeSource(name, tree.assets);
  if (source.kind === "built-in") return { contexts: readBuiltIn(source.name) };
  const theme = describeName(name);
  if (source.kind === "unknown")
    return fallBack("theme.unknown", `${theme} has no built-in theme or theme asset.`);
  if (source.kind === "asset-fault")
    return fallBack(source.rule, `${theme} is in an asset that failed its checks.`);
  const bytes = assetBytes.get(source.path);
  const result = bytes === undefined ? undefined : validateTheme(bytes);
  const [problem] = result?.diagnostics ?? [];
  if (problem !== undefined) return fallBack(problem.rule, problem.message);
  if (result?.contexts === undefined) return fallBack("theme.value", "");
  return { contexts: result.contexts };
}
