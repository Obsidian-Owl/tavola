/**
 * `validate`: the bytes of a file to the Tavola tree and every diagnostic of the rules that SL-27
 * covers (feature 029). It calls `parse` once, then runs the stages of validator §1 in order.
 */
import { type Diagnostic, type Node, RULE_ROWS, type Root } from "@tavola/schemas";
import { decodeUtf8 } from "../parse/decode-utf8.ts";
import { SUPPORTED_MAJOR } from "../parse/find-version.ts";
import { FILE_LIMIT, type ParseOptions, parse } from "../parse/parse.ts";
import { splitLines, splitRegions } from "../parse/split-regions.ts";
import { toTypedValue } from "../blocks/type-by-schema.ts";
import { parseTavolaYaml, type YamlMapping } from "../yaml/index.ts";
import { reportAssets } from "./asset-rules.ts";
import {
  type BlockText,
  byteLength,
  type Context,
  type DiagnosticDraft,
  findUnit,
  type FrontMatterText,
  isNode,
} from "./context.ts";
import { reportIds, reportRemovedIds } from "./id-rules.ts";
import { reportCountLimits } from "./limit-rules.ts";
import { locate } from "./locate.ts";
import { reportMeta } from "./meta-rules.ts";
import { reportImplicitTypes, reportSchemas } from "./schema-rules.ts";
import { reportSyntax } from "./syntax-rules.ts";
import { reportTheme, reportThemeName } from "./theme-rules.ts";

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
/** The conformance rules, which no configuration lowers (validator §3). */
const CONFORMANCE: ReadonlySet<string> = new Set(
  RULE_ROWS.filter((row) => row.isConformance).map((row) => row.id),
);
const RANK = { off: 0, note: 1, warning: 2, error: 3 } as const;
/** The rules that a file of a newer minor version gives as notes (R-VAL-004). */
const NEWER_MINOR_NOTES = new Set(["meta.unknown-key", "schema.unknown-property", "schema.enum"]);
const SUPPORTED_MINOR = 0;
const LINE_END = /\r\n|\r|\n/;
const LINE_END_PART = /(\r\n|\r|\n)/;

/** Every line of a text, each with its line end; the last may have none. */
function splitKeepingEnds(text: string): string[] {
  const parts = text.split(LINE_END_PART);
  const lines: string[] = [];
  for (let at = 0; at < parts.length; at += 2)
    lines.push(`${parts[at] ?? ""}${parts[at + 1] ?? ""}`);
  return lines;
}

/** True for a `---` header fence line, with or without its line end. */
function isFence(line: string | undefined): boolean {
  return line?.replace(LINE_END, "") === "---";
}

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

/**
 * The front matter value with each `tavola:` line after the first as spaces of its byte length.
 * `meta.version-line` reports those lines, so the other rules still read the front matter.
 */
function blankVersionRepeats(context: Context, start: number, end: number): string {
  let value = "";
  let from = start;
  let count = 0;
  for (const line of splitLines(context.text, start, end)) {
    const lineEnd = Math.min(line.end, end);
    if (!context.text.startsWith("tavola:", line.start) || line.start >= lineEnd) continue;
    count += 1;
    if (count === 1) continue;
    value += context.text.slice(from, line.start);
    value += " ".repeat(byteLength(context.text.slice(line.start, lineEnd)));
    from = lineEnd;
  }
  return value + context.text.slice(from, end);
}

/** The front matter as Tavola YAML, with its value units for the version line rule. */
function buildFrontMatterText(context: Context): FrontMatterText | undefined {
  const node: (Node & { format?: string; fields?: unknown }) | undefined = context.tree.children[0];
  if (node?.type !== "frontmatter" || node.format !== "yaml") return undefined;
  const region = splitRegions(context.text).frontMatter;
  if (region === undefined) return undefined;
  const value = blankVersionRepeats(context, region.valueStart, region.valueEnd);
  const line = context.text.slice(0, region.valueStart).split(LINE_END).length;
  const byte = context.unitBytes[region.valueStart] ?? 0;
  const result = parseTavolaYaml(value, { start: { byte, line } });
  const text: FrontMatterText = {
    start: byte,
    isExact: true,
    isJson: false,
    valueStart: region.valueStart,
    valueEnd: region.valueEnd,
    value: result.root === undefined ? node.fields : toTypedValue(result.root, "front-matter"),
  };
  if (result.root !== undefined) text.root = result.root;
  const [error] = result.diagnostics;
  if (error !== undefined) text.error = error;
  return text;
}

type BlockNode = BlockText["node"] & { value?: unknown; bodyPosition?: Node["position"] };

const BODY_KINDS: ReadonlySet<string> = new Set(["mapping", "payload", "unknown"]);

/** A block with no header: an empty mapping stands for the header, so the block has no id. */
function buildNoHeader(node: BlockNode, start: number): BlockText {
  const root: YamlMapping = { kind: "mapping", entries: [], byteStart: start, byteEnd: start };
  return { node, root, start, isExact: true, isJson: false };
}

/** The YAML text of a block, its first byte and line. Undefined when it has no header. */
function findYamlPart(node: BlockNode, body: string, isHeader: boolean): YamlPart | undefined {
  const position = node.bodyPosition ?? node.position;
  const part = { text: body, start: position.start.offset, line: position.start.line };
  if (!isHeader) return part;
  // Each line with its own line end, so the header keeps the bytes of the file.
  const lines = splitKeepingEnds(body);
  // A header with no closing line is no header.
  const close = isFence(lines[0]) ? lines.findIndex((line, at) => at > 0 && isFence(line)) : -1;
  if (close === -1) return undefined;
  part.text = lines.slice(1, close).join("");
  part.start += byteLength(lines[0] ?? "");
  part.line += 1;
  return part;
}

interface YamlPart {
  text: string;
  start: number;
  line: number;
}

/**
 * The body of a mapping block, or the header of a payload block, as Tavola YAML. An extension
 * block has no known body kind without its module: a `---` line starts a header, as the parser
 * reads it, and the validator checks its common `id` (packaging §6.2).
 */
function buildBlockText(context: Context, node: BlockNode): BlockText | undefined {
  if (!BODY_KINDS.has(String(node.kind))) return undefined;
  const body = typeof node.value === "string" ? node.value : "";
  const isUnknown = node.kind === "unknown";
  const hasHeader = body.split(LINE_END, 1)[0] === "---";
  const part = findYamlPart(node, body, node.kind === "payload" || (isUnknown && hasHeader));
  if (part === undefined)
    return buildNoHeader(node, (node.bodyPosition ?? node.position).start.offset);
  const result = parseTavolaYaml(part.text, {
    start: { byte: part.start, line: part.line },
    json: true,
  });
  // An extension body that is not a mapping is a payload with no header.
  if (isUnknown && !hasHeader && result.root?.kind !== "mapping") {
    return buildNoHeader(node, part.start);
  }
  return toBlockText(context, node, part, result, body);
}

/** A text line's first byte, and the file byte where that line's text starts. */
interface LineMark {
  inText: number;
  inFile: number;
}

/**
 * The file byte of each byte of a block text that a container cut, such as a body in a block
 * quote. Each text line must end its file line; the prefix before it is the container's.
 */
function mapLines(
  context: Context,
  text: string,
  start: number,
): ((byte: number) => number) | undefined {
  let cursor = findUnit(context, start);
  while (cursor > 0 && !isLineEnd(context.text[cursor - 1])) cursor -= 1;
  const marks: LineMark[] = [];
  let inText = start;
  for (const line of splitKeepingEnds(text)) {
    const body = line.replace(LINE_END, "");
    const lineEnd = findLineEnd(context.text, cursor);
    if (!context.text.slice(cursor, lineEnd.at).endsWith(body)) return undefined;
    marks.push({ inText, inFile: context.unitBytes[lineEnd.at - body.length] ?? 0 });
    inText += byteLength(line);
    cursor = lineEnd.at + lineEnd.length;
  }
  // The marks rise in inText, so a binary search finds the last one at or before a byte.
  return (byte) => {
    let low = 0;
    let high = marks.length - 1;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((marks[middle]?.inText ?? 0) <= byte) low = middle;
      else high = middle - 1;
    }
    const mark = marks[low] ?? { inText: start, inFile: start };
    return mark.inFile + byte - mark.inText;
  };
}

function isLineEnd(unit: string | undefined): boolean {
  return unit === "\n" || unit === "\r";
}

/** The code unit where the line that starts at `from` ends, and the length of its line end. */
function findLineEnd(text: string, from: number): { at: number; length: number } {
  let at = from;
  while (at < text.length && !isLineEnd(text[at])) at += 1;
  const length = text.startsWith("\r\n", at) ? 2 : at < text.length ? 1 : 0;
  return { at, length };
}

function toBlockText(
  context: Context,
  node: BlockNode,
  { text, start }: YamlPart,
  result: ReturnType<typeof parseTavolaYaml>,
  body: string,
): BlockText {
  const from = findUnit(context, start);
  const isExact = context.text.slice(from, from + text.length) === text;
  const block: BlockText = {
    node,
    start,
    isExact,
    isJson: /^[ \t\n\r]*\{/.test(text),
    value: node.params,
  };
  // The parts of a header count from the body start, as `findYamlPart` gives them.
  const bodyStart = (node.bodyPosition ?? node.position).start.offset;
  const toFile = isExact ? undefined : mapLines(context, body, bodyStart);
  if (toFile !== undefined) block.toFile = toFile;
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
  findings: DiagnosticDraft[],
  options: ValidateOptions,
  isNewerMinor: boolean,
): Diagnostic[] {
  const rated: (DiagnosticDraft & { severity: Severity })[] = [];
  for (const finding of findings) {
    const severity = rate(finding.rule, options, isNewerMinor);
    if (severity === "off") continue;
    const shown = { ...finding, severity, message: clip(finding.message) };
    if (finding.help !== undefined) shown.help = clip(finding.help);
    rated.push(shown);
  }
  // Array sort is stable, so equal places keep the stage order.
  rated.sort((left, right) => left.start - right.start || compareText(left.rule, right.rule));
  return locate(text, unitBytes, rated);
}

function isSetting(value: unknown): value is keyof typeof RANK {
  return typeof value === "string" && Object.hasOwn(RANK, value);
}

/**
 * Why a rule setting is refused, or undefined when it is allowed. A setting names a rule id and
 * one of `error`, `warning`, `note` or `off`. It never lowers a conformance rule (validator §2).
 */
export function findSettingFault(rule: string, setting: unknown): string | undefined {
  const severity = SEVERITIES.get(rule);
  if (severity === undefined) return `${rule} is not a rule id`;
  if (!isSetting(setting)) return `${rule} is not set to error, warning, note or off`;
  const isLowered = RANK[setting] < RANK[severity];
  return CONFORMANCE.has(rule) && isLowered
    ? `${rule} is a conformance rule, so it cannot be lowered`
    : undefined;
}

/** The severity of a rule, after newer minor versions and the configuration. */
function rate(rule: string, options: ValidateOptions, isNewerMinor: boolean): Severity | "off" {
  const severity: Severity =
    isNewerMinor && NEWER_MINOR_NOTES.has(rule) ? "note" : (SEVERITIES.get(rule) ?? "error");
  const { rules = {} } = options;
  const configured = Object.hasOwn(rules, rule) ? rules[rule] : undefined;
  if (configured === undefined) return severity;
  // A setting may raise a conformance rule, but never lower it.
  return CONFORMANCE.has(rule) && RANK[configured] < RANK[severity] ? severity : configured;
}

/** The text limit of `message` and `help` in the diagnostic schema, in code points (pins §10). */
const TEXT_LIMIT = 300;

/** A message that quotes a long key or value is cut to the text limit, with an ellipsis. */
function clip(text: string): string {
  // JSON Schema counts code points, so the cut counts them too.
  const points = Array.from(text);
  return points.length <= TEXT_LIMIT ? text : `${points.slice(0, TEXT_LIMIT - 1).join("")}…`;
}

function compareText(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

/** The diagnostics of `parse` as findings, so that every diagnostic gets the same location fields. */
function toFindings(diagnostics: readonly Diagnostic[]): DiagnosticDraft[] {
  return diagnostics.map((diagnostic) => {
    const finding: DiagnosticDraft = {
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
  parsed: { tree: Root; assetBytes: ReadonlyMap<string, Uint8Array> },
  text: string,
  unitBytes: Uint32Array,
  findings: DiagnosticDraft[],
): Context {
  const { tree, assetBytes } = parsed;
  const context: Context = {
    text,
    unitBytes,
    tree,
    isTavola: tree.mode === "tavola",
    nodes: listNodes(tree),
    blocks: [],
    implicit: new Set(),
    findings,
    assetBytes,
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
  runStage("Schema", () => {
    if (isText) reportImplicitTypes(context);
  });
  runStage("Structure", () => {
    reportSyntax(context);
    reportMeta(context);
    reportIds(context);
    reportCountLimits(context);
    if (options.base !== undefined) {
      const parseOptions: ParseOptions = {};
      if (options.fileName !== undefined) parseOptions.fileName = options.fileName;
      reportRemovedIds(context, parse(options.base, parseOptions).tree);
    }
  });
  if (!isText) return;
  runStage("Schema", () => {
    reportSchemas(context);
    reportTheme(context);
  });
  runStage("References", () => {
    reportAssets(context);
    reportThemeName(context);
  });
}

/** Run the rules of one stage. A fault names the stage, for the internal error of FR-014. */
function runStage<T>(stage: string, rules: () => T): T {
  try {
    return rules();
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`the ${stage} stage failed: ${message}`, { cause });
  }
}

/**
 * A diagnostic of a whole file at 1:1, with the severity of its rule, such as `limit.exceeded`
 * for a file that ran past the parse time limit.
 */
export function buildFileDiagnostic(
  finding: Pick<DiagnosticDraft, "rule" | "message" | "help">,
): Diagnostic {
  const located = { ...finding, start: 0, end: 0 };
  const [diagnostic] = finish("", new Uint32Array(1), [located], {}, false);
  if (diagnostic === undefined) throw new Error(`the rule ${finding.rule} is off`);
  return diagnostic;
}

/** Validate the bytes of one file. It does no I/O. It throws only on a fault of its own, naming the stage. */
export function validate(bytes: Uint8Array, options: ValidateOptions = {}): ValidateResult {
  const parseOptions: ParseOptions = {};
  if (options.fileName !== undefined) parseOptions.fileName = options.fileName;
  if (options.mode !== undefined) parseOptions.mode = options.mode;
  const parsed = runStage("Parse", () => parse(bytes, parseOptions));
  const { tree, diagnostics } = parsed;
  const isOverLimit = bytes.length > FILE_LIMIT;
  const { text, unitBytes } = decodeUtf8(isOverLimit ? bytes.subarray(0, 0) : bytes);
  const findings = toFindings(diagnostics);
  const [major, minor] = parseVersion(tree.version);
  const isNewerMinor = major === SUPPORTED_MAJOR && minor > SUPPORTED_MINOR;
  // A newer major version, or a file over the file limit, gets only the Parse stage (R-VAL-001).
  if (major <= SUPPORTED_MAJOR && !isOverLimit) {
    const isText = !diagnostics.some((diagnostic) => diagnostic.rule === "syntax.encoding");
    // Reading the YAML parts starts the Structure stage, and placing the diagnostics ends the run.
    const context = runStage("Structure", () => buildContext(parsed, text, unitBytes, findings));
    runStages(context, options, isText);
  }
  const shown = runStage("Report", () => finish(text, unitBytes, findings, options, isNewerMinor));
  return { tree, diagnostics: shown };
}
