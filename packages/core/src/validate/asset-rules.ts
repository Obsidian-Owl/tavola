/** The References stage rules of the `asset` category that `parse` leaves to the validator. */
import type { Node } from "@tavola/schemas";
import { type Context, isAssetSection } from "./context.ts";

const ASSET_LINK = "assets/";

type Fields = Node & { url?: unknown; value?: unknown; identifier?: unknown };

/** The URL of each link reference definition, by its identifier. The first definition wins. */
function findDefinitions(context: Context): Map<unknown, string> {
  const urls = new Map<unknown, string>();
  for (const node of context.nodes) {
    const fields: Fields = node;
    if (node.type !== "definition" || urls.has(fields.identifier)) continue;
    urls.set(fields.identifier, typeof fields.url === "string" ? fields.url : "");
  }
  return urls;
}

/** The URL of a link or image, through its definition for the reference forms. */
function findUrl(node: Fields, definitions: ReadonlyMap<unknown, string>): string | undefined {
  if (node.type === "image" || node.type === "link") {
    return typeof node.url === "string" ? node.url : "";
  }
  if (node.type === "imageReference" || node.type === "linkReference") {
    return definitions.get(node.identifier);
  }
  return undefined;
}

/** The path of the theme asset that the `theme` key names, if any (themes and PDF §3, R-PKG-009). */
function findThemeAsset(context: Context): string | undefined {
  // The validator's front matter value, which also holds a file with a repeated version line.
  const value = context.frontMatter?.value;
  const theme =
    typeof value === "object" && value !== null ? Reflect.get(value, "theme") : undefined;
  // Only a private `x-` theme can live in the file.
  return typeof theme === "string" && theme.startsWith("x-")
    ? `assets/${theme}.resolver.json`
    : undefined;
}

/** `asset.missing` for each `assets/` link with no entry. It returns every linked path. */
function reportLinks(context: Context, paths: ReadonlySet<string>): Set<string> {
  const linked = new Set<string>();
  const definitions = findDefinitions(context);
  for (const node of context.nodes) {
    const url = findUrl(node, definitions);
    if (url === undefined || !url.startsWith(ASSET_LINK)) continue;
    linked.add(url);
    if (paths.has(url)) continue;
    context.findings.push({
      rule: "asset.missing",
      start: node.position.start.offset,
      end: node.position.end.offset,
      message: `The link \`${url}\` has no entry in the asset section.`,
      help: "Add the asset to the asset section, or correct the link.",
    });
  }
  return linked;
}

/** `asset.missing` and `asset.unused`. A section that fails gives neither: it has its own rule. */
export function reportAssets(context: Context): void {
  const { tree } = context;
  const hasFailedSection = tree.children.some((node: Fields) => {
    return node.type === "html" && isAssetSection(node.value);
  });
  if (hasFailedSection) return;
  const entries = tree.assets ?? [];
  const linked = reportLinks(context, new Set(entries.map((entry) => entry.path)));
  const theme = findThemeAsset(context);
  for (const entry of entries) {
    if (linked.has(entry.path) || entry.path === theme) continue;
    context.findings.push({
      rule: "asset.unused",
      start: entry.position.start.offset,
      end: entry.position.end.offset,
      message: `The asset \`${entry.path}\` has no link from the body.`,
      help: "Link the asset from the body, or delete it.",
    });
  }
}
