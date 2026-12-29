/** The Structure stage rules of the `id` category (rules §id rules). */
import type { Node, Root } from "@tavola/schemas";
import {
  type BlockText,
  byteLength,
  type Context,
  type DiagnosticDraft,
  isId,
  isIdText,
  getSource,
  placeIn,
} from "./context.ts";

/** The longest Tavola id, in characters (pins §10). */
const ID_LENGTH = 64;

/** The value of a `heading-id` comment: the text between `<!--` and `-->`. */
const ID_COMMENT = /^([ \t]*id:[ \t]*)([^ \t]+)[ \t]*$/;

type Fields = Node & {
  id?: unknown;
  idSource?: unknown;
  value?: unknown;
  name?: unknown;
  children?: Node[];
};

/** An id, and the byte span of its text. */
interface IdPlace {
  id: string;
  start: number;
  end: number;
  block?: string;
}

/** The place of a text in the source of a node, from `from` on, or the node start. */
function placeText(source: string, node: Node, text: string, from: number): [number, number] {
  const index = source.indexOf(text, from);
  const start =
    node.position.start.offset + (index === -1 ? 0 : byteLength(source.slice(0, index)));
  return [start, start + byteLength(text)];
}

/** The explicit id of a heading, with `id.heading-legacy` for the `{#id}` form. */
function reportHeading(context: Context, node: Fields): IdPlace | undefined {
  const last: Fields | undefined = node.children?.at(-1);
  if (last?.type === "comment" && typeof last.value === "string") {
    reportIdComment(context, last, "id.invalid");
  }
  if (typeof node.id !== "string") return undefined;
  if (node.idSource === "explicit") {
    const source = getSource(context, node);
    const [start, end] = placeText(source, node, node.id, source.lastIndexOf("<!--"));
    return { id: node.id, start, end };
  }
  if (node.idSource !== "legacy") return undefined;
  const source = getSource(context, node);
  const ending = `{#${node.id}}`;
  const [start, end] = placeText(source, node, ending, source.lastIndexOf(ending));
  context.findings.push({
    rule: "id.heading-legacy",
    start,
    end,
    message: "The heading id uses the old `{#id}` form.",
    help: `Write \`<!-- id: ${node.id} -->\` at the end of the heading in its place.`,
  });
  return { id: node.id, start: start + 2, end: end - 1 };
}

/**
 * An id comment that is the last child of a heading or a paragraph. In a heading, `parse` removes
 * a valid one, so one that is left has a bad id. A paragraph has no id in v1.
 */
function reportIdComment(context: Context, comment: Fields, rule: string): void {
  const value = typeof comment.value === "string" ? comment.value : "";
  const match = ID_COMMENT.exec(value);
  if (match === null) return;
  const [, prefix = "", id = ""] = match;
  if (rule === "id.paragraph") {
    context.findings.push({
      rule,
      start: comment.position.start.offset,
      end: comment.position.end.offset,
      message: "A paragraph has no id in this version, so the id comment does nothing.",
      help: "Put the id on a heading, or delete the comment.",
    });
    return;
  }
  if (isIdText(id)) return;
  const start = comment.position.start.offset + byteLength(`<!--${prefix}`);
  context.findings.push({
    rule,
    start,
    end: start + byteLength(id),
    message: `The id \`${id}\` is not valid.`,
    help: "Use lowercase letters, digits and single hyphens, and start with a letter.",
  });
}

/** The id of a rich block, with `id.missing` and `id.invalid`. A body that fails to parse skips both. */
function reportBlock(context: Context, block: BlockText): IdPlace | undefined {
  const { node, root } = block;
  if (root?.kind !== "mapping") return undefined;
  const entry = root.entries.find((each) => each.keyString === "id");
  const name = typeof node.name === "string" ? node.name : "block";
  if (entry === undefined) {
    const lineEnd = getSource(context, node).search(/[\r\n]|$/);
    context.findings.push({
      rule: "id.missing",
      start: node.position.start.offset,
      end: node.position.start.offset + byteLength(getSource(context, node).slice(0, lineEnd)),
      message: `The \`${name}\` block has no \`id\`.`,
      help: "Add an `id` line, such as `id: sales`, to the block.",
    });
    return undefined;
  }
  const id = node.params?.id;
  const [start, end] = placeIn(block, entry.value);
  // A hazard form stands for the id pattern, but not for the id length (pins §10).
  const isHazard = context.implicit.has(entry.value);
  if (isHazard && !(typeof id === "string" && Array.from(id).length > ID_LENGTH)) return undefined;
  if (isHazard || !isId(id)) {
    const shown = entry.value.kind === "scalar" ? entry.value.source : "";
    context.findings.push({
      rule: "id.invalid",
      start,
      end,
      message: `The id \`${shown}\` is not valid.`,
      help: "Use lowercase letters, digits and single hyphens, and start with a letter.",
      pointer: "/id",
    });
    return undefined;
  }
  return { id, start, end, block: id };
}

/** The explicit id of one node, after the id rules of its kind. */
function reportNode(
  context: Context,
  node: Fields,
  blocks: ReadonlyMap<Node, BlockText>,
): IdPlace | undefined {
  if (node.type === "heading") return reportHeading(context, node);
  if (node.type === "paragraph") {
    const last: Fields | undefined = node.children?.at(-1);
    if (last?.type === "comment") reportIdComment(context, last, "id.paragraph");
    return undefined;
  }
  const block = blocks.get(node);
  if (block !== undefined) return reportBlock(context, block);
  if (node.type !== "container" || typeof node.id !== "string") return undefined;
  const source = getSource(context, node);
  const [start, end] = placeText(source, node, `#${node.id}`, 0);
  return { id: node.id, start: start + 1, end };
}

/** The `id` rules of the Structure stage, and `id.duplicate` across every kind of id. */
export function reportIds(context: Context): void {
  const blocks = new Map(context.blocks.map((block) => [block.node, block]));
  const seen = new Set<string>();
  for (const node of context.nodes) {
    const place = reportNode(context, node, blocks);
    if (place === undefined) continue;
    if (!seen.has(place.id)) {
      seen.add(place.id);
      continue;
    }
    const finding: DiagnosticDraft = {
      rule: "id.duplicate",
      start: place.start,
      end: place.end,
      message: `The id \`${place.id}\` appears twice in this file, so links reach only the first.`,
      help: "Give each heading and block its own id.",
    };
    if (place.block !== undefined) finding.block = place.block;
    context.findings.push(finding);
  }
}

/** The explicit ids of a tree: heading ids that the author wrote, and block and container ids. */
function collectExplicitIds(tree: Root): Set<string> {
  const ids = new Set<string>();
  const stack: Fields[] = tree.children.toReversed();
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) break;
    const isExplicit = node.type !== "heading" || node.idSource !== "slug";
    if (typeof node.id === "string" && isExplicit) ids.add(node.id);
    if (node.children !== undefined) stack.push(...node.children.toReversed());
  }
  return ids;
}

/** `id.removed` for each id of the base revision that the file no longer has (FR-011). */
export function reportRemovedIds(context: Context, base: Root): void {
  const now = collectExplicitIds(context.tree);
  const lineEnd = context.text.search(/[\r\n]|$/);
  for (const id of collectExplicitIds(base)) {
    if (now.has(id)) continue;
    context.findings.push({
      rule: "id.removed",
      start: 0,
      end: context.unitBytes[lineEnd] ?? 0,
      message: `The id \`${id}\` of the base revision is gone, so links to it break.`,
      help: "Keep the id on the heading or block that took its place.",
    });
  }
}
