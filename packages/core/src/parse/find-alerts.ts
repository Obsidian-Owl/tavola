/**
 * The five GitHub alerts (format §2): a block quote at the root whose first line is the alert
 * marker, with content after it (FR-011). The marker line does not become a child.
 */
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

/**
 * A setext heading whose text is only the marker: CommonMark reads the next line as its
 * underline. In an alert the marker line stands alone, so the underline becomes a thematic break
 * (three or more `-`) or a paragraph (`--` or `===`). Returns false when the heading holds more than the marker.
 */
function dropSetextMarker(
  quote: BuildNode,
  heading: BuildNode,
  markerEnd: number,
  text: string,
): boolean {
  // A title after the marker keeps the heading: only the marker line goes.
  if ((heading.children ?? []).some((child) => child.endUnit > markerEnd)) {
    return dropMarker(quote, heading, markerEnd, text);
  }
  const start = skipPrefix(text, markerEnd);
  const underline = text.slice(start, heading.endUnit);
  delete heading.depth;
  heading.startUnit = start;
  // A setext underline has no inner spaces, so three or more hyphens make a thematic break.
  if (/^ {0,3}-{3,}[ \t]*$/.test(underline)) {
    heading.type = "thematicBreak";
    delete heading.children;
    return true;
  }
  const next = quote.children?.[1];
  const gap =
    next === undefined ? null : LINE_GAP.exec(text.slice(heading.endUnit, next.startUnit));
  if (next !== undefined && gap !== null && joinsParagraph(next, text)) {
    // With the marker line gone, the underline and the next line make one paragraph.
    prependText(next, underline.replace(/[ \t]+$/, "") + gap[1], start);
    quote.children?.shift();
    return true;
  }
  heading.type = "paragraph";
  heading.children = [
    { type: "text", value: underline, startUnit: start, endUnit: heading.endUnit },
  ];
  return true;
}

/** One line end, then the quote prefix: no blank line parts two blocks. */
const LINE_GAP = /^[ \t]*(\r\n|\r|\n) {0,3}>[ \t]*$/;

/** Whether `block` is a paragraph, or a setext heading, that a paragraph line above would join. */
function joinsParagraph(block: BuildNode, text: string): boolean {
  if (block.type === "paragraph") return true;
  return (
    block.type === "heading" &&
    !/^#{1,6}(?:[ \t]|$)/.test(text.slice(block.startUnit, block.startUnit + 8))
  );
}

/** Put `value` before the first inline node of `block`, from code unit `start`. */
function prependText(block: BuildNode, value: string, start: number): void {
  const children = block.children ?? [];
  const [first] = children;
  if (first?.type === "text") {
    first.value = value + String(first.value);
    first.startUnit = start;
  } else {
    children.unshift({ type: "text", value, startUnit: start, endUnit: block.startUnit });
  }
  block.children = children;
  block.startUnit = start;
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
export function findAlerts(children: BuildNode[], text: string): void {
  for (const quote of children) {
    const marker = findMarker(quote, text);
    const first = quote.children?.[0];
    if (marker === undefined || first === undefined) continue;
    const markerEnd = first.startUnit + marker.match[0].length;
    const dropped =
      first.type === "paragraph"
        ? dropMarker(quote, first, markerEnd, text)
        : marker.match[2] !== "" && dropSetextMarker(quote, first, markerEnd, text);
    if (!dropped) continue;
    quote.type = "alert";
    quote.kind = marker.kind;
  }
}
