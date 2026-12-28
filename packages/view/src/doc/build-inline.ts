import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import { type BuildContext, normaliseLabel } from "./build-context.ts";
import { buildImage, buildLink } from "./build-link.ts";
import { makeElement, readChildren, readPlainText, readText } from "./read-node.ts";

const WRAPPERS: Record<string, keyof HTMLElementTagNameMap> = {
  emphasis: "em",
  strong: "strong",
  delete: "del",
  subscript: "sub",
  superscript: "sup",
  keyboard: "kbd",
};

/** A closed "Hidden comment" disclosure with the comment text (tree types, U54). */
export function buildComment(node: Node): HTMLElement {
  const details = makeElement("details", "tav-comment");
  details.append(
    makeElement("summary", undefined, "Hidden comment"),
    makeElement("span", undefined, readText(node, "value") ?? ""),
  );
  return details;
}

/** Build the children of a node as inline DOM nodes. */
export function buildInlines(node: Node, context: BuildContext): globalThis.Node[] {
  return readChildren(node).flatMap((child) => buildInline(child, context));
}

function buildFootnoteReference(node: Node, context: BuildContext): globalThis.Node[] {
  const label = normaliseLabel(readText(node, "identifier") ?? readText(node, "label") ?? "");
  if (!context.footnoteDefinitions.has(label))
    return [document.createTextNode(`[^${readText(node, "label") ?? ""}]`)];
  let number = context.footnoteNumbers.get(label);
  const reference = makeElement("sup", "tav-footnote-ref");
  const link = makeElement("a");
  if (number === undefined) {
    number = context.footnoteNumbers.size + 1;
    context.footnoteNumbers.set(label, number);
    context.footnoteLabels.push(label);
    // Only the first reference takes the id, so ids stay unique and the back link goes to it.
    // A file id is a lowercase word, so no heading, slug or block id can hold the `:` (grammar §5).
    link.id = `tav:fnref-${number}`;
  }
  link.textContent = String(number);
  link.href = `#tav:fn-${number}`;
  link.ariaLabel = `Note ${number}`;
  reference.append(link);
  return [reference];
}

type InlineBuilder = (node: Node, context: BuildContext) => globalThis.Node[];

function findDefinition(node: Node, context: BuildContext): string | undefined {
  return context.definitions.get(normaliseLabel(readText(node, "identifier") ?? ""));
}

const INLINE_BUILDERS: Record<string, InlineBuilder> = {
  text: (node) => [document.createTextNode(readText(node, "value") ?? "")],
  inlineCode: (node) => [makeElement("code", undefined, readText(node, "value") ?? "")],
  html: (node) => [makeElement("code", "tav-html", readText(node, "value") ?? "")],
  break: () => [makeElement("br")],
  link: (node, context) => [
    buildLink(readText(node, "url") ?? "", readText(node, "title"), buildInlines(node, context)),
  ],
  linkReference: (node, context) => {
    const url = findDefinition(node, context);
    if (url === undefined) return [document.createTextNode(`[${readPlainText(node)}]`)];
    return [buildLink(url, undefined, buildInlines(node, context))];
  },
  image: (node, context) => [buildImage(node, readText(node, "url"), context)],
  imageReference: (node, context) => [buildImage(node, findDefinition(node, context), context)],
  footnoteReference: buildFootnoteReference,
  comment: (node) => [buildComment(node)],
};

/** Build one inline node. An unknown node shows its children (packaging §5). */
export function buildInline(node: Node, context: BuildContext): globalThis.Node[] {
  const wrapper = Object.hasOwn(WRAPPERS, node.type) ? WRAPPERS[node.type] : undefined;
  if (wrapper !== undefined) {
    const element = makeElement(wrapper);
    appendAll(element, buildInlines(node, context));
    return [element];
  }
  const builder = Object.hasOwn(INLINE_BUILDERS, node.type)
    ? INLINE_BUILDERS[node.type]
    : undefined;
  return builder === undefined ? buildInlines(node, context) : builder(node, context);
}
