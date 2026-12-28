/**
 * `buildHeadingIds`: the SL-59 pass over the built tree. It sets `id`, `slug` and `idSource` on
 * each heading, in every container (FR-001 to FR-008).
 */
import { slug } from "github-slugger";
import type { BuildNode } from "../parse/tree-node.ts";
import { readExplicitId } from "./read-explicit-id.ts";
import { toSlugText } from "./to-slug-text.ts";

interface Found {
  headings: BuildNode[];
  /** The node that holds each explicit id: the first in document order wins (FR-006). */
  owners: Map<string, BuildNode>;
  footnotes: Map<string, number>;
}

/** Walk the tree once, in document order, and read each explicit id. */
function findIds(children: BuildNode[], text: string): Found {
  const found: Found = { headings: [], owners: new Map(), footnotes: new Map() };
  const claim = (id: unknown, node: BuildNode): void => {
    if (typeof id === "string" && !found.owners.has(id)) found.owners.set(id, node);
  };
  const stack = children.toReversed();
  for (let node = stack.pop(); node !== undefined; node = stack.pop()) {
    if (node.type === "heading") {
      const explicit = readExplicitId(node, text);
      if (explicit !== undefined) {
        node.idSource = explicit.source;
        claim(explicit.id, node);
        node.explicitId = explicit.id;
        if (explicit.ending !== undefined) node.legacyEnding = explicit.ending;
      }
      found.headings.push(node);
    } else if (node.type === "richBlock" || node.type === "container") {
      claim(node.id, node);
    } else if (node.type === "footnoteReference") {
      const label = String(node.identifier);
      if (!found.footnotes.has(label)) found.footnotes.set(label, found.footnotes.size + 1);
    }
    for (const child of (node.children ?? []).toReversed()) stack.push(child);
  }
  return found;
}

/** Set the id fields of each heading in the built tree. `text` is the decoded file text. */
export function buildHeadingIds(children: BuildNode[], text: string): void {
  const { headings, owners, footnotes } = findIds(children, text);
  const counts = new Map<string, number>();
  for (const heading of headings) {
    const ending = typeof heading.legacyEnding === "string" ? heading.legacyEnding : "";
    delete heading.legacyEnding;
    const base = slug(toSlugText(heading, footnotes) + ending);
    let result = base;
    if (base !== "") {
      const isTaken = (name: string): boolean =>
        counts.has(name) || (owners.has(name) && owners.get(name) !== heading);
      while (isTaken(result)) {
        const count = (counts.get(base) ?? 0) + 1;
        counts.set(base, count);
        result = `${base}-${count}`;
      }
      counts.set(result, 0);
    }
    const explicitId = heading.explicitId;
    delete heading.explicitId;
    heading.slug = result;
    if (typeof explicitId === "string" && owners.get(explicitId) === heading) {
      heading.id = explicitId;
    } else {
      heading.id = result;
      heading.idSource = "slug";
    }
  }
}
