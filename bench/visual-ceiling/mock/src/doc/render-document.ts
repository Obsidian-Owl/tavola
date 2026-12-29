import { appendAll } from "./append-all.ts";
import type { Node, Root } from "@tavola/schemas";
import { BlockBuilder } from "./build-block.ts";
import type { BuildContext } from "./build-context.ts";
import { buildContents, findContentsEntries, watchCurrentSection } from "./build-contents.ts";
import { makeElement, readChildren, readPlainText, readText } from "./read-node.ts";
import type { RichContext } from "../mock/rich.ts";
import { buildTitleBand, coverUrl } from "../mock/expressive.ts";

/** What `renderDocument` needs: the tree, and a `blob:` URL for each checked raster asset (FR-008). */
export interface RenderInput {
  tree: Root;
  imageUrls: ReadonlyMap<string, string>;
  rich: RichContext;
}

/** A shown document. `destroy` removes its listeners. */
export interface RenderedDocument {
  title: string;
  destroy(): void;
}

export function findFields(tree: Root): Record<string, unknown> {
  const front = readChildren(tree).find((node) => node.type === "frontmatter");
  const fields: unknown = front === undefined ? undefined : Reflect.get(front, "fields");
  return typeof fields === "object" && fields !== null && !Array.isArray(fields)
    ? Object.fromEntries(Object.entries(fields))
    : {};
}

export function buildContext(tree: Root, imageUrls: ReadonlyMap<string, string>, rich: RichContext): BuildContext {
  const definitions = new Map<string, string>();
  const footnoteDefinitions = new Map<string, Node>();
  const headingIds = new Set<string>();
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
    rich,
    contents: findContentsEntries(tree),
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

/** The article: each block, the description under the H1 (format §6 rule 6) and the notes. */
function buildArticle(
  tree: Root,
  fields: Record<string, unknown>,
  context: BuildContext,
): HTMLElement {
  const builder = new BlockBuilder(context);
  const article = makeElement("article", "tav-doc");
  if (typeof fields.lang === "string") article.lang = fields.lang;
  const description =
    typeof fields.description === "string"
      ? makeElement("p", "tav-description", fields.description)
      : undefined;
  for (const node of readChildren(tree)) {
    appendAll(article, builder.buildBlock(node));
    if (description !== undefined && description.parentNode === null && isTopHeading(node))
      article.append(description);
  }
  if (description !== undefined && description.parentNode === null) article.prepend(description);
  const notes = buildFootnotes(builder, context);
  if (notes !== undefined) article.append(notes);
  return article;
}

/**
 * Show a parsed document as the doc view in `element` (FR-001). It builds the DOM with
 * `createElement` and `textContent` only, so no file text reaches an HTML sink.
 */
export function renderDocument(element: HTMLElement, input: RenderInput): RenderedDocument {
  const fields = findFields(input.tree);
  const article = buildArticle(input.tree, fields, buildContext(input.tree, input.imageUrls, input.rich));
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
  // EXP-23 exploratory items 3 and 6: the title band (with the cover in X2) above the layout.
  if (EXP_X) {
    const cover = input.rich.tier === "X2" ? coverUrl(fields, input.imageUrls) : undefined;
    buildTitleBand(layout, article, fields, input.rich.lang, cover, entries.length > 0);
  }
  const topHeading = readChildren(input.tree).find((node) => isTopHeading(node));
  const title =
    typeof fields.title === "string"
      ? fields.title
      : topHeading === undefined
        ? ""
        : readPlainText(topHeading);
  return { title, destroy: watchCurrentSection(article, [panel, toggle]) };
}
