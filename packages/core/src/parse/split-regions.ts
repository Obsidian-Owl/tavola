/**
 * The file regions of tavola-grammar §2: an optional BOM, the front matter with its line 2,
 * the body and the asset section. Offsets are UTF-16 code units of the decoded text.
 */

/** One line: its first unit, the unit after its content, and the first unit of the next line. */
export interface Line {
  start: number;
  end: number;
  next: number;
}

interface FrontMatterRegion {
  format: "yaml" | "toml";
  /** The open line to the end of the close marker, without its line end. */
  start: number;
  end: number;
  /** The text between the delimiters, without a line 2 that matches `signature-candidate`. */
  valueStart: number;
  valueEnd: number;
}

export interface Regions {
  bom: boolean;
  frontMatter?: FrontMatterRegion;
  bodyStart: number;
  bodyEnd: number;
  /** The asset section, from its start line to the end of its last line with content. */
  assets?: { start: number; end: number };
}

const SIGNATURE_CANDIDATE = /^# -----BEGIN (?:TAVOLA |C2PA MANIFEST)/;
export const ASSET_START: RegExp = /^<!-- tavola-assets[ \t]*$/;

/** The line that starts at `start`. */
function findLine(text: string, start: number): Line {
  let end = start;
  while (end < text.length && text[end] !== "\n" && text[end] !== "\r") end += 1;
  const crlf = text[end] === "\r" && text[end + 1] === "\n";
  return { start, end, next: Math.min(text.length, end + (crlf ? 2 : 1)) };
}

/** Each line from `start` to `end`. */
export function* splitLines(text: string, start: number, end: number): Generator<Line> {
  let unit = start;
  while (unit < end) {
    const line = findLine(text, unit);
    yield line;
    unit = line.next;
  }
}

function isMarker(text: string, line: Line, markers: string[]): boolean {
  const content = text.slice(line.start, line.end);
  return markers.some((marker) => content.startsWith(marker) && /^[ \t]*$/.test(content.slice(3)));
}

/** The front matter that opens at `start`, or undefined when no closing line follows. */
function findFrontMatter(text: string, start: number): FrontMatterRegion | undefined {
  const open = findLine(text, start);
  const format = isMarker(text, open, ["---"])
    ? "yaml"
    : isMarker(text, open, ["+++"])
      ? "toml"
      : undefined;
  if (format === undefined || open.next === open.end) return undefined;
  const closers = format === "yaml" ? ["---", "..."] : ["+++"];
  let valueStart = open.next;
  const second = findLine(text, valueStart);
  if (SIGNATURE_CANDIDATE.test(text.slice(second.start, second.end)) && second.next > second.end) {
    valueStart = second.next;
  }
  for (const line of splitLines(text, valueStart, text.length)) {
    if (!isMarker(text, line, closers)) continue;
    const valueEnd = Math.max(valueStart, line.start - lineEndLength(text, line.start));
    return { format, start, end: line.end, valueStart, valueEnd };
  }
  return undefined;
}

/** The length of the line end just before `unit`. */
function lineEndLength(text: string, unit: number): number {
  if (text[unit - 1] === "\n") return text[unit - 2] === "\r" ? 2 : 1;
  return text[unit - 1] === "\r" ? 1 : 0;
}

/** The start of the asset section: the last line at or after `from` that matches its start line. */
function findAssets(text: string, from: number): { start: number; end: number } | undefined {
  let start: number | undefined;
  let end = from;
  for (const line of splitLines(text, from, text.length)) {
    if (ASSET_START.test(text.slice(line.start, line.end))) start = line.start;
    if (line.end > line.start) end = line.end;
  }
  return start === undefined ? undefined : { start, end };
}

/** Split the decoded text into its regions. `withFrontMatter` false reads the file as plain Markdown. */
export function splitRegions(text: string, withFrontMatter = true): Regions {
  const bom = text.startsWith("\uFEFF");
  const first = bom ? 1 : 0;
  const frontMatter = withFrontMatter ? findFrontMatter(text, first) : undefined;
  const bodyStart = frontMatter === undefined ? first : findLine(text, frontMatter.end).next;
  const assets = findAssets(text, bodyStart);
  const regions: Regions = { bom, bodyStart, bodyEnd: assets?.start ?? text.length };
  if (frontMatter !== undefined) regions.frontMatter = frontMatter;
  if (assets !== undefined) regions.assets = assets;
  return regions;
}
