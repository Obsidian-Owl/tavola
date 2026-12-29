/**
 * The `theme` rules (themes and PDF §2 and §3, feature 031): the theme file checks of the Schema
 * stage, and `theme.unknown` of the References stage.
 */
import { findThemeSource } from "../theme/find-theme-source.ts";
import { validateTheme } from "../theme/validate-theme.ts";
import { type Context, findThemeName, findYamlNode, placeIn } from "./context.ts";

/** `theme.value`, `theme.required-token` and `theme.contrast` of the theme asset, on its entry (FR-002). */
export function reportTheme(context: Context): void {
  const source = findThemeSource(findThemeName(context), context.tree.assets);
  if (source.kind !== "asset") return;
  const entry = context.tree.assets?.find((asset) => asset.path === source.path);
  const bytes = context.assetBytes.get(source.path);
  if (entry === undefined || bytes === undefined) return;
  for (const diagnostic of validateTheme(bytes).diagnostics) {
    context.findings.push({
      rule: diagnostic.rule,
      start: entry.position.start.offset,
      end: entry.position.end.offset,
      message: diagnostic.message,
      help: diagnostic.help,
      pointer: diagnostic.pointer,
    });
  }
}

/** `theme.unknown` when no step of the theme resolution finds the `theme` name (FR-006). */
export function reportThemeName(context: Context): void {
  const name = findThemeName(context);
  const { frontMatter } = context;
  if (name === undefined || frontMatter === undefined) return;
  if (findThemeSource(name, context.tree.assets).kind !== "unknown") return;
  const [start, end] = placeIn(frontMatter, findYamlNode(frontMatter.root, "/theme"));
  context.findings.push({
    rule: "theme.unknown",
    start,
    end,
    message: `The theme \`${name}\` has no built-in theme or theme asset, so the built-in \`tavola\` theme applies.`,
    help: `Use \`tavola\` or \`tavola-contrast\`, or add the asset \`assets/${name}.resolver.json\` with an \`x-\` name.`,
  });
}
