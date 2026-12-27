/**
 * `readBlocks`: the SL-10 pass over the built tree. It fills the front matter `fields`, then turns
 * each fence that format §4 names into a `richBlock` node, in every container (FR-002, FR-010).
 */
import type { Diagnostic } from "@tavola/schemas";
import type { ByteMap } from "../parse/byte-map.ts";
import { report } from "../parse/report.ts";
import type { BuildNode } from "../parse/tree-node.ts";
import { readFrontMatter } from "./read-front-matter.ts";
import { type BlockKind, type FenceLine, readFenceLine, readRichBlock } from "./read-rich-block.ts";

/** The body kind of each v1 built-in name ([components §1](docs/architecture/components.md)). */
const BUILT_IN_KINDS: ReadonlyMap<string, BlockKind> = new Map([
  ["chart", "mapping"],
  ["dataset", "mapping"],
  ["mermaid", "payload"],
]);
const SPACE = /[ \t]/;

/** The dotted keys of the `extensions` field. */
function findExtensionNames(fields: Record<string, unknown> | undefined): Set<string> {
  const extensions = fields?.extensions;
  if (typeof extensions !== "object" || extensions === null || Array.isArray(extensions)) {
    return new Set();
  }
  return new Set(Object.keys(extensions).filter((name) => name.includes(".")));
}

interface Context {
  map: ByteMap;
  extensions: Set<string>;
  diagnostics: Diagnostic[];
}

/** The block name of a fence line, and `fence.info-params` for words after it. */
function readName(context: Context, fence: FenceLine, node: BuildNode): string | undefined {
  const { text } = context.map;
  let start = node.startUnit;
  while (text[start] === " ") start += 1;
  start += fence.length;
  while (SPACE.test(text[start] ?? "")) start += 1;
  let end = start;
  while (end < fence.lineEnd && !SPACE.test(text[end] ?? "")) end += 1;
  const name = text.slice(start, end);
  const kind = BUILT_IN_KINDS.get(name) ?? (context.extensions.has(name) ? "unknown" : undefined);
  if (kind === undefined) return undefined;
  const words = text.slice(end, fence.lineEnd);
  const offset = words.search(/[^ \t]/);
  if (offset !== -1) {
    const message = "Text follows the block name on the fence line. Move it into the body.";
    const wordEnd = end + words.trimEnd().length;
    context.diagnostics.push(
      report(context.map, "fence.info-params", message, end + offset, wordEnd),
    );
  }
  return name;
}

/** The rich block of a node, or undefined when the node stays as it is. */
function toRichBlock(context: Context, node: BuildNode): BuildNode | undefined {
  if (node.type !== "code") return undefined;
  const fence = readFenceLine(context.map.text, node);
  if (fence === undefined) return undefined;
  const name = readName(context, fence, node);
  if (name === undefined) return undefined;
  const kind = BUILT_IN_KINDS.get(name) ?? "unknown";
  return readRichBlock(context.map, node, fence, name, kind);
}

/** Read the front matter, then each rich block of the body in document order. */
export function readBlocks(
  map: ByteMap,
  frontMatter: BuildNode | undefined,
  children: BuildNode[],
  isTavola: boolean,
  diagnostics: Diagnostic[],
): void {
  const fields = frontMatter === undefined ? undefined : readFrontMatter(frontMatter);
  if (!isTavola) return;
  const context: Context = { map, extensions: findExtensionNames(fields), diagnostics };
  // An explicit stack of lists and indexes, so deep containers never meet the call stack limit.
  const stack: { list: BuildNode[]; index: number }[] = [{ list: children, index: 0 }];
  while (stack.length > 0) {
    const frame = stack.at(-1);
    if (frame === undefined) break;
    const node = frame.list[frame.index];
    if (node === undefined) {
      stack.pop();
      continue;
    }
    frame.index += 1;
    const block = toRichBlock(context, node);
    if (block !== undefined) frame.list[frame.index - 1] = block;
    else if (node.children !== undefined) stack.push({ list: node.children, index: 0 });
  }
}
