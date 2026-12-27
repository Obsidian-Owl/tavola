/**
 * The five GitHub alerts (format §2): a block quote at the root whose first line is the alert
 * marker, with content after it (FR-011). The marker line does not become a child.
 */
import type { BuildNode } from "./tree-node.ts";

const MARKER = /^\[!(note|tip|important|warning|caution)\](\r\n|\r|\n|$)/i;
/** The longest marker line, `[!important]` and CRLF, in code units. */
const MARKER_SPAN = 14;
const QUOTE_PREFIX = /^ {0,3}>[ \t]?/;

/** The code unit where the content after the marker line starts, past the quote prefix. */
function skipPrefix(text: string, unit: number): number {
  const prefix = QUOTE_PREFIX.exec(text.slice(unit, unit + 8));
  return unit + (prefix?.[0].length ?? 0);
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
): boolean {
  const kept: BuildNode[] = [];
  for (const child of paragraph.children ?? []) {
    if (child.endUnit <= markerEnd) continue;
    if (child.startUnit < markerEnd) {
      // Only a text node can run on past the marker line: cut the literal marker and line end.
      if (child.type !== "text") return false;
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

/** Turn each alert block quote of the root children into an `alert` node. */
export function findAlerts(children: BuildNode[], text: string): void {
  for (const quote of children) {
    const paragraph = quote.children?.[0];
    if (quote.type !== "blockquote" || paragraph?.type !== "paragraph") continue;
    // The paragraph must start on the first line of the quote, right after its prefix.
    if (skipPrefix(text, quote.startUnit) !== paragraph.startUnit) continue;
    // The marker must be literal in the source: an escape or a character reference is not one.
    const match = MARKER.exec(text.slice(paragraph.startUnit, paragraph.startUnit + MARKER_SPAN));
    const kind = match?.[1]?.toLowerCase();
    if (match === null || kind === undefined) continue;
    if (!dropMarker(quote, paragraph, paragraph.startUnit + match[0].length, text)) continue;
    quote.type = "alert";
    quote.kind = kind;
  }
}
