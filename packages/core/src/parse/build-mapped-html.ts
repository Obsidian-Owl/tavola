/**
 * The HTML mapper of format §8: one pass over the body tree. It maps three `<br>` forms, the
 * `<sub>`, `<sup>` and `<kbd>` pairs and whole comments. Every other `html` node stays as it is.
 */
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

/** Parents whose `html` children are HTML blocks, not inline HTML. */
const FLOW_PARENTS = new Set([
  "alert",
  "blockquote",
  "container",
  "footnoteDefinition",
  "listItem",
  "root",
]);

/** The text of a whole comment, or undefined when the value holds anything else too. */
function findCommentText(value: string): string | undefined {
  if (!value.startsWith(COMMENT_OPEN)) return undefined;
  // `<!-->` and `<!--->` are whole comments too, so the search starts inside the opener.
  const end = value.indexOf(COMMENT_CLOSE, 2);
  if (end + COMMENT_CLOSE.length !== value.length) return undefined;
  return value.slice(COMMENT_OPEN.length, Math.max(COMMENT_OPEN.length, end));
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

/** An open tag on the pair stack: its name and its index in the output list. */
interface OpenTag {
  name: string;
  index: number;
}

/** The open tags of one parent, with a count for each name, so that no lookup scans the stack. */
class PairStack {
  readonly #tags: OpenTag[] = [];
  readonly #counts = new Map<string, number>();

  open(name: string, index: number): void {
    this.#tags.push({ name, index });
    this.#counts.set(name, (this.#counts.get(name) ?? 0) + 1);
  }

  /**
   * The open tag that a closing tag of `name` pairs with, or undefined. When another tag opened
   * inside the innermost one of `name`, the pairs overlap: each tag from that one on leaves the
   * stack unpaired (FR-005).
   */
  close(name: string): OpenTag | undefined {
    if ((this.#counts.get(name) ?? 0) === 0) return undefined;
    const isTop = this.#tags.at(-1)?.name === name;
    let removed: OpenTag | undefined;
    do {
      removed = this.#tags.pop();
      if (removed) this.#counts.set(removed.name, (this.#counts.get(removed.name) ?? 1) - 1);
    } while (removed !== undefined && removed.name !== name);
    return isTop ? removed : undefined;
  }
}

/**
 * The children with each matched pair folded into one node (FR-003 to FR-005). Each child moves
 * at most once per fold, and each open tag leaves the stack once, so the pass is linear.
 */
function buildPairs(children: BuildNode[]): BuildNode[] {
  const out: BuildNode[] = [];
  const stack = new PairStack();
  for (const child of children) {
    const tag = child.type === "html" ? TAG.exec(String(child.value)) : null;
    const [, slash, name = ""] = tag ?? [];
    if (slash === "") stack.open(name, out.length);
    const opened = slash === "/" ? stack.close(name) : undefined;
    if (opened === undefined) {
      out.push(child);
      continue;
    }
    const [openTag, ...inner] = out.splice(opened.index);
    out.push({
      type: PAIR_TYPES[name] ?? name,
      startUnit: openTag?.startUnit ?? child.startUnit,
      endUnit: child.endUnit,
      children: inner,
    });
  }
  return out;
}

/** Map the `html` nodes under `parent`, in place. */
function mapParent(parent: BuildNode): void {
  const children = parent.children;
  if (children === undefined) return;
  const inline = !FLOW_PARENTS.has(parent.type);
  const mapped = children.map((child) => toSingleNode(child, inline));
  for (const child of mapped) mapParent(child);
  parent.children = inline ? buildPairs(mapped) : mapped;
}

/** The body children with raw HTML and comments mapped to Tavola tree nodes (format §8). */
export function buildMappedHtml(children: BuildNode[]): BuildNode[] {
  const root: BuildNode = { type: "root", startUnit: 0, endUnit: 0, children };
  mapParent(root);
  return root.children ?? [];
}
