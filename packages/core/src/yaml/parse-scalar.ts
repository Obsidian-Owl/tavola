import { isBlank, isLineEnd, isSeparator, LONE_SURROGATE, type ParseState } from "./parse-state.ts";
import type { YamlScalar } from "./types.ts";

const JSON_NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;

/** The typing row of grammar §8 for a plain scalar with no schema type. */
export function toPlainValue(text: string): YamlScalar["value"] {
  if (text === "" || text === "null") return null;
  if (text === "true") return true;
  if (text === "false") return false;
  if (JSON_NUMBER.test(text)) return Number(text);
  return text;
}

/** The characters that end a plain scalar inside a flow collection. */
const FLOW_INDICATORS = ",[]{}";

/**
 * Characters that cannot start a plain scalar, with the reason of the stop. In a flow collection,
 * a flow indicator after `-`, `?` or `:` ends the scalar as a separator would.
 */
export function assertPlainStart(state: ParseState, index: number, flow = false): void {
  const char = state.charAt(index);
  const next = charAfterIndicator(state, index, flow);
  if (char === "&") throw state.stopFeature("an anchor", index, endOfWord(state, index));
  if (char === "*") throw state.stopFeature("an alias", index, endOfWord(state, index));
  if (char === "!") throw state.stopFeature("a tag", index, endOfWord(state, index));
  if (char === "?" && isSeparator(next)) throw state.stopFeature("a complex key", index, index + 2);
  if ("@`%|>#".includes(char) || FLOW_INDICATORS.includes(char)) {
    throw state.stopParse(`a plain value cannot start with ${char}`, index);
  }
  if ((char === "-" || char === ":") && isSeparator(next)) {
    throw state.stopParse(`a plain value cannot start with ${char}`, index);
  }
}

/** The character after an indicator. In a flow collection, a flow indicator reads as a space. */
function charAfterIndicator(state: ParseState, index: number, flow: boolean): string {
  const after = state.charAt(index + 1);
  return flow && FLOW_INDICATORS.includes(after) ? " " : after;
}

function endOfWord(state: ParseState, index: number): number {
  let end = index + 1;
  while (!isSeparator(state.charAt(end)) && !FLOW_INDICATORS.includes(state.charAt(end))) end += 1;
  return end;
}

/**
 * The end of one line segment of a plain scalar: before a comment, a line end, a `: ` and, in a
 * flow collection, a flow indicator. Trailing blanks are not part of it.
 */
function findPlainSegmentEnd(state: ParseState, from: number, flow: boolean): number {
  let index = from;
  while (!isPlainSegmentStop(state, index, flow)) index += 1;
  let end = index;
  while (end > from && isBlank(state.charAt(end - 1))) end -= 1;
  return end;
}

function isPlainSegmentStop(state: ParseState, index: number, flow: boolean): boolean {
  const char = state.charAt(index);
  if (isLineEnd(char)) return true;
  if (char === "#") return isBlank(state.charAt(index - 1));
  if (flow && FLOW_INDICATORS.includes(char)) return true;
  if (char !== ":") return false;
  const next = state.charAt(index + 1);
  return isSeparator(next) || (flow && FLOW_INDICATORS.includes(next));
}

/** After the line end at `index`, the start of the next content and the count of empty lines. */
function findNextContent(state: ParseState, index: number): { start: number; empty: number } {
  let start = index;
  let empty = -1;
  while (isLineEnd(state.charAt(start)) && start < state.limit) {
    if (state.charAt(start) === "\r") start += 1;
    if (state.charAt(start) === "\n") start += 1;
    empty += 1;
    while (isBlank(state.charAt(start))) start += 1;
  }
  return { start, empty: Math.max(empty, 0) };
}

/** The folding of YAML between two lines: one space, or one line feed for each empty line. */
function foldBreak(empty: number): string {
  return empty === 0 ? " " : "\n".repeat(empty);
}

/**
 * Read a plain scalar. A block scalar continues on lines indented more than `parentIndent`. A flow
 * scalar continues until a flow indicator. A `: ` on a block value line stops the parse.
 */
export function parsePlainScalar(
  state: ParseState,
  parentIndent: number,
  flow: boolean,
): YamlScalar {
  const start = state.index;
  assertPlainStart(state, start, flow);
  state.countNode(start);
  let end = findPlainSegmentEnd(state, start, flow);
  let value = state.text.slice(start, end);
  for (;;) {
    assertNoMappingValue(state, end, flow);
    const segmentStop = skipBlankRun(state, end);
    if (!isLineEnd(state.charAt(segmentStop)) || segmentStop >= state.limit) break;
    const next = findNextContent(state, segmentStop);
    if (!continuesPlain(state, next.start, parentIndent, flow)) break;
    const nextEnd = findPlainSegmentEnd(state, next.start, flow);
    value += foldBreak(next.empty) + state.text.slice(next.start, nextEnd);
    end = nextEnd;
  }
  state.index = end;
  return state.buildScalar("plain", start, end, toPlainValue(value));
}

function skipBlankRun(state: ParseState, from: number): number {
  let index = from;
  while (isBlank(state.charAt(index))) index += 1;
  return index;
}

/** A `: ` after a plain value on a block line starts a mapping, which a value cannot hold. */
function assertNoMappingValue(state: ParseState, end: number, flow: boolean): void {
  if (flow) return;
  const after = skipBlankRun(state, end);
  if (state.charAt(after) === ":" && isSeparator(state.charAt(after + 1))) {
    throw state.stopParse("a mapping cannot start inside a value", after);
  }
}

function continuesPlain(
  state: ParseState,
  start: number,
  parentIndent: number,
  flow: boolean,
): boolean {
  const char = state.charAt(start);
  if (start >= state.limit || isLineEnd(char) || char === "#") return false;
  if (flow && FLOW_INDICATORS.includes(char)) return false;
  // A `:` that a separator follows is a mapping indicator. A `:` in `:x` is content.
  if (flow && char === ":" && isSeparator(charAfterIndicator(state, start, true))) return false;
  return state.indentOf(start) > parentIndent;
}

/** Read a single-quoted scalar. `''` is a quote. Line breaks fold. */
export function parseSingleQuoted(state: ParseState, parentIndent: number): YamlScalar {
  const start = state.index;
  state.countNode(start);
  let index = start + 1;
  let run = index;
  let value = "";
  for (;;) {
    const char = state.charAt(index);
    if (char === "") throw state.stopParse("a quoted value has no closing quote", start);
    if (char === "'") {
      value += state.text.slice(run, index);
      if (state.charAt(index + 1) !== "'") break;
      value += "'";
      index += 2;
      run = index;
    } else if (isLineEnd(char)) {
      const folded = foldQuotedBreak(state, state.text.slice(run, index), index, parentIndent);
      value += folded.text;
      index = folded.index;
      run = index;
    } else index += 1;
  }
  state.index = index + 1;
  return state.buildScalar("single-quoted", start, state.index, value);
}

/**
 * Fold a line break inside a quoted scalar. The blanks at the end of `run`, the text since the
 * last escape or break, go. Each next line must be indented more than the parent node.
 */
function foldQuotedBreak(
  state: ParseState,
  run: string,
  index: number,
  parentIndent: number,
): { text: string; index: number } {
  if (state.json) throw state.stopParse("a string holds a line break", index);
  let end = run.length;
  while (end > 0 && isBlank(run.charAt(end - 1))) end -= 1;
  const next = findNextContent(state, index);
  assertQuotedIndent(state, next.start, parentIndent);
  return { text: run.slice(0, end) + foldBreak(next.empty), index: next.start };
}

/** Each next line of a quoted scalar must be indented more than the parent node. */
function assertQuotedIndent(state: ParseState, start: number, parentIndent: number): void {
  if (start < state.limit && state.indentOf(start) <= parentIndent) {
    throw state.stopParse("a line of a quoted value is not indented enough", start);
  }
}

const SIMPLE_ESCAPES: ReadonlyMap<string, string> = new Map([
  ["0", "\0"],
  ["a", "\u0007"],
  ["b", "\b"],
  ["t", "\t"],
  ["\t", "\t"],
  ["n", "\n"],
  ["v", "\v"],
  ["f", "\f"],
  ["r", "\r"],
  ["e", "\u001B"],
  [" ", " "],
  ['"', '"'],
  ["/", "/"],
  ["\\", "\\"],
  ["N", "\u0085"],
  ["_", "\u00A0"],
  ["L", "\u2028"],
  ["P", "\u2029"],
]);

const JSON_ESCAPES = new Set(['"', "\\", "/", "b", "f", "n", "r", "t", "u"]);

const HEX_LENGTHS: ReadonlyMap<string, number> = new Map([
  ["x", 2],
  ["u", 4],
  ["U", 8],
]);

/** Read a double-quoted scalar, with the escapes of YAML, or of JSON in the JSON mode. */
export function parseDoubleQuoted(state: ParseState, parentIndent: number): YamlScalar {
  const start = state.index;
  state.countNode(start);
  let index = start + 1;
  let run = index;
  let value = "";
  for (;;) {
    const char = state.charAt(index);
    if (char === "") throw state.stopParse("a quoted value has no closing quote", start);
    if (char === '"') break;
    if (char === "\\") {
      const escape = parseEscape(state, index, parentIndent);
      value += state.text.slice(run, index) + escape.text;
      index = escape.index;
      run = index;
    } else if (isLineEnd(char)) {
      const folded = foldQuotedBreak(state, state.text.slice(run, index), index, parentIndent);
      value += folded.text;
      index = folded.index;
      run = index;
    } else {
      if (state.json && char.charCodeAt(0) < 0x20) {
        throw state.stopParse("a string holds a control character", index);
      }
      index += 1;
    }
  }
  state.index = index + 1;
  const text = value + state.text.slice(run, index);
  // An escape such as `\uD800` can make a surrogate that UTF-8 cannot hold.
  if (LONE_SURROGATE.test(text)) throw state.stopParse("the value holds a lone surrogate", start);
  return state.buildScalar("double-quoted", start, state.index, text);
}

/** One escape after a backslash, and the index after it. */
function parseEscape(
  state: ParseState,
  index: number,
  parentIndent: number,
): { text: string; index: number } {
  const code = state.charAt(index + 1);
  if (state.json && !JSON_ESCAPES.has(code))
    throw state.stopParse(`the escape \\${code} is not JSON`, index);
  if (isLineEnd(code) && code !== "") {
    const next = findNextContent(state, index + 1);
    assertQuotedIndent(state, next.start, parentIndent);
    return { text: "\n".repeat(next.empty), index: next.start };
  }
  const simple = SIMPLE_ESCAPES.get(code);
  if (simple !== undefined) return { text: simple, index: index + 2 };
  return parseHexEscape(state, index, code);
}

/** A `\x`, `\u` or `\U` escape with its hexadecimal digits. */
function parseHexEscape(
  state: ParseState,
  index: number,
  code: string,
): { text: string; index: number } {
  const length = HEX_LENGTHS.get(code);
  const digits = state.text.slice(index + 2, index + 2 + (length ?? 0));
  if (length === undefined || digits.length !== length || !/^[0-9A-Fa-f]+$/.test(digits)) {
    throw state.stopParse(`the escape \\${code} is not valid`, index);
  }
  const point = Number.parseInt(digits, 16);
  if (point > 0x10_ff_ff)
    throw state.stopParse(`the escape \\${code}${digits} is not valid`, index);
  return { text: String.fromCodePoint(point), index: index + 2 + length };
}
