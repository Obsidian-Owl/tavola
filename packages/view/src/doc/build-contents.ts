import type { Node } from "@tavola/schemas";
import { makeElement, readChildren, readNumber, readPlainText, readText } from "./read-node.ts";

/** One contents entry: a heading with an id (views and deck §8, layout blocks §4). */
interface ContentsEntry {
  id: string;
  depth: number;
  text: string;
}

/**
 * The contents entries of a tree: each heading to `maxDepth` in document order, also inside a
 * quote, an alert or a container. Footnote definitions show at the end, so their headings stay out.
 */
export function findContentsEntries(root: Node, maxDepth = 3): ContentsEntry[] {
  return readChildren(root).flatMap((node): ContentsEntry[] => {
    if (node.type === "footnoteDefinition") return [];
    if (node.type !== "heading") return findContentsEntries(node, maxDepth);
    const depth = readNumber(node, "depth") ?? 0;
    const id = readText(node, "id") ?? "";
    if (depth > maxDepth || id === "") return [];
    return [{ id, depth, text: readPlainText(node) }];
  });
}

/** A contents list: one link for each entry, labelled "Contents". */
export function buildContents(entries: ContentsEntry[], className: string): HTMLElement {
  const nav = makeElement("nav", className);
  nav.ariaLabel = "Contents";
  const list = makeElement("ol");
  for (const entry of entries) {
    const entryElement = makeElement("li", `tav-contents-level-${entry.depth}`);
    const link = makeElement("a", undefined, entry.text);
    link.href = `#${entry.id}`;
    entryElement.append(link);
    list.append(entryElement);
  }
  nav.append(list);
  return nav;
}

/**
 * Mark the current section in each contents list with `aria-current`. The current section is the
 * last heading whose top is above a line near the top of the viewport.
 */
export function watchCurrentSection(article: HTMLElement, lists: HTMLElement[]): () => void {
  // Only headings with a contents entry count, so the current section always has a link to mark.
  const listed = new Set(
    lists.flatMap((list) =>
      [...list.querySelectorAll("a")].map((link) => link.getAttribute("href")),
    ),
  );
  const headings = [...article.querySelectorAll<HTMLElement>("h1[id], h2[id], h3[id]")].filter(
    (heading) => listed.has(`#${heading.id}`),
  );
  // Each href's links in both lists, so a change of section touches only two entries.
  const linksByHref = new Map<string, HTMLAnchorElement[]>();
  for (const list of lists) {
    for (const link of list.querySelectorAll("a")) {
      const href = link.getAttribute("href") ?? "";
      linksByHref.set(href, [...(linksByHref.get(href) ?? []), link]);
    }
  }
  const mark = (id: string | undefined, value: string | null): void => {
    if (id === undefined) return;
    for (const link of linksByHref.get(`#${id}`) ?? []) link.ariaCurrent = value;
  };
  // Headings in one grid sit side by side, so only grids and lone headings rise in page order.
  const groups = groupHeadings(headings);
  let current: string | undefined;
  const update = (): void => {
    const line = Math.min(120, window.innerHeight / 4);
    const isAbove = (element: Element | undefined): boolean =>
      (element?.getBoundingClientRect().top ?? 0) <= line;
    // A binary search finds the last group whose top is above the line.
    let low = 0;
    let high = groups.length - 1;
    let found = 0;
    while (low <= high) {
      const middle = (low + high) >>> 1;
      if (isAbove(groups[middle]?.anchor)) {
        found = middle;
        low = middle + 1;
      } else high = middle - 1;
    }
    // In that group, the last heading above the line wins, else the group before it.
    const group = groups[found];
    const inGroup = group?.headings.findLast((heading) => isAbove(heading));
    const id = (inGroup ?? groups[found - 1]?.headings.at(-1) ?? group?.headings[0])?.id;
    if (id === current) return;
    mark(current, null);
    mark(id, "true");
    current = id;
  };
  let frame = 0;
  const onScroll = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
  return () => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onScroll);
    cancelAnimationFrame(frame);
  };
}

/** Headings with the outermost grid that holds them, or with themselves when no grid does. */
interface HeadingGroup {
  anchor: HTMLElement;
  headings: HTMLElement[];
}

function groupHeadings(headings: HTMLElement[]): HeadingGroup[] {
  const groups: HeadingGroup[] = [];
  for (const heading of headings) {
    let anchor: HTMLElement = heading;
    for (let grid = heading.closest<HTMLElement>(".tav-grid"); grid !== null; ) {
      anchor = grid;
      grid = grid.parentElement?.closest<HTMLElement>(".tav-grid") ?? null;
    }
    const last = groups.at(-1);
    if (last?.anchor === anchor) last.headings.push(heading);
    else groups.push({ anchor, headings: [heading] });
  }
  return groups;
}
