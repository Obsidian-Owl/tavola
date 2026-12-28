/**
 * `validate`: the bytes of a file to the Tavola tree and every diagnostic of the rules that SL-27
 * covers (feature 029). It calls `parse` once, then runs the stages of validator §1 in order.
 */
import { type Diagnostic, type Node, RULE_ROWS, type Root } from "@tavola/schemas";
import { decodeUtf8 } from "../parse/decode-utf8.ts";
import { SUPPORTED_MAJOR } from "../parse/find-version.ts";
import { FILE_LIMIT, type ParseOptions, parse } from "../parse/parse.ts";
import { splitRegions } from "../parse/split-regions.ts";
import { parseTavolaYaml, type YamlMapping } from "../yaml/index.ts";
import { reportAssets } from "./asset-rules.ts";
import {
  type BlockText,
  byteLength,
  type Context,
  type Finding,
  findUnit,
  type FrontMatterText,
  isNode,
} from "./context.ts";
import { reportIds, reportRemovedIds } from "./id-rules.ts";
import { locate } from "./locate.ts";
import { reportMeta } from "./meta-rules.ts";
import { reportImplicitTypes, reportSchemas } from "./schema-rules.ts";
import { reportSyntax } from "./syntax-rules.ts";

export type Severity = Diagnostic["severity"];

export interface ValidateOptions extends ParseOptions {
  /** The file at the base revision, for `id.removed` (FR-011). */
  base?: Uint8Array;
  /** The severity of each rule that the configuration changes, or `off` (FR-008). */
  rules?: Readonly<Record<string, Severity | "off">>;
}

export interface ValidateResult {
  tree: Root;
  diagnostics: Diagnostic[];
}

const SEVERITIES: ReadonlyMap<string, Severity> = new Map(
  RULE_ROWS.map((row) => [row.id, row.severity]),
);
/** The rules that a file of a newer minor version gives as notes (R-VAL-004). */
const NEWER_MINOR_NOTES = new Set(["meta.unknown-key", "schema.unknown-property", "schema.enum"]);
const SUPPORTED_MINOR = 0;
const LINE_END = /\r\n|\r|\n/;

/** Every node of the tree in document order. An alert title holds inline nodes too. */
function listNodes(tree: Root): Node[] {
  const nodes: Node[] = [];
  const stack: Node[] = tree.children.toReversed();
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) break;
    nodes.push(node);
    const title: unknown = Reflect.get(node, "title");
    const children: unknown = Reflect.get(node, "children");
    const inner = [
      ...(Array.isArray(title) ? title : []),
      ...(Array.isArray(children) ? children : []),
    ];
    for (const child of inner.toReversed()) if (isNode(child)) stack.push(child);
  }
  return nodes;
}

/** The front matter as Tavola YAML, with its value units for the version line rule. */
function buildFrontMatterText(context: Context): FrontMatterText | undefined {
  const node: (Node & { format?: string; fields?: unknown }) | undefined = context.tree.children[0];
  if (node?.type !== "frontmatter" || node.format !== "yaml") return undefined;
  const region = splitRegions(context.text).frontMatter;
  if (region === undefined) return undefined;
  const value = context.text.slice(region.valueStart, region.valueEnd);
  const line = context.text.slice(0, region.valueStart).split(LINE_END).length;
  const byte = context.unitBytes[region.valueStart] ?? 0;
  const result = parseTavolaYaml(value, { start: { byte, line } });
  const text: FrontMatterText = {
    start: byte,
    isExact: true,
    isJson: false,
    valueStart: region.valueStart,
    valueEnd: region.valueEnd,
    value: node.fields,
  };
  if (result.root !== undefined) text.root = result.root;
  const [error] = result.diagnostics;
  if (error !== undefined) text.error = error;
  return text;
}

type BlockNode = BlockText["node"] & { value?: unknown; bodyPosition?: Node["position"] };

/** The body of a mapping block, or the header of a payload block, as Tavola YAML. */
function buildBlockText(context: Context, node: BlockNode): BlockText | undefined {
  const body = typeof node.value === "string" ? node.value : "";
  const position = node.bodyPosition ?? node.position;
  let text = body;
  let start = position.start.offset;
  let line = position.start.line;
  if (node.kind === "payload") {
    const lines = body.split(LINE_END);
    if (lines[0] !== "---") {
      // A payload block with no header has no id: an empty mapping stands for the header.
      const root: YamlMapping = { kind: "mapping", entries: [], byteStart: start, byteEnd: start };
      return { node, root, start, isExact: true, isJson: false };
    }
    const close = lines.indexOf("---", 1);
    if (close === -1) return undefined;
    text = lines.slice(1, close).join("\n");
    start += byteLength(body.slice(0, body.search(LINE_END)) + (LINE_END.exec(body)?.[0] ?? ""));
    line += 1;
  } else if (node.kind !== "mapping") {
    return undefined;
  }
  const from = findUnit(context, start);
  const isExact = context.text.slice(from, from + text.length) === text;
  const result = parseTavolaYaml(text, { start: { byte: start, line }, json: true });
  const block: BlockText = {
    node,
    start,
    isExact,
    isJson: /^[ \t\n\r]*\{/.test(text),
    value: node.params,
  };
  if (result.root !== undefined) block.root = result.root;
  const [error] = result.diagnostics;
  if (error !== undefined) block.error = error;
  return block;
}

/** The major and minor numbers of a version, such as `1.0`. */
function parseVersion(version: string | undefined): [number, number] {
  const [major = "1", minor = "0"] = (version ?? "1.0").split(".");
  return [Number(major), Number(minor)];
}

/** The findings with their severities, after the configuration, in byte order then rule id. */
function finish(
  text: string,
  unitBytes: Uint32Array,
  findings: Finding[],
  options: ValidateOptions,
  isNewerMinor: boolean,
): Diagnostic[] {
  const rated: (Finding & { severity: Severity })[] = [];
  for (const finding of findings) {
    let severity: Severity | "off" = SEVERITIES.get(finding.rule) ?? "error";
    if (isNewerMinor && NEWER_MINOR_NOTES.has(finding.rule)) severity = "note";
    const configured = options.rules?.[finding.rule];
    if (configured !== undefined) severity = configured;
    if (severity !== "off") rated.push({ ...finding, severity });
  }
  // Array sort is stable, so equal places keep the stage order.
  rated.sort((left, right) => left.start - right.start || compareText(left.rule, right.rule));
  return locate(text, unitBytes, rated);
}

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/** The diagnostics of `parse` as findings, so that every diagnostic gets the same location fields. */
function toFindings(diagnostics: readonly Diagnostic[]): Finding[] {
  return diagnostics.map((diagnostic) => {
    const finding: Finding = {
      rule: diagnostic.rule,
      start: diagnostic.location.byteStart,
      end: diagnostic.location.byteEnd,
      message: diagnostic.message,
    };
    if (diagnostic.help !== undefined) finding.help = diagnostic.help;
    if (diagnostic.location.pointer !== undefined) finding.pointer = diagnostic.location.pointer;
    return finding;
  });
}

/** The context of the later stages, with the front matter and each block read as Tavola YAML. */
function buildContext(
  tree: Root,
  text: string,
  unitBytes: Uint32Array,
  findings: Finding[],
): Context {
  const context: Context = {
    text,
    unitBytes,
    tree,
    isTavola: tree.mode === "tavola",
    nodes: listNodes(tree),
    blocks: [],
    implicit: new Set(),
    findings,
  };
  const frontMatter = buildFrontMatterText(context);
  if (frontMatter !== undefined) context.frontMatter = frontMatter;
  for (const node of context.nodes) {
    if (node.type !== "richBlock") continue;
    const block = buildBlockText(context, node);
    if (block !== undefined) context.blocks.push(block);
  }
  return context;
}

/**
 * The Structure, Schema and References stages of this slice. A file that is not valid UTF-8 gets
 * the Structure stage on its U+FFFD text, and no later stage (R-VAL-001).
 */
function runStages(context: Context, options: ValidateOptions, isText: boolean): void {
  if (isText) reportImplicitTypes(context);
  reportSyntax(context);
  reportMeta(context);
  reportIds(context);
  if (options.base !== undefined) {
    const parseOptions: ParseOptions = {};
    if (options.fileName !== undefined) parseOptions.fileName = options.fileName;
    reportRemovedIds(context, parse(options.base, parseOptions).tree);
  }
  if (!isText) return;
  reportSchemas(context);
  reportAssets(context);
}

/** Validate the bytes of one file. It does no I/O and never throws on any input. */
export function validate(bytes: Uint8Array, options: ValidateOptions = {}): ValidateResult {
  const parseOptions: ParseOptions = {};
  if (options.fileName !== undefined) parseOptions.fileName = options.fileName;
  if (options.mode !== undefined) parseOptions.mode = options.mode;
  const { tree, diagnostics } = parse(bytes, parseOptions);
  const isOverLimit = bytes.length > FILE_LIMIT;
  const { text, unitBytes } = decodeUtf8(isOverLimit ? bytes.subarray(0, 0) : bytes);
  const findings = toFindings(diagnostics);
  const [major, minor] = parseVersion(tree.version);
  const isNewerMinor = major === SUPPORTED_MAJOR && minor > SUPPORTED_MINOR;
  // A newer major version, or a file over the file limit, gets only the Parse stage (R-VAL-001).
  if (major <= SUPPORTED_MAJOR && !isOverLimit) {
    const isText = !diagnostics.some((diagnostic) => diagnostic.rule === "syntax.encoding");
    runStages(buildContext(tree, text, unitBytes, findings), options, isText);
  }
  return { tree, diagnostics: finish(text, unitBytes, findings, options, isNewerMinor) };
}
