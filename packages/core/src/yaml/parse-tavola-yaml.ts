import { buildYamlDiagnostic } from "./build-yaml-diagnostic.ts";
import {
  assertNewKey,
  buildEmptyScalar,
  buildKeyString,
  parseFlowCollection,
  skipFlowSpace,
} from "./parse-flow.ts";
import {
  findLineEnd,
  isBlank,
  LONE_SURROGATE,
  isLineEnd,
  isSeparator,
  ParseState,
  YamlStop,
} from "./parse-state.ts";
import { parseBlockScalar } from "./parse-block-scalar.ts";
import {
  assertPlainStart,
  parseDoubleQuoted,
  parsePlainScalar,
  parseSingleQuoted,
  toPlainValue,
} from "./parse-scalar.ts";
import type {
  YamlParseResult,
  YamlEntry,
  YamlMapping,
  YamlNode,
  YamlScalar,
  YamlSequence,
  YamlTextStart,
} from "./types.ts";

const JSON_START = /^[ \t\n\r]*\{/;

/** True when a text with the `json` option is read as one JSON object (grammar §8). */
export function isJsonText(text: string): boolean {
  return JSON_START.test(text);
}

/** A control character outside the printable set of YAML 1.2. Tab, LF and CR are printable. */
// oxlint-disable-next-line no-control-regex -- the set names the control characters on purpose.
const CONTROL = /[\0-\x08\v\f\x0E-\x1F\x7F-\x84\x86-\x9F\uFFFE\uFFFF]/;

/**
 * Parse Tavola YAML text (grammar §8) into YAML nodes and diagnostics. With `json`, a text whose
 * first non-space character is `{` is one JSON object. `start` places the text in its file. The
 * first error stops the parse and leaves no root. It never throws for bad text.
 */
export function parseTavolaYaml(
  text: string,
  options: { start?: YamlTextStart; json?: boolean } = {},
): YamlParseResult {
  const start = options.start ?? { byte: 0, line: 1 };
  const state = new ParseState(text, start, options.json === true && isJsonText(text));
  try {
    const root = state.json ? parseJsonRoot(state) : parseYamlRoot(state);
    return { root, comments: state.comments, diagnostics: [] };
  } catch (error) {
    if (!(error instanceof YamlStop)) throw error;
    // A document marker cuts the text, so a parse error before it may come from the cut.
    const stop =
      error.rule === "schema.body-parse" && state.limit < text.length ? stopAtMarker(state) : error;
    return { comments: state.comments, diagnostics: [buildYamlDiagnostic(state, start, stop)] };
  }
}

function parseJsonRoot(state: ParseState): YamlNode {
  skipFlowSpace(state, -1);
  const root = parseFlowCollection(state, -1);
  skipFlowSpace(state, -1);
  if (state.index < state.text.length)
    throw state.stopParse("text after the JSON object", state.index);
  return root;
}

function parseYamlRoot(state: ParseState): YamlNode {
  state.limit = findDocumentMarker(state);
  const head = state.text.slice(0, state.limit);
  const control = head.search(CONTROL);
  if (control !== -1) throw state.stopParse("a control character", control);
  const surrogate = head.search(LONE_SURROGATE);
  if (surrogate !== -1) throw state.stopParse("a lone surrogate", surrogate);
  state.skipEmptyLines();
  if (state.current() === "%")
    throw state.stopFeature("a directive", state.index, findLineEnd(state, state.index));
  const root =
    state.index < state.limit ? parseBlockNode(state, -1) : buildEmptyScalar(state, state.index);
  state.skipEmptyLines();
  if (state.index < state.limit) throw state.stopParse("unexpected indentation", state.index);
  if (state.limit < state.text.length) throw stopAtMarker(state);
  return root;
}

/** The marker is outside every node, so its pointer is the root. */
function stopAtMarker(state: ParseState): YamlStop {
  state.path.length = 0;
  return state.stopFeature("a document marker", state.limit, state.limit + 3);
}

/** The start of the first `---` or `...` line, or the text length. */
function findDocumentMarker(state: ParseState): number {
  const { text } = state;
  for (const lineStart of state.lineStarts) {
    const marker = text.slice(lineStart, lineStart + 3);
    if ((marker === "---" || marker === "...") && isSeparator(text.charAt(lineStart + 3))) {
      return lineStart;
    }
  }
  return text.length;
}

function isSequenceStart(state: ParseState): boolean {
  return state.current() === "-" && isSeparator(state.charAt(state.index + 1));
}

/** Parse the block node whose first character is at the cursor, at the start of its line or after `- `. */
function parseBlockNode(state: ParseState, parentIndent: number): YamlNode {
  const char = state.current();
  const column = state.columnOf(state.index);
  if ("&*!".includes(char)) assertPlainStart(state, state.index);
  if (isSequenceStart(state)) return parseBlockSequence(state, column);
  if (char === "?" && isSeparator(state.charAt(state.index + 1)))
    assertPlainStart(state, state.index);
  if (findKeyColon(state, state.index) !== -1) return parseBlockMapping(state, column);
  return parseInlineNode(state, parentIndent);
}

/** A node that starts on the current line: a block scalar, a flow collection or a scalar. */
function parseInlineNode(state: ParseState, parentIndent: number): YamlNode {
  const char = state.current();
  if (char === "|" || char === ">") return parseBlockScalar(state, parentIndent);
  let node: YamlNode;
  if (char === "[" || char === "{") node = parseFlowCollection(state, parentIndent);
  else if (char === '"') node = parseDoubleQuoted(state, parentIndent);
  else if (char === "'") node = parseSingleQuoted(state, parentIndent);
  else node = parsePlainScalar(state, parentIndent, false);
  state.finishLine();
  return node;
}

/** The index of the `:` of an implicit key that starts at `index`, or -1. */
function findKeyColon(state: ParseState, index: number): number {
  const char = state.charAt(index);
  if (char === "[" || char === "{") return -1;
  const keyEnd =
    char === '"' || char === "'" ? findQuoteEnd(state, index) : findPlainKeyEnd(state, index);
  if (keyEnd === -1) return -1;
  let colon = keyEnd;
  while (isBlank(state.charAt(colon))) colon += 1;
  return state.charAt(colon) === ":" && isSeparator(state.charAt(colon + 1)) ? colon : -1;
}

/** The index after the closing quote of a quoted scalar on one line, or -1. */
function findQuoteEnd(state: ParseState, index: number): number {
  const quote = state.charAt(index);
  for (let i = index + 1; !isLineEnd(state.charAt(i)); i += 1) {
    const char = state.charAt(i);
    // An escaped line break would carry the key onto a second line.
    if (quote === '"' && char === "\\") {
      if (isLineEnd(state.charAt(i + 1))) return -1;
      i += 1;
    } else if (char === quote && quote === "'" && state.charAt(i + 1) === "'") i += 1;
    else if (char === quote) return i + 1;
  }
  return -1;
}

/** The end of a plain key: the index of its `: ` on the same line, or -1. */
function findPlainKeyEnd(state: ParseState, index: number): number {
  for (let i = index; !isLineEnd(state.charAt(i)); i += 1) {
    const char = state.charAt(i);
    if (char === "#" && isBlank(state.charAt(i - 1))) return -1;
    if (char === ":" && isSeparator(state.charAt(i + 1))) return i;
  }
  return -1;
}

function parseBlockMapping(state: ParseState, indent: number): YamlMapping {
  const start = state.index;
  state.enterCollection(start);
  const entries: YamlEntry[] = [];
  const keys = new Set<string>();
  for (;;) {
    entries.push(parseBlockEntry(state, indent, keys));
    if (!hasNextLine(state, indent)) break;
  }
  state.leaveCollection();
  return { kind: "mapping", entries, ...spanTo(state, start, entries.at(-1)?.value) };
}

/** Skip to the next content line. True when it is at `indent`. Deeper content stops the parse. */
function hasNextLine(state: ParseState, indent: number): boolean {
  state.skipEmptyLines();
  if (state.index >= state.limit) return false;
  const column = state.columnOf(state.index);
  if (column > indent) throw state.stopParse("unexpected indentation", state.index);
  return column === indent;
}

function spanTo(
  state: ParseState,
  start: number,
  last: YamlNode | undefined,
): { byteStart: number; byteEnd: number } {
  const { byteStart } = state.span(start, start);
  return { byteStart, byteEnd: last?.byteEnd ?? byteStart };
}

function parseBlockEntry(state: ParseState, indent: number, keys: Set<string>): YamlEntry {
  const keyStart = state.index;
  const key = parseBlockKey(state);
  assertNewKey(state, key, keyStart, keys);
  const keyString = buildKeyString(key);
  state.skipBlanks();
  if (state.current() !== ":") throw state.stopParse("a key needs a : after it", state.index);
  state.index += 1;
  state.path.push(keyString);
  const value = parseBlockValue(state, indent);
  state.path.pop();
  return { key, keyString, value };
}

function parseBlockKey(state: ParseState): YamlScalar {
  const start = state.index;
  const char = state.current();
  if (char === "[" || char === "{") throw state.stopParse("a mapping key must be a scalar", start);
  if (isSequenceStart(state))
    throw state.stopParse("a sequence item cannot be a mapping key", start);
  // An implicit key is on one line, with a `:` and a separator after it.
  if (findKeyColon(state, start) === -1) throw state.stopParse("a key needs a : after it", start);
  if (char === '"') return parseDoubleQuoted(state, -1);
  if (char === "'") return parseSingleQuoted(state, -1);
  assertPlainStart(state, start);
  const colon = findPlainKeyEnd(state, start);
  let end = colon;
  while (end > start && isBlank(state.charAt(end - 1))) end -= 1;
  state.countNode(start);
  state.index = end;
  return state.buildScalar("plain", start, end, toPlainValue(state.text.slice(start, end)));
}

/** The value after the `:` of a block key, on the same line or on the lines below. */
function parseBlockValue(state: ParseState, indent: number): YamlNode {
  const colonEnd = state.index;
  state.skipBlanks();
  if (!isLineEnd(state.current()) && state.current() !== "#") {
    if (isSequenceStart(state))
      throw state.stopParse("a sequence cannot start on a key line", state.index);
    return parseInlineNode(state, indent);
  }
  state.finishLine();
  state.skipEmptyLines();
  if (state.index < state.limit) {
    const column = state.columnOf(state.index);
    if (column > indent) return parseBlockNode(state, indent);
    if (column === indent && isSequenceStart(state)) return parseBlockSequence(state, indent);
  }
  return buildEmptyScalar(state, colonEnd);
}

function parseBlockSequence(state: ParseState, indent: number): YamlSequence {
  const start = state.index;
  state.enterCollection(start);
  const items: YamlNode[] = [];
  do {
    state.path.push(String(items.length));
    state.index += 1;
    items.push(parseSequenceItem(state, indent));
    state.path.pop();
  } while (hasNextLine(state, indent) && isSequenceStart(state));
  state.leaveCollection();
  return { kind: "sequence", items, ...spanTo(state, start, items.at(-1)) };
}

function parseSequenceItem(state: ParseState, indent: number): YamlNode {
  const dashEnd = state.index;
  state.skipBlanks();
  if (!isLineEnd(state.current()) && state.current() !== "#") return parseBlockNode(state, indent);
  state.finishLine();
  state.skipEmptyLines();
  if (state.index < state.limit && state.columnOf(state.index) > indent)
    return parseBlockNode(state, indent);
  return buildEmptyScalar(state, dashEnd);
}
