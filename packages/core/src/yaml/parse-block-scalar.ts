import { findLineEnd, type ParseState } from "./parse-state.ts";
import type { YamlScalar } from "./types.ts";

type Chomping = "clip" | "strip" | "keep";

interface BlockHeader {
  chomping: Chomping;
  /** The indentation indicator, or 0 when the content sets the indentation. */
  indent: number;
}

interface BlockLines {
  /** The content lines without their indentation. An empty line is `""`. */
  lines: string[];
  trailingEmpty: number;
  /** The end of the last content line, or -1. */
  end: number;
  /** The index after the last line that the block scalar read, its line break included. */
  extent: number;
}

/** Read a literal (`|`) or folded (`>`) block scalar whose parent node has `parentIndent`. */
export function parseBlockScalar(state: ParseState, parentIndent: number): YamlScalar {
  const start = state.index;
  state.countNode(start);
  const style = state.current() === "|" ? "literal" : "folded";
  const header = parseHeader(state, start + 1);
  const headerEnd = state.index;
  state.finishLine();
  const fixedIndent = header.indent === 0 ? undefined : Math.max(parentIndent, 0) + header.indent;
  const body = parseLines(state, fixedIndent, parentIndent);
  const text = style === "literal" ? body.lines.join("\n") : foldLines(body.lines);
  const value = chomp(text, body, header.chomping);
  // With keep chomping, the trailing line breaks are part of the value, so the source holds them.
  const keepsBreaks = header.chomping === "keep" && body.trailingEmpty > 0;
  const end = keepsBreaks ? body.extent : Math.max(body.end, headerEnd);
  return state.buildScalar(style, start, end, value);
}

function parseHeader(state: ParseState, from: number): BlockHeader {
  state.index = from;
  while (/[-+1-9]/.test(state.current())) state.index += 1;
  const indicators = state.text.slice(from, state.index);
  const chomping = indicators.replaceAll(/\d/g, "");
  const indent = indicators.replaceAll(/\D/g, "");
  if (chomping.length > 1 || indent.length > 1) {
    throw state.stopParse("a block scalar header repeats an indicator", from);
  }
  const chompings: Record<string, Chomping> = { "+": "keep", "-": "strip" };
  return { chomping: chompings[chomping] ?? "clip", indent: Number(indent || "0") };
}

/** One line of a block scalar: its text without the indentation, or undefined when it ends the scalar. */
function parseLine(
  state: ParseState,
  contentIndent: number | undefined,
  parentIndent: number,
): { text: string; isEmpty: boolean; lineEnd: number; indent: number; spaces: number } | undefined {
  const lineStart = state.index;
  let spaces = 0;
  while (state.charAt(lineStart + spaces) === " ") spaces += 1;
  const lineEnd = findLineEnd(state, lineStart + spaces);
  const isEmpty = lineEnd === lineStart + spaces;
  const indent = contentIndent ?? (isEmpty ? undefined : spaces);
  if (indent === undefined) return { text: "", isEmpty, lineEnd, indent: -1, spaces };
  if (!isEmpty && (spaces < indent || spaces <= parentIndent)) return undefined;
  const text = spaces <= indent && isEmpty ? "" : state.text.slice(lineStart + indent, lineEnd);
  return { text, isEmpty, lineEnd, indent, spaces };
}

/** Read the lines of a block scalar, from the line after its header. */
function parseLines(
  state: ParseState,
  fixedIndent: number | undefined,
  parentIndent: number,
): BlockLines {
  const lines: string[] = [];
  let contentIndent = fixedIndent;
  let end = -1;
  let leadingSpaces = 0;
  while (state.index < state.limit) {
    const line = parseLine(state, contentIndent, parentIndent);
    if (line === undefined) break;
    if (line.indent === -1) leadingSpaces = Math.max(leadingSpaces, line.spaces);
    else if (contentIndent === undefined && leadingSpaces > line.indent) {
      throw state.stopParse("an empty line is indented more than the block content", state.index);
    }
    if (line.indent !== -1) contentIndent = line.indent;
    // Like `yaml`, an empty last line after content, with no line break, adds no break.
    if (end !== -1 && line.text === "" && state.charAt(line.lineEnd) === "") break;
    lines.push(line.text);
    if (!line.isEmpty) end = line.lineEnd;
    state.index = line.lineEnd;
    state.skipLineBreak();
  }
  let trailingEmpty = 0;
  while (lines.at(-1) === "") {
    lines.pop();
    trailingEmpty += 1;
  }
  return { lines, trailingEmpty, end, extent: state.index };
}

/** The folding of a folded block scalar. More-indented lines keep their line breaks. */
function foldLines(lines: readonly string[]): string {
  let text = "";
  let pending = 0;
  let previousNormal = false;
  let first = true;
  for (const line of lines) {
    if (line === "") {
      pending += 1;
      continue;
    }
    const isNormal = !line.startsWith(" ") && !line.startsWith("\t");
    if (first) text += "\n".repeat(pending);
    else if (previousNormal && isNormal) text += pending === 0 ? " " : "\n".repeat(pending);
    else text += "\n".repeat(pending + 1);
    text += line;
    previousNormal = isNormal;
    pending = 0;
    first = false;
  }
  return text;
}

function chomp(text: string, body: BlockLines, chomping: Chomping): string {
  // Like `yaml`, the last content line keeps a line break even at the end of the text.
  const finalBreak = body.lines.length > 0 ? "\n" : "";
  if (chomping === "strip") return text;
  if (chomping === "clip") return text + finalBreak;
  return text + finalBreak + "\n".repeat(body.trailingEmpty);
}
