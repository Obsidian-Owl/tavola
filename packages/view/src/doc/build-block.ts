import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import type { BuildContext } from "./build-context.ts";
import { buildComment, buildInline, buildInlines } from "./build-inline.ts";
import { buildTable } from "./build-table.ts";
import { buildDatasetFigure } from "../chart/build-dataset.ts";
import { buildChartFigure, DOCUMENT_VIEW_ROWS, parseBlockData } from "../chart/draw-charts.ts";
import { makeElement, readChildren, readNumber, readText } from "./read-node.ts";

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
/** The id rule of the format. A `tav:` id of the viewer can never match it. */
const ID_FORM = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
/** Pins §10: the charts that one file may draw. Diagrams and extension blocks share the 200 rich blocks when they come. */
const CHART_LIMIT = 100;

/** The id of a node when it keeps the id rule: an invalid block can hold any text. */
function findNodeId(node: Node): string | undefined {
  const id = readText(node, "id");
  return id !== undefined && ID_FORM.test(id) ? id : undefined;
}

/**
 * The id of a heading. A slug or a legacy id has the forms of fragment §2, which the id rule
 * does not cover, but neither can hold `:`, so neither can take a viewer id such as `tav:fn-1`.
 */
export function findHeadingId(node: Node): string | undefined {
  const id = readText(node, "id");
  const source = readText(node, "idSource");
  if (
    id !== undefined &&
    id !== "" &&
    !id.includes(":") &&
    (source === "slug" || source === "legacy")
  )
    return id;
  return findNodeId(node);
}

function setNodeId(element: HTMLElement, node: Node): void {
  const id = findNodeId(node);
  if (id !== undefined) element.id = id;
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
    const id = findHeadingId(node);
    if (id !== undefined) heading.id = id;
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
    const element = makeElement("div", "tav-container");
    setNodeId(element, node);
    const label = readText(node, "label");
    if (label !== undefined && label !== "")
      element.append(makeElement("p", "tav-container-label", label));
    appendAll(element, this.buildBlocks(node));
    return element;
  }

  /** A `dataset` or `chart` block, or `undefined` for another block (feature 033). */
  #buildDataBlock(node: Node, params: unknown): HTMLElement[] | undefined {
    const name = readText(node, "name");
    const status = readText(node, "status");
    if ((name !== "dataset" && name !== "chart") || typeof params !== "object" || params === null)
      return undefined;
    const body = Object.fromEntries(Object.entries(params));
    if (name === "chart") {
      // Pins §10: at most 100 charts in a file; a later chart shows its source as a rich block.
      if (this.#context.charts.length >= CHART_LIMIT)
        return [
          this.#buildRichBlock(
            node,
            "The file has more than 100 charts, so this one shows its source.",
          ),
        ];
      const { figure, slot } = buildChartFigure(
        body,
        status === "ok",
        this.#context.datasets,
        this.#context.cellBudget,
      );
      setNodeId(figure, node);
      this.#context.charts.push(slot);
      return [figure];
    }
    if (status !== "ok") return undefined;
    if (body.display === "none") return [];
    const figure = buildDatasetFigure(
      body,
      this.#context.datasetBlocks.get(node) ?? parseBlockData(body, this.#context.cellBudget),
      this.#context.lang,
      DOCUMENT_VIEW_ROWS,
    );
    setNodeId(figure, node);
    return [figure];
  }

  #buildRichBlock(node: Node, reason?: string): HTMLElement {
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
      reason ?? RICH_BLOCK_NOTES[status] ?? RICH_BLOCK_NOTES.unsupported,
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
      const paragraph = makeElement("p");
      appendAll(paragraph, buildInlines(node, this.#context));
      return [paragraph];
    },
    blockquote: (node) => [this.#wrap("blockquote", node)],
    thematicBreak: () => [makeElement("hr")],
    list: (node) => [this.#buildList(node)],
    code: (node) => [this.#buildCode(node)],
    table: (node) => {
      this.#tables += 1;
      return [buildTable(node, this.#context, this.#tables)];
    },
    alert: (node) => [this.#buildAlert(node)],
    container: (node) => [this.#buildContainer(node)],
    richBlock: (node) =>
      this.#buildDataBlock(node, Reflect.get(node, "params")) ?? [this.#buildRichBlock(node)],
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
