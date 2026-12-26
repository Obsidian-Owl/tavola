// Draws a scene by the rules of scene-format.md §4, then checks it against the Mermaid SVG (FR-009).
import type { Paint, PathCommand, Scene } from "./scene.ts";

const NS = "http://www.w3.org/2000/svg";
const FONTS = { body: "Arial, sans-serif", heading: "Arial, sans-serif", mono: "monospace" };
const BASELINES = { top: "text-before-edge", middle: "central", alphabetic: "alphabetic", bottom: "text-after-edge" };

const paint = (p: Paint) => (p.kind === "color" ? `rgb(${p.rgba[0]},${p.rgba[1]},${p.rgba[2]})` : p.kind === "role" ? "#000" : "none");
const alpha = (p: Paint) => (p.kind === "color" ? p.rgba[3] / 255 : 1);

function pathData(commands: PathCommand[]): string {
  return commands.map((c) => {
    switch (c.op) {
      case "moveTo": return `M${c.to.x} ${c.to.y}`;
      case "lineTo": return `L${c.to.x} ${c.to.y}`;
      case "cubicTo": return `C${c.c1.x} ${c.c1.y} ${c.c2.x} ${c.c2.y} ${c.to.x} ${c.to.y}`;
      case "quadTo": return `Q${c.c.x} ${c.c.y} ${c.to.x} ${c.to.y}`;
      case "arcTo": return `A${c.rx} ${c.ry} ${c.rotation} ${c.large ? 1 : 0} ${c.sweep ? 1 : 0} ${c.to.x} ${c.to.y}`;
      default: return "Z";
    }
  }).join("");
}

export function drawScene(scene: Scene): SVGSVGElement {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", String(scene.width));
  svg.setAttribute("height", String(scene.height));
  svg.setAttribute("viewBox", `0 0 ${scene.width} ${scene.height}`);
  const made: Element[] = [];
  scene.nodes.forEach((n, i) => {
    const s = n.shape;
    const tag = s.kind === "group" ? "g" : s.kind;
    const el = document.createElementNS(NS, tag);
    const set = (k: string, v: string | number) => el.setAttribute(k, String(v));
    if (s.kind === "rect") { set("x", s.x); set("y", s.y); set("width", s.width); set("height", s.height); if (s.radius) set("rx", s.radius); }
    if (s.kind === "circle") { set("cx", s.cx); set("cy", s.cy); set("r", s.r); }
    if (s.kind === "line") { set("x1", s.x1); set("y1", s.y1); set("x2", s.x2); set("y2", s.y2); }
    if (s.kind === "path") set("d", pathData(s.commands));
    if (s.kind === "text") {
      set("x", s.x); set("y", s.y); set("font-family", FONTS[s.font]); set("font-size", s.size);
      set("font-weight", s.weight === "bold" ? 700 : s.weight === "semibold" ? 600 : 400);
      set("text-anchor", s.anchor); set("dominant-baseline", BASELINES[s.baseline]);
      el.textContent = s.content;
    }
    if (s.kind !== "group") {
      set("fill", paint(n.fill)); set("fill-opacity", alpha(n.fill));
      if (n.stroke) { set("stroke", paint(n.stroke.paint)); set("stroke-width", n.stroke.width); if (n.stroke.dash.length) set("stroke-dasharray", n.stroke.dash.join(" ")); }
      else set("stroke", "none");
      if (n.opacity !== 1) set("opacity", n.opacity);
    }
    made[i] = el;
    (i === 0 ? svg : made[n.parent as number]).appendChild(el);
  });
  return svg;
}

export interface Box { left: number; top: number; right: number; bottom: number }
const boxOf = (el: Element, origin: DOMRect): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top };
};
const near = (a: Box, b: Box, t = 1) => Math.abs(a.left - b.left) <= t && Math.abs(a.top - b.top) <= t && Math.abs(a.right - b.right) <= t && Math.abs(a.bottom - b.bottom) <= t;
const inside = (a: Box, b: Box, t = 1) => a.left >= b.left - t && a.top >= b.top - t && a.right <= b.right + t && a.bottom <= b.bottom + t;
const union = (boxes: Box[]): Box | undefined => boxes.length ? boxes.reduce((u, b) => ({ left: Math.min(u.left, b.left), top: Math.min(u.top, b.top), right: Math.max(u.right, b.right), bottom: Math.max(u.bottom, b.bottom) })) : undefined;

const DRAWN = "rect, circle, ellipse, line, path, polygon, polyline";
const NODE_SELECTORS = "g.node, g.cluster, rect.actor, g.actor-man, rect.note, rect[class^='activation'], rect.labelBox";
const EDGE_SELECTORS = "path.flowchart-link, line[class^='messageLine'], path[class^='messageLine']";

const outsideDefs = (el: Element) => !el.closest("defs, marker, symbol");
const sized = (b: Box) => b.right - b.left > 0 || b.bottom - b.top > 0;

function endsOf(el: SVGGeometryElement, origin: DOMRect): [DOMPoint, DOMPoint] {
  const m = el.getScreenCTM() as DOMMatrix;
  const len = el.getTotalLength();
  const a = el.getPointAtLength(0).matrixTransform(m), b = el.getPointAtLength(len).matrixTransform(m);
  return [new DOMPoint(a.x - origin.left, a.y - origin.top), new DOMPoint(b.x - origin.left, b.y - origin.top)];
}

function textLines(svg: SVGSVGElement, origin: DOMRect) {
  const out: { content: string; box: Box }[] = [];
  for (const t of Array.from(svg.querySelectorAll("text")).filter(outsideDefs)) {
    if (getComputedStyle(t).display === "none") continue;
    const rows = Array.from(t.children).filter((c) => c.tagName === "tspan");
    for (const part of rows.length ? rows : [t]) {
      const content = (part.textContent ?? "").replace(/\s+/g, " ").trim();
      const box = boxOf(part, origin);
      if (content && sized(box)) out.push({ content, box });
    }
  }
  return out;
}

export interface Loss { nodes: number; edges: number; labels: number; lostNodes: number; lostEdges: number; lostLabels: number; labelOffsetMax: number; examples: string[] }

export function findLoss(original: SVGSVGElement, scene: Scene, host: HTMLElement): Loss {
  const drawn = drawScene(scene);
  host.appendChild(drawn);
  const o = original.getBoundingClientRect(), d = drawn.getBoundingClientRect();
  const sceneShapes = Array.from(drawn.querySelectorAll(DRAWN)).map((e) => ({ el: e as SVGGeometryElement, box: boxOf(e, d) }));
  const sceneTexts = textLines(drawn, d);
  const examples: string[] = [];
  const loss: Loss = { nodes: 0, edges: 0, labels: 0, lostNodes: 0, lostEdges: 0, lostLabels: 0, labelOffsetMax: 0, examples };

  for (const node of Array.from(original.querySelectorAll(NODE_SELECTORS)).filter(outsideDefs)) {
    if (node.parentElement?.closest(NODE_SELECTORS)) continue; // count the outer one
    const parts = node.matches(DRAWN) ? [node] : Array.from(node.querySelectorAll(DRAWN)).filter((e) => !e.closest("text"));
    const region = union(parts.map((p) => boxOf(p, o)).filter(sized));
    if (!region) continue;
    loss.nodes++;
    const kept = union(sceneShapes.filter((s) => sized(s.box) && inside(s.box, region)).map((s) => s.box));
    if (!kept || !near(kept, region)) { loss.lostNodes++; if (examples.length < 5) examples.push(`node ${node.id || node.getAttribute("class")}`); }
  }
  const sceneEnds = sceneShapes.filter((s) => s.el.tagName === "path" || s.el.tagName === "line").map((s) => endsOf(s.el, d));
  for (const edge of Array.from(original.querySelectorAll(EDGE_SELECTORS)).filter(outsideDefs) as SVGGeometryElement[]) {
    if (getComputedStyle(edge).display === "none") continue;
    loss.edges++;
    const [a, b] = endsOf(edge, o);
    const close = (p: DOMPoint, q: DOMPoint) => Math.hypot(p.x - q.x, p.y - q.y) <= 1;
    if (!sceneEnds.some(([p, q]) => (close(a, p) && close(b, q)) || (close(a, q) && close(b, p)))) {
      loss.lostEdges++; if (examples.length < 5) examples.push(`edge ${edge.id || edge.getAttribute("class")}`);
    }
  }
  for (const line of textLines(original, o)) {
    loss.labels++;
    if (!sceneTexts.some((t) => t.content === line.content && near(t.box, line.box))) {
      const offsets = sceneTexts.filter((t) => t.content === line.content).map((t) => Math.max(Math.abs(t.box.left - line.box.left), Math.abs(t.box.top - line.box.top), Math.abs(t.box.right - line.box.right), Math.abs(t.box.bottom - line.box.bottom)));
      loss.labelOffsetMax = Math.max(loss.labelOffsetMax, offsets.length ? Math.min(...offsets) : Infinity);
      loss.lostLabels++; if (examples.length < 5) examples.push(`label "${line.content.slice(0, 40)}" ${JSON.stringify(line.box)} vs ${JSON.stringify(sceneTexts.find((t) => t.content === line.content)?.box)}`);
    }
  }
  drawn.remove();
  return loss;
}
