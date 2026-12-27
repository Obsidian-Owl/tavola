import { isBlank, isLineEnd, isSeparator, type ParseState } from "./parse-state.ts";
import {
  parseDoubleQuoted,
  parsePlainScalar,
  parseSingleQuoted,
  toPlainValue,
} from "./parse-scalar.ts";
import type { YamlEntry, YamlMapping, YamlNode, YamlScalar, YamlSequence } from "./types.ts";

const JSON_TOKEN = /[0-9A-Za-z+\-.]/;

/** The key string of a key: the source text of a plain key, or the value of a quoted key. */
export function buildKeyString(key: YamlScalar): string {
  return key.style === "plain" ? key.source : String(key.value);
}

/** Stop at a key on two lines, the merge key or a duplicate key. Otherwise add the key string to `keys`. */
export function assertNewKey(
  state: ParseState,
  key: YamlScalar,
  keyStart: number,
  keys: Set<string>,
): void {
  if (/[\r\n]/.test(key.source)) throw state.stopParse("a key must be on one line", keyStart);
  if (key.source === "") throw state.stopParse("a key is missing", keyStart);
  const keyString = buildKeyString(key);
  if (key.style === "plain" && keyString === "<<") {
    throw state.stopFeature("the merge key <<", keyStart, keyStart + 2);
  }
  if (keys.has(keyString)) {
    throw state.stopFeature("a duplicate key", keyStart, keyStart + key.source.length);
  }
  keys.add(keyString);
}

/** An empty plain scalar, the null value of a key or an item with no value. */
export function buildEmptyScalar(state: ParseState, index: number): YamlScalar {
  state.countNode(index);
  return state.buildScalar("plain", index, index, null);
}

/**
 * Skip blanks, line breaks and comments between flow tokens. JSON has no comments. Outside JSON,
 * a new line of content must be indented more than the parent node, unless it closes a collection.
 */
export function skipFlowSpace(state: ParseState, parentIndent: number): void {
  let isNewLine = false;
  for (;;) {
    const char = state.current();
    if (isBlank(char)) state.index += 1;
    else if (isLineEnd(char) && char !== "") {
      state.index += 1;
      isNewLine = true;
    } else if (char === "#" && !state.json && isSeparator(state.charAt(state.index - 1))) {
      state.addComment();
    } else break;
  }
  if (isNewLine && !state.json) assertFlowIndent(state, parentIndent);
}

function assertFlowIndent(state: ParseState, parentIndent: number): void {
  const char = state.current();
  if (char === "" || char === "]" || char === "}") return;
  if (state.indentOf(state.index) <= parentIndent) {
    throw state.stopParse("a line of a flow collection is not indented enough", state.index);
  }
}

/** Parse a flow sequence or a flow mapping, from its `[` or `{`. */
export function parseFlowCollection(state: ParseState, parentIndent: number): YamlNode {
  return state.current() === "["
    ? parseFlowSequence(state, parentIndent)
    : parseFlowMapping(state, parentIndent);
}

function parseFlowItem(state: ParseState, parentIndent: number): YamlNode {
  const char = state.current();
  if (char === "[" || char === "{") return parseFlowCollection(state, parentIndent);
  if (char === '"') return parseDoubleQuoted(state, parentIndent);
  if (state.json) {
    if (char === "'") throw state.stopParse("a JSON string needs double quotes", state.index);
    return parseJsonToken(state);
  }
  if (char === "'") return parseSingleQuoted(state, parentIndent);
  return parsePlainScalar(state, parentIndent, true);
}

/** `true`, `false`, `null` or a number, in the JSON mode. */
function parseJsonToken(state: ParseState): YamlScalar {
  const start = state.index;
  let end = start;
  while (JSON_TOKEN.test(state.charAt(end))) end += 1;
  const token = state.text.slice(start, end);
  const value = toPlainValue(token);
  if (token === "" || typeof value === "string") {
    throw state.stopParse("a JSON value must be a string, a number, true, false or null", start);
  }
  state.countNode(start);
  state.index = end;
  return state.buildScalar("plain", start, end, value);
}

/** After an item or a value: a `,`, or the closing character. JSON has no trailing comma. */
function parseFlowSeparator(
  state: ParseState,
  close: string,
  start: number,
  parentIndent: number,
): void {
  skipFlowSpace(state, parentIndent);
  const char = state.current();
  if (char === ",") {
    state.index += 1;
    skipFlowSpace(state, parentIndent);
    if (state.json && state.current() === close)
      throw state.stopParse("a trailing comma", state.index);
    return;
  }
  if (char === close) return;
  if (char === "") throw state.stopParse(`a flow collection has no closing ${close}`, start);
  throw state.stopParse(`a , or ${close} must follow a value`, state.index);
}

function parseFlowSequence(state: ParseState, parentIndent: number): YamlSequence {
  const start = state.index;
  state.enterCollection(start);
  state.index += 1;
  const items: YamlNode[] = [];
  skipFlowSpace(state, parentIndent);
  while (state.current() !== "]") {
    if (state.current() === "") throw state.stopParse("a flow collection has no closing ]", start);
    state.path.push(String(items.length));
    const itemStart = state.index;
    const node = parseFlowItem(state, parentIndent);
    skipFlowSpace(state, parentIndent);
    items.push(
      state.current() === ":" && !state.json
        ? parseFlowPair(state, { node, start: itemStart }, parentIndent)
        : node,
    );
    state.path.pop();
    parseFlowSeparator(state, "]", start, parentIndent);
  }
  state.index += 1;
  state.leaveCollection();
  return { kind: "sequence", items, ...state.span(start, state.index) };
}

/** A single-pair mapping in a flow sequence, such as `[a: 1]`. */
function parseFlowPair(
  state: ParseState,
  pair: { node: YamlNode; start: number },
  parentIndent: number,
): YamlMapping {
  const key = pair.node;
  if (key.kind !== "scalar") throw state.stopParse("a mapping key must be a scalar", state.index);
  state.enterCollection(pair.start);
  assertNewKey(state, key, pair.start, new Set());
  if (state.lineOf(state.index) !== state.lineOf(pair.start)) {
    throw state.stopParse("the : of a flow pair must be on the line of its key", state.index);
  }
  const keyString = buildKeyString(key);
  state.path.push(keyString);
  const value = parseFlowValue(state, parentIndent, "]");
  state.path.pop();
  state.leaveCollection();
  return {
    kind: "mapping",
    entries: [{ key, keyString, value }],
    byteStart: key.byteStart,
    byteEnd: value.byteEnd,
  };
}

/** The value after a key: after a `:`, or an empty scalar when the entry ends first. */
function parseFlowValue(state: ParseState, parentIndent: number, close: string): YamlNode {
  if (state.current() !== ":") {
    if (state.json) throw state.stopParse("a : must follow a JSON name", state.index);
    return buildEmptyScalar(state, state.index);
  }
  state.index += 1;
  skipFlowSpace(state, parentIndent);
  const char = state.current();
  if (char === "," || char === close) {
    if (state.json) throw state.stopParse("a value is missing", state.index);
    return buildEmptyScalar(state, state.index);
  }
  return parseFlowItem(state, parentIndent);
}

function parseFlowMapping(state: ParseState, parentIndent: number): YamlMapping {
  const start = state.index;
  state.enterCollection(start);
  state.index += 1;
  const entries: YamlEntry[] = [];
  const keys = new Set<string>();
  skipFlowSpace(state, parentIndent);
  while (state.current() !== "}") {
    if (state.current() === "") throw state.stopParse("a flow collection has no closing }", start);
    entries.push(parseFlowEntry(state, parentIndent, keys));
    parseFlowSeparator(state, "}", start, parentIndent);
  }
  state.index += 1;
  state.leaveCollection();
  return { kind: "mapping", entries, ...state.span(start, state.index) };
}

function parseFlowEntry(state: ParseState, parentIndent: number, keys: Set<string>): YamlEntry {
  const keyStart = state.index;
  const char = state.current();
  if (state.json && char !== '"')
    throw state.stopParse("a JSON name needs double quotes", keyStart);
  if (char === "[" || char === "{")
    throw state.stopParse("a mapping key must be a scalar", keyStart);
  let key: YamlScalar;
  if (char === '"') key = parseDoubleQuoted(state, parentIndent);
  else if (char === "'") key = parseSingleQuoted(state, parentIndent);
  else key = parsePlainScalar(state, parentIndent, true);
  assertNewKey(state, key, keyStart, keys);
  const keyString = buildKeyString(key);
  skipFlowSpace(state, parentIndent);
  state.path.push(keyString);
  const value = parseFlowValue(state, parentIndent, "}");
  state.path.pop();
  return { key, keyString, value };
}
