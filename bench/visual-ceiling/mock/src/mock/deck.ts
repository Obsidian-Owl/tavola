/**
 * Mock of the SL-33 deck view (views-and-deck §2 to §6 and §8, deck-model §1). It segments the
 * tree into slides, places each block, groups slide items into cells, chooses a layout and draws
 * each slide on the fixed 1280×720 canvas. Count-budget splits (deck-model §2) are not mocked.
 */
import type { Node, Root } from "@tavola/schemas";
import { appendAll } from "../doc/append-all.ts";
import { BlockBuilder, readMarker } from "../doc/build-block.ts";
import type { BuildContext } from "../doc/build-context.ts";
import { makeElement, readChildren, readNumber, readPlainText, readText } from "../doc/read-node.ts";
import { bandMeta, displaySteps, drawTitleBandSlide } from "./expressive.ts";

type ItemKind = "text" | "visual";
interface Item { node: Node; kind: ItemKind; heading?: Node }
interface Cell { heading?: Node; items: Item[]; kind: ItemKind }
interface Slide {
  title: string;
  id?: string;
  layout: string;
  section: boolean;
  items: Item[];
  cellHeadings: boolean;
  cells: Cell[];
  notes: Node[];
  override?: string;
}

/** views-and-deck §3: placement follows the block type alone. */
function placeOf(node: Node): "notes" | ItemKind | "none" {
  switch (node.type) {
    case "paragraph": {
      const kids = readChildren(node);
      return kids.length === 1 && kids[0]?.type === "image" ? "visual" : "notes";
    }
    case "list":
    case "blockquote":
    case "code":
      return "text";
    case "alert":
      return "notes";
    case "table":
    case "richBlock":
      return "visual";
    case "html":
    case "frontmatter":
    case "definition":
      return "none";
    case "footnoteDefinition":
      return "notes";
    default:
      return "text";
  }
}

/** views-and-deck §5 cell rules 1 to 3. */
function formCells(slide: Slide): Cell[] {
  const cells: Cell[] = [];
  let run: Cell | undefined;
  for (const item of slide.items) {
    if (item.heading !== undefined) {
      run = { heading: item.heading, items: [], kind: "text" };
      cells.push(run);
      continue;
    }
    const open = cells.at(-1);
    if (open?.heading !== undefined && slide.cellHeadings) {
      open.items.push(item);
      if (item.kind === "visual") open.kind = "visual";
      continue;
    }
    if (item.kind === "visual") {
      cells.push({ items: [item], kind: "visual" });
      run = undefined;
    } else {
      if (run === undefined || run.kind === "visual" || run.heading !== undefined) {
        run = { items: [], kind: "text" };
        cells.push(run);
      }
      run.items.push(item);
    }
  }
  return cells;
}

function words(node: Node): number {
  return readPlainText(node).split(/\s+/).filter(Boolean).length;
}

/** views-and-deck §5 layout table: the first row that matches wins. */
function chooseLayout(slide: Slide): string {
  const n = slide.cells.length;
  const capacity: Record<string, number> = { focus: 1, split: 2, columns: 3, grid: 4, full: 1, statement: 0, section: 0 };
  if (slide.override !== undefined && capacity[slide.override] === n) return slide.override;
  if (slide.section && n === 0) return "section";
  if (n === 0) return "statement";
  const only = slide.cells[0];
  // pins §14 statement word limit: one text cell of 25 words or fewer, no list, no cell heading.
  if (n === 1 && only?.kind === "text" && only.heading === undefined && only.items.every((i) => i.node.type !== "list") && only.items.reduce((a, i) => a + words(i.node), 0) <= 25) return "statement";
  if (n === 1) return "focus";
  if (n === 2) return "split";
  if (n === 3) return "columns";
  if (n === 4) return "grid";
  return "grid";
}

/** views-and-deck §2: slide boundaries, with the title slide from the front matter. */
export function segment(tree: Root, fields: Record<string, unknown>): { titleSlide: { title: string; subtitle?: string; meta?: string }; slides: Slide[] } {
  const deck = (fields.deck ?? {}) as Record<string, unknown>;
  const level = typeof deck["slide-level"] === "number" ? deck["slide-level"] : 2;
  const title = typeof fields.title === "string" ? fields.title : "";
  const authors = Array.isArray(fields.authors) ? (fields.authors as { name?: string }[]).map((a) => a.name).filter(Boolean).join(", ") : "";
  const meta = [authors, typeof fields.date === "string" ? fields.date : ""].filter((s) => s !== "").join(" · ");
  const slides: Slide[] = [];
  let current: Slide | undefined;
  const titleNotes: Node[] = [];
  const add = (node: Node, kind: ItemKind): void => {
    if (current === undefined) {
      current = { title, layout: "", section: false, items: [], cellHeadings: false, cells: [], notes: [] };
      slides.push(current);
    }
    current.items.push({ node, kind });
  };
  for (const node of readChildren(tree)) {
    if (node.type === "heading") {
      const depth = readNumber(node, "depth") ?? 1;
      // Row 2: the first level 1 heading that repeats the title joins the title slide.
      if (depth === 1 && slides.length === 0 && readPlainText(node).trim() === title.trim()) continue;
      if (depth <= level) {
        current = { title: readPlainText(node), id: readText(node, "id"), layout: "", section: depth < level, items: [], cellHeadings: false, cells: [], notes: [] };
        slides.push(current);
        continue;
      }
      if (depth === level + 1 && current !== undefined) {
        current.items.push({ node, kind: "text", heading: node });
        current.cellHeadings = true;
        continue;
      }
      add(node, "text");
      continue;
    }
    if (node.type === "thematicBreak") {
      if (current !== undefined) {
        current = { title: current.title, id: current.id, layout: "", section: false, items: [], cellHeadings: false, cells: [], notes: [] };
        slides.push(current);
      }
      continue;
    }
    if (node.type === "container" && readText(node, "name") === "toc") continue; // §5: the deck leaves out a toc
    if (node.type === "container" && readText(node, "name") === "grid" && readText(node, "status") === "ok") {
      // §5: each card or grid cell becomes one slide cell.
      const children = readChildren(node);
      const depths = children.filter((c) => c.type === "heading").map((c) => readNumber(c, "depth") ?? 6);
      const cardLevel = depths.length > 0 ? Math.min(...depths) : undefined;
      for (const child of children) {
        if (cardLevel !== undefined && child.type === "heading" && readNumber(child, "depth") === cardLevel) {
          add(child, "text");
          if (current !== undefined) {
            current.items.at(-1)!.heading = child;
            current.cellHeadings = true;
          }
        } else {
          const p = placeOf(child);
          if (p === "notes") current?.notes.push(child);
          else if (p !== "none") add(child, p);
        }
      }
      continue;
    }
    const marker = readMarker(node);
    if (marker !== undefined) {
      if (marker.layout !== undefined && current !== undefined) current.override = marker.layout;
      if (marker.view === "slide" || marker.view === "slide-only") for (const child of marker.rest) add(child, placeOf(child) === "visual" ? "visual" : "text");
      else if (marker.view === "notes-only") (current?.notes ?? titleNotes).push(...marker.rest);
      continue;
    }
    const place = placeOf(node);
    if (place === "notes") (current?.notes ?? titleNotes).push(node);
    else if (place !== "none") add(node, place);
  }
  for (const slide of slides) {
    slide.cells = formCells(slide);
    slide.layout = chooseLayout(slide);
  }
  return { titleSlide: { title, subtitle: typeof fields.description === "string" ? fields.description : undefined, meta: meta || undefined }, slides };
}

/** deck-model §1 region geometry (x, y, w, h) on the 1280×720 canvas. */
const REGIONS: Record<string, [number, number, number, number][]> = {
  focus: [[48, 160, 1184, 512]],
  "split-tv": [[48, 160, 384, 512], [464, 160, 768, 512]],
  "split-same": [[48, 160, 576, 512], [656, 160, 576, 512]],
  columns: [[48, 160, 376, 512], [452, 160, 376, 512], [856, 160, 376, 512]],
  grid: [[48, 160, 576, 240], [656, 160, 576, 240], [48, 432, 576, 240], [656, 432, 576, 240]],
  full: [[0, 96, 1280, 576]],
};

function region(cls: string, [x, y, w, h]: [number, number, number, number]): HTMLElement {
  const r = makeElement("div", `tav-region ${cls}`);
  r.style.left = `${x}px`;
  r.style.top = `${y}px`;
  r.style.width = `${w}px`;
  r.style.height = `${h}px`;
  return r;
}

/** pins §14: the renderer measures fit and shrinks text only within the shrink steps. */
function shrink(el: HTMLElement, steps: number[]): void {
  for (const size of steps) {
    el.style.fontSize = `${size}px`;
    if (el.scrollHeight <= el.clientHeight + 4 && el.scrollWidth <= el.clientWidth + 4) return;
  }
}

export interface DeckView { slides: HTMLElement[]; destroy(): void }

/** views-and-deck §8 deck view rules: slide semantics, live region, keys, narrow list, no transitions. */
export function renderDeck(host: HTMLElement, tree: Root, fields: Record<string, unknown>, context: BuildContext, onDocView: () => void): DeckView {
  const builder = new BlockBuilder(context);
  const { titleSlide, slides } = segment(tree, fields);
  const theme = context.rich.theme;
  const total = slides.length + 1;
  const deck = makeElement("div", "tav-deck");
  const live = makeElement("div", "tav-live");
  live.setAttribute("aria-live", "polite");
  const stage = makeElement("div", "tav-stage");
  const elements: HTMLElement[] = [];
  const titleSteps = [theme.deckTitle, Math.round(theme.deckTitle * 0.875), Math.max(36, Math.round(theme.deckTitle * 0.75))];
  const bodySteps = [theme.deckBody, Math.round(theme.deckBody * 0.875), Math.max(theme.deckMin, 24)];
  const makeSlide = (k: number, title: string, layout: string, id: string | undefined): { slide: HTMLElement; canvas: HTMLElement } => {
    const slide = makeElement("section", `tav-slide tav-layout-${layout}`);
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.ariaLabel = `Slide ${k} of ${total}: ${title}`;
    if (id !== undefined) slide.dataset.id = id;
    const frame = makeElement("div", "tav-slide-frame");
    const canvas = makeElement("div", "tav-canvas");
    frame.append(canvas);
    slide.append(frame);
    return { slide, canvas };
  };
  // Title slide (deck-model §1 `title` layout).
  if (EXP_X) {
    // EXP-23 exploratory items 3 and 6: the title slide is the title band (X2: the cover on its right half), with the band's metadata line.
    const { slide, canvas } = makeSlide(1, titleSlide.title, "title", undefined);
    const boxes = drawTitleBandSlide(slide, canvas, fields, context, region);
    const t = region("tav-region-title", boxes[0]);
    const h = makeElement("h1", "tav-slide-title", titleSlide.title);
    h.tabIndex = -1;
    t.append(h);
    canvas.append(t);
    if (titleSlide.subtitle !== undefined) {
      const s = region("tav-region-subtitle", boxes[1]);
      s.append(makeElement("p", undefined, titleSlide.subtitle));
      canvas.append(s);
    }
    const meta = bandMeta(fields, context.rich.lang);
    if (meta !== undefined) {
      const m = region("tav-region-meta", boxes[2]);
      m.append(makeElement("p", undefined, meta));
      canvas.append(m);
    }
    elements.push(slide);
  } else {
    const { slide, canvas } = makeSlide(1, titleSlide.title, "title", undefined);
    const t = region("tav-region-title", [96, 200, 1088, 160]);
    const h = makeElement("h1", "tav-slide-title", titleSlide.title);
    h.tabIndex = -1;
    t.append(h);
    canvas.append(t);
    if (titleSlide.subtitle !== undefined) {
      const s = region("tav-region-subtitle", [96, 380, 1088, 80]);
      s.append(makeElement("p", undefined, titleSlide.subtitle));
      canvas.append(s);
    }
    if (titleSlide.meta !== undefined) {
      const m = region("tav-region-meta", [96, 480, 1088, 64]);
      m.append(makeElement("p", undefined, titleSlide.meta));
      canvas.append(m);
    }
    elements.push(slide);
  }
  slides.forEach((s, index) => {
    const k = index + 2;
    const { slide, canvas } = makeSlide(k, s.title, s.layout, s.id);
    const titleBox = s.layout === "section" ? [96, 260, 1088, 200] : s.layout === "statement" ? [96, 220, 1088, 160] : s.layout === "full" ? [48, 24, 1184, 64] : [48, 40, 1184, 96];
    const t = region("tav-region-title", titleBox as [number, number, number, number]);
    const h = makeElement("h2", "tav-slide-title", s.title);
    h.tabIndex = -1;
    t.append(h);
    canvas.append(t);
    let boxes: [number, number, number, number][] = [];
    let cells = s.cells;
    if (s.layout === "statement") {
      boxes = s.cells.length > 0 ? [[96, 400, 1088, 120]] : [];
    } else if (s.layout === "split") {
      const kinds = new Set(s.cells.map((c) => c.kind));
      if (kinds.size === 2) {
        // §5: in a text-and-visual split, the text cell takes left and the visual takes right.
        boxes = REGIONS["split-tv"]!;
        cells = [...s.cells].sort((a, b) => (a.kind === "text" ? -1 : 1) - (b.kind === "text" ? -1 : 1));
      } else boxes = REGIONS["split-same"]!;
    } else boxes = REGIONS[s.layout] ?? [];
    cells.forEach((cell, i) => {
      const box = boxes[i];
      if (box === undefined) return;
      const r = region(`tav-region-cell tav-cell-${cell.kind}`, box);
      if (cell.heading !== undefined) r.append(makeElement("h3", "tav-cell-heading", readPlainText(cell.heading)));
      for (const item of cell.items) appendAll(r, builder.buildBlock(item.node));
      canvas.append(r);
    });
    // deck-model §1: the footer holds the slide number.
    const foot = region("tav-region-footer", [1136, 680, 96, 24]);
    foot.textContent = String(k);
    canvas.append(foot);
    // views-and-deck §8 narrow screens: the notes show under each slide.
    if (s.notes.length > 0) {
      const notes = makeElement("div", "tav-slide-notes");
      notes.append(makeElement("p", "tav-notes-label", "Notes"));
      for (const n of s.notes) appendAll(notes, builder.buildBlock(n));
      slide.append(notes);
    }
    elements.push(slide);
  });
  stage.append(...elements);
  const toDoc = makeElement("button", "tav-button tav-doc-control", "Open the doc view");
  toDoc.type = "button";
  toDoc.addEventListener("click", onDocView);
  deck.append(toDoc, stage, live);
  host.replaceChildren(deck);
  let current = 0;
  const fit = (): void => {
    const narrow = window.innerWidth < 600;
    deck.classList.toggle("tav-deck-list", narrow);
    for (const slide of elements) {
      const frame = slide.querySelector<HTMLElement>(".tav-slide-frame")!;
      const canvas = slide.querySelector<HTMLElement>(".tav-canvas")!;
      // §6: the canvas scales uniformly with transform: scale(), with empty bands where the screen is not 16:9.
      const w = narrow ? frame.clientWidth : window.innerWidth;
      const h = narrow ? (frame.clientWidth * 720) / 1280 : window.innerHeight;
      const scale = Math.min(w / 1280, h / 720);
      canvas.style.transform = `scale(${scale})`;
      if (narrow) frame.style.height = `${720 * scale}px`;
      else {
        frame.style.height = "";
        canvas.style.left = `${(w - 1280 * scale) / 2}px`;
        canvas.style.top = `${(h - 720 * scale) / 2}px`;
      }
    }
    elements.forEach((slide, i) => (slide.hidden = !narrow && i !== current));
  };
  const go = (index: number): void => {
    current = Math.max(0, Math.min(elements.length - 1, index));
    fit();
    const slide = elements[current]!;
    live.textContent = slide.ariaLabel ?? "";
    slide.querySelector<HTMLElement>(".tav-slide-title")?.focus({ preventScroll: true });
    // browser §7: the URL fragment holds the id of the slide heading.
    const id = slide.dataset.id;
    if (id !== undefined && location.protocol !== "file:") history.replaceState(null, "", `#${id}`);
  };
  const onKey = (event: KeyboardEvent): void => {
    if (window.innerWidth < 600) return;
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, " ": 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 };
    if (event.key in step) go(current + (step[event.key] ?? 0));
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(elements.length - 1);
    else return;
    event.preventDefault();
  };
  document.addEventListener("keydown", onKey);
  window.addEventListener("resize", fit);
  fit();
  // Fit text after layout: titles and body regions shrink within the pins §14 steps.
  requestAnimationFrame(() => {
    for (const slide of elements) {
      const wasHidden = slide.hidden;
      slide.hidden = false;
      // AUDIT (EXP-23 FR-009): the title slide used to start at 1.25 × size.deck-title (70 px). pins §14 has one
      // Title size, so every slide title now starts at size.deck-title.
      const steps = titleSteps;
      for (const t of slide.querySelectorAll<HTMLElement>(".tav-region-title")) shrink(t, steps);
      // EXP-23 exploratory item 2: the title slide title starts at size.display, then the same shrink steps.
      if (EXP_X && slide === elements[0]) for (const t of slide.querySelectorAll<HTMLElement>(".tav-region-title")) shrink(t, displaySteps(theme));
      for (const r of slide.querySelectorAll<HTMLElement>(".tav-cell-text")) shrink(r, bodySteps);
      slide.hidden = wasHidden;
    }
  });
  return {
    slides: elements,
    destroy: () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", fit);
    },
  };
}
