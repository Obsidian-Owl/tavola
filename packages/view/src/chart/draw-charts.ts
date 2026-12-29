/**
 * Chart blocks in the doc view (feature 033 FR-002, FR-006, FR-009 to FR-013). Each chart gets a
 * slot of the default chart size. Near the viewport, the view compiles it, checks the spec, and
 * asks one Scene frame for its scene, one chart at a time. A scheme change draws from the cache.
 */
import { type CsvDiagnostic, type DatasetTable, parseDatasetCsv } from "@tavola/core";
import { type ChartBuild, type ChartThemes, DEFAULT_CHART_THEME, type Scene } from "@tavola/chart";
import { compileChart } from "./compile-chart.ts";
import { type MountedFrame, mountFrame } from "../frames/mount.ts";
import { findReplyWithin } from "./find-reply-within.ts";
import { makeElement } from "../doc/read-node.ts";
import { buildDatasetTable } from "./build-dataset.ts";
import { parseScene } from "./parse-scene.ts";
import { renderChartSvg } from "./render-chart-svg.ts";

/** The chart time limit of pins §10, and the limit for all blocks of a file. */
const CHART_TIME_LIMIT = 2_000;
const TOTAL_TIME_LIMIT = 10_000;
const TOTAL_TIME_REASON = "The charts of this file took too long to draw in total.";
/** The doc view and placeholder row limits of pins §10. */
export const DOCUMENT_VIEW_ROWS = 25;
const PLACEHOLDER_ROWS = 10;

/** The data of a chart: a table, or the reason that it has none. */
export type ChartData = { table: DatasetTable } | { reason: string };

/** A dataset block of the file, by its id. */
export type DatasetIndex = ReadonlyMap<string, ChartData>;

/** The CSV cells that a file may still read: pins §10 allows 2,000,000 for each file. */
export interface CellBudget {
  left: number;
}

/** A new cell budget for one file. */
export function buildCellBudget(): CellBudget {
  return { left: 2_000_000 };
}

/** Reads the data of a `dataset` block or of an inline chart `data` mapping, within the budget. */
const OVER_BUDGET = "The file has more than 2,000,000 CSV cells.";

export function parseBlockData(body: Record<string, unknown>, budget: CellBudget): ChartData {
  // A spent budget refuses the block before its parse, so later blocks cost nothing.
  if (budget.left < 0) return { reason: OVER_BUDGET };
  const { fields, csv } = body;
  if (
    typeof csv !== "string" ||
    typeof fields !== "object" ||
    fields === null ||
    Array.isArray(fields)
  ) {
    return { reason: "The data has no fields and CSV text." };
  }
  const { table, diagnostics } = parseDatasetCsv(csv, Object.fromEntries(Object.entries(fields)));
  if (table !== undefined) {
    budget.left -= table.rows.length * table.columns.length;
    return budget.left < 0 ? { reason: OVER_BUDGET } : { table };
  }
  return { reason: toDataReason(diagnostics[0]) };
}

/** The reason of the first CSV problem. A limit names no column, so its message is the reason. */
function toDataReason(first: CsvDiagnostic | undefined): string {
  if (first === undefined) return "The data has an error.";
  if (first.column === "") return first.message;
  return `The data has an error at row ${String(first.row)}, column ${first.column}.`;
}

/** The data of a chart body: a dataset of the file, or its inline mapping (FR-002). */
function findChartData(
  body: Record<string, unknown>,
  valid: boolean,
  datasets: DatasetIndex,
  budget: CellBudget,
): ChartData {
  const reference = body.data;
  if (!valid) return { reason: "The chart body does not match the chart schema." };
  if (typeof reference === "string") {
    return (
      datasets.get(reference) ?? {
        reason: `The chart names the dataset ${reference}, which the file does not have.`,
      }
    );
  }
  if (typeof reference === "object" && reference !== null)
    return parseBlockData(Object.fromEntries(Object.entries(reference)), budget);
  return { reason: "The chart has no data." };
}

/** One chart slot in the doc view. */
interface ChartSlot {
  figure: HTMLElement;
  slot: HTMLElement;
  /** "Show data": disabled until the chart draws, so the figure keeps its height (FR-013). */
  showData: HTMLButtonElement;
  body: Record<string, unknown>;
  source: ChartData;
  build?: ChartBuild;
  scene?: Scene;
}

let descriptionCount = 0;

/** The chart figure and its slot, before the draw (FR-009, FR-013). */
export function buildChartFigure(
  body: Record<string, unknown>,
  valid: boolean,
  datasets: DatasetIndex,
  budget: CellBudget,
): { figure: HTMLElement; slot: ChartSlot } {
  const figure = makeElement("figure", "tav-chart");
  const title = typeof body.title === "string" ? body.title : "Chart";
  figure.ariaLabel = title;
  const caption = makeElement("figcaption");
  caption.append(makeElement("span", "tav-chart-title", title));
  if (typeof body.description === "string") {
    const description = makeElement("span", "tav-chart-description", body.description);
    // A file id cannot hold ":", so this id never meets an id of the file.
    descriptionCount += 1;
    description.id = `tav:chart-description-${String(descriptionCount)}`;
    caption.append(description);
    // The description is the accessible description of the figure and its SVG (FR-009).
    figure.ariaDescribedByElements = [description];
  }
  const slot = makeElement("div", "tav-chart-slot");
  const showData = makeElement("button", "tav-button tav-chart-show-data", "Show data");
  showData.type = "button";
  showData.disabled = true;
  figure.append(caption, slot, showData);
  return {
    figure,
    slot: { figure, slot, showData, body, source: findChartData(body, valid, datasets, budget) },
  };
}

/** The failure display of FR-012: one reason, then the data table of the first rows. */
function showFailure(chart: ChartSlot, reason: string, lang: string): void {
  const status = makeElement(
    "p",
    "tav-chart-status",
    `The viewer cannot show this chart. ${reason}`,
  );
  status.role = "status";
  const parts: HTMLElement[] = [status];
  if ("table" in chart.source) {
    parts.push(
      buildDatasetTable(chart.source.table, { lang, rowLimit: PLACEHOLDER_ROWS, copy: false }),
    );
  }
  chart.showData.remove();
  chart.slot.replaceWith(...parts);
}

/** "Show data" under a drawn chart: it opens the resolved table (components §4). */
function enableShowData(chart: ChartSlot, build: ChartBuild, lang: string): void {
  const button = chart.showData;
  button.disabled = false;
  button.ariaExpanded = "false";
  let table: HTMLElement | undefined;
  button.addEventListener("click", () => {
    if (table === undefined) {
      table = buildDatasetTable(build.table, { lang, rowLimit: DOCUMENT_VIEW_ROWS, copy: true });
      chart.figure.append(table);
    } else table.hidden = !table.hidden;
    button.ariaExpanded = String(!table.hidden);
  });
}

function isSceneReply(reply: unknown): reply is { scene: string } {
  return (
    typeof reply === "object" && reply !== null && typeof Reflect.get(reply, "scene") === "string"
  );
}

function findReason(reply: unknown): string {
  const reason: unknown =
    typeof reply === "object" && reply !== null ? Reflect.get(reply, "reason") : undefined;
  return typeof reason === "string" && reason.length <= 200
    ? reason
    : "The chart engine could not draw this chart.";
}

/** The failure display for each chart, when the page has no frame bundle to draw with. */
export function showChartFailures(charts: ChartSlot[], lang: string): void {
  for (const chart of charts) showFailure(chart, "The viewer has no chart engine.", lang);
}

/** Whether the page shows dark colours: the reader's choice, else the system (feature 031 FR-008). */
function isDarkPage(system: MediaQueryList): boolean {
  const { tavMode, tavDark } = document.documentElement.dataset;
  if (tavDark === "none") return false;
  return tavMode === undefined ? system.matches : tavMode === "dark";
}

/** What `startCharts` needs besides the slots. */
export interface ChartRunOptions {
  /** The frame bundle of `chart.js`. */
  bundle: string;
  lang: string;
  themes?: ChartThemes;
  /** Where the Scene frame goes. */
  host: HTMLElement;
}

/**
 * Draws each chart when it comes within one viewport height. Gives a function that stops the
 * observer, the scheme listener and the Scene frame.
 */
export function startCharts(charts: ChartSlot[], options: ChartRunOptions): () => void {
  const themes = options.themes ?? DEFAULT_CHART_THEME;
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const pickTheme = (): ChartThemes["light"] =>
    isDarkPage(dark) ? (themes.dark ?? themes.light) : themes.light;
  let frame: Promise<MountedFrame> | undefined;
  let queue: Promise<void> = Promise.resolve();
  let stopped = false;
  const frameHost = makeElement("div", "tav-scene-frame-host");
  frameHost.hidden = true;
  options.host.append(frameHost);

  const resetFrame = (): void => {
    frameHost.replaceChildren();
    frame = undefined;
  };
  const draw = (chart: ChartSlot): void => {
    if (chart.scene === undefined || chart.build === undefined) return;
    const svg = renderChartSvg(chart.scene, {
      title: typeof chart.body.title === "string" ? chart.body.title : "Chart",
      roleDescription: chart.build.roleDescription,
      theme: pickTheme(),
      // A file id cannot hold ":", so a clip id never meets an id of the file.
      idPrefix: `tav:chart-${String(charts.indexOf(chart))}`,
      describedBy: chart.figure.querySelector(".tav-chart-description")?.id,
    });
    chart.slot.replaceChildren(svg);
  };
  // The frame time that the charts of this file have used, against the total limit.
  let spent = 0;
  const request = async (chart: ChartSlot, build: ChartBuild): Promise<void> => {
    const limit = Math.min(CHART_TIME_LIMIT, TOTAL_TIME_LIMIT - spent);
    if (limit <= 0) {
      showFailure(chart, TOTAL_TIME_REASON, options.lang);
      return;
    }
    frame ??= mountFrame(frameHost, "scene", options.bundle);
    const started = performance.now();
    const reply = await findReplyWithin(
      frame.then((mounted) => mounted.request({ spec: build.spec, details: build.details })),
      limit,
    );
    spent += performance.now() - started;
    if (stopped) return;
    if (reply === undefined) {
      // The frame may still run Vega, so it goes, and the next chart gets a fresh one.
      resetFrame();
      const reason =
        limit < CHART_TIME_LIMIT ? TOTAL_TIME_REASON : "The chart took too long to draw.";
      showFailure(chart, reason, options.lang);
      return;
    }
    if (!isSceneReply(reply)) {
      showFailure(chart, findReason(reply), options.lang);
      return;
    }
    const checked = parseScene(reply.scene);
    if ("reason" in checked) {
      showFailure(chart, checked.reason, options.lang);
      return;
    }
    chart.scene = checked.scene;
    draw(chart);
    enableShowData(chart, build, options.lang);
  };
  const start = (chart: ChartSlot): void => {
    const build = compileChart(chart.body, chart.source, themes.light, options.lang);
    if (typeof build === "string") {
      showFailure(chart, build, options.lang);
      return;
    }
    chart.build = build;
    queue = queue
      .then(() => (stopped ? undefined : request(chart, build)))
      .catch(() => {
        resetFrame();
        showFailure(chart, "The chart engine could not draw this chart.", options.lang);
      });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const chart = charts.find((candidate) => candidate.figure === entry.target);
        if (chart !== undefined) start(chart);
      }
    },
    { rootMargin: "100% 0px" },
  );
  // The first screen of text paints before any chart work starts.
  const idle = requestIdleCallback(
    () => {
      for (const chart of charts) observer.observe(chart.figure);
    },
    { timeout: 1_000 },
  );
  const onScheme = (): void => {
    for (const chart of charts) draw(chart);
  };
  dark.addEventListener("change", onScheme);
  // The scheme switch of the viewer sets these attributes on the root (feature 031 FR-008).
  const modeObserver = new MutationObserver(onScheme);
  modeObserver.observe(document.documentElement, {
    attributeFilter: ["data-tav-mode", "data-tav-dark"],
  });
  return () => {
    modeObserver.disconnect();
    stopped = true;
    cancelIdleCallback(idle);
    observer.disconnect();
    dark.removeEventListener("change", onScheme);
    frameHost.remove();
  };
}

export type { ChartSlot };
