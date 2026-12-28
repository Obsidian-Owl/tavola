/**
 * Append each node in turn. A spread call such as `append(...nodes)` passes one argument for each
 * node, and a paragraph with 140,000 hard breaks passes the engine's argument limit.
 */
export function appendAll(parent: ParentNode, nodes: Iterable<Node | string>): void {
  for (const node of Array.from(nodes)) parent.append(node);
}
