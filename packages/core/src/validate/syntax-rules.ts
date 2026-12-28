/** The Structure stage rules of the `syntax` category (rules §syntax rules) that read the tree. */
import type { Node } from "@tavola/schemas";
import { countCards, GRID_CARD_LIMIT, TOC_LIMIT } from "../blocks/build-layout-blocks.ts";
import type { BuildNode } from "../parse/tree-node.ts";
import { byteLength, type Context, type DiagnosticDraft, getSource } from "./context.ts";

const LAYOUT_NAMES = new Set(["grid", "details", "toc"]);
const ASSET_SECTION = "<!-- tavola-assets";
const SETEXT_START = /^ {0,3}#/;
const FENCE_START = /^ {0,3}[`~]/;

type Fields = Node & {
  name?: unknown;
  lang?: unknown;
  value?: unknown;
  status?: unknown;
  children?: Node[];
};

function at(node: Node, rule: string, message: string, help?: string): DiagnosticDraft {
  const finding: DiagnosticDraft = {
    rule,
    start: node.position.start.offset,
    end: node.position.end.offset,
    message,
  };
  if (help !== undefined) finding.help = help;
  return finding;
}

/** The first line of a node, so a long block gives a short span. */
function atFirstLine(context: Context, node: Node, rule: string, message: string): DiagnosticDraft {
  const finding = at(node, rule, message);
  const source = getSource(context, node);
  const lineEnd = source.search(/[\r\n]/);
  if (lineEnd !== -1) {
    finding.end = finding.start + byteLength(source.slice(0, lineEnd));
  }
  return finding;
}

/** `code` nodes: a fence that stays code, and indented code. */
function reportCode(context: Context, node: Fields): DiagnosticDraft | undefined {
  const source = getSource(context, node).slice(0, 8);
  if (!FENCE_START.test(source)) {
    return atFirstLine(
      context,
      node,
      "syntax.indented-code",
      "This code block uses indentation, not a fence.",
    );
  }
  const name = typeof node.lang === "string" ? node.lang : "";
  if (!context.isTavola && (name === "chart" || name === "dataset")) {
    return atFirstLine(
      context,
      node,
      "syntax.mode-undeclared",
      `The \`${name}\` block needs a Tavola file, so it shows as code.`,
    );
  }
  if (context.isTavola && name.includes(".")) {
    return atFirstLine(
      context,
      node,
      "syntax.extension-undeclared",
      `The extension \`${name}\` has no key in \`extensions\`, so it shows as code.`,
    );
  }
  return undefined;
}

/** The fields of a tree node that `countCards` reads. */
function toCardNode(node: Node): BuildNode {
  const depth: unknown = Reflect.get(node, "depth");
  return { type: node.type, startUnit: 0, endUnit: 0, depth };
}

/** `container` nodes: reserved containers, `card` containers and layout faults. */
function reportContainer(
  context: Context,
  node: Fields,
  tocCount: number,
): DiagnosticDraft | undefined {
  const name = typeof node.name === "string" ? node.name : "";
  if (name === "card") {
    return atFirstLine(
      context,
      node,
      "syntax.card-container",
      "A `card` container is not allowed, because a heading in a `grid` makes a card.",
    );
  }
  if (!context.isTavola || !LAYOUT_NAMES.has(name)) {
    return atFirstLine(
      context,
      node,
      "syntax.container-reserved",
      `The \`${name}\` container has no function in this version, so its content shows in place.`,
    );
  }
  if (node.status !== "invalid") return undefined;
  // A block over its layout limit is one more invalid layout block (rules §one problem, one id).
  const isOverLimit =
    (name === "toc" && tocCount > TOC_LIMIT) ||
    (name === "grid" &&
      countCards({ children: (node.children ?? []).map(toCardNode) }) > GRID_CARD_LIMIT);
  const limit = name === "toc" ? `${TOC_LIMIT} \`toc\` blocks` : `${GRID_CARD_LIMIT} cards`;
  const reason = isOverLimit ? `is over the limit of ${limit}` : "is not valid";
  return atFirstLine(
    context,
    node,
    "syntax.layout-invalid",
    `The \`${name}\` block ${reason}, so its content shows in place.`,
  );
}

/** The `syntax` rules of the Structure stage, in one pass over the nodes. */
export function reportSyntax(context: Context): void {
  let tocCount = 0;
  for (const node of context.nodes) {
    const fields: Fields = node;
    let finding: DiagnosticDraft | undefined;
    if (node.type === "code") finding = reportCode(context, fields);
    else if (node.type === "container") {
      if (fields.name === "toc") tocCount += 1;
      finding = reportContainer(context, fields, tocCount);
    } else if (node.type === "heading" && !SETEXT_START.test(getSource(context, node))) {
      finding = at(
        node,
        "syntax.setext-heading",
        "This heading uses an underline, not `#` marks.",
        "Write the heading as an ATX heading that starts with `#`.",
      );
    } else if (node.type === "html") {
      const value = typeof fields.value === "string" ? fields.value : "";
      if (!value.startsWith(ASSET_SECTION)) {
        finding = atFirstLine(
          context,
          node,
          "syntax.raw-html",
          "Raw HTML is not allowed here, so viewers show it as text.",
        );
      }
    }
    if (finding !== undefined) context.findings.push(finding);
  }
}
