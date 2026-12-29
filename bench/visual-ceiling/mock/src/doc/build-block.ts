import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import type { BuildContext } from "./build-context.ts";
import { buildComment, buildInline, buildInlines } from "./build-inline.ts";
import { buildTable } from "./build-table.ts";
import { makeElement, readChildren, readNumber, readPlainText, readText } from "./read-node.ts";
import { buildChart, buildDataset, buildDiagram, buildExtension, buildKpi, extensionFor } from "../mock/rich.ts";
import { buildTable as buildDataTable } from "../mock/data.ts";

/** views-and-deck §4: a marker block is a block quote whose first paragraph starts with a marker token. */
export function readMarker(node: Node): { view?: string; layout?: string; rest: Node[] } | undefined {
  if (node.type !== "blockquote") return undefined;
  const [first, ...others] = readChildren(node);
  if (first === undefined || first.type !== "paragraph") return undefined;
  const text = readPlainText(first);
  const m = /^\s*((?:\[!(?:slide|slide-only|notes-only|doc-only|layout [A-Za-z0-9-]+)\]\s*)+)/i.exec(text);
  if (m === null) return undefined;
  const tokens = [...(m[1] ?? "").matchAll(/\[!([^\]]+)\]/g)].map((t) => (t[1] ?? "").toLowerCase());
  const view = tokens.find((t) => !t.startsWith("layout "));
  const layout = tokens.find((t) => t.startsWith("layout "))?.slice(7);
  const after = text.slice(m[0].length).trim();
  const rest = after === "" ? others : [{ type: "paragraph", children: [{ type: "text", value: after }] } as unknown as Node, ...others];
  return { view, layout, rest };
}

const ALERT_LABELS: Record<string, string> = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
};

const RICH_BLOCK_NOTES: Record<string, string> = {
  ok: "This viewer does not draw this block yet.",
  invalid: "The viewer cannot show this block, because its body does not match its schema.",
  unsupported: "The viewer cannot show this block, because it does not know its type.",
};

/** One builder run: it numbers the tables, for their labels. */
/** Give an element the id of its node, so that a fragment link reaches it. */
function setNodeId(element: HTMLElement, node: Node): void {
  const id = readText(node, "id");
  if (id !== undefined && id !== "") element.id = id;
}

export class BlockBuilder {
  #tables = 0;
  readonly #context: BuildContext;

  constructor(context: BuildContext) {
    this.#context = context;
  }

  /** Build the children of a node as block elements. */
  buildBlocks(node: Node): globalThis.Node[] {
    return readChildren(node).flatMap((child) => this.buildBlock(child));
  }

  #wrap(tag: keyof HTMLElementTagNameMap, node: Node, className?: string): HTMLElement {
    const element = makeElement(tag, className);
    appendAll(element, this.buildBlocks(node));
    return element;
  }

  #buildHeading(node: Node): HTMLElement {
    const depth = Math.min(Math.max(readNumber(node, "depth") ?? 1, 1), 6);
    const tag = `h${depth}`;
    if (
      tag !== "h1" &&
      tag !== "h2" &&
      tag !== "h3" &&
      tag !== "h4" &&
      tag !== "h5" &&
      tag !== "h6"
    )
      throw new RangeError(tag);
    const heading = makeElement(tag);
    const id = readText(node, "id");
    if (id !== undefined && id !== "") heading.id = id;
    // The core takes the heading id comment out, so each comment left here shows as hidden content.
    appendAll(
      heading,
      readChildren(node).flatMap((child) => buildInline(child, this.#context)),
    );
    const alias = this.#buildSlugAlias(node);
    if (alias !== undefined) heading.prepend(alias);
    return heading;
  }

  /** The slug stays a link target when an explicit id is set, unless a heading id claims it first. */
  #buildSlugAlias(node: Node): HTMLElement | undefined {
    const slug = readText(node, "slug");
    if (slug === undefined || slug === "" || this.#context.headingIds.has(slug)) return undefined;
    const alias = makeElement("span", "tav-heading-alias");
    alias.id = slug;
    return alias;
  }

  #buildList(node: Node): HTMLElement {
    const ordered = Reflect.get(node, "ordered") === true;
    const list = makeElement(ordered ? "ol" : "ul");
    const start = readNumber(node, "start");
    if (list instanceof HTMLOListElement && start !== undefined && start !== 1) list.start = start;
    for (const listItem of readChildren(node)) {
      const element = makeElement("li");
      const checked: unknown = Reflect.get(listItem, "checked");
      if (typeof checked === "boolean") {
        element.className = "tav-task";
        const box = makeElement("input");
        box.type = "checkbox";
        box.checked = checked;
        box.disabled = true;
        element.append(box);
      }
      // A tight list item shows its paragraphs as inline text (CommonMark §5.3).
      const tight =
        Reflect.get(node, "spread") !== true && Reflect.get(listItem, "spread") !== true;
      for (const child of readChildren(listItem)) {
        if (tight && child.type === "paragraph")
          appendAll(element, buildInlines(child, this.#context));
        else appendAll(element, this.buildBlock(child));
      }
      list.append(element);
    }
    return list;
  }

  #buildCode(node: Node): HTMLElement {
    const figure = makeElement("div", "tav-code");
    const lang = readText(node, "lang");
    if (lang !== undefined) figure.append(makeElement("span", "tav-code-lang", lang));
    const pre = makeElement("pre");
    pre.tabIndex = 0;
    pre.append(makeElement("code", undefined, readText(node, "value") ?? ""));
    figure.append(pre);
    return figure;
  }

  #buildAlert(node: Node): HTMLElement {
    const kind = readText(node, "kind") ?? "note";
    const aside = makeElement("aside", `tav-alert tav-alert-${kind}`);
    aside.role = "note";
    aside.append(makeElement("p", "tav-alert-label", ALERT_LABELS[kind] ?? "Note"));
    // A titled callout shows its title under the kind (layout blocks §6).
    const title = readChildren(node, "title");
    if (title.length > 0) {
      const titleElement = makeElement("p", "tav-alert-title");
      appendAll(
        titleElement,
        title.flatMap((child) => buildInline(child, this.#context)),
      );
      aside.append(titleElement);
    }
    appendAll(aside, this.buildBlocks(node));
    return aside;
  }

  /** A container shows its label as a paragraph, then its children in place (format §9). */
  #buildContainer(node: Node): HTMLElement {
    const name = readText(node, "name");
    const status = readText(node, "status");
    // layout-blocks §7 Fallback: an invalid layout block shows by R-LAY-103 (label, then children).
    if (status === "ok" && name === "grid") return this.#buildGrid(node);
    if (status === "ok" && name === "details") return this.#buildDetails(node);
    if (status === "ok" && name === "toc") return this.#buildToc(node);
    const element = makeElement("div", "tav-container");
    setNodeId(element, node);
    const label = readText(node, "label");
    if (label !== undefined && label !== "")
      element.append(makeElement("p", "tav-container-label", label));
    appendAll(element, this.buildBlocks(node));
    return element;
  }

  /** layout-blocks §2: a grid sets its cards side by side; the card heading level is the highest among direct children. */
  #buildGrid(node: Node): HTMLElement {
    const grid = makeElement("div", "tav-grid");
    setNodeId(grid, node);
    const children = readChildren(node);
    const depths = children.filter((c) => c.type === "heading").map((c) => readNumber(c, "depth") ?? 6);
    const level = depths.length > 0 ? Math.min(...depths) : undefined;
    const columns = (Reflect.get(node, "attributes") as Record<string, string> | undefined)?.columns;
    const cells: HTMLElement[] = [];
    let lead: HTMLElement | undefined;
    let card: HTMLElement | undefined;
    for (const child of children) {
      if (level === undefined) {
        // With no direct child heading, each direct child is one cell.
        const cell = makeElement("div", "tav-card tav-cell");
        appendAll(cell, this.buildBlock(child));
        cells.push(cell);
        continue;
      }
      if (child.type === "heading" && readNumber(child, "depth") === level) {
        card = makeElement("section", "tav-card");
        cells.push(card);
      }
      if (card === undefined) {
        // Content before the first card is the grid's lead, which spans the full width.
        lead ??= makeElement("div", "tav-grid-lead");
        appendAll(lead, this.buildBlock(child));
      } else appendAll(card, this.buildBlock(child));
    }
    if (lead !== undefined) grid.append(lead);
    grid.append(...cells);
    grid.dataset.cells = String(cells.length);
    if (columns !== undefined) grid.dataset.columns = columns;
    return grid;
  }

  /** layout-blocks §3: a details section shows its label as a summary line, closed unless open=true. */
  #buildDetails(node: Node): HTMLElement {
    const details = makeElement("details", "tav-section-details");
    setNodeId(details, node);
    const open = (Reflect.get(node, "attributes") as Record<string, string> | undefined)?.open;
    details.open = open === "true";
    details.append(makeElement("summary", undefined, readText(node, "label") ?? ""));
    const body = makeElement("div", "tav-details-body");
    appendAll(body, this.buildBlocks(node));
    details.append(body);
    return details;
  }

  /** layout-blocks §4: a toc lists headings of level 2 to depth (default 2), linked by id; never the H1. */
  #buildToc(node: Node): HTMLElement {
    const nav = makeElement("nav", "tav-toc");
    setNodeId(nav, node);
    const label = readText(node, "label");
    nav.ariaLabel = label ?? "Contents";
    if (label !== undefined && label !== "") nav.append(makeElement("p", "tav-toc-label", label));
    const depth = Number((Reflect.get(node, "attributes") as Record<string, string> | undefined)?.depth ?? "2");
    const list = makeElement("ol");
    for (const entry of this.#context.contents.filter((e) => e.depth >= 2 && e.depth <= depth)) {
      const li = makeElement("li", `tav-toc-level-${entry.depth}`);
      const link = makeElement("a", undefined, entry.text);
      link.href = `#${entry.id}`;
      li.append(link);
      list.append(li);
    }
    nav.append(list);
    return nav;
  }

  #buildRichBlock(node: Node): HTMLElement {
    const rich = this.#context.rich;
    const name = readText(node, "name") ?? "block";
    const status = readText(node, "status");
    const params = (Reflect.get(node, "params") ?? {}) as Record<string, unknown>;
    const id = readText(node, "id");
    // components §1: v1 built-in names chart, dataset, kpi and mermaid; T2 adds mocked extensions.
    if (status === "ok" && name === "kpi") return buildKpi(params, id);
    if (status === "ok" && name === "chart") return buildChart(params, id, rich);
    if (status === "ok" && name === "dataset") {
      const table = rich.datasets.get(String(params.id)) ?? buildDataTable(params, String(params.id), String(params.title ?? ""));
      if (table.display === "none") return makeElement("span");
      return buildDataset(table, rich);
    }
    if (status === "ok" && name === "mermaid") return buildDiagram(readText(node, "payload") ?? "", id, rich);
    if (rich.tier === "T2" && name.includes(".") && extensionFor(name)) return buildExtension(name, params, id, rich);
    return this.#buildPlaceholder(node);
  }

  #buildPlaceholder(node: Node): HTMLElement {
    const figure = makeElement("figure", "tav-rich-block");
    setNodeId(figure, node);
    const name = readText(node, "name") ?? "block";
    const params: unknown = Reflect.get(node, "params");
    const title =
      typeof params === "object" && params !== null ? Reflect.get(params, "title") : undefined;
    const description =
      typeof params === "object" && params !== null
        ? Reflect.get(params, "description")
        : undefined;
    const caption = makeElement("figcaption");
    caption.append(
      makeElement("span", "tav-rich-block-title", typeof title === "string" ? title : name),
    );
    if (typeof description === "string")
      caption.append(makeElement("span", "tav-rich-block-description", description));
    const status = readText(node, "status") ?? "unsupported";
    const note = makeElement(
      "p",
      "tav-rich-block-note",
      RICH_BLOCK_NOTES[status] ?? RICH_BLOCK_NOTES.unsupported,
    );
    const source = makeElement("details", "tav-rich-block-source");
    const pre = makeElement("pre");
    pre.append(makeElement("code", undefined, readText(node, "value") ?? ""));
    source.append(makeElement("summary", undefined, `Show source (${name})`), pre);
    figure.append(caption, note, source);
    return figure;
  }

  readonly #builders: Record<string, (node: Node) => globalThis.Node[]> = {
    heading: (node) => [this.#buildHeading(node)],
    paragraph: (node) => {
      // views-and-deck §3: a paragraph with only one image is a figure.
      const kids = readChildren(node);
      if (kids.length === 1 && kids[0]?.type === "image") {
        const figure = makeElement("figure", "tav-figure");
        appendAll(figure, buildInlines(node, this.#context));
        return [figure];
      }
      const paragraph = makeElement("p");
      appendAll(paragraph, buildInlines(node, this.#context));
      return [paragraph];
    },
    blockquote: (node) => {
      const marker = readMarker(node);
      if (marker === undefined) return [this.#wrap("blockquote", node)];
      const content = marker.rest.flatMap((child) => this.buildBlock(child));
      // views-and-deck §4: [!slide] shows with an accent rule; slide-only and notes-only in a closed disclosure;
      // doc-only shows; a layout marker shows nothing in the doc view.
      if (marker.view === "slide") {
        const box = makeElement("div", "tav-slide-marker");
        appendAll(box, content);
        return [box];
      }
      if (marker.view === "slide-only" || marker.view === "notes-only") {
        const d = makeElement("details", "tav-section-details");
        d.append(makeElement("summary", undefined, marker.view === "slide-only" ? "On the slide only" : "Speaker notes"));
        const body = makeElement("div", "tav-details-body");
        appendAll(body, content);
        d.append(body);
        return [d];
      }
      return content;
    },
    thematicBreak: () => [makeElement("hr")],
    list: (node) => [this.#buildList(node)],
    code: (node) => [this.#buildCode(node)],
    table: (node) => {
      this.#tables += 1;
      return [buildTable(node, this.#context, this.#tables)];
    },
    alert: (node) => [this.#buildAlert(node)],
    container: (node) => [this.#buildContainer(node)],
    richBlock: (node) => [this.#buildRichBlock(node)],
    html: (node) => [makeElement("pre", "tav-html", readText(node, "value") ?? "")],
    comment: (node) => [buildComment(node)],
    frontmatter: () => [],
    definition: () => [],
    footnoteDefinition: () => [],
  };

  /** Build one block node (FR-004). An unknown node shows its inline content (packaging §5). */
  buildBlock(node: Node): globalThis.Node[] {
    const builder = Object.hasOwn(this.#builders, node.type)
      ? this.#builders[node.type]
      : undefined;
    return builder === undefined ? buildInlines(node, this.#context) : builder(node);
  }
}
