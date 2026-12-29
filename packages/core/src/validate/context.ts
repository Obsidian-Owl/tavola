/** The shared state of one `validate` run: the tree, the text and the findings of each rule. */
import type { Diagnostic, Node, Root } from "@tavola/schemas";
import type { YamlNode } from "../yaml/index.ts";
import { ASSET_START } from "../parse/split-regions.ts";

/** One problem before it has a severity and a full location. Offsets are UTF-8 bytes. */
export interface DiagnosticDraft {
  rule: string;
  start: number;
  end: number;
  message: string;
  help?: string;
  /** The id of the block that holds the problem. */
  block?: string;
  pointer?: string;
}

/** One Tavola YAML text of the file: the front matter, a mapping body or a payload header. */
export interface YamlText {
  /** The root node, absent when the text does not parse. */
  root?: YamlNode;
  /** The typed value of the text, which the schema checks read. */
  value?: unknown;
  /** The byte where the text starts, for a problem that has no better place. */
  start: number;
  /** False when the text is not a copy of the file bytes, such as a body in a block quote. */
  isExact: boolean;
  /** For a text that is not exact, the file byte of each text byte, when each line maps. */
  toFile?: (byte: number) => number;
  /** The parse error of the text, which the Schema stage reports. */
  error?: Diagnostic;
  isJson: boolean;
}

/** The front matter text, with the code units of its value. */
export interface FrontMatterText extends YamlText {
  valueStart: number;
  valueEnd: number;
}

/** A rich block, and its body or header as Tavola YAML. */
export interface BlockText extends YamlText {
  node: Node & { name?: string; id?: string; kind?: string; params?: Record<string, unknown> };
}

export interface Context {
  text: string;
  /** `unitBytes[unit]` is the byte offset of code unit `unit` of `text`. */
  unitBytes: Uint32Array;
  tree: Root;
  isTavola: boolean;
  /** Every node of the tree in document order. */
  nodes: Node[];
  frontMatter?: FrontMatterText;
  blocks: BlockText[];
  /** The values that `syntax.yaml-implicit-type` reports, so that no other rule reports them. */
  implicit: Set<unknown>;
  findings: DiagnosticDraft[];
  /** The bytes of each asset that `parse` read, by its path. */
  assetBytes: ReadonlyMap<string, Uint8Array>;
}

/** The code unit at byte `byte`, or the first one after it. */
export function findUnit(context: Context, byte: number): number {
  const { unitBytes } = context;
  let low = 0;
  let high = unitBytes.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((unitBytes[middle] ?? 0) < byte) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The source text of a node. */
export function getSource(context: Context, node: Node): string {
  const { start, end } = node.position;
  return context.text.slice(findUnit(context, start.offset), findUnit(context, end.offset));
}

/** The id grammar of format §7: a word of 1 to 64 characters that is not a YAML word. */
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const YAML_WORDS = new Set(["y", "n", "yes", "no", "on", "off", "true", "false", "null"]);
const ID_LIMIT = 64;

export function isIdText(value: string): boolean {
  return value.length <= ID_LIMIT && ID.test(value) && !YAML_WORDS.has(value);
}

export function isId(value: unknown): value is string {
  return typeof value === "string" && isIdText(value);
}

/** The YAML node at a JSON Pointer of a root, or undefined. */
export function findYamlNode(root: YamlNode | undefined, pointer: string): YamlNode | undefined {
  let node = root;
  if (pointer === "") return node;
  for (const part of splitPointer(pointer)) {
    if (node?.kind === "mapping") {
      node = node.entries.find((entry) => entry.keyString === part)?.value;
    } else if (node?.kind === "sequence") {
      node = node.items[Number(part)];
    } else {
      return undefined;
    }
  }
  return node;
}

/** The key of the last part of a pointer, or undefined when its parent is not a mapping. */
export function findYamlKey(root: YamlNode | undefined, pointer: string): YamlNode | undefined {
  const cut = pointer.lastIndexOf("/");
  const parent = findYamlNode(root, pointer.slice(0, cut));
  if (parent?.kind !== "mapping") return undefined;
  const part = splitPointer(pointer).at(-1);
  return parent.entries.find((entry) => entry.keyString === part)?.key;
}

/** The file byte span of a byte span of a text, or the text start when it does not map. */
export function placeSpan(text: YamlText, start: number, end: number): [number, number] {
  if (text.isExact) return [start, end];
  if (text.toFile === undefined) return [text.start, text.start];
  return [text.toFile(start), text.toFile(end)];
}

/** The file byte span of a YAML node of a text. */
export function placeIn(text: YamlText, node: YamlNode | undefined): [number, number] {
  if (node === undefined) return [text.start, text.start];
  return placeSpan(text, node.byteStart, node.byteEnd);
}

/** The unescaped parts of a JSON Pointer. The empty pointer has none. */
export function splitPointer(pointer: string): string[] {
  return pointer
    .split("/")
    .slice(1)
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
}

/** The pointer of one more key or index. */
export function joinPointer(pointer: string, part: string): string {
  return `${pointer}/${part.replaceAll("~", "~0").replaceAll("/", "~1")}`;
}

/** The UTF-8 bytes of a text. A lone surrogate gives U+FFFD, as the decoder gives it. */
export function encodeUtf8(text: string): Uint8Array {
  const bytes: number[] = [];
  for (const char of text) {
    let code = char.codePointAt(0) ?? 0;
    if (code >= 0xd8_00 && code <= 0xdf_ff) code = 0xff_fd;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x8_00) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code < 0x1_00_00) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
    }
  }
  return Uint8Array.from(bytes);
}

/** The number of UTF-8 bytes of a text. */
export function byteLength(text: string): number {
  return encodeUtf8(text).length;
}

/** True for a tree node: an object with a `type` and a `position`. */
export function isNode(value: unknown): value is Node {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "type") === "string" &&
    typeof Reflect.get(value, "position") === "object"
  );
}

/** True when an `html` node starts with the asset section line of R-PKG-001, not a longer word. */
export function isAssetSection(value: unknown): boolean {
  return typeof value === "string" && ASSET_START.test(value.split(/\r\n|\r|\n/, 1)[0] ?? "");
}

/** The `theme` value of the front matter, if it is a string. */
export function findThemeName(context: Context): string | undefined {
  // The validator's front matter value, which also holds a file with a repeated version line.
  const value = context.frontMatter?.value;
  const theme =
    typeof value === "object" && value !== null ? Reflect.get(value, "theme") : undefined;
  return typeof theme === "string" ? theme : undefined;
}

/** The path of the theme asset that the `theme` key names, if any (themes and PDF §3, R-PKG-009). */
export function findThemeAsset(context: Context): string | undefined {
  const theme = findThemeName(context);
  // Only a private `x-` theme can live in the file.
  return theme?.startsWith("x-") === true ? `assets/${theme}.resolver.json` : undefined;
}
