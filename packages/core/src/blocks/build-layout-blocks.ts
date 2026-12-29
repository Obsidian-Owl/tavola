/**
 * `buildLayoutBlocks`: the SL-62 pass over the built tree (feature 026). It moves the all-bold first
 * line of each alert into `title`, in both modes. In Tavola mode, it sets the `status` of each
 * `grid`, `details` and `toc` container (docs/spec/layout-blocks.md).
 */
import { skipPrefix } from "../parse/find-alerts.ts";
import type { BuildNode } from "../parse/tree-node.ts";

/** The most cards or cells in one `grid` (pins §10, "Layout blocks"). */
const GRID_CARD_LIMIT = 24;
/** The most `toc` blocks in one file (pins §10, "Layout blocks"). */
const TOC_LIMIT = 4;
const COLUMNS = new Set(["1", "2", "3", "4"]);
const OPEN = new Set(["true", "false"]);
const DEPTHS = new Set(["2", "3", "4", "5", "6"]);
/** A label that draws blank: white space, default ignorable and format code points, and U+2800. */
const BLANK_LABEL = /^[\s\p{Default_Ignorable_Code_Point}\p{Cf}\u2800]*$/u;

/** The length of the line end at the start of `value`, or 0. */
function findLineEnd(value: string): number {
  if (value.startsWith("\r\n")) return 2;
  return value.startsWith("\n") || value.startsWith("\r") ? 1 : 0;
}

/**
 * The inline nodes after a title `strong` node, or undefined when the first line holds more.
 * A soft line end leaves the next text without it; a hard break goes whole (FR-007).
 */
function findRest(text: string, inline: BuildNode[]): BuildNode[] | undefined {
  const next = inline[1];
  if (next === undefined) return [];
  // A mapped `<br>` is a break node too, but its source holds no line end.
  if (next.type === "break") {
    return /[\r\n]/.test(text.slice(next.startUnit, next.endUnit)) ? inline.slice(2) : undefined;
  }
  if (next.type !== "text" || typeof next.value !== "string") return undefined;
  // A character reference such as `&#10;` decodes to a line end that the source does not hold.
  const lineEnd = findLineEnd(text.slice(next.startUnit, next.startUnit + 2));
  if (lineEnd === 0 || findLineEnd(next.value) !== lineEnd) return undefined;
  const value = next.value.slice(lineEnd);
  if (value === "") return inline.slice(2);
  next.value = value;
  next.startUnit = skipPrefix(text, next.startUnit + lineEnd);
  return inline.slice(1);
}

/** Set `title` on an alert whose first line is one `strong` node (R-LAY-601 to R-LAY-603). */
function setAlertTitle(text: string, alert: BuildNode): void {
  const paragraph = alert.children?.[0];
  if (paragraph?.type !== "paragraph") return;
  const inline = paragraph.children ?? [];
  const strong = inline[0];
  if (strong?.type !== "strong" || /[\r\n]/.test(text.slice(strong.startUnit, strong.endUnit))) {
    return;
  }
  const rest = findRest(text, inline);
  if (rest === undefined) return;
  alert.title = strong.children ?? [];
  const [first] = rest;
  if (first === undefined) {
    alert.children?.shift();
    return;
  }
  paragraph.children = rest;
  paragraph.startUnit = first.startUnit;
}

/** The number of cards of a grid, or of cells when it has no direct child heading (R-LAY-205). */
function countCards(grid: BuildNode): number {
  const children = grid.children ?? [];
  let level = Number.POSITIVE_INFINITY;
  for (const child of children) {
    if (child.type === "heading" && typeof child.depth === "number") {
      level = Math.min(level, child.depth);
    }
  }
  if (level === Number.POSITIVE_INFINITY) return children.length;
  return children.filter((child) => child.type === "heading" && child.depth === level).length;
}

/** True when an attribute is absent or one of `allowed` (R-LAY-104: others have no effect). */
function isAllowed(node: BuildNode, name: string, allowed: ReadonlySet<string>): boolean {
  const { attributes } = node;
  if (typeof attributes !== "object" || attributes === null) return true;
  const value: unknown = Object.hasOwn(attributes, name)
    ? Reflect.get(attributes, name)
    : undefined;
  return value === undefined || (typeof value === "string" && allowed.has(value));
}

/** R-LAY-207: an absent `highlight`, or a number from 1 to `count` with no leading zero. */
function isHighlightValid(node: BuildNode, count: number): boolean {
  const { attributes } = node;
  if (typeof attributes !== "object" || attributes === null) return true;
  if (!Object.hasOwn(attributes, "highlight")) return true;
  const value: unknown = Reflect.get(attributes, "highlight");
  return typeof value === "string" && /^[1-9]\d?$/.test(value) && Number(value) <= count;
}

/** R-LAY-201 to R-LAY-205 and R-LAY-207. */
function isGridValid(node: BuildNode, isInGrid: boolean): boolean {
  const count = countCards(node);
  return (
    (node.children ?? []).length > 0 &&
    !isInGrid &&
    isAllowed(node, "columns", COLUMNS) &&
    count <= GRID_CARD_LIMIT &&
    isHighlightValid(node, count)
  );
}

/** R-LAY-301 to R-LAY-303. A label that draws blank is empty. */
function isDetailsValid(node: BuildNode): boolean {
  return (
    typeof node.label === "string" && !BLANK_LABEL.test(node.label) && isAllowed(node, "open", OPEN)
  );
}

/** R-LAY-401 to R-LAY-404. `count` is the number of this `toc` in the file, from 1. */
function isTocValid(node: BuildNode, count: number): boolean {
  return (
    (node.children ?? []).length === 0 && isAllowed(node, "depth", DEPTHS) && count <= TOC_LIMIT
  );
}

/** The status of a layout container, or undefined for any other node (R-LAY-101, R-LAY-102). */
function findStatus(
  node: BuildNode,
  isInGrid: boolean,
  tocCount: number,
): "ok" | "invalid" | undefined {
  if (node.type !== "container") return undefined;
  let isValid: boolean;
  if (node.name === "grid") isValid = isGridValid(node, isInGrid);
  else if (node.name === "details") isValid = isDetailsValid(node);
  else if (node.name === "toc") isValid = isTocValid(node, tocCount);
  else return undefined;
  return isValid ? "ok" : "invalid";
}

/** Set the status of each layout container (R-LAY-101). */
function setStatuses(children: BuildNode[]): void {
  // An explicit stack, so deep containers never meet the call stack limit.
  const stack: { list: BuildNode[]; index: number; isInGrid: boolean }[] = [
    { list: children, index: 0, isInGrid: false },
  ];
  // The stack visits nodes in document order, so this counts each `toc` in that order.
  let tocCount = 0;
  while (stack.length > 0) {
    const frame = stack.at(-1);
    if (frame === undefined) break;
    const node = frame.list[frame.index];
    if (node === undefined) {
      stack.pop();
      continue;
    }
    frame.index += 1;
    if (node.type === "container" && node.name === "toc") tocCount += 1;
    const status = findStatus(node, frame.isInGrid, tocCount);
    if (status !== undefined) node.status = status;
    if (node.children !== undefined) {
      const isInGrid = frame.isInGrid || (node.type === "container" && node.name === "grid");
      stack.push({ list: node.children, index: 0, isInGrid });
    }
  }
}

/** Set alert titles, then the status of each layout container in Tavola mode. */
export function buildLayoutBlocks(text: string, children: BuildNode[], isTavola: boolean): void {
  // Alerts stand only at the root (format §2).
  for (const node of children) if (node.type === "alert") setAlertTitle(text, node);
  if (isTavola) setStatuses(children);
}
