/**
 * The `theme` rules (themes and PDF §2 and §3, feature 031): the theme file checks of the Schema
 * stage, and `theme.unknown` of the References stage.
 */
import { validateTheme } from "../theme/validate-theme.ts";
import { type Context, findThemeAsset, findThemeName, findYamlNode, placeIn } from "./context.ts";

/** The themes that every viewer ships (themes and PDF §3). */
const BUILT_IN_THEMES: ReadonlySet<string> = new Set(["tavola", "tavola-contrast"]);

/** `theme.value`, `theme.required-token` and `theme.contrast` of the theme asset, on its entry (FR-002). */
export function reportTheme(context: Context): void {
  const path = findThemeAsset(context);
  const entry = context.tree.assets?.find((asset) => asset.path === path);
  const bytes = path === undefined ? undefined : context.assetBytes.get(path);
  if (entry?.status !== "ok" || bytes === undefined) return;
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
  if (name === undefined || frontMatter === undefined || BUILT_IN_THEMES.has(name)) return;
  const path = findThemeAsset(context);
  if (path !== undefined && context.tree.assets?.some((asset) => asset.path === path)) return;
  const [start, end] = placeIn(frontMatter, findYamlNode(frontMatter.root, "/theme"));
  context.findings.push({
    rule: "theme.unknown",
    start,
    end,
    message: `The theme \`${name}\` has no built-in theme or theme asset, so the built-in \`tavola\` theme applies.`,
    help: `Use \`tavola\` or \`tavola-contrast\`, or add the asset \`assets/${name}.resolver.json\` with an \`x-\` name.`,
  });
}
