/* oxlint-disable no-underscore-dangle, id-length, id-denylist -- engine config §2.2 names the row key _row, and the chart format and Vega-Lite name the keys x, y and data */
/**
 * The chart compiler of feature 033 FR-005: a `chart` block and its resolved table to one spec of
 * the locked Vega-Lite profile. All data work runs here, in plain code (engine config §2.2).
 */
import {
  type DatasetCell,
  type DatasetColumn,
  type DatasetTable,
  type NumberFormat,
  toNumberFormat,
} from "@tavola/core";
import { renderCellText } from "./render-cell-text.ts";
import { SCENE_LIMITS, type SceneDetail } from "./scene-types.ts";
import { buildChartConfig, type ChartThemeConfig, DEFAULT_CHART_THEME } from "./theme.ts";

/** The six chart types of components §4. */
export type ChartType = "bar" | "line" | "area" | "scatter" | "pie" | "donut";

/** What the compiler gives for one chart. */
export interface ChartBuild {
  /** The spec of the locked Vega-Lite profile. */
  spec: Record<string, unknown>;
  /** The resolved table: the rows of the spec, in the same order, for "Show data". */
  table: DatasetTable;
  /** One detail for each spec row, by its `_row`. */
  details: SceneDetail[];
  /** The `aria-roledescription` of the chart, such as "bar chart". */
  roleDescription: string;
}

/** The options of `buildChartSpec`. */
export interface ChartOptions {
  theme?: ChartThemeConfig;
  /** The document language, for number text. Default "en". */
  lang?: string;
}

/** The error of a chart body that the compiler cannot draw. Its message is the reason. */
export class ChartBodyError extends Error {
  override name = "ChartBodyError";
}

const WIDTH = 640;
const HEIGHT = 320;
const PIE_RADIUS = 120;
const SCHEMA = "https://vega.github.io/schema/vega-lite/v6.json";
const ORDER = { field: "_row", type: "quantitative" } as const;
// Field names of the spec rows (compiler rule 1).
const X = "f0";
const SERIES = "f1";
const Y = "f2";
const SHARE = "f3";
const LABEL = "f4";
const END_LABEL = "f5";
const TEMPORAL = new Set(["date", "datetime", "year", "yearmonth"]);
const NUMERIC = new Set(["number", "integer"]);
const CHART_TYPES: readonly ChartType[] = ["bar", "line", "area", "scatter", "pie", "donut"];
const AGGREGATES = ["sum", "mean", "median", "min", "max", "count"] as const;
type Aggregate = (typeof AGGREGATES)[number];

/** The keys of a chart body that the compiler reads, checked. */
interface ChartBody {
  type: ChartType;
  x: DatasetColumn;
  xIndex: number;
  values: { column: DatasetColumn; index: number }[];
  series?: { column: DatasetColumn; index: number };
  aggregate?: Aggregate;
  stack: "zero" | "normalize" | null;
  horizontal: boolean;
  sort: "data" | "ascending" | "descending";
  xTitle: string;
  yTitle: string;
  seriesTitle?: string;
  format?: NumberFormat;
  labels: boolean;
  zero: boolean;
}

/** One resolved point: an `x` value, a series name and a `y` value. */
interface Point {
  x: DatasetCell;
  series?: string;
  y: number | null;
  share?: number;
}

function findColumn(
  table: DatasetTable,
  name: unknown,
  key: string,
): { column: DatasetColumn; index: number } {
  const index = table.columns.findIndex((column) => column.name === name);
  const column = table.columns[index];
  if (column === undefined)
    throw new ChartBodyError(`The chart key ${key} names no column of its data.`);
  return { column, index };
}

function findText(body: Record<string, unknown>, key: string): string | undefined {
  const text = body[key];
  return typeof text === "string" ? text : undefined;
}

function toStack(type: ChartType, stack: unknown): ChartBody["stack"] {
  const chosen = stack ?? type === "area";
  if (type !== "bar" && type !== "area") return null;
  if (chosen === "percent") return "normalize";
  return chosen === true ? "zero" : null;
}

/** The `y` columns of a chart body: none only for a count. */
function findValueColumns(
  body: Record<string, unknown>,
  table: DatasetTable,
  aggregate: Aggregate | undefined,
): { column: DatasetColumn; index: number }[] {
  const names: unknown[] = Array.isArray(body.y) ? body.y : body.y === undefined ? [] : [body.y];
  const values = names.map((name) => findColumn(table, name, "y"));
  if (values.length === 0 && aggregate !== "count")
    throw new ChartBodyError("The chart has no y column.");
  return values;
}

/** The default value axis title: the one `y` column, or a word for a count or a fold. */
function toValueTitle(aggregate: Aggregate | undefined, single: DatasetColumn | undefined): string {
  if (aggregate === "count") return "Count";
  return single?.title ?? "Value";
}

/** Reads the chart body against its resolved table. Throws a `ChartBodyError` with the reason. */
function toChartBody(body: Record<string, unknown>, table: DatasetTable): ChartBody {
  const type = CHART_TYPES.find((name) => name === body.type);
  if (type === undefined) throw new ChartBodyError("The chart type is not one of the six types.");
  const aggregate = AGGREGATES.find((name) => name === body.aggregate);
  const x = findColumn(table, body.x, "x");
  const values = findValueColumns(body, table, aggregate);
  const series = body.series === undefined ? undefined : findColumn(table, body.series, "series");
  return {
    type,
    x: x.column,
    xIndex: x.index,
    values,
    ...(series === undefined ? {} : { series }),
    ...(aggregate === undefined ? {} : { aggregate }),
    ...toChartOptions(type, body),
    xTitle: findText(body, "x-title") ?? x.column.title,
    ...toValueText(body, values, series, aggregate),
  };
}

/** The value title, the series title and the number format of a chart body. */
function toValueText(
  body: Record<string, unknown>,
  values: { column: DatasetColumn }[],
  series: { column: DatasetColumn } | undefined,
  aggregate: Aggregate | undefined,
): Pick<ChartBody, "yTitle" | "seriesTitle" | "format"> {
  const folded = values.length > 1;
  const first = values[0]?.column;
  const seriesTitle = folded ? "Series" : series?.column.title;
  const format = toNumberFormat(body["number-format"]) ?? first?.numberFormat;
  return {
    yTitle: findText(body, "y-title") ?? toValueTitle(aggregate, folded ? undefined : first),
    ...(seriesTitle === undefined ? {} : { seriesTitle }),
    ...(format === undefined || aggregate === "count" ? {} : { format }),
  };
}

/** The drawing options of a chart body, with the default of each type. */
function toChartOptions(
  type: ChartType,
  body: Record<string, unknown>,
): Pick<ChartBody, "stack" | "horizontal" | "sort" | "labels" | "zero"> {
  return {
    stack: toStack(type, body.stack),
    horizontal: type === "bar" && body.horizontal === true,
    sort: body.sort === "ascending" || body.sort === "descending" ? body.sort : "data",
    labels: typeof body.labels === "boolean" ? body.labels : type === "pie" || type === "donut",
    zero: body.zero !== false || (type !== "line" && type !== "scatter"),
  };
}

/** Epoch milliseconds of a date, datetime, year or yearmonth value (compiler rule 4). */
function toEpoch(text: string, type: string): number {
  // setUTCFullYear keeps years 0 to 99, which Date.UTC reads as 1900 to 1999.
  const year = Number(text.slice(0, 4));
  if (type === "year") return new Date(0).setUTCFullYear(year, 0, 1);
  if (type === "yearmonth")
    return new Date(0).setUTCFullYear(year, Number(text.slice(5, 7)) - 1, 1);
  if (type === "date")
    return new Date(0).setUTCFullYear(
      year,
      Number(text.slice(5, 7)) - 1,
      Number(text.slice(8, 10)),
    );
  // A fraction of more than 3 digits is beyond what Date can hold.
  return Date.parse(text.replace(/(\.\d{3})\d+/u, "$1"));
}

function isTemporalX(body: ChartBody): boolean {
  return (
    body.type !== "bar" && body.type !== "pie" && body.type !== "donut" && TEMPORAL.has(body.x.type)
  );
}

function isNumericX(body: ChartBody): boolean {
  return (
    (body.type === "line" || body.type === "area" || body.type === "scatter") &&
    NUMERIC.has(body.x.type)
  );
}

/** A computed fraction to 15 significant digits, so a sum of 0.1 and 0.2 is 0.3. Integers stay exact. */
function tidyNumber(value: number): number {
  return Number.isInteger(value) ? value : Number(value.toPrecision(15));
}

/**
 * The sum of the values. A sum whose running total passes the largest double is taken again on the
 * values scaled down by a power of two, which is exact, so a finite result stays finite.
 */
function sumValues(values: readonly number[]): number {
  const plain = values.reduce((total, value) => total + value, 0);
  if (Number.isFinite(plain)) return plain;
  const scale = 2 ** Math.ceil(Math.log2(values.length));
  const sum = values.reduce((total, value) => total + value / scale, 0) * scale;
  if (!Number.isFinite(sum)) throw new ChartBodyError("A sum is beyond the largest number.");
  return sum;
}

function aggregateValues(values: number[], rows: number, aggregate: Aggregate): number | null {
  if (aggregate === "count") return rows;
  if (values.length === 0) return null;
  const sorted = values.toSorted((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const results: Record<Exclude<Aggregate, "count">, () => number> = {
    // Only arithmetic on two or more values rounds; a lone value, a min or a max stays exact.
    sum: () => (values.length === 1 ? (values[0] ?? 0) : tidyNumber(sumValues(values))),
    // Each value is divided first, so two values near the largest double do not overflow.
    mean: () =>
      values.length === 1
        ? (values[0] ?? 0)
        : tidyNumber(values.reduce((total, value) => total + value / values.length, 0)),
    median: () =>
      sorted.length % 2 === 1
        ? (sorted[middle] ?? 0)
        : tidyNumber((sorted[middle - 1] ?? 0) / 2 + (sorted[middle] ?? 0) / 2),
    min: () => sorted[0] ?? 0,
    max: () => sorted.at(-1) ?? 0,
  };
  return results[aggregate]();
}

/** The series name of a cell: none without a series column, and empty for an absent value. */
function toSeriesName(cell: DatasetCell | undefined): string | undefined {
  if (cell === undefined) return undefined;
  return cell === null ? "" : String(cell);
}

function toPoint(x: DatasetCell, series: string | undefined, value: number | null): Point {
  return { x, ...(series === undefined ? {} : { series }), y: value };
}

/**
 * The series name of each folded `y` column: its title, with its name when titles repeat. A made
 * name that meets another title or name gets a number, so each column stays its own series.
 */
function toFoldNames(values: ChartBody["values"]): string[] {
  const titles = values.map(({ column }) => column.title);
  const used = new Set<string>();
  return values.map(({ column }) => {
    const isUnique = titles.indexOf(column.title) === titles.lastIndexOf(column.title);
    const base = isUnique ? column.title : `${column.title} (${column.name})`;
    // A title stands for itself; a made name must also miss every title.
    const taken = (candidate: string): boolean =>
      used.has(candidate) || (candidate !== column.title && titles.includes(candidate));
    let name = base;
    for (let count = 2; taken(name); count += 1) name = `${base} ${String(count)}`;
    used.add(name);
    return name;
  });
}

/** The points of each source row: one for each `y` column, or one for a count. */
function toRawPoints(body: ChartBody, table: DatasetTable): Point[] {
  const points: Point[] = [];
  const foldNames = toFoldNames(body.values);
  for (const row of table.rows) {
    const x = row[body.xIndex] ?? null;
    if (x === null) continue;
    const seriesCell = body.series === undefined ? undefined : (row[body.series.index] ?? null);
    if (body.values.length === 0) points.push(toPoint(x, toSeriesName(seriesCell), null));
    for (const [position, { index }] of body.values.entries()) {
      const cell = row[index] ?? null;
      const series = body.values.length > 1 ? foldNames[position] : toSeriesName(seriesCell);
      points.push(toPoint(x, series, typeof cell === "number" ? cell : null));
    }
  }
  return points;
}

/** The rank of each distinct key, by a list, by value or by first appearance. */
function rankKeys(
  keys: string[],
  order: string[] | undefined,
  compare?: (left: string, right: string) => number,
): Map<string, number> {
  const distinct = [...new Set(keys)];
  const ranked =
    order === undefined
      ? compare === undefined
        ? distinct
        : distinct.toSorted(compare)
      : distinct.toSorted((left, right) => order.indexOf(left) - order.indexOf(right));
  return new Map(ranked.map((key, rank) => [key, rank]));
}

function groupPoints(points: Point[], aggregate: Aggregate | undefined): Point[] {
  if (aggregate === undefined) return points;
  const groups = new Map<string, { point: Point; values: number[]; rows: number }>();
  for (const point of points) {
    const key = JSON.stringify([point.x, point.series ?? null]);
    const group = groups.get(key) ?? { point, values: [], rows: 0 };
    group.rows += 1;
    if (point.y !== null) group.values.push(point.y);
    groups.set(key, group);
  }
  const grouped: Point[] = [];
  for (const { point, values, rows } of groups.values())
    grouped.push({ ...point, y: aggregateValues(values, rows, aggregate) });
  return grouped;
}

/** Resolve, aggregate and order the points: `x` order, then series order (compiler rules 1 and 3). */
function buildPoints(body: ChartBody, table: DatasetTable): Point[] {
  const points = groupPoints(toRawPoints(body, table), body.aggregate);
  const xKey = (point: Point): string => String(point.x);
  let compare: ((left: string, right: string) => number) | undefined;
  if (isTemporalX(body))
    compare = (left, right) => toEpoch(left, body.x.type) - toEpoch(right, body.x.type);
  else if (isNumericX(body)) compare = (left, right) => Number(left) - Number(right);
  let xRanks = rankKeys(points.map(xKey), body.x.categories, compare);
  if (body.sort !== "data") {
    const totals = new Map<string, number>();
    for (const point of points)
      totals.set(xKey(point), (totals.get(xKey(point)) ?? 0) + (point.y ?? 0));
    const sign = body.sort === "ascending" ? 1 : -1;
    xRanks = rankKeys(
      [...xRanks.keys()],
      undefined,
      (left, right) => sign * ((totals.get(left) ?? 0) - (totals.get(right) ?? 0)),
    );
  }
  const seriesRanks = rankKeys(
    points.map((point) => point.series ?? ""),
    body.values.length > 1 ? undefined : body.series?.column.categories,
  );
  const ordered = points.toSorted(
    (left, right) =>
      (xRanks.get(xKey(left)) ?? 0) - (xRanks.get(xKey(right)) ?? 0) ||
      (seriesRanks.get(left.series ?? "") ?? 0) - (seriesRanks.get(right.series ?? "") ?? 0),
  );
  return addShares(body, ordered);
}

/** The share of each point: of the whole for a pie, of its `x` total for a percent stack. */
/**
 * The size of each value divided by the largest size of its group, so a total of the sizes cannot
 * overflow even near the largest double.
 */
function buildScale(
  points: Point[],
  keyOf: (point: Point) => string,
  sizeOf: (point: Point) => number,
): (point: Point) => number {
  const largest = new Map<string, number>();
  for (const point of points)
    largest.set(keyOf(point), Math.max(largest.get(keyOf(point)) ?? 0, sizeOf(point)));
  return (point) => {
    const top = largest.get(keyOf(point)) ?? 0;
    return top > 0 ? sizeOf(point) / top : 0;
  };
}

function addShares(body: ChartBody, points: Point[]): Point[] {
  const isPie = body.type === "pie" || body.type === "donut";
  if (!isPie && body.stack !== "normalize") return points;
  const keyOf = (point: Point): string => (isPie ? "" : String(point.x));
  // A Vega normalize stack sizes each part by its absolute value; a pie counts values above 0.
  const sizeOf = (point: Point): number =>
    isPie ? Math.max(point.y ?? 0, 0) : Math.abs(point.y ?? 0);
  const scaled = buildScale(points, keyOf, sizeOf);
  const totals = new Map<string, number>();
  for (const point of points)
    totals.set(keyOf(point), (totals.get(keyOf(point)) ?? 0) + scaled(point));
  // A pie with no positive value has nothing to draw: the view shows the failure display.
  if (isPie && (totals.get("") ?? 0) === 0) throw new ChartBodyError("The pie values sum to 0.");
  // An arc has no negative size, so a negative value would draw arcs that overlap.
  if (isPie && points.some((point) => (point.y ?? 0) < 0))
    throw new ChartBodyError("A pie value is below 0.");
  return points.map((point) => {
    const total = totals.get(keyOf(point)) ?? 0;
    return { ...point, share: total > 0 ? scaled(point) / total : 0 };
  });
}

/** The d3 format of an axis for a number format of dataset CSV §3. `$` writes the locale currency. */
function toAxisFormat(format: NumberFormat | undefined): string | undefined {
  if (format === undefined) return undefined;
  if (format.style === "percent") return `.${String(format.decimals ?? 0)}%`;
  if (format.style === "currency") return `$,.${String(format.decimals ?? 2)}f`;
  if (format.decimals === undefined) return undefined;
  return `,.${String(format.decimals)}f`;
}

/** The text of the parts of `parts` with one of `types`, joined. */
function joinParts(parts: Intl.NumberFormatPart[], types: string[]): string {
  return parts
    .filter((part) => types.includes(part.type))
    .map((part) => part.value)
    .join("");
}

/**
 * The Vega number locale of the document language, so axis ticks use the separators and the
 * currency of the value labels. The grouping is always three digits.
 */
function toNumberLocale(lang: string, format: NumberFormat | undefined): Record<string, unknown> {
  let locale = "en";
  try {
    locale = Intl.NumberFormat.supportedLocalesOf([lang])[0] ?? "en";
  } catch {
    // A language tag that is not well formed falls back to English.
  }
  const parts = new Intl.NumberFormat(locale).formatToParts(12_345.6);
  const currency = format?.style === "currency" ? format.currency : undefined;
  let affixes = ["", ""];
  if (currency !== undefined) {
    const money = new Intl.NumberFormat(locale, { style: "currency", currency }).formatToParts(1);
    const first = money.findIndex((part) => part.type === "integer");
    const marks = ["currency", "literal"];
    affixes = [joinParts(money.slice(0, first), marks), joinParts(money.slice(first), marks)];
  }
  return {
    decimal: joinParts(parts, ["decimal"]) || ".",
    thousands: joinParts(parts, ["group"]),
    grouping: [3],
    currency: affixes,
  };
}

const PERCENT: NumberFormat = { style: "percent", decimals: 0 };

/** The label text of a point: the value, or the name and share of a slice. */
function toLabel(
  body: ChartBody,
  point: Point,
  valueColumn: Pick<DatasetColumn, "numberFormat">,
  lang: string,
): string {
  if (body.type !== "pie" && body.type !== "donut")
    return renderCellText(point.y, valueColumn, lang);
  const share = renderCellText(point.share ?? null, valueColumn, lang, PERCENT);
  return `${String(point.x)} ${share}`;
}

/** The spec row of each point, with `_row` and the label texts. */
function buildRows(
  body: ChartBody,
  points: Point[],
  lang: string,
): Record<string, string | number | null>[] {
  const lastOfSeries = new Map<string, number>();
  for (const [index, point] of points.entries())
    if (point.y !== null) lastOfSeries.set(point.series ?? "", index);
  const valueColumn = toFormatColumn(body);
  return points.map((point, index) => {
    const x =
      isTemporalX(body) && typeof point.x === "string" ? toEpoch(point.x, body.x.type) : point.x;
    const row: Record<string, string | number | null> = {
      _row: index,
      [X]: typeof x === "boolean" ? String(x) : x,
      [Y]: point.y,
    };
    if (point.series !== undefined) row[SERIES] = point.series;
    if (point.share !== undefined) row[SHARE] = point.share;
    if (body.labels) row[LABEL] = toLabel(body, point, valueColumn, lang);
    if (body.type === "line")
      row[END_LABEL] =
        lastOfSeries.get(point.series ?? "") === index ? (point.series ?? body.yTitle) : "";
    return row;
  });
}

/** The number format of the value column, as a column option. */
function toFormatColumn(body: ChartBody): Pick<DatasetColumn, "numberFormat"> {
  return body.format === undefined ? {} : { numberFormat: body.format };
}

/** A detail text cut to the scene text limit, so a long cell cannot fail the scene check. */
function cutText(text: string): string {
  return text.slice(0, SCENE_LIMITS.content);
}

/** The detail of each point: the `x` text, then the series, the value and the share. */
function buildDetails(body: ChartBody, points: Point[], lang: string): SceneDetail[] {
  return points.map((point) => {
    const lines: SceneDetail["lines"] = [];
    if (point.series !== undefined)
      lines.push({ label: body.seriesTitle ?? "Series", value: point.series });
    const value = renderCellText(point.y, toFormatColumn(body), lang);
    lines.push({ label: body.yTitle, value: value === "" ? "No value" : value });
    if (point.share !== undefined) {
      lines.push({
        label: "Share",
        value: renderCellText(point.share, {}, lang, { style: "percent", decimals: 1 }),
      });
    }
    return {
      title: cutText(renderCellText(point.x, body.x, lang)),
      lines: lines.map((line) => ({ label: cutText(line.label), value: cutText(line.value) })),
    };
  });
}

/** The first of `base`, `base_2`, `base_3` and so on that no column holds yet, so header names stay unique. */
function toFreeName(base: string, columns: DatasetColumn[]): string {
  const taken = new Set(columns.map(({ name }) => name));
  let name = base;
  for (let count = 2; taken.has(name); count += 1) name = `${base}_${count}`;
  return name;
}

/** The resolved table of "Show data": `x`, the series and the value, as the spec rows hold them. */
function buildResolvedTable(body: ChartBody, points: Point[]): DatasetTable {
  const columns: DatasetColumn[] = [{ ...body.x, title: body.xTitle }];
  if (body.seriesTitle !== undefined)
    columns.push({ name: toFreeName("series", columns), type: "string", title: body.seriesTitle });
  const valueColumn: DatasetColumn = {
    name: toFreeName("value", columns),
    type: body.aggregate === "count" ? "integer" : "number",
    title: body.yTitle,
    ...(body.format === undefined ? {} : { numberFormat: body.format }),
  };
  columns.push(valueColumn);
  const rows = points.map((point) =>
    body.seriesTitle === undefined ? [point.x, point.y] : [point.x, point.series ?? null, point.y],
  );
  return { columns, rows };
}

type Channel = Record<string, unknown>;

/** The domain channel of a cartesian chart. */
function buildDomainChannel(body: ChartBody): Channel {
  const axis = { labelAngle: 0, labelOverlap: true };
  if (isTemporalX(body))
    return { field: X, type: "temporal", title: body.xTitle, scale: { type: "utc" }, axis };
  if (isNumericX(body)) {
    return {
      field: X,
      type: "quantitative",
      title: body.xTitle,
      scale: { zero: body.zero && body.type === "scatter" },
      axis,
    };
  }
  return { field: X, type: "nominal", title: body.xTitle, sort: null, axis };
}

function buildValueChannel(body: ChartBody): Channel {
  const format = toAxisFormat(body.stack === "normalize" ? PERCENT : body.format);
  // A percent stack draws the scaled shares of each `x`: their sum stays finite where values overflow.
  const isPercent = body.stack === "normalize";
  return {
    field: isPercent ? SHARE : Y,
    type: "quantitative",
    title: body.yTitle,
    axis: { ...(format === undefined ? {} : { format }), tickCount: 5 },
    ...(body.zero ? {} : { scale: { zero: false } }),
    ...(body.type === "bar" || body.type === "area" ? { stack: body.stack } : {}),
  };
}

/** The encoding of the main unit spec of a cartesian chart. */
function buildCartesianEncoding(body: ChartBody, showLegend: boolean): Record<string, Channel> {
  const [domainChannel, valueChannel] = body.horizontal ? ["y", "x"] : ["x", "y"];
  const encoding: Record<string, Channel> = {
    [domainChannel]: buildDomainChannel(body),
    [valueChannel]: buildValueChannel(body),
    order: ORDER,
  };
  if (body.seriesTitle !== undefined) {
    const group = { field: SERIES, type: "nominal", title: body.seriesTitle, sort: null };
    encoding.color = {
      ...group,
      legend: showLegend ? { title: body.seriesTitle, orient: "top" } : null,
    };
    if (body.type === "scatter")
      encoding.shape = {
        ...group,
        legend: showLegend ? { title: body.seriesTitle, orient: "top" } : null,
      };
    if (body.type === "bar" && body.stack === null)
      encoding[body.horizontal ? "yOffset" : "xOffset"] = group;
  }
  return encoding;
}

function buildCartesianLayers(body: ChartBody): Record<string, unknown>[] {
  const isLine = body.type === "line";
  const main = buildCartesianEncoding(body, !isLine);
  const marks: Record<ChartType, Record<string, unknown>> = {
    bar: { type: "bar" },
    line: { type: "line", point: true },
    area: { type: "area", opacity: 0.85 },
    scatter: { type: "point", filled: true, size: 48 },
    pie: { type: "arc" },
    donut: { type: "arc" },
  };
  const layers: Record<string, unknown>[] = [{ mark: marks[body.type], encoding: main }];
  const textOf = (field: string): Record<string, Channel> => {
    const { color, shape: _shape, ...position } = main;
    return {
      ...position,
      ...(color === undefined ? {} : { color }),
      text: { field, type: "nominal" },
    };
  };
  if (body.labels && body.type === "bar") {
    const stacked = body.stack !== null;
    const mark = body.horizontal
      ? {
          type: "text",
          align: stacked ? "right" : "left",
          baseline: "middle",
          dx: stacked ? -4 : 4,
        }
      : {
          type: "text",
          align: "center",
          baseline: stacked ? "top" : "bottom",
          dy: stacked ? 4 : -4,
        };
    const { color: _color, ...text } = textOf(LABEL);
    layers.push({ mark, encoding: text });
  }
  if (isLine && body.labels)
    layers.push({ mark: { type: "text", baseline: "bottom", dy: -8 }, encoding: textOf(LABEL) });
  if (isLine)
    layers.push({
      mark: { type: "text", align: "left", baseline: "middle", dx: 8 },
      encoding: textOf(END_LABEL),
    });
  return layers;
}

function buildPieLayers(body: ChartBody): Record<string, unknown>[] {
  // The shares are scaled, so their stack stays finite where the values would overflow.
  const theta = { field: SHARE, type: "quantitative", stack: "zero", title: body.yTitle };
  const color = {
    field: X,
    type: "nominal",
    sort: null,
    title: body.xTitle,
    legend: body.labels ? null : { title: body.xTitle, orient: "right" },
  };
  const arc = {
    type: "arc",
    outerRadius: PIE_RADIUS,
    ...(body.type === "donut" ? { innerRadius: PIE_RADIUS * 0.6 } : {}),
  };
  const layers: Record<string, unknown>[] = [
    { mark: arc, encoding: { theta, color, order: ORDER } },
  ];
  if (body.labels) {
    layers.push({
      mark: { type: "text" },
      encoding: {
        theta,
        radius: { value: PIE_RADIUS + 30 },
        text: { field: LABEL, type: "nominal" },
        order: ORDER,
      },
    });
  }
  return layers;
}

/** The bar end radius of FR-011: the theme radius, at most half the bar width. */
function clampRadius(body: ChartBody, points: Point[], radius: number): number {
  const length = body.horizontal ? HEIGHT : WIDTH;
  const categories = new Set(points.map((point) => String(point.x))).size || 1;
  const groups =
    body.stack === null && body.seriesTitle !== undefined
      ? new Set(points.map((point) => point.series)).size
      : 1;
  const barWidth = ((length / categories) * 0.8) / groups;
  return Math.max(0, Math.min(radius, Math.floor(barWidth / 2)));
}

/**
 * Compiles one `chart` block and its resolved table to the locked Vega-Lite profile. Throws a
 * `ChartBodyError` when the body names no column, or has no `y` column.
 */
export function buildChartSpec(
  body: Record<string, unknown>,
  table: DatasetTable,
  options: ChartOptions = {},
): ChartBuild {
  const chart = toChartBody(body, table);
  const theme = options.theme ?? DEFAULT_CHART_THEME.light;
  const lang = options.lang ?? "en";
  const points = buildPoints(chart, table);
  const isPie = chart.type === "pie" || chart.type === "donut";
  const config = {
    ...buildChartConfig(
      { ...theme, bar: { cornerRadiusEnd: clampRadius(chart, points, theme.bar.cornerRadiusEnd) } },
      chart.horizontal ? "x" : "y",
    ),
    locale: { number: toNumberLocale(lang, chart.format) },
  };
  const layers = isPie ? buildPieLayers(chart) : buildCartesianLayers(chart);
  const units = layers.length === 1 ? (layers[0] ?? {}) : { layer: layers };
  const spec = {
    $schema: SCHEMA,
    width: WIDTH,
    height: HEIGHT,
    autosize: { type: "fit", contains: "padding" },
    padding: 8,
    data: { values: buildRows(chart, points, lang) },
    ...units,
    config,
  };
  const roleNames: Record<ChartType, string> = {
    bar: "bar chart",
    line: "line chart",
    area: "area chart",
    scatter: "scatter chart",
    pie: "pie chart",
    donut: "donut chart",
  };
  return {
    spec,
    table: buildResolvedTable(chart, points),
    details: buildDetails(chart, points, lang),
    roleDescription: roleNames[chart.type],
  };
}
