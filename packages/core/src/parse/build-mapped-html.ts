/**
 * The HTML mapper of format §8: one pass over the body tree. It maps three `<br>` forms, the
 * `<sub>`, `<sup>` and `<kbd>` pairs and whole comments. Every other `html` node stays as it is.
 */
import { DEPTH_LIMIT } from "./build-tree.ts";
import type { BuildNode } from "./tree-node.ts";

const BREAKS = new Set(["<br>", "<br/>", "<br />"]);
const PAIR_TYPES: Readonly<Record<string, string>> = {
  sub: "subscript",
  sup: "superscript",
  kbd: "keyboard",
};
const TAG = /^<(\/?)(sub|sup|kbd)>$/;
const COMMENT_OPEN = "<!--";
const COMMENT_CLOSE = "-->";
/** The close that browsers also accept, so a comment that holds it reads differently there. */
const BROWSER_CLOSE = "--!>";

/** Parents whose `html` children are HTML blocks, not inline HTML. */
const FLOW_PARENTS = new Set([
  "alert",
  "blockquote",
  "container",
  "footnoteDefinition",
  "listItem",
  "root",
]);
/** Parents that hold only other blocks or rows, so they hold no inline HTML at all. */
const BLOCK_PARENTS = new Set(["list", "table", "tableRow"]);
/** Parents of inline content, at inline depth 0. */
const INLINE_ROOTS = new Set(["heading", "paragraph", "tableCell"]);

/**
 * The text of a whole comment, or undefined when the value holds anything else too (FR-006).
 * Spaces and tabs after the close, which a comment block keeps, still leave a whole comment. A
 * comment that holds `--!>` stays HTML, because a browser ends it there and shows the rest.
 */
function findCommentText(raw: string): string | undefined {
  // A loop, not a regex: `/[ \t]+$/` is quadratic on a long blank run that a non-blank ends.
  let cut = raw.length;
  while (cut > 0 && (raw[cut - 1] === " " || raw[cut - 1] === "\t")) cut -= 1;
  const value = raw.slice(0, cut);
  if (!value.startsWith(COMMENT_OPEN)) return undefined;
  // `<!-->` and `<!--->` are whole comments too, so the search starts inside the opener.
  const end = value.indexOf(COMMENT_CLOSE, 2);
  if (end + COMMENT_CLOSE.length !== value.length) return undefined;
  const text = value.slice(COMMENT_OPEN.length, Math.max(COMMENT_OPEN.length, end));
  return text.includes(BROWSER_CLOSE) ? undefined : text;
}

/** The node that an `html` node becomes on its own: a comment, a break, or itself. */
function toSingleNode(node: BuildNode, inline: boolean): BuildNode {
  if (node.type !== "html" || typeof node.value !== "string") return node;
  const comment = findCommentText(node.value);
  if (comment !== undefined) return { ...node, type: "comment", value: comment };
  if (inline && BREAKS.has(node.value)) {
    const { value: _value, ...rest } = node;
    return { ...rest, type: "break" };
  }
  return node;
}

/**
 * An open tag on the pair stack: its name, its index in the output list, and the greatest inline
 * height of the nodes after it.
 */
interface OpenTag {
  name: string;
  index: number;
  height: number;
}

/** The slash and name of a pair tag, or `undefined` slash for any other node. */
function readTag(node: BuildNode): { slash: string | undefined; name: string } {
  const tag = node.type === "html" ? TAG.exec(String(node.value)) : null;
  const [, slash, name = ""] = tag ?? [];
  return { slash, name };
}

/** The open tags of one parent, with a count for each name, so that no lookup scans the stack. */
class PairStack {
  readonly #tags: OpenTag[] = [];
  readonly #counts = new Map<string, number>();

  open(name: string, index: number): void {
    this.#tags.push({ name, index, height: 0 });
    this.#counts.set(name, (this.#counts.get(name) ?? 0) + 1);
  }

  /** Note a node of `height` that follows the innermost open tag. */
  note(height: number): void {
    const top = this.#tags.at(-1);
    if (top !== undefined) top.height = Math.max(top.height, height);
  }

  /**
   * The open tag that a closing tag of `name` pairs with, or undefined. When another tag opened
   * inside the innermost one of `name`, the pairs overlap: each tag from that one on leaves the
   * stack unpaired (FR-005). The nodes after each removed tag now follow the new innermost tag.
   */
  close(name: string): OpenTag | undefined {
    if ((this.#counts.get(name) ?? 0) === 0) return undefined;
    const isTop = this.#tags.at(-1)?.name === name;
    let removed: OpenTag | undefined;
    do {
      removed = this.#tags.pop();
      if (removed !== undefined) {
        this.#counts.set(removed.name, (this.#counts.get(removed.name) ?? 1) - 1);
        this.note(removed.height);
      }
    } while (removed !== undefined && removed.name !== name);
    return isTop ? removed : undefined;
  }
}

/** The fold state of one body: the height of each inline node and the first depth limit met. */
class Mapper {
  /** The inline levels at and under each node: 0 for a leaf. */
  readonly heights = new WeakMap<BuildNode, number>();
  /** The code unit of the first pair that the inline limit kept as tags, if any. */
  hit: number | undefined;

  heightOf(nodes: readonly BuildNode[]): number {
    let height = 0;
    for (const node of nodes) height = Math.max(height, this.heights.get(node) ?? 0);
    return height;
  }

  /**
   * The children with each matched pair folded into one node (FR-003 to FR-005). Each child
   * moves at most once per fold, and each open tag leaves the stack once, so the pass is linear.
   * A pair that would pass the inline limit at `depth` stays as its two tags.
   */
  buildPairs(children: BuildNode[], depth: number): BuildNode[] {
    const out: BuildNode[] = [];
    const stack = new PairStack();
    for (const child of children) {
      const { slash, name } = readTag(child);
      const opened = slash === "/" ? stack.close(name) : undefined;
      const height = 1 + (opened?.height ?? 0);
      // A pair counts in the inline limit of pins §10 (FR-011 of SL-55).
      if (opened !== undefined && depth + height <= DEPTH_LIMIT) {
        stack.note(height);
        out.push(this.foldPair(out, opened.index, child, name, height));
        continue;
      }
      if (opened !== undefined) this.hit = Math.min(this.hit ?? child.startUnit, child.startUnit);
      if (slash === "") stack.open(name, out.length);
      else stack.note(this.heights.get(child) ?? 0);
      out.push(child);
    }
    return out;
  }

  /** Take the nodes from the open tag at `index` off `out`, and give the pair that `close` ends. */
  foldPair(
    out: BuildNode[],
    index: number,
    close: BuildNode,
    name: string,
    height: number,
  ): BuildNode {
    const [openTag, ...inner] = out.splice(index);
    const pair: BuildNode = {
      type: PAIR_TYPES[name] ?? name,
      startUnit: openTag?.startUnit ?? close.startUnit,
      endUnit: close.endUnit,
      children: inner,
    };
    this.heights.set(pair, height);
    return pair;
  }

  /** Map the `html` nodes under `parent`, in place. `depth` is its inline depth, or -1. */
  mapParent(parent: BuildNode, depth: number): void {
    const children = parent.children;
    if (children === undefined) return;
    const inline = depth >= 0;
    const mapped = children.map((child) => toSingleNode(child, inline));
    for (const child of mapped) this.mapParent(child, this.depthOf(child, depth));
    parent.children = inline ? this.buildPairs(mapped, depth) : mapped;
    if (depth > 0) this.heights.set(parent, 1 + this.heightOf(parent.children));
  }

  /** The inline depth of a child of a parent at `depth`. */
  depthOf(child: BuildNode, depth: number): number {
    if (FLOW_PARENTS.has(child.type) || BLOCK_PARENTS.has(child.type)) return -1;
    if (INLINE_ROOTS.has(child.type)) return 0;
    return depth < 0 ? 0 : depth + 1;
  }
}

/**
 * The body children with raw HTML and comments mapped to Tavola tree nodes (format §8), and the
 * code unit where a pair first met the inline nesting limit, if one did.
 */
export function buildMappedHtml(children: BuildNode[]): {
  children: BuildNode[];
  hit: number | undefined;
} {
  const mapper = new Mapper();
  const root: BuildNode = { type: "root", startUnit: 0, endUnit: 0, children };
  mapper.mapParent(root, -1);
  return { children: root.children ?? [], hit: mapper.hit };
}
