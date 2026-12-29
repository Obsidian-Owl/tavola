/**
 * Scene check and SVG output (scene-format §2 to §4), with the chart interactions of components §4
 * and the scene interactions of the catalogue entry (scene-format §5: detail, focus, show-data,
 * show-text, sort). Charts, diagrams and mocked extensions all draw through this one module.
 */
import type { Tokens } from "./theme.ts";

export type ColorRole =
  | "color.text" | "color.text-muted" | "color.background" | "color.surface" | "color.border" | "color.accent"
  | "chart.category-1" | "chart.category-2" | "chart.category-3" | "chart.category-4"
  | "chart.category-5" | "chart.category-6" | "chart.category-7" | "chart.category-8";

export const ROLES: ColorRole[] = [
  "color.text", "color.text-muted", "color.background", "color.surface", "color.border", "color.accent",
  "chart.category-1", "chart.category-2", "chart.category-3", "chart.category-4",
  "chart.category-5", "chart.category-6", "chart.category-7", "chart.category-8",
];

export interface Point { x: number; y: number }
export type PathCommand =
  | { op: "moveTo"; to: Point }
  | { op: "lineTo"; to: Point }
  | { op: "cubicTo"; c1: Point; c2: Point; to: Point }
  | { op: "quadTo"; c: Point; to: Point }
  | { op: "arcTo"; rx: number; ry: number; rotation: number; large: boolean; sweep: boolean; to: Point }
  | { op: "close" };
export interface TextShape {
  kind: "text"; x: number; y: number; content: string; font: "body" | "heading" | "mono"; size: number;
  weight: "regular" | "semibold" | "bold"; anchor: "start" | "middle" | "end";
  baseline: "top" | "middle" | "alphabetic" | "bottom"; angle: number; maxWidth?: number;
}
export type Shape =
  | { kind: "group" }
  | { kind: "rect"; x: number; y: number; width: number; height: number; radius: number }
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "path"; commands: PathCommand[] }
  | TextShape;
export type Paint = { kind: "none" } | { kind: "role"; role: ColorRole } | { kind: "color"; rgba: [number, number, number, number] };
export interface Stroke { paint: Paint; width: number; dash: number[] }
export interface SceneNode {
  parent?: number; shape: Shape; fill: Paint; stroke?: Stroke; opacity: number;
  translate?: Point; clip?: { x: number; y: number; width: number; height: number; radius: number };
  role: "none" | "object" | "symbol"; key?: string; detail?: number; focusOrder?: number;
}
export interface Detail { title: string; lines: { label: string; value: string }[] }
export interface Scene { width: number; height: number; nodes: SceneNode[]; details: Detail[] }

/** Pins §10 scene limits are not on main; the mock uses generous fixed caps (viewer default). */
const NODE_LIMIT = 20000;

const NODE_KEYS = new Set(["parent", "shape", "fill", "stroke", "opacity", "translate", "clip", "role", "key", "detail", "focusOrder"]);

/** scene-format §3: reject unknown keys, wrong types, a broken tree and values out of range. */
export function checkScene(scene: Scene): string | undefined {
  if (!Number.isFinite(scene.width) || !Number.isFinite(scene.height)) return "bad size";
  if (scene.nodes.length > NODE_LIMIT) return "too many nodes";
  const finite = (n: number): boolean => Number.isFinite(n) && n >= -100000 && n <= 100000;
  for (const [index, node] of scene.nodes.entries()) {
    for (const key of Object.keys(node)) if (!NODE_KEYS.has(key)) return `unknown key ${key}`;
    if (index === 0 ? node.parent !== undefined || node.shape.kind !== "group" : node.parent === undefined || node.parent >= index || scene.nodes[node.parent]?.shape.kind !== "group")
      return `bad tree at node ${index}`;
    if (!(node.opacity >= 0 && node.opacity <= 1)) return `bad opacity at node ${index}`;
    if (node.detail !== undefined && scene.details[node.detail] === undefined) return `bad detail at node ${index}`;
    if (node.stroke !== undefined && (node.stroke.width < 0 || node.stroke.width > 20 || node.stroke.dash.length > 4)) return `bad stroke at node ${index}`;
    const s = node.shape;
    const nums: number[] =
      s.kind === "rect" ? [s.x, s.y, s.width, s.height, s.radius]
      : s.kind === "circle" ? [s.cx, s.cy, s.r]
      : s.kind === "line" ? [s.x1, s.y1, s.x2, s.y2]
      : s.kind === "text" ? [s.x, s.y, s.size, s.angle]
      : s.kind === "path" ? s.commands.flatMap((c) => ("to" in c ? [c.to.x, c.to.y] : []))
      : [];
    if (!nums.every(finite)) return `bad number at node ${index}`;
    if (s.kind === "text" && (s.content.length > 500 || s.size < 6 || s.size > 96 || s.angle < -90 || s.angle > 90)) return `bad text at node ${index}`;
  }
  return undefined;
}

const SVG = "http://www.w3.org/2000/svg";

function paintValue(paint: Paint, colours: Tokens): string {
  if (paint.kind === "none") return "none";
  // scene-format §4: a role paint becomes the resolved theme colour.
  if (paint.kind === "role") return colours[paint.role] ?? "none";
  const [r, g, b] = paint.rgba;
  return `rgb(${r}, ${g}, ${b})`;
}

function paintAlpha(paint: Paint): number {
  return paint.kind === "color" ? paint.rgba[3] / 255 : 1;
}

/** scene-format §4: each `d` value comes from structured path commands. */
function pathData(commands: PathCommand[]): string {
  const n = (v: number): string => String(Math.round(v * 100) / 100);
  return commands
    .map((c) => {
      switch (c.op) {
        case "moveTo": return `M${n(c.to.x)} ${n(c.to.y)}`;
        case "lineTo": return `L${n(c.to.x)} ${n(c.to.y)}`;
        case "cubicTo": return `C${n(c.c1.x)} ${n(c.c1.y)} ${n(c.c2.x)} ${n(c.c2.y)} ${n(c.to.x)} ${n(c.to.y)}`;
        case "quadTo": return `Q${n(c.c.x)} ${n(c.c.y)} ${n(c.to.x)} ${n(c.to.y)}`;
        case "arcTo": return `A${n(c.rx)} ${n(c.ry)} ${n(c.rotation)} ${c.large ? 1 : 0} ${c.sweep ? 1 : 0} ${n(c.to.x)} ${n(c.to.y)}`;
        default: return "Z";
      }
    })
    .join("");
}

const BASELINE: Record<string, string> = { top: "hanging", middle: "central", alphabetic: "alphabetic", bottom: "text-after-edge" };
const WEIGHT: Record<string, string> = { regular: "400", semibold: "600", bold: "700" };

export interface DrawOptions {
  colours: Tokens;
  fonts: { body: string; heading: string; mono: string };
  /** The accessible name and description of the block (components §8). */
  label: string;
  roledescription: string;
  /** components §4: pointer over a line or area shows a vertical guide at the nearest x. */
  guide: boolean;
}

interface Mark { element: SVGElement; node: SceneNode; cx: number; cy: number; box: { x: number; y: number; w: number; h: number } }

let clipCounter = 0;

/**
 * Draw a checked scene as SVG with createElementNS, the attribute allow-list of scene-format §4,
 * and the interactions keyed by `key`, `detail` and `focusOrder`.
 */
export function drawScene(scene: Scene, options: DrawOptions): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "tav-scene";
  const failure = checkScene(scene);
  if (failure !== undefined) {
    // scene-format §3 step 4: on a failure, show the placeholder with the reason.
    wrapper.className = "tav-rich-block-note";
    wrapper.textContent = `The viewer cannot show this block: its scene failed the check (${failure}).`;
    return wrapper;
  }
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", String(scene.width));
  svg.setAttribute("height", String(scene.height));
  svg.setAttribute("viewBox", `0 0 ${scene.width} ${scene.height}`);
  // scene-format §2 Accessibility: the root is a graphics-document.
  svg.setAttribute("role", "graphics-document");
  svg.setAttribute("aria-roledescription", options.roledescription);
  svg.setAttribute("aria-label", options.label);
  const elements: SVGElement[] = [];
  const offsets: Point[] = [];
  const marks: Mark[] = [];
  for (const [index, node] of scene.nodes.entries()) {
    const s = node.shape;
    let element: SVGElement;
    const parentOffset = node.parent === undefined ? { x: 0, y: 0 } : (offsets[node.parent] ?? { x: 0, y: 0 });
    let offset = parentOffset;
    if (s.kind === "group") {
      element = document.createElementNS(SVG, "g");
      if (node.translate !== undefined) {
        element.setAttribute("transform", `translate(${node.translate.x} ${node.translate.y})`);
        offset = { x: parentOffset.x + node.translate.x, y: parentOffset.y + node.translate.y };
      }
      if (node.clip !== undefined) {
        clipCounter += 1;
        const id = `tav-clip-${clipCounter}`;
        const clip = document.createElementNS(SVG, "clipPath");
        clip.setAttribute("id", id);
        const rect = document.createElementNS(SVG, "rect");
        for (const k of ["x", "y", "width", "height"] as const) rect.setAttribute(k, String(node.clip[k]));
        clip.append(rect);
        svg.append(clip);
        element.setAttribute("clip-path", `url(#${id})`);
      }
    } else if (s.kind === "rect") {
      element = document.createElementNS(SVG, "rect");
      element.setAttribute("x", String(s.x));
      element.setAttribute("y", String(s.y));
      element.setAttribute("width", String(Math.max(0, s.width)));
      element.setAttribute("height", String(Math.max(0, s.height)));
      if (s.radius > 0) element.setAttribute("rx", String(s.radius));
    } else if (s.kind === "circle") {
      element = document.createElementNS(SVG, "circle");
      element.setAttribute("cx", String(s.cx));
      element.setAttribute("cy", String(s.cy));
      element.setAttribute("r", String(s.r));
    } else if (s.kind === "line") {
      element = document.createElementNS(SVG, "line");
      element.setAttribute("x1", String(s.x1));
      element.setAttribute("y1", String(s.y1));
      element.setAttribute("x2", String(s.x2));
      element.setAttribute("y2", String(s.y2));
    } else if (s.kind === "path") {
      element = document.createElementNS(SVG, "path");
      element.setAttribute("d", pathData(s.commands));
    } else {
      element = document.createElementNS(SVG, "text");
      element.setAttribute("x", String(s.x));
      element.setAttribute("y", String(s.y));
      // scene-format §4: font-family takes theme fonts only.
      element.setAttribute("font-family", options.fonts[s.font]);
      element.setAttribute("font-size", String(s.size));
      element.setAttribute("font-weight", WEIGHT[s.weight] ?? "400");
      element.setAttribute("text-anchor", s.anchor);
      element.setAttribute("dominant-baseline", BASELINE[s.baseline] ?? "alphabetic");
      if (s.angle !== 0) element.setAttribute("transform", `rotate(${s.angle} ${s.x} ${s.y})`);
      // scene-format §2: the renderer clips text at maxWidth.
      let content = s.content;
      if (s.maxWidth !== undefined && content.length * s.size * 0.55 > s.maxWidth) {
        const keep = Math.max(1, Math.floor(s.maxWidth / (s.size * 0.55)) - 1);
        content = `${content.slice(0, keep)}…`;
      }
      element.textContent = content;
    }
    offsets[index] = offset;
    if (s.kind !== "group") {
      element.setAttribute("fill", paintValue(node.fill, options.colours));
      const fillAlpha = paintAlpha(node.fill);
      if (fillAlpha < 1) element.setAttribute("fill-opacity", String(fillAlpha));
      if (node.stroke !== undefined && node.stroke.paint.kind !== "none" && node.stroke.width > 0) {
        element.setAttribute("stroke", paintValue(node.stroke.paint, options.colours));
        element.setAttribute("stroke-width", String(node.stroke.width));
        if (node.stroke.dash.length > 0) element.setAttribute("stroke-dasharray", node.stroke.dash.join(" "));
      }
    } else if (node.fill.kind !== "none") {
      element.setAttribute("fill", paintValue(node.fill, options.colours));
    }
    if (node.opacity < 1) element.setAttribute("opacity", String(node.opacity));
    // scene-format §2: object marks a group, symbol marks a data mark.
    if (node.role === "object") element.setAttribute("role", "graphics-object");
    if (node.role === "symbol") element.setAttribute("role", "graphics-symbol");
    const detail = node.detail === undefined ? undefined : scene.details[node.detail];
    // C65: the aria-label of a mark comes from its detail entry: the title, then each label and value.
    if (detail !== undefined) element.setAttribute("aria-label", [detail.title, ...detail.lines.map((l) => `${l.label}: ${l.value}`)].join(", "));
    const parent = node.parent === undefined ? svg : elements[node.parent];
    parent?.append(element);
    elements[index] = element;
    if (node.key !== undefined && detail !== undefined) {
      const box = shapeBox(s);
      marks.push({ element, node, cx: offset.x + box.x + box.w / 2, cy: offset.y + box.y + box.h / 2, box: { x: offset.x + box.x, y: offset.y + box.y, w: box.w, h: box.h } });
    }
  }
  wrapper.append(svg);
  addInteraction(wrapper, svg, scene, marks, options);
  return wrapper;
}

function shapeBox(s: Shape): { x: number; y: number; w: number; h: number } {
  if (s.kind === "rect") return { x: Math.min(s.x, s.x + s.width), y: Math.min(s.y, s.y + s.height), w: Math.abs(s.width), h: Math.abs(s.height) };
  if (s.kind === "circle") return { x: s.cx - s.r, y: s.cy - s.r, w: s.r * 2, h: s.r * 2 };
  if (s.kind === "line") return { x: Math.min(s.x1, s.x2), y: Math.min(s.y1, s.y2), w: Math.abs(s.x2 - s.x1), h: Math.abs(s.y2 - s.y1) };
  if (s.kind === "path") {
    const pts = s.commands.flatMap((c) => ("to" in c ? [c.to] : []));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const x = Math.min(...xs);
    const y = Math.min(...ys);
    return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
  }
  if (s.kind === "text") return { x: s.x, y: s.y, w: 0, h: 0 };
  return { x: 0, y: 0, w: 0, h: 0 };
}

/** components §4 Interactions and scene-format §2 Interaction. No animation (components §8 Motion). */
function addInteraction(wrapper: HTMLElement, svg: SVGSVGElement, scene: Scene, marks: Mark[], options: DrawOptions): void {
  if (marks.length === 0) return;
  // components §4 Keyboard: one tab stop for each chart; arrow keys move in focus order.
  marks.sort((a, b) => (a.node.focusOrder ?? 0) - (b.node.focusOrder ?? 0));
  svg.setAttribute("tabindex", "0");
  const panel = document.createElement("div");
  panel.className = "tav-detail";
  panel.hidden = true;
  // components §4 Screen reader: a polite ARIA live region reads the panel.
  const live = document.createElement("div");
  live.className = "tav-live";
  live.setAttribute("aria-live", "polite");
  wrapper.append(panel, live);
  const ring = document.createElementNS(SVG, "rect");
  ring.setAttribute("fill", "none");
  ring.setAttribute("stroke", options.colours["color.focus"] ?? "currentColor");
  ring.setAttribute("stroke-width", "2");
  ring.setAttribute("rx", "3");
  ring.setAttribute("opacity", "0");
  const guide = document.createElementNS(SVG, "line");
  guide.setAttribute("stroke", options.colours["color.text-muted"] ?? "currentColor");
  guide.setAttribute("stroke-width", "1");
  guide.setAttribute("stroke-dasharray", "3 3");
  guide.setAttribute("opacity", "0");
  svg.append(guide, ring);
  const plotTop = Math.min(...marks.map((m) => m.box.y));
  const plotBottom = Math.max(...marks.map((m) => m.box.y + m.box.h));
  const show = (lines: string[], x: number, y: number): void => {
    panel.replaceChildren();
    for (const [i, line] of lines.entries()) {
      const row = document.createElement("div");
      row.className = i === 0 ? "tav-detail-title" : "tav-detail-line";
      row.textContent = line;
      panel.append(row);
    }
    panel.hidden = false;
    const scale = svg.getBoundingClientRect().width / scene.width || 1;
    const left = Math.min(Math.max(0, x * scale + 12), Math.max(0, wrapper.clientWidth - panel.offsetWidth));
    panel.style.left = `${left}px`;
    panel.style.top = `${Math.max(0, y * scale - panel.offsetHeight - 10)}px`;
    live.textContent = lines.join(". ");
  };
  const linesOf = (m: Mark): string[] => {
    const d = scene.details[m.node.detail ?? 0];
    return d === undefined ? [] : [d.title, ...d.lines.map((l) => `${l.label}: ${l.value}`)];
  };
  const select = (m: Mark): void => {
    const pad = 3;
    ring.setAttribute("x", String(m.box.x - pad));
    ring.setAttribute("y", String(m.box.y - pad));
    ring.setAttribute("width", String(Math.max(m.box.w, 4) + pad * 2));
    ring.setAttribute("height", String(Math.max(m.box.h, 4) + pad * 2));
    ring.setAttribute("opacity", "1");
    show(linesOf(m), m.cx, m.cy);
  };
  const hide = (): void => {
    panel.hidden = true;
    ring.setAttribute("opacity", "0");
    guide.setAttribute("opacity", "0");
  };
  let current = -1;
  svg.addEventListener("keydown", (event) => {
    const keys: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in keys) current = Math.min(marks.length - 1, Math.max(0, current + (keys[event.key] ?? 0)));
    else if (event.key === "Home") current = 0;
    else if (event.key === "End") current = marks.length - 1;
    else if (event.key === "Escape") return hide();
    else return;
    event.preventDefault();
    const m = marks[current];
    if (m !== undefined) select(m);
  });
  svg.addEventListener("blur", hide);
  const toScene = (event: PointerEvent): Point => {
    const r = svg.getBoundingClientRect();
    const scale = r.width / scene.width || 1;
    return { x: (event.clientX - r.left) / scale, y: (event.clientY - r.top) / scale };
  };
  svg.addEventListener("pointermove", (event) => {
    const p = toScene(event);
    if (options.guide) {
      // components §4: a vertical guide at the nearest x, with all series values there, largest first.
      let best = marks[0];
      for (const m of marks) if (best === undefined || Math.abs(m.cx - p.x) < Math.abs(best.cx - p.x)) best = m;
      if (best === undefined) return;
      const same = marks.filter((m) => Math.abs(m.cx - best.cx) < 0.5);
      guide.setAttribute("x1", String(best.cx));
      guide.setAttribute("x2", String(best.cx));
      guide.setAttribute("y1", String(plotTop));
      guide.setAttribute("y2", String(plotBottom));
      guide.setAttribute("opacity", "1");
      const entries = same.map((m) => ({ m, d: scene.details[m.node.detail ?? 0] }));
      const value = (e: (typeof entries)[number]): number => Number(e.d?.lines.at(-1)?.value.replace(/[^0-9.-]/g, "") ?? 0);
      entries.sort((a, b) => value(b) - value(a));
      const title = entries[0]?.d?.title ?? "";
      const lines = entries.map((e) => {
        const series = e.d?.lines.find((l) => l.label !== e.d?.lines.at(-1)?.label);
        const last = e.d?.lines.at(-1);
        return series === undefined || same.length === 1 ? `${last?.label}: ${last?.value}` : `${series.value}: ${last?.value}`;
      });
      show([title, ...lines], best.cx, Math.min(...same.map((m) => m.cy)));
      ring.setAttribute("opacity", "0");
      return;
    }
    const hit = marks.find((m) => p.x >= m.box.x - 2 && p.x <= m.box.x + m.box.w + 2 && p.y >= m.box.y - 2 && p.y <= m.box.y + m.box.h + 2);
    if (hit === undefined) hide();
    else select(hit);
  });
  svg.addEventListener("pointerleave", hide);
  // components §4 Touch: a tap gives focus to the nearest mark.
  svg.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    const p = toScene(event);
    let best = 0;
    marks.forEach((m, i) => {
      if (Math.hypot(m.cx - p.x, m.cy - p.y) < Math.hypot((marks[best]?.cx ?? 0) - p.x, (marks[best]?.cy ?? 0) - p.y)) best = i;
    });
    current = best;
    const m = marks[best];
    if (m !== undefined) select(m);
  });
}
