import { appendAll } from "./append-all.ts";
import type { Node, Root } from "@tavola/schemas";
import { BlockBuilder } from "./build-block.ts";
import type { BuildContext } from "./build-context.ts";
import { buildContents, findContentsEntries, watchCurrentSection } from "./build-contents.ts";
import { makeElement, readChildren, readPlainText, readText } from "./read-node.ts";
import {
  buildCellBudget,
  type CellBudget,
  type ChartData,
  parseBlockData,
  showChartFailures,
  startCharts,
} from "../chart/draw-charts.ts";
import type { ChartThemes } from "@tavola/chart";

/** What `renderDocument` needs: the tree, and a `blob:` URL for each checked raster asset (FR-008). */
export interface RenderInput {
  tree: Root;
  imageUrls: ReadonlyMap<string, string>;
  /** The frame bundle of `chart.js`. Without it, charts show the failure display. */
  chartBundle?: string;
  /** The chart theme objects of the file. Default: the colours of the built-in `tavola` theme (feature 033 FR-010). */
  chartThemes?: ChartThemes;
  /** Draw the title band of feature 031 FR-010: the theme sets `color.title-band`. */
  titleBand?: boolean;
}

/** A shown document. `destroy` removes its listeners. */
export interface RenderedDocument {
  title: string;
  destroy(): void;
}

function findFields(tree: Root): Record<string, unknown> {
  const front = readChildren(tree).find((node) => node.type === "frontmatter");
  const fields: unknown = front === undefined ? undefined : Reflect.get(front, "fields");
  return typeof fields === "object" && fields !== null && !Array.isArray(fields)
    ? Object.fromEntries(Object.entries(fields))
    : {};
}

/** The read data of each `dataset` block with status ok, by its node and by its id. */
function findDatasets(
  tree: Root,
  budget: CellBudget,
): Pick<BuildContext, "datasets" | "datasetBlocks"> {
  const datasets = new Map<string, ChartData>();
  const datasetBlocks = new WeakMap<Node, ChartData>();
  const visit = (node: Node): void => {
    const params: unknown = Reflect.get(node, "params");
    const isDataset = node.type === "richBlock" && readText(node, "name") === "dataset";
    if (isDataset && typeof params === "object" && params !== null) {
      const id: unknown = Reflect.get(params, "id");
      // A dataset that fails its schema still holds its id, so a chart names the real fault.
      const isValid = readText(node, "status") === "ok";
      const read: ChartData = isValid
        ? parseBlockData(Object.fromEntries(Object.entries(params)), budget)
        : { reason: "The dataset does not match the dataset schema." };
      if (isValid) datasetBlocks.set(node, read);
      // The first block with an id wins.
      if (typeof id === "string" && !datasets.has(id)) datasets.set(id, read);
    }
    for (const child of readChildren(node)) visit(child);
  };
  visit(tree);
  return { datasets, datasetBlocks };
}

function buildContext(
  tree: Root,
  imageUrls: ReadonlyMap<string, string>,
  lang: string,
): BuildContext {
  const definitions = new Map<string, string>();
  const footnoteDefinitions = new Map<string, Node>();
  const headingIds = new Set<string>();
  const cellBudget = buildCellBudget();
  const visit = (node: Node): void => {
    const label = readText(node, "identifier") ?? "";
    // The first definition of a label wins (CommonMark §4.7).
    if (node.type === "definition" && !definitions.has(label))
      definitions.set(label, readText(node, "url") ?? "");
    if (node.type === "footnoteDefinition" && !footnoteDefinitions.has(label))
      footnoteDefinitions.set(label, node);
    if (node.type === "heading") headingIds.add(readText(node, "id") ?? "");
    for (const child of readChildren(node)) visit(child);
  };
  visit(tree);
  return {
    definitions,
    footnoteDefinitions,
    footnoteNumbers: new Map(),
    footnoteLabels: [],
    headingIds,
    imageUrls,
    lang,
    ...findDatasets(tree, cellBudget),
    cellBudget,
    charts: [],
  };
}

/** The notes at the end: each referenced footnote in number order, with a link back (FR-004). */
function buildFootnotes(builder: BlockBuilder, context: BuildContext): HTMLElement | undefined {
  if (context.footnoteNumbers.size === 0) return undefined;
  const section = makeElement("section", "tav-footnotes");
  section.ariaLabel = "Notes";
  const list = makeElement("ol");
  // A note can reference another note, so the list grows while it is built.
  for (let number = 1; number <= context.footnoteNumbers.size; number++) {
    const label = context.footnoteLabels[number - 1] ?? "";
    const definition = context.footnoteDefinitions.get(label);
    const note = makeElement("li");
    note.id = `tav:fn-${number}`;
    if (definition !== undefined) appendAll(note, builder.buildBlocks(definition));
    const back = makeElement("a", "tav-footnote-back", "↩");
    back.href = `#tav:fnref-${number}`;
    back.ariaLabel = `Back to the reference of note ${number}`;
    note.append(back);
    list.append(note);
  }
  section.append(makeElement("h2", "tav-footnotes-title", "Notes"), list);
  return section;
}

function isTopHeading(node: Node): boolean {
  return node.type === "heading" && Reflect.get(node, "depth") === 1;
}

/** The title header: the H1, the description and the date (format §6 rule 6, feature 031 FR-010). */
function buildTitle(
  heading: readonly globalThis.Node[],
  fields: Record<string, unknown>,
  hasBand: boolean,
): HTMLElement {
  const header = makeElement("header", hasBand ? "tav-title tav-title-band" : "tav-title");
  appendAll(header, heading);
  if (typeof fields.description === "string")
    header.append(makeElement("p", "tav-description", fields.description));
  if (typeof fields.date === "string") {
    const date = makeElement("time", undefined, fields.date);
    date.dateTime = fields.date;
    header.append(date);
  }
  return header;
}

/** The article: each block, the title header at the first H1 and the notes. */
function buildArticle(
  tree: Root,
  fields: Record<string, unknown>,
  context: BuildContext,
  hasBand: boolean,
): HTMLElement {
  const builder = new BlockBuilder(context);
  const article = makeElement("article", "tav-doc");
  if (typeof fields.lang === "string") article.lang = fields.lang;
  let hasTitle = false;
  for (const node of readChildren(tree)) {
    if (!hasTitle && isTopHeading(node)) {
      hasTitle = true;
      article.append(buildTitle(builder.buildBlock(node), fields, hasBand));
    } else {
      appendAll(article, builder.buildBlock(node));
    }
  }
  if (!hasTitle && typeof fields.description === "string")
    article.prepend(makeElement("p", "tav-description", fields.description));
  const notes = buildFootnotes(builder, context);
  if (notes !== undefined) article.append(notes);
  return article;
}

/**
 * The document language as a locale that `Intl` accepts, or "" for the default. A tag that the
 * schema allows but `Intl` rejects, such as `en-a`, would throw in every number and sort.
 */
export function toLocale(value: unknown): string {
  if (typeof value !== "string" || value === "") return "";
  try {
    return Intl.getCanonicalLocales(value)[0] ?? "";
  } catch {
    return "";
  }
}

/**
 * Show a parsed document as the doc view in `element` (FR-001). It builds the DOM with
 * `createElement` and `textContent` only, so no file text reaches an HTML sink.
 */
export function renderDocument(element: HTMLElement, input: RenderInput): RenderedDocument {
  const fields = findFields(input.tree);
  const lang = toLocale(fields.lang);
  const context = buildContext(input.tree, input.imageUrls, lang);
  const article = buildArticle(input.tree, fields, context, input.titleBand === true);
  const entries = findContentsEntries(input.tree);
  const panel = buildContents(entries, "tav-contents-panel");
  const toggle = makeElement("details", "tav-contents-toggle");
  toggle.append(
    makeElement("summary", undefined, "Contents"),
    buildContents(entries, "tav-contents-inline"),
  );
  panel.hidden = entries.length === 0;
  toggle.hidden = entries.length === 0;
  const main = makeElement("div", "tav-main");
  main.append(toggle, article);
  const layout = makeElement("div", "tav-layout");
  layout.append(panel, main);
  element.replaceChildren(layout);
  const topHeading = readChildren(input.tree).find((node) => isTopHeading(node));
  const title =
    typeof fields.title === "string"
      ? fields.title
      : topHeading === undefined
        ? ""
        : readPlainText(topHeading);
  const stopSections = watchCurrentSection(article, [panel, toggle]);
  if (input.chartBundle === undefined) showChartFailures(context.charts, lang === "" ? "en" : lang);
  const stopCharts =
    context.charts.length === 0 || input.chartBundle === undefined
      ? () => undefined
      : startCharts(context.charts, {
          bundle: input.chartBundle,
          lang: lang === "" ? "en" : lang,
          host: element,
          ...(input.chartThemes === undefined ? {} : { themes: input.chartThemes }),
        });
  return {
    title,
    destroy: () => {
      stopSections();
      stopCharts();
    },
  };
}
