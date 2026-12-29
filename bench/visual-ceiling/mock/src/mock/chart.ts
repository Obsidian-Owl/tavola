/**
 * Mock of the SL-23 chart path (components §4, engine-config §2). The renderer does all data work,
 * compiles the block to the locked Vega-Lite profile, runs Vega with the expression interpreter,
 * no loader and no renderer, and turns the scenegraph into a scene (`toScene`).
 *
 * Mock difference: Vega runs in the page, not in a Worker of the Scene frame (components §6).
 * The output is the same scene, which `drawScene` checks and draws.
 */
import * as vega from "vega";
import { expressionInterpreter } from "vega-interpreter";
import * as vegaLite from "vega-lite";
import { type Cell, type Column, type Table, compareValues, d3Format, formatCell, formatDate } from "./data.ts";
import { ROLES, type ColorRole, type Detail, type Paint, type PathCommand, type Scene, type SceneNode, type Shape } from "./scene.ts";
import { type Theme, contextOf, vegaConfig } from "./theme.ts";

export interface ChartRow {
  x: Cell; xText: string; series: string | undefined; y: number; yText: string; share?: number; count?: number;
}

export interface CompiledChart {
  spec: Record<string, unknown>;
  rows: ChartRow[];
  details: Detail[];
  /** The resolved table of "Show data" (components §4). */
  table: { columns: string[]; rows: string[][]; numeric: boolean[] };
  type: string;
  groups: string[];
}

const TYPES_TEMPORAL = new Set(["date", "datetime", "yearmonth", "year"]);

/** Resolve the rows: fold a `y` list, aggregate, sort, and compute shares (engine-config §2.2 rule 3). */
export function compileChart(
  p: Record<string, unknown>,
  table: Table,
  theme: Theme,
  scheme: "light" | "dark",
  size: { width: number; height: number; label: number },
  lang: string,
): CompiledChart {
  const type = String(p.type);
  const col = (name: unknown): { c: Column; i: number } => {
    const i = table.columns.findIndex((c) => c.name === name);
    const c = table.columns[i];
    if (c === undefined) throw new Error(`ref.column-unknown: ${String(name)}`);
    return { c, i };
  };
  const xc = col(p.x);
  const yNames: string[] = Array.isArray(p.y) ? (p.y as string[]) : p.y === undefined ? [] : [String(p.y)];
  const ycs = yNames.map(col);
  const sc = p.series === undefined ? undefined : col(p.series);
  const aggregate = typeof p.aggregate === "string" ? p.aggregate : undefined;
  const xTitle = typeof p["x-title"] === "string" ? p["x-title"] : xc.c.title;
  const yTitle = typeof p["y-title"] === "string" ? p["y-title"] : ycs.length === 1 ? (ycs[0]?.c.title ?? "") : aggregate === "count" ? "Count" : "";
  const valueColumn = ycs[0]?.c ?? { name: "count", title: "Count", type: "integer" as const };
  const fmtColumn: Column = p["number-format"] !== undefined ? { ...valueColumn, format: p["number-format"] as Column["format"] } : valueColumn;
  const xText = (v: Cell, raw: string): string => (typeof v === "number" && TYPES_TEMPORAL.has(xc.c.type) && xc.c.type !== "year" ? formatDate(v, xc.c.type) : raw);

  // Fold: each y column of a list becomes one series named by its column title.
  type Point = { x: Cell; xRaw: string; series: string | undefined; y: number; count: number };
  let points: Point[] = [];
  table.rows.forEach((row, r) => {
    const raw = table.raw[r] ?? [];
    if (ycs.length === 0) points.push({ x: row[xc.i] ?? null, xRaw: raw[xc.i] ?? "", series: sc === undefined ? undefined : String(row[sc.i]), y: 1, count: 1 });
    for (const y of ycs) {
      const v = row[y.i];
      if (typeof v !== "number") continue;
      points.push({ x: row[xc.i] ?? null, xRaw: raw[xc.i] ?? "", series: ycs.length > 1 ? y.c.title : sc === undefined ? undefined : String(row[sc.i]), y: v, count: 1 });
    }
  });
  // components §4 aggregate, done in renderer code.
  if (aggregate !== undefined) {
    const groups = new Map<string, Point[]>();
    for (const pt of points) {
      const key = `${pt.xRaw}\u0000${pt.series ?? ""}`;
      groups.set(key, [...(groups.get(key) ?? []), pt]);
    }
    points = [...groups.values()].map((g) => {
      const ys = g.map((q) => q.y).sort((a, b) => a - b);
      const sum = ys.reduce((a, b) => a + b, 0);
      const y =
        aggregate === "count" ? g.length
        : aggregate === "mean" ? sum / g.length
        : aggregate === "median" ? (ys[Math.floor((ys.length - 1) / 2)]! + ys[Math.ceil((ys.length - 1) / 2)]!) / 2
        : aggregate === "min" ? ys[0]!
        : aggregate === "max" ? ys.at(-1)!
        : sum;
      return { ...g[0]!, y, count: g.length };
    });
  }
  // Series order: the categories list, else first appearance (components §4: groups in order).
  const groups: string[] = [];
  for (const pt of points) if (pt.series !== undefined && !groups.includes(pt.series)) groups.push(pt.series);
  if (sc?.c.categories !== undefined) groups.sort((a, b) => sc.c.categories!.indexOf(a) - sc.c.categories!.indexOf(b));
  // engine-config §2.2 rule 1: rows in x order, then series order.
  const collator = new Intl.Collator(lang);
  const isCategoryX = type === "bar" || type === "pie" || type === "donut" || xc.c.type === "string";
  const xOrder: string[] = [];
  for (const pt of points) if (!xOrder.includes(pt.xRaw)) xOrder.push(pt.xRaw);
  if (!isCategoryX) points.sort((a, b) => compareValues(a.x, b.x, xc.c, collator));
  else if (xc.c.categories !== undefined) points.sort((a, b) => xc.c.categories!.indexOf(a.xRaw) - xc.c.categories!.indexOf(b.xRaw));
  else points.sort((a, b) => xOrder.indexOf(a.xRaw) - xOrder.indexOf(b.xRaw));
  // components §4 sort: by value, `bar`, `pie` and `donut` only.
  if ((p.sort === "ascending" || p.sort === "descending") && (type === "bar" || type === "pie" || type === "donut")) {
    const totals = new Map<string, number>();
    for (const pt of points) totals.set(pt.xRaw, (totals.get(pt.xRaw) ?? 0) + pt.y);
    const sign = p.sort === "ascending" ? 1 : -1;
    points.sort((a, b) => sign * ((totals.get(a.xRaw) ?? 0) - (totals.get(b.xRaw) ?? 0)));
  }
  points.sort((a, b) => 0 || (a.xRaw === b.xRaw ? groups.indexOf(a.series ?? "") - groups.indexOf(b.series ?? "") : 0));
  const total = points.reduce((a, b) => a + b.y, 0);
  const percentColumn = fmtColumn.format?.style === "percent";
  const rows: ChartRow[] = points.map((pt) => ({
    x: pt.x,
    xText: xText(pt.x, pt.xRaw),
    series: pt.series,
    y: pt.y,
    yText: formatCell(pt.y, String(Math.round(pt.y * 1000) / 1000), fmtColumn, lang),
    share: type === "pie" || type === "donut" ? pt.y / total : undefined,
    count: pt.count,
  }));
  // components §4 Interactions: the panel shows x, series and y titles and values; share; aggregate count.
  const details: Detail[] = rows.map((r) => {
    const lines = [] as Detail["lines"];
    if (r.series !== undefined) lines.push({ label: sc?.c.title ?? "Series", value: r.series });
    if (r.share !== undefined) lines.push({ label: "Share", value: new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(r.share) });
    if (aggregate !== undefined && aggregate !== "count") lines.push({ label: "Rows", value: `${aggregate[0]!.toUpperCase()}${aggregate.slice(1)} of ${r.count} rows` });
    lines.push({ label: yTitle || valueColumn.title, value: r.yText });
    return { title: `${xTitle}: ${r.xText}`, lines };
  });
  const values = rows.map((r, i) => {
    const xv = typeof r.x === "number" && TYPES_TEMPORAL.has(xc.c.type) && xc.c.type === "year" ? Date.UTC(r.x, 0, 1) : r.x;
    const last = i === rows.length - 1 || rows.slice(i + 1).every((q) => q.series !== r.series);
    return {
      f0: isCategoryX ? r.xText : xv,
      f1: r.y,
      f2: r.series ?? "",
      f3: r.share ?? 0,
      f4: type === "pie" || type === "donut" ? `${r.xText} ${new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 0 }).format(r.share ?? 0)}` : r.yText,
      f5: groups.length > 1 && last ? r.series : "",
      _row: i,
    };
  });
  const spec = buildSpec(p, type, xc.c, isCategoryX, xTitle, yTitle, fmtColumn, groups, sc?.c.title ?? "", values, theme, scheme, size);
  const tableColumns = [xTitle, ...(groups.length > 0 ? [sc?.c.title ?? "Series"] : []), ...(type === "pie" || type === "donut" ? ["Share"] : []), yTitle || valueColumn.title];
  const tableRows = rows.map((r) => [r.xText, ...(groups.length > 0 ? [r.series ?? ""] : []), ...(r.share !== undefined ? [new Intl.NumberFormat(lang, { style: "percent", maximumFractionDigits: 1 }).format(r.share)] : []), r.yText]);
  return { spec, rows, details, table: { columns: tableColumns, rows: tableRows, numeric: tableColumns.map((_, i) => i === tableColumns.length - 1 || (r0(tableRows, i))) }, type, groups };
}

function r0(rows: string[][], i: number): boolean {
  return rows.length > 0 && rows.every((r) => /^[-+−]?[\d,.]+%?$/.test(r[i] ?? ""));
}

/** The locked Vega-Lite profile (engine-config §2.1): only allowed keys, literal titles, sort null, an order channel in each unit. */
function buildSpec(
  p: Record<string, unknown>, type: string, xCol: Column, isCategoryX: boolean, xTitle: string, yTitle: string,
  yCol: Column, groups: string[], seriesTitle: string, values: Record<string, unknown>[], theme: Theme,
  scheme: "light" | "dark", size: { width: number; height: number; label: number },
): Record<string, unknown> {
  const order = { field: "_row", type: "quantitative" };
  const yFormat = d3Format(yCol);
  const temporal = TYPES_TEMPORAL.has(xCol.type) && !isCategoryX;
  const xType = isCategoryX ? (type === "bar" ? "nominal" : "ordinal") : temporal ? "temporal" : "quantitative";
  const xFormat = xCol.type === "year" ? "%Y" : xCol.type === "yearmonth" ? "%b %Y" : temporal ? "%d %b %Y" : xCol.type === "integer" ? "d" : undefined;
  const xScale: Record<string, unknown> = isCategoryX ? { type: type === "bar" ? "band" : "point" } : temporal ? { type: "utc" } : { type: "linear", zero: p.zero !== false && type !== "line" && type !== "scatter" ? true : p.zero !== false };
  const legend = groups.length > 1 ? { title: seriesTitle === "" ? null : seriesTitle, orient: "top", direction: "horizontal" } : null;
  const color = groups.length > 0 ? { field: "f2", type: "nominal", sort: null, title: seriesTitle, legend } : undefined;
  const yZero = p.zero === false ? false : true;
  const labels = p.labels === true || ((type === "pie" || type === "donut") && p.labels !== false);
  const base = {
    $schema: "https://vega.github.io/schema/vega-lite/v6.json",
    data: { values },
    width: size.width,
    height: size.height,
    autosize: { type: "fit", contains: "padding" },
    padding: { left: 4, right: groups.length > 1 && (type === "line" || type === "area") ? 96 : 12, top: 8, bottom: 4 },
    config: vegaConfig(theme, scheme, { label: size.label, title: size.label }),
  };
  if (type === "pie" || type === "donut") {
    const r = Math.min(size.width / 2 - 110, size.height / 2 - 24);
    const theta = { field: "f3", type: "quantitative", stack: "zero" };
    const layer: unknown[] = [
      { mark: { type: "arc", innerRadius: type === "donut" ? r * 0.58 : 0, outerRadius: r, padAngle: 0 }, encoding: { theta, color: { field: "f0", type: "nominal", sort: null, title: xTitle, legend: null }, order } },
    ];
    if (labels) layer.push({ mark: { type: "text", baseline: "middle" }, encoding: { theta, radius: { value: r + 22 }, text: { field: "f4", type: "nominal" }, order } });
    return { ...base, layer };
  }
  const horizontal = type === "bar" && p.horizontal === true;
  const xEnc = { field: "f0", type: xType, title: xTitle, sort: null, scale: xScale, axis: { title: xTitle, labelAngle: 0, labelOverlap: true, ...(xFormat !== undefined ? { format: xFormat } : {}), ...(temporal ? { tickCount: 6 } : {}) } };
  const yEnc = { field: "f1", type: "quantitative", title: yTitle, scale: { zero: yZero }, axis: { title: yTitle, tickCount: 5, grid: true, labelOverlap: true, ...(yFormat !== undefined ? { format: yFormat } : {}) } };
  if (type === "bar") {
    const stack = p.stack === true ? "zero" : p.stack === "percent" ? "normalize" : null;
    const cat = horizontal ? { ...xEnc, axis: { ...xEnc.axis, title: null, grid: false } } : xEnc;
    const val = horizontal ? { ...yEnc, axis: { ...yEnc.axis, grid: true } } : yEnc;
    const enc: Record<string, unknown> = { [horizontal ? "y" : "x"]: cat, [horizontal ? "x" : "y"]: { ...val, stack }, order };
    if (color !== undefined) enc.color = color;
    if (color !== undefined && stack === null) enc[horizontal ? "yOffset" : "xOffset"] = { field: "f2", type: "nominal", sort: null };
    const layer: unknown[] = [{ mark: { type: "bar" }, encoding: enc }];
    if (labels && stack === null) {
      const textEnc = { ...enc, text: { field: "f4", type: "nominal" } };
      delete textEnc.color;
      layer.push({ mark: horizontal ? { type: "text", align: "left", baseline: "middle", dx: 6 } : { type: "text", align: "center", baseline: "bottom", dy: -6 }, encoding: textEnc });
    }
    return { ...base, padding: { ...base.padding, right: horizontal && labels ? 40 : 12 }, layer };
  }
  if (type === "scatter") {
    const enc: Record<string, unknown> = { x: { ...xEnc, axis: { ...xEnc.axis, grid: true } }, y: yEnc, order };
    if (color !== undefined) {
      enc.color = { ...color, legend: { title: seriesTitle, orient: "top", direction: "horizontal" } };
      enc.shape = { field: "f2", type: "nominal", sort: null, title: seriesTitle, legend: null };
    }
    return { ...base, layer: [{ mark: { type: "point", filled: true, size: 90, opacity: 0.9 }, encoding: enc }] };
  }
  // line and area
  // components §4: area stacks by default. With one series a stack changes nothing, and Vega-Lite 6.5
  // reads the C66 order channel on _row as a stack group, so the mock sends no stack for one series.
  const stack = type === "area" && groups.length > 1 ? (p.stack === "percent" ? "normalize" : "zero") : null;
  const enc: Record<string, unknown> = { x: xEnc, y: { ...yEnc, stack }, order };
  if (color !== undefined) enc.color = color;
  const detail = color !== undefined ? { detail: { field: "f2", type: "nominal" } } : {};
  const layer: unknown[] = [];
  if (type === "area") {
    // SPEC CONFLICT (reported): engine-config §2.1 requires `order` on `_row` in each unit (C66), but
    // Vega-Lite 6.5 then draws one area piece per row. The mock leaves `order` out of the area layer
    // only; the rows are already in x order (§2.2 rule 1), and no colour domain is literal here.
    const { order: _drop, ...areaEnc } = enc;
    layer.push({ mark: { type: "area", opacity: groups.length > 1 ? 0.85 : 0.22 }, encoding: { ...areaEnc, ...detail } });
  }
  // components §4 line: a point marks each value.
  layer.push({ mark: { type: "line", strokeWidth: 2.5 }, encoding: { ...enc, ...detail } });
  layer.push({ mark: { type: "point", filled: true, size: type === "area" ? 36 : 44, opacity: type === "area" ? 0 : 1 }, encoding: enc });
  if (labels && type === "line") {
    const t = { ...enc, text: { field: "f4", type: "nominal" } };
    delete t.color;
    layer.push({ mark: { type: "text", align: "center", baseline: "bottom", dy: -9 }, encoding: t });
  }
  // components §4 line: direct labels mark the line ends (components §8: not colour alone).
  if (groups.length > 1) layer.push({ mark: { type: "text", align: "left", baseline: "middle", dx: 8 }, encoding: { ...enc, text: { field: "f5", type: "nominal" } } });
  return { ...base, layer };
}

/** engine-config §2.3: compile, then run Vega with no expression compiler, no loader and no renderer. */
export async function runChart(compiled: CompiledChart, theme: Theme, scheme: "light" | "dark"): Promise<Scene> {
  const vegaSpec = vegaLite.compile(compiled.spec as never).spec;
  const rejectAllLoader = vega.loader();
  rejectAllLoader.load = () => Promise.reject(new Error("loads are off"));
  rejectAllLoader.sanitize = () => Promise.reject(new Error("loads are off"));
  const view = new vega.View(vega.parse(vegaSpec, undefined, { ast: true }), {
    expr: expressionInterpreter,
    loader: rejectAllLoader,
    renderer: "none",
  });
  await view.runAsync();
  const scene = toScene(view, compiled, contextOf(theme, scheme));
  view.finalize();
  return scene;
}

/** components §8: one shape for each scatter group; O1 is open for groups 7 and 8 (circle again). */
const SHAPES = ["circle", "square", "triangle-up", "diamond", "cross", "triangle-down"];

function symbolPath(shape: string, size: number): PathCommand[] {
  const r = Math.sqrt(size) / 2;
  const P = (x: number, y: number) => ({ x, y });
  const poly = (pts: [number, number][]): PathCommand[] => [
    { op: "moveTo", to: P(pts[0]![0], pts[0]![1]) },
    ...pts.slice(1).map(([x, y]) => ({ op: "lineTo" as const, to: P(x, y) })),
    { op: "close" },
  ];
  switch (shape) {
    case "square": return poly([[-r, -r], [r, -r], [r, r], [-r, r]]);
    case "triangle-up": return poly([[0, -r * 1.2], [r * 1.1, r * 0.8], [-r * 1.1, r * 0.8]]);
    case "triangle-down": return poly([[0, r * 1.2], [r * 1.1, -r * 0.8], [-r * 1.1, -r * 0.8]]);
    case "diamond": return poly([[0, -r * 1.3], [r, 0], [0, r * 1.3], [-r, 0]]);
    case "cross": {
      const a = r * 0.38;
      return poly([[-a, -r], [a, -r], [a, -a], [r, -a], [r, a], [a, a], [a, r], [-a, r], [-a, a], [-r, a], [-r, -a], [-a, -a]]);
    }
    default: return [
      { op: "moveTo", to: P(r, 0) },
      { op: "arcTo", rx: r, ry: r, rotation: 0, large: true, sweep: true, to: P(-r, 0) },
      { op: "arcTo", rx: r, ry: r, rotation: 0, large: true, sweep: true, to: P(r, 0) },
      { op: "close" },
    ];
  }
}

function parseColour(value: unknown): [number, number, number, number] | undefined {
  if (typeof value !== "string") return undefined;
  const v = value.trim().toLowerCase();
  if (v === "transparent" || v === "none" || v === "") return undefined;
  if (v === "white") return [255, 255, 255, 255];
  if (v === "black") return [0, 0, 0, 255];
  let m = /^#([0-9a-f]{6})$/.exec(v);
  if (m !== null) return [0, 2, 4].map((o) => Number.parseInt(m![1]!.slice(o, o + 2), 16)).concat(255) as [number, number, number, number];
  m = /^#([0-9a-f]{3})$/.exec(v);
  if (m !== null) return [...m[1]!].map((c) => Number.parseInt(c + c, 16)).concat(255) as [number, number, number, number];
  m = /^rgba?\(([^)]+)\)$/.exec(v);
  if (m !== null) {
    const parts = m[1]!.split(/[ ,/]+/).filter(Boolean).map(Number);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0, Math.round((parts[3] ?? 1) * 255)];
  }
  return undefined;
}

/** A Vega colour as a scene paint: a theme role when its hex matches, else an rgba colour. */
export function toPaint(value: unknown, colours: Record<string, string>): Paint {
  const rgba = parseColour(value);
  if (rgba === undefined || rgba[3] === 0) return { kind: "none" };
  const hex = `#${rgba.slice(0, 3).map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  for (const role of ROLES) if (colours[role] === hex && rgba[3] === 255) return { kind: "role", role: role as ColorRole };
  return { kind: "color", rgba };
}

/** Parse an SVG path string (from Vega's own path generators) to structured commands, offset by (dx, dy). */
export function toCommands(d: string, dx = 0, dy = 0): PathCommand[] {
  const out: PathCommand[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  for (const seg of vega.pathParse(d) as (string | number)[][]) {
    const [op, ...a] = seg as [string, ...number[]];
    const rel = op === op.toLowerCase() && op !== "z";
    const X = (v: number): number => (rel ? cx + v : v);
    const Y = (v: number): number => (rel ? cy + v : v);
    const P = (x: number, y: number) => ({ x: x + dx, y: y + dy });
    switch (op.toUpperCase()) {
      case "M": cx = X(a[0]!); cy = Y(a[1]!); sx = cx; sy = cy; out.push({ op: "moveTo", to: P(cx, cy) }); break;
      case "L": cx = X(a[0]!); cy = Y(a[1]!); out.push({ op: "lineTo", to: P(cx, cy) }); break;
      case "H": cx = rel ? cx + a[0]! : a[0]!; out.push({ op: "lineTo", to: P(cx, cy) }); break;
      case "V": cy = rel ? cy + a[0]! : a[0]!; out.push({ op: "lineTo", to: P(cx, cy) }); break;
      case "C": {
        const c1 = P(X(a[0]!), Y(a[1]!));
        const c2 = P(X(a[2]!), Y(a[3]!));
        cx = X(a[4]!); cy = Y(a[5]!);
        out.push({ op: "cubicTo", c1, c2, to: P(cx, cy) });
        break;
      }
      case "Q": {
        const c = P(X(a[0]!), Y(a[1]!));
        cx = X(a[2]!); cy = Y(a[3]!);
        out.push({ op: "quadTo", c, to: P(cx, cy) });
        break;
      }
      case "A": cx = X(a[5]!); cy = Y(a[6]!); out.push({ op: "arcTo", rx: a[0]!, ry: a[1]!, rotation: a[2]!, large: a[3] === 1, sweep: a[4] === 1, to: P(cx, cy) }); break;
      case "Z": cx = sx; cy = sy; out.push({ op: "close" }); break;
      default: break;
    }
  }
  return out;
}

function weightOf(w: unknown): "regular" | "semibold" | "bold" {
  if (w === "bold" || (typeof w === "number" && w >= 700)) return "bold";
  if (typeof w === "number" && w >= 600) return "semibold";
  return "regular";
}

type VItem = Record<string, any>;

/** engine-config §2.3 `toScene`: the scenegraph as a scene; data marks keyed `r` + `_row`. */
function toScene(view: vega.View, compiled: CompiledChart, colours: Record<string, string>): Scene {
  const nodes: SceneNode[] = [];
  const [ox, oy] = view.origin();
  const pad = view.padding() as { left: number; right: number; top: number; bottom: number };
  const bounds = view.scenegraph().root.bounds as { x2: number; y2: number };
  const width = Math.ceil(Math.max(view.width() + pad.left + pad.right, bounds.x2 + (ox ?? 0) + 2));
  const height = Math.ceil(Math.max(view.height() + pad.top + pad.bottom, bounds.y2 + (oy ?? 0) + 2));
  nodes.push({ shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object", translate: { x: ox ?? 0, y: oy ?? 0 } });
  const add = (n: SceneNode): number => nodes.push(n) - 1;
  const strokeOf = (item: VItem, fallbackWidth = 1) => {
    const paint = toPaint(item.stroke, colours);
    if (paint.kind === "none") return undefined;
    return { paint, width: Math.min(20, item.strokeWidth ?? fallbackWidth), dash: Array.isArray(item.strokeDash) ? item.strokeDash.slice(0, 4) : [] };
  };
  // A stroke-only item (rule, axis grid) carries its strokeOpacity in the node opacity.
  const opacityOf = (item: VItem): number => Math.max(0, Math.min(1, (item.opacity ?? 1) * (toPaint(item.fill, colours).kind === "none" ? (item.strokeOpacity ?? 1) : (item.fillOpacity ?? 1))));
  const visit = (mark: VItem, parent: number): void => {
    const type = mark.marktype as string;
    const items = (mark.items ?? []) as VItem[];
    const isData = mark.role === "mark";
    if (type === "group") {
      for (const item of items) {
        const g = add({ parent, shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object", translate: { x: item.x ?? 0, y: item.y ?? 0 } });
        const fill = toPaint(item.fill, colours);
        const stroke = strokeOf(item);
        if ((fill.kind !== "none" || stroke !== undefined) && item.width && item.height)
          add({ parent: g, shape: { kind: "rect", x: 0, y: 0, width: item.width, height: item.height, radius: item.cornerRadius ?? 0 }, fill, stroke, opacity: 1, role: "none" });
        for (const child of (item.items ?? []) as VItem[]) visit(child, g);
      }
      return;
    }
    if (type === "line" || type === "area") {
      const first = items[0];
      if (first === undefined) return;
      let d = "";
      vega.Marks[type].attr((k: string, v: string) => { if (k === "d") d = v; }, first);
      const fill = type === "area" ? toPaint(first.fill, colours) : { kind: "none" as const };
      add({ parent, shape: { kind: "path", commands: toCommands(d) }, fill, stroke: strokeOf(first, type === "line" ? 2 : 0), opacity: Math.max(0, Math.min(1, first.opacity ?? 1)), role: "none" });
      return;
    }
    for (const item of items) {
      const row = item.datum?._row;
      const keyed = isData && typeof row === "number" && (type === "rect" || type === "symbol" || type === "arc");
      const meta: Partial<SceneNode> = keyed ? { key: `r${row}`, detail: row, focusOrder: row, role: "symbol" } : { role: "none" };
      const fill = toPaint(item.fill, colours);
      let shape: Shape | undefined;
      if (type === "rect") {
        shape = { kind: "rect", x: item.x ?? 0, y: item.y ?? 0, width: item.width ?? 0, height: item.height ?? 0, radius: item.cornerRadius ?? 0 };
      } else if (type === "rule") {
        shape = { kind: "line", x1: item.x ?? 0, y1: item.y ?? 0, x2: item.x2 ?? item.x ?? 0, y2: item.y2 ?? item.y ?? 0 };
      } else if (type === "symbol") {
        // components §8 scatter shapes, by colour group order.
        const group = compiled.groups.indexOf(String(item.datum?.f2 ?? ""));
        const name = compiled.type === "scatter" && group >= 0 ? (SHAPES[group] ?? "circle") : "circle";
        if (name === "circle") shape = { kind: "circle", cx: item.x ?? 0, cy: item.y ?? 0, r: Math.sqrt(item.size ?? 64) / 2 };
        else shape = { kind: "path", commands: symbolPath(name, item.size ?? 64).map((c) => offset(c, item.x ?? 0, item.y ?? 0)) };
      } else if (type === "arc" || type === "path") {
        let d = "";
        vega.Marks[type].attr((k: string, v: string) => { if (k === "d") d = v; }, item);
        shape = { kind: "path", commands: toCommands(d, type === "arc" ? (item.x ?? 0) : 0, type === "arc" ? (item.y ?? 0) : 0) };
      } else if (type === "text") {
        const content = Array.isArray(item.text) ? item.text.join(" ") : String(item.text ?? "");
        if (content === "") continue;
        let x = item.x ?? 0;
        let y = item.y ?? 0;
        if (item.radius) {
          const t = (item.theta ?? 0) - Math.PI / 2;
          x += item.radius * Math.cos(t);
          y += item.radius * Math.sin(t);
        }
        x += item.dx ?? 0;
        y += item.dy ?? 0;
        const align = item.align === "left" ? "start" : item.align === "right" ? "end" : item.align === "center" ? "middle" : "start";
        const baseline = item.baseline === "top" || item.baseline === "line-top" ? "top" : item.baseline === "middle" ? "middle" : item.baseline === "bottom" || item.baseline === "line-bottom" ? "bottom" : "alphabetic";
        let anchor: "start" | "middle" | "end" = align;
        // Pie and donut labels sit outside the ring: anchor each to its side.
        if (item.radius && align === "middle") anchor = Math.abs(Math.cos((item.theta ?? 0) - Math.PI / 2)) < 0.3 ? "middle" : Math.cos((item.theta ?? 0) - Math.PI / 2) > 0 ? "start" : "end";
        shape = { kind: "text", x, y, content: content.slice(0, 500), font: "body", size: Math.max(6, Math.min(96, item.fontSize ?? 11)), weight: weightOf(item.fontWeight), anchor, baseline, angle: Math.max(-90, Math.min(90, item.angle ?? 0)), ...(item.limit ? { maxWidth: item.limit } : {}) };
      }
      if (shape === undefined) continue;
      add({ parent, shape, fill, stroke: strokeOf(item), opacity: opacityOf(item), ...meta } as SceneNode);
    }
  };
  visit(view.scenegraph().root as VItem, 0);
  return { width, height, nodes, details: compiled.details };
}

function offset(c: PathCommand, dx: number, dy: number): PathCommand {
  const P = (p: { x: number; y: number }) => ({ x: p.x + dx, y: p.y + dy });
  if (c.op === "close") return c;
  if (c.op === "cubicTo") return { ...c, c1: P(c.c1), c2: P(c.c2), to: P(c.to) };
  if (c.op === "quadTo") return { ...c, c: P(c.c), to: P(c.to) };
  return { ...c, to: P(c.to) } as PathCommand;
}
