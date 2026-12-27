/** The node shape that the builder uses before the byte map turns its offsets into points. */

/** A node of the Tavola tree, with code unit offsets of the decoded text in place of points. */
export interface BuildNode {
  type: string;
  startUnit: number;
  endUnit: number;
  children?: BuildNode[];
  [field: string]: unknown;
}

/** The text of a node: its value, or the text of its children. An image gives its alt text. */
export function toText(node: BuildNode): string {
  if (typeof node.value === "string") return node.value;
  if (typeof node.alt === "string") return node.alt;
  return (node.children ?? []).map(toText).join("");
}
