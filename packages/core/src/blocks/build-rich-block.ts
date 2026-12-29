/**
 * `buildRichBlock`: one fenced `code` node as a `richBlock` node (FR-004 to FR-008 of feature
 * 018). It parses the body with Tavola YAML, types it by its block schema and sets its status.
 */
import { findSchemaMismatches, type Position } from "@tavola/schemas";
import type { ByteMap } from "../parse/byte-map.ts";
import type { BuildNode } from "../parse/tree-node.ts";
import { type JsonValue, parseTavolaYaml, toJsonValue } from "../yaml/index.ts";
import { isJsonText } from "../yaml/parse-tavola-yaml.ts";
import { toCommonValue, toTypedValue } from "./type-by-schema.ts";

/** The body kind of a block: the catalogue gives it for a built-in name. */
export type BlockKind = "mapping" | "payload" | "unknown";

/** A built-in block name with its own block schema. */
type BlockSchema = "chart" | "dataset" | "kpi";

/** The block schema of a built-in name, or undefined for a block with none. */
export function findBlockSchema(name: string): BlockSchema | undefined {
  return name === "chart" || name === "dataset" || name === "kpi" ? name : undefined;
}
const LINE_END = /\r\n|\r|\n/;

/** The fence line of a code node: its character, length and the info text after the fence. */
export interface FenceLine {
  char: "`" | "~";
  length: number;
  /** The code unit index of the first fence character. */
  start: number;
  /** The code unit index of the end of the fence line, before its line end. */
  lineEnd: number;
}

const FENCE_MIN_LENGTH = 3;

/**
 * The fence line at the start of a code node, or undefined for indented code. A fenced node starts
 * at its fence, after up to three spaces. An indented node starts at its indent, so it never matches.
 */
export function findFenceLine(text: string, node: BuildNode): FenceLine | undefined {
  const index = node.startUnit;
  const char = text[index];
  if (char !== "`" && char !== "~") return undefined;
  let end = index;
  while (text[end] === char) end += 1;
  if (end - index < FENCE_MIN_LENGTH) return undefined;
  const match = LINE_END.exec(text.slice(end, node.endUnit));
  return {
    char,
    length: end - index,
    start: index,
    lineEnd: match === null ? node.endUnit : end + match.index,
  };
}

/** The body lines of a code node, in code units: from the line after the fence line to the end of the last body line. */
function findBodyRange(text: string, node: BuildNode, fence: FenceLine): [number, number] {
  const afterLine = LINE_END.exec(text.slice(fence.lineEnd, node.endUnit));
  const bodyStart = fence.lineEnd + (afterLine?.[0].length ?? 0);
  const source = text.slice(bodyStart, node.endUnit);
  const value = typeof node.value === "string" ? node.value : "";
  const valueLines = value === "" ? 0 : value.split(LINE_END).length;
  const sourceLines = source === "" ? 0 : source.split(LINE_END).length;
  if (sourceLines <= valueLines) return [bodyStart, node.endUnit];
  // A closing fence line: the body ends before the line end in front of it.
  const lastEnd = Math.max(source.lastIndexOf("\n"), source.lastIndexOf("\r"));
  if (lastEnd === -1) return [bodyStart, bodyStart];
  const crlf = source[lastEnd] === "\n" && source[lastEnd - 1] === "\r";
  return [bodyStart, Math.max(bodyStart, bodyStart + lastEnd - (crlf ? 1 : 0))];
}

/** A body or header as typed parameters, or undefined when it does not parse as one mapping. */
function parseParams(text: string, schema?: BlockSchema): Record<string, JsonValue> | undefined {
  const { root } = parseTavolaYaml(text, { json: true });
  if (root?.kind !== "mapping") return undefined;
  // JSON values keep their RFC 8259 types: schema typing reads only YAML plain scalars.
  let params: JsonValue;
  if (isJsonText(text)) params = toJsonValue(root);
  else params = schema === undefined ? toCommonValue(root) : toTypedValue(root, schema);
  return typeof params === "object" && params !== null && !Array.isArray(params)
    ? params
    : undefined;
}

interface Body {
  params?: Record<string, JsonValue> | undefined;
  payload?: string | undefined;
  /** False when a header opens with `---` and has no closing `---` line. */
  isClosed: boolean;
  hasHeader: boolean;
}

/** Split a body at its header (grammar §4 rule 3), and read the header. */
function parseHeader(value: string): Body {
  const lines = value.split(LINE_END);
  if (lines[0] !== "---") return { payload: value, isClosed: true, hasHeader: false };
  const close = lines.indexOf("---", 1);
  if (close === -1) return { payload: value, isClosed: false, hasHeader: true };
  let offset = 0;
  for (let line = 0; line <= close; line += 1) {
    offset += (lines[line] ?? "").length;
    offset += LINE_END.exec(value.slice(offset))?.[0].length ?? 0;
  }
  const header = lines.slice(1, close).join("\n");
  return {
    params: parseParams(header),
    payload: value.slice(offset),
    isClosed: true,
    hasHeader: true,
  };
}

function parseBody(value: string, name: string, kind: BlockKind): Body {
  if (kind === "mapping") {
    return { params: parseParams(value, findBlockSchema(name)), isClosed: true, hasHeader: false };
  }
  if (kind === "payload" || value.split(LINE_END)[0] === "---") return parseHeader(value);
  return { params: parseParams(value), isClosed: true, hasHeader: false };
}

function findStatus(name: string, kind: BlockKind, body: Body): "ok" | "invalid" | "unsupported" {
  if (kind === "unknown") return "unsupported";
  if (kind === "payload")
    return body.isClosed && (!body.hasHeader || body.params) ? "ok" : "invalid";
  const schema = findBlockSchema(name);
  if (body.params === undefined || schema === undefined) return "invalid";
  return findSchemaMismatches(schema, body.params).length === 0 ? "ok" : "invalid";
}

/** The `richBlock` node of one fenced code node, with the same code unit offsets. */
export function buildRichBlock(
  map: ByteMap,
  node: BuildNode,
  fence: FenceLine,
  name: string,
  kind: BlockKind,
): BuildNode {
  const value = typeof node.value === "string" ? node.value : "";
  const body = parseBody(value, name, kind);
  const id = body.params?.id;
  const [bodyStart, bodyEnd] = findBodyRange(map.text, node, fence);
  const bodyPosition: Position = { start: map.pointAt(bodyStart), end: map.pointAt(bodyEnd) };
  return {
    type: "richBlock",
    name,
    kind,
    id: typeof id === "string" ? id : undefined,
    status: findStatus(name, kind, body),
    value,
    params: body.params,
    payload: kind === "payload" ? body.payload : undefined,
    fence: { char: fence.char, length: fence.length },
    bodyPosition,
    startUnit: node.startUnit,
    endUnit: node.endUnit,
  };
}
