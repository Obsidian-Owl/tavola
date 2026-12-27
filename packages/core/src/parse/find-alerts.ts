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

/** Drop the marker line from the first paragraph. Returns false when no content follows it. */
function dropMarker(
  quote: BuildNode,
  paragraph: BuildNode,
  head: BuildNode,
  text: string,
): boolean {
  const match = MARKER.exec(String(head.value));
  if (match === null) return false;
  const rest = String(head.value).slice(match[0].length);
  const restFirst = (paragraph.children ?? [])[1];
  if (match[2] === "") {
    // The marker is the whole paragraph: the content is the next block.
    if (rest !== "" || restFirst !== undefined || (quote.children ?? []).length < 2) return false;
    quote.children?.shift();
    return true;
  }
  if (rest === "") {
    if (restFirst === undefined) return false;
    paragraph.children?.shift();
    paragraph.startUnit = restFirst.startUnit;
    return true;
  }
  head.value = rest;
  head.startUnit = skipPrefix(text, head.startUnit + match[0].length);
  paragraph.startUnit = head.startUnit;
  return true;
}

/** The first paragraph and its first text node, when the node is a block quote that starts so. */
function readHead(quote: BuildNode): { paragraph: BuildNode; head: BuildNode } | undefined {
  const paragraph = quote.children?.[0];
  const head = paragraph?.children?.[0];
  if (quote.type !== "blockquote" || paragraph?.type !== "paragraph" || head?.type !== "text") {
    return undefined;
  }
  return { paragraph, head };
}

/** Turn each alert block quote of the root children into an `alert` node. */
export function findAlerts(children: BuildNode[], text: string): void {
  for (const quote of children) {
    const parts = readHead(quote);
    if (parts === undefined) continue;
    // The marker must be literal in the source: an escape or a character reference is not one.
    const source = text.slice(parts.head.startUnit, parts.head.startUnit + MARKER_SPAN);
    const kind = MARKER.exec(source)?.[1]?.toLowerCase();
    if (kind === undefined || !dropMarker(quote, parts.paragraph, parts.head, text)) continue;
    quote.type = "alert";
    quote.kind = kind;
  }
}
