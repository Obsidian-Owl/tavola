/**
 * Rich and layout blocks of the mock (components §3 to §7, layout-blocks §2 to §5, scene-format §6).
 * Every element is made with createElement and textContent (components §6).
 */
import { type CompiledChart, compileChart, runChart } from "./chart.ts";
import { type Table, buildTable, compareValues, formatCell } from "./data.ts";
import { diagramOutline, diagramScene } from "./diagram.ts";
import { extensionFor, runExtension } from "./extension.ts";
import { drawScene } from "./scene.ts";
import { type Theme, contextOf, cssFontList } from "./theme.ts";

export interface RichContext {
  theme: Theme;
  scheme: "light" | "dark";
  lang: string;
  view: "doc" | "deck";
  tier: "T1" | "T2" | "X1" | "X2";
  datasets: Map<string, Table>;
  jobs: (() => Promise<void>)[];
  notes: string[];
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls !== undefined) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** The caption of a block: its title and description (components §8 short alternative). */
function caption(title: string | undefined, description: string | undefined): HTMLElement {
  const cap = el("figcaption");
  if (title !== undefined) cap.append(el("span", "tav-rich-block-title", title));
  if (description !== undefined) cap.append(el("span", "tav-rich-block-description", description));
  return cap;
}

/** A plain table from strings, for "Show data" and the placeholder (components §4, §7). */
function simpleTable(columns: string[], rows: string[][], numeric: boolean[]): HTMLElement {
  const table = el("table");
  const head = el("thead");
  const hr = el("tr");
  columns.forEach((c, i) => {
    const th = el("th", numeric[i] ? "tav-align-right" : undefined);
    th.scope = "col";
    const button = el("button", "tav-sort", c);
    button.type = "button";
    th.append(button);
    hr.append(th);
  });
  head.append(hr);
  const body = el("tbody");
  for (const r of rows) {
    const tr = el("tr");
    r.forEach((v, i) => tr.append(el("td", numeric[i] ? "tav-align-right" : undefined, v)));
    body.append(tr);
  }
  table.append(head, body);
  addSort(table, columns.map((_, i) => (a: string, b: string) => (numeric[i] ? Number.parseFloat(a.replace(/[^0-9.-]/g, "")) - Number.parseFloat(b.replace(/[^0-9.-]/g, "")) : a.localeCompare(b))));
  const scroll = el("div", "tav-table-scroll");
  scroll.tabIndex = 0;
  scroll.append(table);
  return scroll;
}

/** components §3 Display: presses cycle low to high, high to low, and file order; the sort is stable. */
function addSort(table: HTMLTableElement, compare: ((a: string, b: string) => number)[], rowCompare?: (a: number, b: number, col: number) => number): void {
  const body = table.tBodies[0];
  if (body === undefined) return;
  const original = [...body.rows];
  original.forEach((r, i) => (r.dataset.index = String(i)));
  const headers = [...(table.tHead?.rows[0]?.cells ?? [])];
  headers.forEach((th, col) => {
    th.ariaSort = "none";
    th.querySelector("button")?.addEventListener("click", () => {
      const next = th.ariaSort === "ascending" ? "descending" : th.ariaSort === "descending" ? "none" : "ascending";
      for (const h of headers) h.ariaSort = "none";
      th.ariaSort = next;
      let rows = [...original];
      if (next !== "none") {
        rows = rows.toSorted((a, b) => {
          const r = rowCompare !== undefined ? rowCompare(Number(a.dataset.index), Number(b.dataset.index), col) : (compare[col] ?? (() => 0))(a.cells[col]?.textContent ?? "", b.cells[col]?.textContent ?? "");
          return next === "ascending" ? r : -r;
        });
      }
      body.replaceChildren(...rows);
    });
  });
}

/** "Show data" (components §4) and "Show text" (components §9): closed disclosures in the doc view (views-and-deck §8). */
function disclosure(label: string, content: HTMLElement): HTMLElement {
  const d = el("details", "tav-show");
  d.append(el("summary", undefined, label), content);
  return d;
}

const DOC_ROWS = 25; // pins §10: rows of a table in the doc view

/** components §3: a dataset block shows as a sortable table with its caption. */
export function buildDataset(table: Table, ctx: RichContext): HTMLElement {
  const figure = el("figure", "tav-dataset");
  figure.id = table.id;
  const t = el("table");
  const cap = el("caption");
  const capBox = el("div", "tav-caption");
  capBox.append(el("span", "tav-rich-block-title", table.title));
  if (table.description !== undefined) capBox.append(el("span", "tav-rich-block-description", table.description));
  if (table.source !== undefined) capBox.append(el("span", "tav-rich-block-description", `Source: ${table.source}`));
  cap.append(capBox);
  t.append(cap);
  const numeric = table.columns.map((c) => c.type === "number" || c.type === "integer");
  const head = el("thead");
  const hr = el("tr");
  const panel = el("div", "tav-detail");
  panel.hidden = true;
  const showPanel = (anchor: HTMLElement, lines: string[]): void => {
    panel.replaceChildren(...lines.map((l, i) => el("div", i === 0 ? "tav-detail-title" : "tav-detail-line", l)));
    panel.hidden = false;
    const fr = figure.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    panel.style.left = `${Math.min(ar.left - fr.left, fr.width - panel.offsetWidth)}px`;
    panel.style.top = `${ar.top - fr.top - panel.offsetHeight - 6}px`;
  };
  const hidePanel = (): void => { panel.hidden = true; };
  table.columns.forEach((c, i) => {
    const th = el("th", numeric[i] ? "tav-align-right" : undefined);
    th.scope = "col";
    const b = el("button", "tav-sort", c.title);
    b.type = "button";
    th.append(b);
    // components §3: a column header shows its title, type and description.
    const lines = [c.title, `Type: ${c.type}`, ...(c.description !== undefined ? [c.description] : [])];
    for (const ev of ["pointerenter", "focus"]) b.addEventListener(ev, () => showPanel(th, lines));
    for (const ev of ["pointerleave", "blur"]) b.addEventListener(ev, hidePanel);
    hr.append(th);
  });
  head.append(hr);
  const body = el("tbody");
  const collator = new Intl.Collator(ctx.lang);
  const first = table.columns[0];
  table.rows.forEach((row, r) => {
    const tr = el("tr");
    if (r >= DOC_ROWS) tr.hidden = true;
    row.forEach((v, i) => {
      const column = table.columns[i]!;
      const td = el("td", numeric[i] ? "tav-align-right" : undefined, formatCell(v, table.raw[r]?.[i] ?? "", column, ctx.lang));
      td.tabIndex = -1;
      // components §3: hover or focus on a cell shows the first value of its row, the column title and the value.
      const lines = [`${formatCell(row[0] ?? null, table.raw[r]?.[0] ?? "", first!, ctx.lang)} — ${column.title}: ${td.textContent}`];
      for (const ev of ["pointerenter", "focus"]) td.addEventListener(ev, () => showPanel(td, lines));
      for (const ev of ["pointerleave", "blur"]) td.addEventListener(ev, hidePanel);
      tr.append(td);
    });
    body.append(tr);
  });
  t.append(head, body);
  addSort(t, [], (a, b, col) => compareValues(table.rows[a]?.[col] ?? null, table.rows[b]?.[col] ?? null, table.columns[col]!, collator));
  const scroll = el("div", "tav-table-scroll");
  scroll.tabIndex = 0;
  scroll.role = "region";
  scroll.ariaLabel = table.title;
  scroll.append(t);
  const controls = el("div", "tav-controls");
  if (table.rows.length > DOC_ROWS) {
    const more = el("button", "tav-button", `Show all ${table.rows.length.toLocaleString(ctx.lang)} rows`);
    more.type = "button";
    more.addEventListener("click", () => { for (const tr of body.rows) tr.hidden = false; more.remove(); });
    controls.append(more);
  }
  const copy = el("button", "tav-button", "Copy as CSV");
  copy.type = "button";
  copy.addEventListener("click", () => {
    // components §3: quote each field, double each quote, and guard formula starters (C69).
    const q = (s: string, type: string): string => {
      const guarded = type === "string" && /^[=+\-@\t\r\n＝＋－＠]/.test(s) ? `'${s}` : s;
      return `"${guarded.replaceAll('"', '""')}"`;
    };
    const lines = [table.columns.map((c) => q(c.name, "string")).join(","), ...table.raw.map((r) => r.map((v, i) => q(v, table.columns[i]?.type ?? "string")).join(","))];
    void navigator.clipboard?.writeText(lines.join("\r\n"));
  });
  controls.append(copy);
  figure.append(scroll, controls, panel);
  return figure;
}

/** layout-blocks §5: a kpi block is one row of tiles; tone only adds a colour beside the change text. */
export function buildKpi(params: Record<string, unknown>, id: string | undefined): HTMLElement {
  const figure = el("figure", "tav-kpi");
  if (id !== undefined) figure.id = id;
  const title = typeof params.title === "string" ? params.title : undefined;
  const description = typeof params.description === "string" ? params.description : undefined;
  if (title !== undefined || description !== undefined) figure.append(caption(title, description));
  const list = el("ul", "tav-kpi-tiles");
  const tiles = Array.isArray(params.tiles) ? (params.tiles as Record<string, unknown>[]) : [];
  list.dataset.count = String(tiles.length);
  for (const tile of tiles) {
    const li = el("li", "tav-kpi-tile");
    li.append(el("span", "tav-kpi-label", String(tile.label ?? "")));
    li.append(el("span", "tav-kpi-value", String(tile.value ?? "")));
    if (typeof tile.change === "string") {
      const change = el("span", "tav-kpi-change", tile.change);
      if (typeof tile.tone === "string") change.dataset.tone = tile.tone;
      li.append(change);
    } else if (typeof tile.tone === "string") li.dataset.tone = tile.tone;
    list.append(li);
  }
  figure.append(list);
  return figure;
}

function sizeFor(figure: HTMLElement, ctx: RichContext, type: string): { width: number; height: number; label: number } {
  const width = Math.max(240, Math.floor(figure.clientWidth || 600));
  // pins §14: chart labels are 24 px in the deck; the doc view uses a fixed label size (viewer default).
  // AUDIT (EXP-23 FR-009): was 22 px, below the 24 px chart label minimum of pins §14.
  if (ctx.view === "deck") return { width, height: Math.max(200, Math.floor(figure.clientHeight || 420)), label: 24 };
  const narrow = window.innerWidth < 600;
  const label = narrow ? 11 : 12.5;
  const height = type === "pie" || type === "donut" ? (narrow ? 240 : 300) : narrow ? 240 : width < 420 ? 220 : 320;
  return { width, height, label };
}

function fontsOf(theme: Theme) {
  return { body: theme.fonts.body.join(", "), heading: theme.fonts.heading.join(", "), mono: theme.fonts.mono.join(", ") };
}

/** components §4: a chart shows its title and description at once, then its scene, then "Show data". */
export function buildChart(params: Record<string, unknown>, id: string | undefined, ctx: RichContext): HTMLElement {
  const figure = el("figure", "tav-chart");
  if (id !== undefined) figure.id = id;
  const title = String(params.title ?? "Chart");
  const description = typeof params.description === "string" ? params.description : undefined;
  const plot = el("div", "tav-plot");
  figure.append(caption(title, description), plot);
  let table: Table | undefined;
  if (typeof params.data === "string") table = ctx.datasets.get(params.data);
  else if (typeof params.data === "object" && params.data !== null) table = buildTable(params.data as Record<string, unknown>, `${id}-data`, title);
  if (table === undefined) {
    plot.append(el("p", "tav-rich-block-note", "The viewer cannot show this chart: its dataset is not in the file."));
    return figure;
  }
  const resolved = table;
  ctx.jobs.push(async () => {
    let compiled: CompiledChart;
    try {
      compiled = compileChart(params, resolved, ctx.theme, ctx.scheme, sizeFor(plot, ctx, String(params.type)), ctx.lang);
      const scene = await runChart(compiled, ctx.theme, ctx.scheme);
      const kind = String(params.type);
      plot.append(drawScene(scene, { colours: contextOf(ctx.theme, ctx.scheme), fonts: fontsOf(ctx.theme), label: `${title}. ${description ?? ""}`, roledescription: `${kind === "donut" ? "donut" : kind} chart`, guide: kind === "line" || kind === "area" }));
      if (ctx.view === "doc") figure.append(disclosure("Show data", simpleTable(compiled.table.columns, compiled.table.rows, compiled.table.numeric)));
    } catch (error) {
      plot.append(el("p", "tav-rich-block-note", `The viewer cannot show this chart: ${(error as Error).message}`));
    }
  });
  return figure;
}

/** components §5: a mermaid block draws as a scene; its outline is the long text alternative ("Show text"). */
export function buildDiagram(text: string, id: string | undefined, ctx: RichContext): HTMLElement {
  const figure = el("figure", "tav-diagram");
  if (id !== undefined) figure.id = id;
  const accTitle = /^\s*accTitle:\s*(.*)$/m.exec(text)?.[1];
  const accDescr = /^\s*accDescr:\s*(.*)$/m.exec(text)?.[1];
  const plot = el("div", "tav-plot");
  figure.append(caption(accTitle, accDescr), plot);
  ctx.jobs.push(async () => {
    try {
      const scene = await diagramScene(text, ctx.theme, ctx.scheme);
      plot.append(drawScene(scene, { colours: contextOf(ctx.theme, ctx.scheme), fonts: fontsOf(ctx.theme), label: `${accTitle ?? "Diagram"}. ${accDescr ?? ""}`, roledescription: "diagram", guide: false }));
    } catch (error) {
      plot.append(el("p", "tav-rich-block-note", `The viewer cannot show this diagram: ${(error as Error).message}`));
    }
    if (ctx.view === "doc") {
      const list = el("ol", "tav-outline");
      for (const line of diagramOutline(text)) list.append(el("li", undefined, line));
      figure.append(disclosure("Show text", list));
    }
  });
  return figure;
}

/** T2 only (FR-008): a mocked extension block returns a scene and an accessible output (scene-format §6). */
export function buildExtension(name: string, params: Record<string, unknown>, id: string | undefined, ctx: RichContext): HTMLElement {
  const figure = el("figure", "tav-extension");
  if (id !== undefined) figure.id = id;
  const title = typeof params.title === "string" ? params.title : undefined;
  const description = typeof params.description === "string" ? params.description : undefined;
  const plot = el("div", "tav-plot");
  figure.append(caption(title, description), plot);
  ctx.jobs.push(async () => {
    const result = runExtension(name, params, ctx, Math.max(260, Math.floor(plot.clientWidth || 600)));
    if ("code" in result) {
      plot.append(el("p", "tav-rich-block-note", `The block has an error: ${result.message}`));
      return;
    }
    plot.append(drawScene(result.scene, { colours: contextOf(ctx.theme, ctx.scheme), fonts: fontsOf(ctx.theme), label: `${result.accessible.title}. ${result.accessible.description}`, roledescription: name, guide: false }));
    if (ctx.view === "doc") {
      // scene-format §5: show-data and show-text from the accessible output.
      for (const t of result.accessible.tables) figure.append(disclosure("Show data", simpleTable(t.columns.map((c) => c.title), t.rows.map((r) => r.map((v) => String(v ?? ""))), t.columns.map((c) => c.type === "number" || c.type === "integer"))));
      if (result.accessible.outline.length > 0 || result.indexText !== undefined) {
        const list = el("ol", "tav-outline");
        for (const o of result.accessible.outline) list.append(el("li", undefined, o.text));
        if (result.indexText !== undefined) list.append(el("li", undefined, result.indexText));
        figure.append(disclosure("Show text", list));
      }
    }
  });
  return figure;
}

export { extensionFor, cssFontList };
