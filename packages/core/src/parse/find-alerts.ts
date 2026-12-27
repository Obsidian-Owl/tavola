/**
 * The five GitHub alerts (format §2): a block quote at the root whose first line is the alert
 * marker, with content after it (FR-011). The marker line does not become a child.
 */
import { buildBody, type Definitions } from "./build-tree.ts";
import type { BuildNode } from "./tree-node.ts";

const MARKER = /^\[!(note|tip|important|warning|caution)\](\r\n|\r|\n|$)/i;
/** The longest marker line, `[!important]` and CRLF, in code units. */
const MARKER_SPAN = 14;
/**
 * The quote prefix, if any, and every space after it, matched in place from `lastIndex`.
 * A lazy continuation line has no `>`, but its indent is still not content.
 */
const QUOTE_PREFIX = /(?: {0,3}>)?[ \t]*/y;

/** The code unit where the content after the marker line starts, past the quote prefix. */
function skipPrefix(text: string, unit: number): number {
  QUOTE_PREFIX.lastIndex = unit;
  return QUOTE_PREFIX.test(text) ? QUOTE_PREFIX.lastIndex : unit;
}

/**
 * Read the quote again from the line after the marker, with the labels of the whole body.
 * Each root quote is read again at most once. Returns false when no content follows.
 */
function readAgain(quote: BuildNode, markerEnd: number, text: string, known: Definitions): boolean {
  // The depth limits met here were already reported by the first read of the same quote.
  const { children } = buildBody(text, markerEnd, quote.endUnit, known);
  const [rest] = children;
  if (children.length !== 1 || rest?.type !== "blockquote" || !rest.children?.length) {
    return false;
  }
  quote.children = rest.children;
  return true;
}

/**
 * Drop the marker line from the first paragraph, whatever inline nodes micromark made of it.
 * Returns false when no content follows the marker line.
 */
function dropMarker(
  quote: BuildNode,
  paragraph: BuildNode,
  markerEnd: number,
  text: string,
  known: Definitions,
): boolean {
  const kept: BuildNode[] = [];
  for (const child of paragraph.children ?? []) {
    if (child.endUnit <= markerEnd) continue;
    if (child.startUnit < markerEnd) {
      // A text node that runs on past the marker line loses the marker and its line end. Any
      // other node, such as a reference that spans both lines, means the rest must be read again.
      if (child.type !== "text") return readAgain(quote, markerEnd, text, known);
      child.value = String(child.value).slice(markerEnd - child.startUnit);
      child.startUnit = skipPrefix(text, markerEnd);
    }
    kept.push(child);
  }
  const [first] = kept;
  if (first === undefined) {
    // The marker is the whole paragraph: the content is the next block.
    if ((quote.children ?? []).length < 2) return false;
    quote.children?.shift();
    return true;
  }
  paragraph.children = kept;
  paragraph.startUnit = first.startUnit;
  return true;
}

/**
 * A setext heading whose text is only the marker: CommonMark read the next line as its underline.
 * In an alert the marker line stands alone, so the quote is read again from the next line.
 * Returns false when no content follows the marker line.
 */
function dropSetextMarker(
  quote: BuildNode,
  heading: BuildNode,
  markerEnd: number,
  text: string,
  known: Definitions,
): boolean {
  // A title after the marker keeps the heading: only the marker line goes.
  if ((heading.children ?? []).some((child) => child.endUnit > markerEnd)) {
    return dropMarker(quote, heading, markerEnd, text, known);
  }
  return readAgain(quote, markerEnd, text, known);
}

/** The kind of alert that `quote` starts with, and the match of its marker line, or undefined. */
function findMarker(
  quote: BuildNode,
  text: string,
): { kind: string; match: RegExpExecArray } | undefined {
  const first = quote.children?.[0];
  if (quote.type !== "blockquote" || (first?.type !== "paragraph" && first?.type !== "heading")) {
    return undefined;
  }
  // The block must start on the first line of the quote, right after its prefix.
  if (skipPrefix(text, quote.startUnit) !== first.startUnit) return undefined;
  // The marker must be literal in the source: an escape or a character reference is not one.
  const match = MARKER.exec(text.slice(first.startUnit, first.startUnit + MARKER_SPAN));
  const kind = match?.[1]?.toLowerCase();
  return match === null || kind === undefined ? undefined : { kind, match };
}

/** Turn each alert block quote of the root children into an `alert` node. */
export function findAlerts(children: BuildNode[], text: string, known: Definitions): void {
  for (const quote of children) {
    const marker = findMarker(quote, text);
    const first = quote.children?.[0];
    if (marker === undefined || first === undefined) continue;
    const markerEnd = first.startUnit + marker.match[0].length;
    const dropped =
      first.type === "paragraph"
        ? dropMarker(quote, first, markerEnd, text, known)
        : marker.match[2] !== "" && dropSetextMarker(quote, first, markerEnd, text, known);
    if (!dropped) continue;
    quote.type = "alert";
    quote.kind = marker.kind;
  }
}
