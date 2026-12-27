import { isBlank, isLineEnd, isSeparator, type ParseState } from "./parse-state.ts";
import {
  readDoubleQuoted,
  readPlainScalar,
  readSingleQuoted,
  toPlainValue,
} from "./read-scalar.ts";
import type { YamlEntry, YamlMapping, YamlNode, YamlScalar, YamlSequence } from "./types.ts";

const JSON_TOKEN = /[0-9A-Za-z+\-.]/;

/** The key string of a key, and a stop for the merge key or a duplicate key. */
export function assertNewKey(
  state: ParseState,
  key: YamlScalar,
  keyStart: number,
  keys: Set<string>,
): string {
  const keyString = key.style === "plain" ? key.source : String(key.value);
  if (key.style === "plain" && keyString === "<<") {
    throw state.stopFeature("the merge key <<", keyStart, keyStart + 2);
  }
  if (keys.has(keyString)) {
    throw state.stopFeature("a duplicate key", keyStart, keyStart + key.source.length);
  }
  keys.add(keyString);
  return keyString;
}

/** An empty plain scalar, the null value of a key or an item with no value. */
export function makeEmptyScalar(state: ParseState, index: number): YamlScalar {
  state.countNode(index);
  return state.makeScalar("plain", index, index, null);
}

/** Skip blanks, line breaks and comments between flow tokens. JSON has no comments. */
export function skipFlowSpace(state: ParseState): void {
  for (;;) {
    const char = state.current();
    if (isBlank(char) || (isLineEnd(char) && char !== "")) state.index += 1;
    else if (char === "#" && !state.json && isSeparator(state.charAt(state.index - 1))) {
      state.readComment();
    } else return;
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
  if (char === '"') return readDoubleQuoted(state, parentIndent);
  if (state.json) {
    if (char === "'") throw state.stopParse("a JSON string needs double quotes", state.index);
    return readJsonToken(state);
  }
  if (char === "'") return readSingleQuoted(state, parentIndent);
  return readPlainScalar(state, parentIndent, true);
}

/** `true`, `false`, `null` or a number, in the JSON mode. */
function readJsonToken(state: ParseState): YamlScalar {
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
  return state.makeScalar("plain", start, end, value);
}

/** After an item or a value: a `,`, or the closing character. JSON has no trailing comma. */
function readFlowSeparator(state: ParseState, close: string, start: number): void {
  skipFlowSpace(state);
  const char = state.current();
  if (char === ",") {
    state.index += 1;
    skipFlowSpace(state);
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
  skipFlowSpace(state);
  while (state.current() !== "]") {
    if (state.current() === "") throw state.stopParse("a flow collection has no closing ]", start);
    state.path.push(String(items.length));
    const node = parseFlowItem(state, parentIndent);
    skipFlowSpace(state);
    items.push(
      state.current() === ":" && !state.json ? readFlowPair(state, node, parentIndent) : node,
    );
    state.path.pop();
    readFlowSeparator(state, "]", start);
  }
  state.index += 1;
  state.leaveCollection();
  return { kind: "sequence", items, ...state.span(start, state.index) };
}

/** A single-pair mapping in a flow sequence, such as `[a: 1]`. */
function readFlowPair(state: ParseState, key: YamlNode, parentIndent: number): YamlMapping {
  if (key.kind !== "scalar") throw state.stopParse("a mapping key must be a scalar", state.index);
  const colon = state.index;
  state.enterCollection(colon);
  const keyString = assertNewKey(state, key, colon, new Set());
  const value = readFlowValue(state, parentIndent, "]");
  state.leaveCollection();
  return {
    kind: "mapping",
    entries: [{ key, keyString, value }],
    byteStart: key.byteStart,
    byteEnd: value.byteEnd,
  };
}

/** The value after a key: after a `:`, or an empty scalar when the entry ends first. */
function readFlowValue(state: ParseState, parentIndent: number, close: string): YamlNode {
  if (state.current() !== ":") {
    if (state.json) throw state.stopParse("a : must follow a JSON name", state.index);
    return makeEmptyScalar(state, state.index);
  }
  state.index += 1;
  skipFlowSpace(state);
  const char = state.current();
  if (char === "," || char === close) {
    if (state.json) throw state.stopParse("a value is missing", state.index);
    return makeEmptyScalar(state, state.index);
  }
  return parseFlowItem(state, parentIndent);
}

function parseFlowMapping(state: ParseState, parentIndent: number): YamlMapping {
  const start = state.index;
  state.enterCollection(start);
  state.index += 1;
  const entries: YamlEntry[] = [];
  const keys = new Set<string>();
  skipFlowSpace(state);
  while (state.current() !== "}") {
    if (state.current() === "") throw state.stopParse("a flow collection has no closing }", start);
    entries.push(readFlowEntry(state, parentIndent, keys));
    readFlowSeparator(state, "}", start);
  }
  state.index += 1;
  state.leaveCollection();
  return { kind: "mapping", entries, ...state.span(start, state.index) };
}

function readFlowEntry(state: ParseState, parentIndent: number, keys: Set<string>): YamlEntry {
  const keyStart = state.index;
  const char = state.current();
  if (state.json && char !== '"')
    throw state.stopParse("a JSON name needs double quotes", keyStart);
  if (char === "[" || char === "{")
    throw state.stopParse("a mapping key must be a scalar", keyStart);
  const key =
    char === '"' || char === "'"
      ? parseFlowItem(state, parentIndent)
      : readPlainScalar(state, parentIndent, true);
  if (key.kind !== "scalar") throw state.stopParse("a mapping key must be a scalar", keyStart);
  const keyString = assertNewKey(state, key, keyStart, keys);
  skipFlowSpace(state);
  state.path.push(keyString);
  const value = readFlowValue(state, parentIndent, "}");
  state.path.pop();
  return { key, keyString, value };
}
