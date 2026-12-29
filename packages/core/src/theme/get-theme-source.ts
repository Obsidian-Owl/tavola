/**
 * Where the `theme` name of a file leads (themes and PDF §3, feature 031 FR-006): a built-in
 * theme, an `x-` theme asset in the file, or nothing. The validator and the viewer share it.
 */

/** The themes that every viewer ships (themes and PDF §3). */
export const BUILT_IN_THEMES: readonly string[] = ["tavola", "tavola-contrast"];

/** An asset entry, as the tree gives it. */
interface AssetRef {
  path: string;
  status: string;
}

/** The rule that a theme asset of each status other than `ok` gave at parse time. */
const STATUS_RULES: Readonly<Record<string, string>> = {
  mismatch: "asset.mismatch",
  limit: "limit.exceeded",
  unused: "asset.unused",
};

/** Where a theme name leads. An asset that failed a parse check names the rule it gave. */
export type ThemeSource =
  | { kind: "built-in"; name: string }
  | { kind: "asset"; path: string }
  | { kind: "asset-fault"; rule: string }
  | { kind: "unknown" };

/** The `theme` value of parsed front matter fields, when it is a string. */
export function readThemeKey(fields: unknown): string | undefined {
  const name =
    typeof fields === "object" && fields !== null ? Reflect.get(fields, "theme") : undefined;
  return typeof name === "string" ? name : undefined;
}

/** The asset path of a theme name. Only a private `x-` theme can live in the file. */
export function toThemeAssetPath(name: string | undefined): string | undefined {
  return name?.startsWith("x-") === true ? `assets/${name}.resolver.json` : undefined;
}

/** Follow a `theme` name to its source. No name means the built-in `tavola` theme. */
export function getThemeSource(
  name: string | undefined,
  assets: readonly AssetRef[] | undefined,
): ThemeSource {
  const theme = name ?? "tavola";
  if (BUILT_IN_THEMES.includes(theme)) return { kind: "built-in", name: theme };
  const path = toThemeAssetPath(theme);
  const entry = assets?.find((asset) => asset.path === path);
  if (path === undefined || entry === undefined) return { kind: "unknown" };
  if (entry.status === "ok") return { kind: "asset", path };
  return { kind: "asset-fault", rule: STATUS_RULES[entry.status] ?? "asset.mismatch" };
}
