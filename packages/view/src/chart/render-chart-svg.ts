/**
 * The SVG of a checked scene (feature 033 FR-008, FR-009; scene format §4). It makes only the
 * elements of the six shapes and `clipPath`, and sets only the attributes of scene format §4. Each
 * value comes from numbers, a theme colour or a fixed word. Text goes in through `textContent`.
 */
import { toCssFontList } from "./to-css-font-list.ts";
import {
  CATEGORY_ROLES,
  type ChartThemeConfig,
  type ColorRole,
  type Paint,
  type PathCommand,
  type Scene,
  type SceneNode,
  type ScenePoint,
  type Shape,
} from "@tavola/chart";

const SVG = "http://www.w3.org/2000/svg";

/** The attributes of scene format §4, and the `id` and `viewBox` that the renderer makes. */
type SvgAttribute =
  | "x"
  | "y"
  | "width"
  | "height"
  | "rx"
  | "cx"
  | "cy"
  | "r"
  | "x1"
  | "y1"
  | "x2"
  | "y2"
  | "d"
  | "transform"
  | "fill"
  | "fill-opacity"
  | "stroke"
  | "stroke-width"
  | "stroke-dasharray"
  | "opacity"
  | "font-family"
  | "font-size"
  | "font-weight"
  | "text-anchor"
  | "dominant-baseline"
  | "role"
  | "aria-label"
  | "aria-describedby"
  | "aria-roledescription"
  | "tabindex"
  | "clip-path"
  | "id"
  | "viewBox";

type SvgTag = "svg" | "g" | "rect" | "circle" | "line" | "path" | "text" | "clipPath";

function setSvgAttribute(element: SVGElement, name: SvgAttribute, value: string): void {
  // oxlint-disable-next-line no-restricted-properties -- the one SVG attribute sink: names come from the §4 list, and values from numbers, theme colours and fixed words
  element.setAttribute(name, value);
}

function makeSvgElement(tag: SvgTag, attributes: [SvgAttribute, string][] = []): SVGElement {
  const element = document.createElementNS(SVG, tag);
  for (const [name, value] of attributes) setSvgAttribute(element, name, value);
  return element;
}

/** A number as SVG text: finite, with at most two decimals. */
function toNumberText(value: number): string {
  return Number.isFinite(value) ? String(Math.round(value * 100) / 100) : "0";
}

const HEX = /^#[\da-f]{6}$/iu;

/** The hex colour of each colour role, from a theme object of one colour scheme. */
function buildRoleColours(theme: ChartThemeConfig): Map<ColorRole, string> {
  const colours = new Map<ColorRole, string>([
    ["color.text", theme.title.color],
    ["color.text-muted", theme.axis.labelColor],
    ["color.background", theme.background],
    ["color.surface", theme.background],
    ["color.border", theme.axis.gridColor],
    ["color.accent", theme.range.category[0] ?? theme.title.color],
  ]);
  for (const [index, role] of CATEGORY_ROLES.entries()) {
    colours.set(role, theme.range.category[index] ?? theme.title.color);
  }
  // Only 6-digit hex reaches an attribute.
  for (const [role, colour] of colours) if (!HEX.test(colour)) colours.set(role, "#000000");
  return colours;
}

function toPaintText(paint: Paint, colours: ReadonlyMap<ColorRole, string>): [string, number] {
  if (paint.kind === "none") return ["none", 1];
  if (paint.kind === "role") return [colours.get(paint.role) ?? "#000000", 1];
  const [red, green, blue, alpha] = paint.rgba;
  return [`rgb(${String(red)} ${String(green)} ${String(blue)})`, alpha / 255];
}

function point(at: ScenePoint): string {
  return `${toNumberText(at.x)} ${toNumberText(at.y)}`;
}

function toPathText(commands: PathCommand[]): string {
  return commands
    .map((command) => {
      switch (command.op) {
        case "moveTo":
          return `M${point(command.to)}`;
        case "lineTo":
          return `L${point(command.to)}`;
        case "cubicTo":
          return `C${point(command.c1)} ${point(command.c2)} ${point(command.to)}`;
        case "quadTo":
          return `Q${point(command.c)} ${point(command.to)}`;
        case "arcTo":
          return `A${toNumberText(command.rx)} ${toNumberText(command.ry)} ${toNumberText(command.rotation)} ${command.large ? 1 : 0} ${command.sweep ? 1 : 0} ${point(command.to)}`;
        case "close":
          return "Z";
      }
      return "";
    })
    .join("");
}

const WEIGHTS = { regular: "400", semibold: "600", bold: "700" } as const;
const BASELINES = {
  top: "hanging",
  middle: "middle",
  alphabetic: "alphabetic",
  bottom: "text-after-edge",
} as const;

function buildShape(shape: Exclude<Shape, { kind: "group" }>, font: string): SVGElement {
  const number = toNumberText;
  switch (shape.kind) {
    case "rect":
      return makeSvgElement("rect", [
        ["x", number(shape.x)],
        ["y", number(shape.y)],
        ["width", number(shape.width)],
        ["height", number(shape.height)],
        ...(shape.radius > 0 ? ([["rx", number(shape.radius)]] as [SvgAttribute, string][]) : []),
      ]);
    case "circle":
      return makeSvgElement("circle", [
        ["cx", number(shape.cx)],
        ["cy", number(shape.cy)],
        ["r", number(shape.r)],
      ]);
    case "line":
      return makeSvgElement("line", [
        ["x1", number(shape.x1)],
        ["y1", number(shape.y1)],
        ["x2", number(shape.x2)],
        ["y2", number(shape.y2)],
      ]);
    case "path":
      return makeSvgElement("path", [["d", toPathText(shape.commands)]]);
    case "text": {
      const text = makeSvgElement("text", [
        ["x", number(shape.x)],
        ["y", number(shape.y)],
        ["font-family", font],
        ["font-size", number(shape.size)],
        ["font-weight", WEIGHTS[shape.weight]],
        ["text-anchor", shape.anchor],
        ["dominant-baseline", BASELINES[shape.baseline]],
      ]);
      if (shape.angle !== 0) {
        setSvgAttribute(
          text,
          "transform",
          `rotate(${number(shape.angle)} ${number(shape.x)} ${number(shape.y)})`,
        );
      }
      text.textContent =
        shape.maxWidth === undefined
          ? shape.content
          : fitText(
              shape.content,
              shape.maxWidth,
              `${WEIGHTS[shape.weight]} ${number(shape.size)}px ${font}`,
            );
      return text;
    }
  }
  return makeSvgElement("g");
}

let measure: CanvasRenderingContext2D | null | undefined;

/**
 * The text cut to `maxWidth` with an ellipsis, as scene format §2 asks of the renderer. It measures
 * in the given CSS font, and keeps the text whole where the page has no 2D canvas.
 */
function fitText(content: string, maxWidth: number, font: string): string {
  measure ??= document.createElement("canvas").getContext("2d");
  if (measure === null) return content;
  measure.font = font;
  const context = measure;
  const width = (text: string): number => context.measureText(text).width;
  if (width(content) <= maxWidth) return content;
  // The longest start that fits with the ellipsis, by halving, in whole graphemes.
  const points = Array.from(new Intl.Segmenter().segment(content), ({ segment }) => segment);
  let [low, high] = [0, points.length];
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (width(`${points.slice(0, middle).join("")}…`) <= maxWidth) low = middle;
    else high = middle - 1;
  }
  return `${points.slice(0, low).join("")}…`;
}

/** What the SVG builder needs besides the scene. */
export interface ChartSvgOptions {
  title: string;
  roleDescription: string;
  theme: ChartThemeConfig;
  /** A prefix for the clip ids, unique in the page. */
  idPrefix: string;
  /** The id of the chart description, the accessible description of the root (FR-009). */
  describedBy?: string | undefined;
}

function paintNode(
  element: SVGElement,
  node: SceneNode,
  colours: ReadonlyMap<ColorRole, string>,
): void {
  const [fill, fillOpacity] = toPaintText(node.fill, colours);
  setSvgAttribute(element, "fill", fill);
  if (fillOpacity < 1) setSvgAttribute(element, "fill-opacity", toNumberText(fillOpacity));
  if (node.stroke !== undefined) {
    const [stroke, strokeOpacity] = toPaintText(node.stroke.paint, colours);
    setSvgAttribute(element, "stroke", stroke);
    setSvgAttribute(element, "stroke-width", toNumberText(node.stroke.width));
    if (strokeOpacity < 1)
      setSvgAttribute(element, "opacity", toNumberText(strokeOpacity * node.opacity));
    if (node.stroke.dash.length > 0)
      setSvgAttribute(element, "stroke-dasharray", node.stroke.dash.map(toNumberText).join(" "));
  }
  if (node.opacity < 1) setSvgAttribute(element, "opacity", toNumberText(node.opacity));
}

function labelNode(element: SVGElement, node: SceneNode, scene: Scene): void {
  if (node.role === "object") setSvgAttribute(element, "role", "graphics-object");
  if (node.role !== "symbol") return;
  setSvgAttribute(element, "role", "graphics-symbol");
  const detail = node.detail === undefined ? undefined : scene.details[node.detail];
  if (detail !== undefined) {
    const lines = detail.lines.map((line) => `${line.label}: ${line.value}`);
    setSvgAttribute(element, "aria-label", [detail.title, ...lines].join(", "));
  }
}

/**
 * The SVG of a checked scene. The root has one tab stop, the graphics document role, the chart
 * title as its name and the role description, such as "bar chart" (components §8).
 */
export function renderChartSvg(scene: Scene, options: ChartSvgOptions): SVGElement {
  const colours = buildRoleColours(options.theme);
  const font = toCssFontList(options.theme.font);
  const svg = makeSvgElement("svg", [
    ["viewBox", `0 0 ${toNumberText(scene.width)} ${toNumberText(scene.height)}`],
    ["width", toNumberText(scene.width)],
    ["height", toNumberText(scene.height)],
    ["role", "graphics-document"],
    ["aria-roledescription", options.roleDescription],
    ["aria-label", options.title],
    ["tabindex", "0"],
  ]);
  if (options.describedBy !== undefined)
    setSvgAttribute(svg, "aria-describedby", options.describedBy);
  const elements: SVGElement[] = [];
  for (const [index, node] of scene.nodes.entries()) {
    const { shape } = node;
    const element = shape.kind === "group" ? makeSvgElement("g") : buildShape(shape, font);
    if (shape.kind === "group") {
      if (node.translate !== undefined) {
        setSvgAttribute(
          element,
          "transform",
          `translate(${toNumberText(node.translate.x)} ${toNumberText(node.translate.y)})`,
        );
      }
      if (node.clip !== undefined) {
        const id = `${options.idPrefix}-clip-${String(index)}`;
        const clip = makeSvgElement("clipPath", [["id", id]]);
        clip.append(
          makeSvgElement("rect", [
            ["x", toNumberText(node.clip.x)],
            ["y", toNumberText(node.clip.y)],
            ["width", toNumberText(node.clip.width)],
            ["height", toNumberText(node.clip.height)],
          ]),
        );
        element.append(clip);
        setSvgAttribute(element, "clip-path", `url(#${id})`);
      }
      if (node.opacity < 1) setSvgAttribute(element, "opacity", toNumberText(node.opacity));
    } else paintNode(element, node, colours);
    labelNode(element, node, scene);
    elements.push(element);
    const parent = node.parent === undefined ? svg : elements[node.parent];
    parent?.append(element);
  }
  return svg;
}
