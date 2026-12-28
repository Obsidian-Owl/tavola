/**
 * `buildHeadingIds`: the SL-59 pass over the built tree. It sets `id`, `slug` and `idSource` on
 * each heading, in every container (FR-001 to FR-008).
 */
import type { BuildNode } from "../parse/tree-node.ts";
import { type ExplicitId, findExplicitId } from "./find-explicit-id.ts";
import { toSlugText } from "./to-slug-text.ts";

interface Found {
  headings: BuildNode[];
  /** The node that holds each explicit id: the first in document order wins for slugs and links (FR-006). */
  owners: Map<string, BuildNode>;
  footnotes: Map<string, number>;
}

/**
 * The GitHub slug of a slug text: lowercase, keep the word characters of UTS #18, spaces and `-`,
 * then turn each space into `-` (FR-005).
 */
const NOT_SLUG_CHARACTER = /[^\p{Alphabetic}\p{M}\p{Nd}\p{Pc}\p{Join_Control} -]/gu;

function toSlug(slugText: string): string {
  // `toLowerCase` gives a final `Σ` the form `ς`, and GitHub always gives `σ`.
  return slugText
    .replaceAll("Σ", "σ")
    .toLowerCase()
    .replace(NOT_SLUG_CHARACTER, "")
    .replaceAll(" ", "-");
}

/** Take the id comment, or the legacy ending, out of the heading (FR-001, FR-002). */
function removeIdSyntax(heading: BuildNode, explicit: ExplicitId): void {
  const children = heading.children ?? [];
  const last = children.at(-1);
  if (last === undefined) return;
  if (explicit.ending === undefined || typeof last.value !== "string") {
    children.pop();
    return;
  }
  last.value = last.value.slice(0, last.value.length - explicit.ending.length);
  last.endUnit -= explicit.ending.length;
  if (last.value === "") children.pop();
}

/** Walk the tree once, in document order. Take each explicit id out of its heading, and note it. */
function takeExplicitIds(children: BuildNode[], text: string): Found {
  const found: Found = { headings: [], owners: new Map(), footnotes: new Map() };
  const claim = (id: unknown, node: BuildNode): void => {
    if (typeof id === "string" && !found.owners.has(id)) found.owners.set(id, node);
  };
  const stack = children.toReversed();
  for (let node = stack.pop(); node !== undefined; node = stack.pop()) {
    if (node.type === "heading") {
      const explicit = findExplicitId(node, text);
      if (explicit !== undefined) {
        removeIdSyntax(node, explicit);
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
  const { headings, owners, footnotes } = takeExplicitIds(children, text);
  // The slugs given so far, and the last suffix of each base slug, as in `github-slugger`.
  const used = new Set<string>();
  const counts = new Map<string, number>();
  for (const heading of headings) {
    const ending = typeof heading.legacyEnding === "string" ? heading.legacyEnding : "";
    delete heading.legacyEnding;
    const base = toSlug(toSlugText(heading, footnotes) + ending);
    let result = base;
    const isTaken = (name: string): boolean =>
      used.has(name) || (owners.has(name) && owners.get(name) !== heading);
    while (isTaken(result)) {
      const count = (counts.get(base) ?? 0) + 1;
      counts.set(base, count);
      result = `${base}-${count}`;
    }
    used.add(result);
    const explicitId = heading.explicitId;
    delete heading.explicitId;
    heading.slug = result;
    // A duplicate explicit id stays on its heading, as on rich blocks, so the validator sees it.
    if (typeof explicitId === "string") {
      heading.id = explicitId;
    } else {
      heading.id = result;
      heading.idSource = "slug";
    }
  }
}
