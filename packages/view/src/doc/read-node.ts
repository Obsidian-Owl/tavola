import type { Node } from "@tavola/schemas";

/** A string field of a tree node, or undefined. The tree types list mdast fields only by name. */
export function readText(node: Node, field: string): string | undefined {
  const value: unknown = Reflect.get(node, field);
  return typeof value === "string" ? value : undefined;
}

/** A number field of a tree node, or undefined. */
export function readNumber(node: Node, field: string): number | undefined {
  const value: unknown = Reflect.get(node, field);
  return typeof value === "number" ? value : undefined;
}

/** The child nodes of a tree node in `field`, or none. An alert keeps its title nodes in `title`. */
export function readChildren(node: Node, field = "children"): Node[] {
  const value: unknown = Reflect.get(node, field);
  return Array.isArray(value) ? value : [];
}

/** The plain text of a node and its children, as a contents entry or a label shows it. */
export function readPlainText(node: Node): string {
  const value = readText(node, "value");
  if (value !== undefined && node.type !== "comment" && node.type !== "html") return value;
  return readChildren(node)
    .filter((child) => child.type !== "comment")
    .map((child) => readPlainText(child))
    .join("");
}

/** Make an element with a class and, if given, its text. */
export function makeElement<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[Tag] {
  const element = document.createElement(tag);
  if (className !== undefined) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

/** Give an element the id of its node, so that a fragment link reaches it. Core checks the id. */
export function setNodeId(element: HTMLElement, node: Node): void {
  const id = readText(node, "id");
  if (id !== undefined && id !== "") element.id = id;
}
