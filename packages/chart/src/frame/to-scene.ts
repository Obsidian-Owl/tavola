/* oxlint-disable id-length -- scene format §2 names the coordinates x and y */
/* oxlint-disable no-underscore-dangle -- engine config §2.2 names the row key _row */
/**
 * `toScene` of engine config §2.3: the Vega scenegraph of a chart to a Tavola scene. Paths come
 * from Vega's own canvas path code through a `PathContext`. Theme colours become colour roles.
 */
import { Marks } from "vega-scenegraph";
import {
  CATEGORY_ROLES,
  SCENE_LIMITS,
  type ColorRole,
  type Paint,
  type Scene,
  type SceneDetail,
  type SceneNode,
  type Shape,
  type Stroke,
} from "../scene-types.ts";
import { PathContext } from "./path-context.ts";

/** The parts of a Vega scenegraph vegaItem and mark that `toScene` reads. */
interface VegaItem {
  [key: string]: unknown;
  items?: VegaMark[];
  datum?: unknown;
}

interface VegaMark {
  marktype: string;
  role?: string;
  items: VegaItem[];
}

/** The colour roles of each theme colour, by lowercase hex, in config order. Two roles can share a colour. */
export type RoleMap = Map<string, ColorRole[]>;

/** The roles that each kind of node prefers when its colour stands for more than one role. */
const TEXT_ROLES: readonly ColorRole[] = ["color.text", "color.text-muted"];
const LINE_ROLES: readonly ColorRole[] = ["color.border", "color.text-muted"];
const MARK_ROLES: readonly ColorRole[] = CATEGORY_ROLES;
const BACKGROUND_ROLES: readonly ColorRole[] = ["color.background"];
/** A mark edge: the background gap between bars, or the category colour of a line. */
const EDGE_ROLES: readonly ColorRole[] = [...BACKGROUND_ROLES, ...MARK_ROLES];

/** The marks whose items are data marks, with a row key (components §8). */
const DATA_MARKS = new Set(["rect", "symbol", "arc", "area"]);

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getNumber(vegaItem: VegaItem, key: string, fallback = 0): number {
  const value = vegaItem[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clampCoordinate(value: number): number {
  return Math.max(-SCENE_LIMITS.coordinate, Math.min(SCENE_LIMITS.coordinate, value));
}

/** The colour roles of the theme colours in a spec `config` (themes and PDF §4). */
export function buildRoleMap(config: unknown): RoleMap {
  const roles: RoleMap = new Map();
  const add = (colour: unknown, role: ColorRole): void => {
    if (typeof colour !== "string") return;
    const list = roles.get(colour.toLowerCase()) ?? [];
    if (!list.includes(role)) roles.set(colour.toLowerCase(), [...list, role]);
  };
  if (!isMapping(config)) return roles;
  const range = isMapping(config.range) ? config.range : {};
  const category = Array.isArray(range.category) ? range.category : [];
  for (const [index, role] of CATEGORY_ROLES.entries()) add(category[index], role);
  const axis = isMapping(config.axis) ? config.axis : {};
  const title = isMapping(config.title) ? config.title : {};
  add(config.background, "color.background");
  add(title.color, "color.text");
  add(axis.titleColor, "color.text");
  add(axis.labelColor, "color.text-muted");
  add(axis.gridColor, "color.border");
  return roles;
}

const HEX = /^#(?:[\da-f]{3}|[\da-f]{6})$/iu;
const COLOUR_FUNCTION =
  /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)$/iu;

/** A hex or `rgb()` colour to its four channels, 0 to 255. */
function toChannels(colour: string): number[] | undefined {
  if (HEX.test(colour)) {
    const hex = colour.length === 4 ? colour.replaceAll(/[\da-f]/giu, "$&$&") : colour;
    const digits = hex.slice(1).match(/../gu) ?? [];
    return [...digits.map((pair) => Number.parseInt(pair, 16)), 255];
  }
  const match = COLOUR_FUNCTION.exec(colour);
  if (match === null) return undefined;
  return [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Math.round(Number(match[4] ?? 1) * 255),
  ];
}

/** A Vega colour to a scene paint: a theme role, an RGBA colour, or none. */
function toPaint(
  style: unknown,
  alpha: number,
  roles: RoleMap,
  prefer: readonly ColorRole[],
): Paint {
  if (typeof style !== "string" || style === "transparent" || style === "none")
    return { kind: "none" };
  const lower = style.toLowerCase();
  const list = roles.get(lower) ?? [];
  const role = list.find((candidate) => prefer.includes(candidate)) ?? list[0];
  if (role !== undefined) return { kind: "role", role };
  const channels = toChannels(lower);
  if (channels === undefined) return { kind: "none" };
  const [red = 0, green = 0, blue = 0, opacity = 255] = channels.map((channel) =>
    Math.max(0, Math.min(255, Math.round(channel))),
  );
  return { kind: "color", rgba: [red, green, blue, Math.round(opacity * Math.min(1, alpha))] };
}

/**
 * The node opacity that keeps the alpha of a fill: a theme role has no alpha of its own, so the
 * node carries it. An RGBA colour holds its alpha already.
 */
function toNodeOpacity(fill: Paint, alpha: number, opacity = 1): number {
  const kept = fill.kind === "role" ? alpha : 1;
  return Math.max(0, Math.min(1, opacity * kept));
}

/** Writes scene nodes in tree order, with the parent of each. */
class SceneWriter {
  readonly nodes: SceneNode[] = [];
  readonly #roles: RoleMap;
  readonly #rows: number;

  constructor(roles: RoleMap, rows: number) {
    this.#roles = roles;
    this.#rows = rows;
  }

  /** The paint of a Vega colour. Where the colour has more than one role, a role of `prefer` wins. */
  paint(style: unknown, alpha: number, prefer: readonly ColorRole[]): Paint {
    return toPaint(style, alpha, this.#roles, prefer);
  }

  push(node: SceneNode): number {
    if (this.nodes.length >= SCENE_LIMITS.nodes)
      throw new RangeError("The chart has more marks than the viewer can draw.");
    this.nodes.push(node);
    return this.nodes.length - 1;
  }

  /** The row key, detail and focus order of a data mark, from the `_row` of its datum. */
  keyOf(datum: unknown): Pick<SceneNode, "key" | "detail" | "focusOrder" | "role"> {
    const row = isMapping(datum) ? datum._row : undefined;
    if (typeof row !== "number" || !Number.isInteger(row) || row < 0 || row >= this.#rows)
      return { role: "none" };
    return { role: "symbol", key: `r${String(row)}`, detail: row, focusOrder: row };
  }
}

function toStroke(
  writer: SceneWriter,
  vegaItem: VegaItem,
  prefer: readonly ColorRole[],
  state?: { style: unknown; alpha: number; width: number; dash: number[] },
): Stroke | undefined {
  const style = state?.style ?? vegaItem.stroke;
  const width = state?.width ?? getNumber(vegaItem, "strokeWidth", 1);
  const paint = writer.paint(
    style,
    state?.alpha ?? getNumber(vegaItem, "strokeOpacity", 1),
    prefer,
  );
  if (paint.kind === "none" || width <= 0) return undefined;
  const dash =
    state?.dash ??
    (Array.isArray(vegaItem.strokeDash)
      ? vegaItem.strokeDash.filter((entry) => typeof entry === "number")
      : []);
  return {
    paint,
    width: Math.min(width, 20),
    dash: dash.slice(0, 4).map((entry) => Math.max(0, entry)),
  };
}

/** One path node from Vega's canvas path code of `marktype`. */
function writeDrawn(
  writer: SceneWriter,
  parent: number,
  marktype: string,
  items: VegaItem[],
  datum: unknown,
  isDataMark: boolean,
): void {
  const draw: unknown = Reflect.get(Marks, marktype);
  const drawMark: unknown = isMapping(draw) ? draw.draw : undefined;
  if (typeof drawMark !== "function") return;
  const context = new PathContext();
  Reflect.apply(drawMark, undefined, [context, { items }]);
  if (context.commands.length === 0) return;
  const [fill] = context.fills;
  const [strokeState] = context.strokes;
  const shape: Shape =
    context.plainRect === undefined
      ? { kind: "path", commands: context.commands }
      : { kind: "rect", ...context.plainRect, radius: 0 };
  const stroke =
    strokeState === undefined
      ? undefined
      : toStroke(writer, items[0] ?? {}, EDGE_ROLES, strokeState);
  const paint: Paint =
    fill === undefined ? { kind: "none" } : writer.paint(fill.style, fill.alpha, MARK_ROLES);
  writer.push({
    parent,
    shape,
    fill: paint,
    ...(stroke === undefined ? {} : { stroke }),
    opacity: toNodeOpacity(paint, fill?.alpha ?? 1),
    ...(isDataMark ? writer.keyOf(datum) : { role: "none" }),
  });
}

function toWeight(weight: unknown): number {
  if (typeof weight === "number") return weight;
  return weight === "bold" ? 700 : 400;
}

const ANCHORS: Record<string, "start" | "middle" | "end"> = {
  left: "start",
  center: "middle",
  right: "end",
};
const BASELINES: Record<string, "top" | "middle" | "alphabetic" | "bottom"> = {
  top: "top",
  "line-top": "top",
  middle: "middle",
  bottom: "bottom",
  "line-bottom": "bottom",
  alphabetic: "alphabetic",
};

/** A Vega text value to one line: lines join with spaces. */
function toText(raw: unknown): string {
  if (Array.isArray(raw)) return raw.map((line) => toText(line)).join(" ");
  if (typeof raw === "string") return raw;
  if (typeof raw === "number" || typeof raw === "boolean") return String(raw);
  return "";
}

function writeText(writer: SceneWriter, parent: number, vegaItem: VegaItem): void {
  const content = toText(vegaItem.text).slice(0, SCENE_LIMITS.content);
  if (content.trim() === "") return;
  let [x, y] = [getNumber(vegaItem, "x"), getNumber(vegaItem, "y")];
  const radius = getNumber(vegaItem, "radius");
  if (radius !== 0) {
    const theta = getNumber(vegaItem, "theta") - Math.PI / 2;
    x += radius * Math.cos(theta);
    y += radius * Math.sin(theta);
  }
  const numeric = toWeight(vegaItem.fontWeight);
  const limit = getNumber(vegaItem, "limit");
  writer.push({
    parent,
    shape: {
      kind: "text",
      x: clampCoordinate(x + getNumber(vegaItem, "dx")),
      y: clampCoordinate(y + getNumber(vegaItem, "dy")),
      content,
      font: "body",
      size: Math.max(6, Math.min(96, getNumber(vegaItem, "fontSize", 11))),
      weight: numeric >= 600 ? "bold" : numeric >= 500 ? "semibold" : "regular",
      anchor: ANCHORS[String(vegaItem.align)] ?? "start",
      baseline: BASELINES[String(vegaItem.baseline)] ?? "alphabetic",
      angle: Math.max(-90, Math.min(90, getNumber(vegaItem, "angle"))),
      ...(limit > 0 ? { maxWidth: limit } : {}),
    },
    fill: writer.paint(vegaItem.fill, getNumber(vegaItem, "fillOpacity", 1), TEXT_ROLES),
    opacity: Math.max(0, Math.min(1, getNumber(vegaItem, "opacity", 1))),
    role: "none",
  });
}

function writeRule(writer: SceneWriter, parent: number, vegaItem: VegaItem): void {
  const stroke = toStroke(writer, vegaItem, LINE_ROLES);
  if (stroke === undefined) return;
  const [x1, y1] = [getNumber(vegaItem, "x"), getNumber(vegaItem, "y")];
  writer.push({
    parent,
    shape: {
      kind: "line",
      x1: clampCoordinate(x1),
      y1: clampCoordinate(y1),
      x2: clampCoordinate(getNumber(vegaItem, "x2", x1)),
      y2: clampCoordinate(getNumber(vegaItem, "y2", y1)),
    },
    fill: { kind: "none" },
    stroke,
    opacity: Math.max(0, Math.min(1, getNumber(vegaItem, "opacity", 1))),
    role: "none",
  });
}

function writeSymbol(
  writer: SceneWriter,
  parent: number,
  vegaItem: VegaItem,
  isDataMark: boolean,
): void {
  const shape = vegaItem.shape ?? "circle";
  if (shape !== "circle") {
    writeDrawn(writer, parent, "symbol", [vegaItem], vegaItem.datum, isDataMark);
    return;
  }
  const stroke = vegaItem.stroke === undefined ? undefined : toStroke(writer, vegaItem, EDGE_ROLES);
  const circleFill = writer.paint(vegaItem.fill, getNumber(vegaItem, "fillOpacity", 1), MARK_ROLES);
  writer.push({
    parent,
    shape: {
      kind: "circle",
      cx: clampCoordinate(getNumber(vegaItem, "x")),
      cy: clampCoordinate(getNumber(vegaItem, "y")),
      // Vega draws a circle symbol of area size with the radius sqrt(size) / 2.
      r: Math.sqrt(getNumber(vegaItem, "size", 64)) / 2,
    },
    fill: circleFill,
    ...(stroke === undefined ? {} : { stroke }),
    opacity: toNodeOpacity(
      circleFill,
      getNumber(vegaItem, "fillOpacity", 1),
      getNumber(vegaItem, "opacity", 1),
    ),
    ...(isDataMark ? writer.keyOf(vegaItem.datum) : { role: "none" }),
  });
}

function writeMark(writer: SceneWriter, parent: number, mark: VegaMark): void {
  const isDataMark = mark.role === "mark" && DATA_MARKS.has(mark.marktype);
  const { marktype, items } = mark;
  if (marktype === "group") {
    for (const vegaItem of items) writeGroup(writer, parent, vegaItem);
  } else if (marktype === "line" || marktype === "area") {
    if (items.length > 0) writeDrawn(writer, parent, marktype, items, items[0]?.datum, isDataMark);
  } else {
    for (const vegaItem of items) writeShape(writer, parent, mark, vegaItem, isDataMark);
  }
}

/** One item of a mark that draws one shape per item. */
function writeShape(
  writer: SceneWriter,
  parent: number,
  mark: VegaMark,
  vegaItem: VegaItem,
  isDataMark: boolean,
): void {
  const { marktype } = mark;
  if (getNumber(vegaItem, "opacity", 1) === 0) return;
  if (marktype === "text") writeText(writer, parent, vegaItem);
  else if (marktype === "rule") writeRule(writer, parent, vegaItem);
  else if (marktype === "symbol") writeSymbol(writer, parent, vegaItem, isDataMark);
  else writeDrawn(writer, parent, marktype, [vegaItem], vegaItem.datum, isDataMark);
}

/** The fill and stroke of a group, as a rect behind its marks. */
function writeBackground(
  writer: SceneWriter,
  parent: number,
  vegaItem: VegaItem,
  width: number,
  height: number,
): void {
  const fill = writer.paint(vegaItem.fill, getNumber(vegaItem, "fillOpacity", 1), BACKGROUND_ROLES);
  const hasStroke = vegaItem.stroke !== undefined && vegaItem.stroke !== null;
  const stroke = hasStroke ? toStroke(writer, vegaItem, LINE_ROLES) : undefined;
  if ((fill.kind === "none" && stroke === undefined) || width <= 0 || height <= 0) return;
  writer.push({
    parent,
    shape: { kind: "rect", x: 0, y: 0, width, height, radius: 0 },
    fill,
    ...(stroke === undefined ? {} : { stroke }),
    opacity: 1,
    role: "none",
  });
}

function writeGroup(writer: SceneWriter, parent: number | undefined, vegaItem: VegaItem): number {
  const [width, height] = [
    Math.max(0, getNumber(vegaItem, "width")),
    Math.max(0, getNumber(vegaItem, "height")),
  ];
  const index = writer.push({
    ...(parent === undefined ? {} : { parent }),
    shape: { kind: "group" },
    fill: { kind: "none" },
    opacity: Math.max(0, Math.min(1, getNumber(vegaItem, "opacity", 1))),
    translate: {
      x: clampCoordinate(getNumber(vegaItem, "x")),
      y: clampCoordinate(getNumber(vegaItem, "y")),
    },
    ...(vegaItem.clip === true ? { clip: { x: 0, y: 0, width, height, radius: 0 } } : {}),
    role: parent === undefined ? "object" : "none",
  });
  writeBackground(writer, index, vegaItem, width, height);
  for (const mark of vegaItem.items ?? []) writeMark(writer, index, mark);
  return index;
}

/**
 * The scene of a Vega scenegraph. `origin` is the view origin, `details` the detail of each spec
 * row, and `roles` the colour role of each theme colour. Throws a `RangeError` over the node limit.
 */
export function toScene(
  root: VegaMark,
  size: { width: number; height: number; origin: [number, number] },
  details: SceneDetail[],
  roles: RoleMap,
): Scene {
  const writer = new SceneWriter(roles, details.length);
  const top = writer.push({
    shape: { kind: "group" },
    fill: { kind: "none" },
    opacity: 1,
    translate: { x: size.origin[0], y: size.origin[1] },
    role: "object",
  });
  writeMark(writer, top, root);
  return { width: size.width, height: size.height, nodes: writer.nodes, details };
}
