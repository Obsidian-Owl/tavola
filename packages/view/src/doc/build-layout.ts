/**
 * The layout block builders of the doc view (feature 034, layout blocks §1 to §5). They draw a
 * `grid`, `details`, `toc` or `kpi` block with `status` `ok`. Layout comes from layout.css alone,
 * so no builder reads a size (FR-012). Every block text goes in as text (FR-011).
 */
import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import { buildContents, findContentsEntries } from "./build-contents.ts";
import { drawTrend } from "./draw-trend.ts";
import { makeElement, readChildren, readNumber, readText, setNodeId } from "./read-node.ts";

/** The block builder: it builds one node of the tree as block elements. */
type BuildBlock = (node: Node) => globalThis.Node[];

/** The value of a container attribute, or undefined. */
function findAttribute(node: Node, name: string): string | undefined {
  const attributes: unknown = Reflect.get(node, "attributes");
  if (typeof attributes !== "object" || attributes === null || !Object.hasOwn(attributes, name))
    return undefined;
  const value: unknown = Reflect.get(attributes, name);
  return typeof value === "string" ? value : undefined;
}

/** Split a grid into its lead and its cards, or into cells when it has no card heading (§2). */
function findGridParts(grid: Node): { lead: Node[]; cells: Node[][]; isCards: boolean } {
  const children = readChildren(grid);
  // Like core's card count, a heading with no depth is not a card heading.
  const levels = children
    .filter((child) => child.type === "heading")
    .flatMap((child) => readNumber(child, "depth") ?? []);
  if (levels.length === 0)
    return { lead: [], cells: children.map((child) => [child]), isCards: false };
  const level = Math.min(...levels);
  const lead: Node[] = [];
  const cells: Node[][] = [];
  for (const child of children) {
    if (child.type === "heading" && readNumber(child, "depth") === level) cells.push([child]);
    else (cells.at(-1) ?? lead).push(child);
  }
  return { lead, cells, isCards: true };
}

/** The lead of a grid: its label, which is document text (format §9), then the blocks before the first card. */
function buildLead(node: Node, lead: Node[], buildBlock: BuildBlock): HTMLElement | undefined {
  const label = readText(node, "label");
  const hasLabel = label !== undefined && label !== "";
  if (lead.length === 0 && !hasLabel) return undefined;
  const element = makeElement("div", "tav-grid-lead");
  if (hasLabel) element.append(makeElement("p", "tav-grid-label", label));
  appendAll(
    element,
    lead.flatMap((child) => buildBlock(child)),
  );
  return element;
}

/** A `grid`: the lead at full width, then one card or cell for each part (FR-003 to FR-005). */
export function buildGrid(node: Node, buildBlock: BuildBlock): HTMLElement {
  const { lead, cells, isCards } = findGridParts(node);
  const asked = Number(findAttribute(node, "columns") ?? "0");
  const columns = asked > 0 ? asked : Math.min(cells.length, 3);
  const grid = makeElement("div", `tav-grid tav-columns-${columns}`);
  if (columns >= 3) grid.classList.add("tav-grid-wide");
  setNodeId(grid, node);
  const leadElement = buildLead(node, lead, buildBlock);
  if (leadElement !== undefined) grid.append(leadElement);
  const highlight = Number(findAttribute(node, "highlight") ?? "0");
  for (const [index, members] of cells.entries()) {
    const element = isCards ? makeElement("section", "tav-card") : makeElement("div", "tav-cell");
    if (index + 1 === highlight) element.classList.add("tav-card-highlight");
    appendAll(
      element,
      members.flatMap((child) => buildBlock(child)),
    );
    grid.append(element);
  }
  return grid;
}

/** A `details` section: a native disclosure, closed unless `open` is `true` (FR-006). */
export function buildDetails(node: Node, buildBlock: BuildBlock): HTMLElement {
  const details = makeElement("details", "tav-details");
  setNodeId(details, node);
  details.open = findAttribute(node, "open") === "true";
  details.append(makeElement("summary", undefined, readText(node, "label") ?? ""));
  appendAll(
    details,
    readChildren(node).flatMap((child) => buildBlock(child)),
  );
  return details;
}

/** A `toc`: links to the headings of level 2 to its `depth`, under its label (FR-007). */
export function buildToc(node: Node, root: Node): HTMLElement {
  const depth = Number(findAttribute(node, "depth") ?? "2");
  const label = readText(node, "label");
  const entries = findContentsEntries(root, depth).filter((entry) => entry.depth >= 2);
  const nav = buildContents(entries, "tav-toc");
  setNodeId(nav, node);
  nav.ariaLabel = label === undefined || label === "" ? "Contents in the document" : label;
  if (label !== undefined && label !== "") nav.prepend(makeElement("p", "tav-toc-title", label));
  if (entries.length === 0) nav.append(makeElement("p", "tav-toc-empty", "No sections to list"));
  return nav;
}

/** A string field of a mapping, or undefined. */
function findString(value: unknown, field: string): string | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const found: unknown = Reflect.get(value, field);
  return typeof found === "string" ? found : undefined;
}

/**
 * The caption of a rich block: its `title` and `description` params, with the class names
 * `<prefix>-title` and `<prefix>-description`. The fallback stands in for a missing title.
 */
export function buildCaption(
  params: unknown,
  prefix: string,
  fallback?: string,
): HTMLElement | undefined {
  const title = findString(params, "title") ?? fallback;
  const description = findString(params, "description");
  if (title === undefined && description === undefined) return undefined;
  const caption = makeElement("figcaption");
  if (title !== undefined) caption.append(makeElement("span", `${prefix}-title`, title));
  if (description !== undefined)
    caption.append(makeElement("span", `${prefix}-description`, description));
  return caption;
}

/** The numbers of a tile `trend`, or none. */
function findTrend(tile: unknown): number[] {
  const trend: unknown =
    typeof tile === "object" && tile !== null ? Reflect.get(tile, "trend") : [];
  return Array.isArray(trend) ? trend.filter((value) => typeof value === "number") : [];
}

/** One kpi tile: label, value, change with its tone mark, and the trend line (FR-008, FR-009). */
function buildTile(tile: unknown): HTMLElement {
  const element = makeElement("li", "tav-kpi-tile");
  element.append(
    makeElement("p", "tav-kpi-label", findString(tile, "label") ?? ""),
    makeElement("p", "tav-kpi-value", findString(tile, "value") ?? ""),
  );
  const change = findString(tile, "change");
  const tone = findString(tile, "tone");
  if (change !== undefined || tone !== undefined) {
    const changeElement = makeElement("p", "tav-kpi-change");
    if (tone !== undefined) {
      const mark = makeElement("span", `tav-kpi-mark tav-tone-${tone}`);
      mark.ariaHidden = "true";
      changeElement.append(mark);
    }
    if (change !== undefined) changeElement.append(change);
    element.append(changeElement);
  }
  const trend = findTrend(tile);
  if (trend.length >= 2) element.append(...drawTrend(trend));
  return element;
}

/** A `kpi` block: a titled row of tiles (FR-008). */
export function buildKpi(node: Node): HTMLElement {
  const params: unknown = Reflect.get(node, "params");
  const figure = makeElement("figure", "tav-kpi");
  setNodeId(figure, node);
  const caption = buildCaption(params, "tav-kpi");
  if (caption !== undefined) figure.append(caption);
  const tiles: unknown =
    typeof params === "object" && params !== null ? Reflect.get(params, "tiles") : [];
  const list = makeElement("ul", "tav-kpi-tiles");
  for (const tile of Array.isArray(tiles) ? tiles : []) list.append(buildTile(tile));
  figure.append(list);
  return figure;
}
