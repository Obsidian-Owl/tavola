// A DOM shim for Mermaid in a Worker (part 6, after U45): linkedom for the tree,
// OffscreenCanvas for text measurement, and attribute geometry for getBBox. Throw-away.
import { parseHTML } from "linkedom/worker";
import { parsePath } from "../page/convert.ts";
import { parseColour } from "../page/env-dom.ts";

const { window, document } = parseHTML("<!doctype html><html><head></head><body></body></html>") as unknown as { window: any; document: any };
const g = globalThis as any;
for (const k of ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "queueMicrotask", "performance", "crypto", "fetch", "URL", "TextEncoder", "TextDecoder", "DOMMatrix"]) if (g[k] && window[k] === undefined) window[k] = g[k];
window.requestAnimationFrame = (f: (t: number) => void) => setTimeout(() => f(performance.now()), 0);
window.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
window.getComputedStyle = (el: any) => computedStyle(el);
// Mermaid checks a sequence box colour with CSS.supports, or with new Option() when CSS is absent.
window.CSS = { supports: (_p: string, v: string) => parseColour(v) !== undefined, escape: (v: string) => v.replace(/[^\w-]/g, (c) => `\\${c}`) };
g.window = window;
g.document = document;
for (const k of ["Element", "HTMLElement", "SVGElement", "Node", "DocumentFragment", "DOMParser", "Text", "Comment", "HTMLTemplateElement", "NodeFilter", "Document", "HTMLFormElement", "NamedNodeMap", "Event", "CustomEvent"]) if (window[k] && !g[k]) g[k] = window[k];

// Mermaid builds its user styles with a constructed sheet; it only inserts rules and reads cssText.
class MiniSheet {
  cssRules: { cssText: string }[] = [];
  insertRule(text: string, index = this.cssRules.length) { this.cssRules.splice(index, 0, { cssText: text }); return index; }
}
if (!g.CSSStyleSheet) g.CSSStyleSheet = MiniSheet;

const canvas = new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;

function styleValue(el: any, prop: string): string | undefined {
  const style = el.getAttribute?.("style") ?? "";
  const m = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i").exec(style);
  if (m) return m[1].trim().replace(/\s*!important$/, "");
  const attr = el.getAttribute?.(prop);
  return attr ?? undefined;
}
function inherited(el: any, prop: string, fallback: string): string {
  for (let e = el; e && e.getAttribute; e = e.parentNode) { const v = styleValue(e, prop); if (v) return v; }
  return fallback;
}
export function computedStyle(el: any): any {
  const get = (p: string) => inherited(el, p, "");
  return new Proxy({ getPropertyValue: get }, {
    get(t, p: string) {
      if (p in t) return (t as any)[p];
      const css = p.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      return get(css);
    },
  });
}

function fontOf(el: any) {
  const size = parseFloat(inherited(el, "font-size", "16px")) || 16;
  const family = inherited(el, "font-family", "Arial, sans-serif");
  const weight = inherited(el, "font-weight", "400");
  return { size, css: `${weight} ${size}px ${family}` };
}
export function measureLine(text: string, el: any) {
  const f = fontOf(el);
  canvas.font = f.css;
  const m = canvas.measureText(text);
  return { width: m.width, ascent: m.fontBoundingBoxAscent, descent: m.fontBoundingBoxDescent, size: f.size };
}

function xHeight(el: any): number {
  canvas.font = fontOf(el).css;
  return canvas.measureText("x").actualBoundingBoxAscent;
}

function matrixOf(el: any): DOMMatrix {
  const t = el.getAttribute?.("transform");
  let m = new DOMMatrix();
  if (!t) return m;
  for (const [, fn, args] of t.matchAll(/(\w+)\s*\(([^)]*)\)/g)) {
    const a = args.split(/[\s,]+/).filter(Boolean).map(Number);
    if (fn === "translate") m = m.translate(a[0], a[1] ?? 0);
    else if (fn === "scale") m = m.scale(a[0], a[1] ?? a[0]);
    else if (fn === "rotate") m = a.length > 2 ? m.translate(a[1], a[2]).rotate(a[0]).translate(-a[1], -a[2]) : m.rotate(a[0]);
    else if (fn === "matrix") m = m.multiply(new DOMMatrix(a));
  }
  return m;
}
const num = (el: any, k: string) => parseFloat(el.getAttribute(k) ?? "0") || 0;
type B = { x: number; y: number; width: number; height: number };
const empty = (): B => ({ x: 0, y: 0, width: 0, height: 0 });
function unionInto(boxes: B[]): B {
  const real = boxes.filter((b) => b.width > 0 || b.height > 0);
  if (!real.length) return empty();
  const x1 = Math.min(...real.map((b) => b.x)), y1 = Math.min(...real.map((b) => b.y));
  const x2 = Math.max(...real.map((b) => b.x + b.width)), y2 = Math.max(...real.map((b) => b.y + b.height));
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}
function transformBox(b: B, m: DOMMatrix): B {
  if (b.width === 0 && b.height === 0) return b;
  const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => m.transformPoint(new DOMPoint(x, y)));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}
const em = (v: string | null, size: number) => (!v ? 0 : v.endsWith("em") ? parseFloat(v) * size : parseFloat(v) || 0);

export function textRows(el: any, get: (el: any, prop: string, fallback: string) => string = inherited): { part: any; content: string; box: B }[] {
  const rows = Array.from(el.children ?? []).filter((c: any) => c.tagName?.toLowerCase() === "tspan") as any[];
  const parts = rows.length ? rows : [el];
  const anchor = get(el, "text-anchor", "start");
  const baseline = get(el, "dominant-baseline", "alphabetic");
  let y = num(el, "y") + em(el.getAttribute("dy"), parseFloat(get(el, "font-size", "16px")) || 16);
  const boxes: { part: any; content: string; box: B }[] = [];
  for (const part of parts) {
    const content = (part.textContent ?? "").replace(/\s+/g, " ");
    const m = measureLine(content, part);
    const x = part.getAttribute?.("x") != null ? em(part.getAttribute("x"), m.size) : num(el, "x");
    if (part !== el) {
      const py = part.getAttribute("y");
      if (py != null) y = em(py, m.size); // an absolute y replaces the text's y
      y += em(part.getAttribute("dy"), m.size);
    }
    const height = m.ascent + m.descent;
    const top = baseline === "middle" ? y + xHeight(part) / 2 - m.ascent : baseline === "central" ? y - height / 2 : baseline === "hanging" || baseline === "text-before-edge" ? y : y - m.ascent;
    const left = anchor === "middle" ? x - m.width / 2 : anchor === "end" ? x - m.width : x;
    if (content.trim()) boxes.push({ part, content: content.trim(), box: { x: left, y: top, width: m.width, height } });
  }
  return boxes;
}
export function textBox(el: any): B { return unionInto(textRows(el).map((r) => r.box)); }

// Points on an SVG arc, from the endpoint form (SVG 2 appendix B.2.4).
function arcPoints(x1: number, y1: number, c: { rx: number; ry: number; rotation: number; large: boolean; sweep: boolean; to: { x: number; y: number } }) {
  let { rx, ry } = c;
  const x2 = c.to.x, y2 = c.to.y;
  if (rx === 0 || ry === 0) return [];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const phi = (c.rotation * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const xp = cos * dx + sin * dy, yp = -sin * dx + cos * dy;
  const lambda = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lambda > 1) { rx *= Math.sqrt(lambda); ry *= Math.sqrt(lambda); }
  const num2 = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const k = (c.large === c.sweep ? -1 : 1) * Math.sqrt(Math.max(0, num2 / (rx * rx * yp * yp + ry * ry * xp * xp)));
  const cxp = (k * rx * yp) / ry, cyp = (-k * ry * xp) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = ang(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = ang((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!c.sweep && dt > 0) dt -= 2 * Math.PI;
  if (c.sweep && dt < 0) dt += 2 * Math.PI;
  const out: { x: number; y: number }[] = [];
  for (let i = 1; i <= 16; i++) {
    const t = t1 + (dt * i) / 16;
    out.push({ x: cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, y: cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos });
  }
  return out;
}

function pathBox(d: string): B {
  const xs: number[] = [], ys: number[] = [];
  let px = 0, py = 0;
  for (const c of parsePath(d)) {
    if (c.op === "arcTo") for (const p of arcPoints(px, py, c)) { xs.push(p.x); ys.push(p.y); }
    if ("to" in c) { xs.push(c.to.x); ys.push(c.to.y); px = c.to.x; py = c.to.y; }
    if (c.op === "cubicTo") { xs.push(c.c1.x, c.c2.x); ys.push(c.c1.y, c.c2.y); }
    if (c.op === "quadTo") { xs.push(c.c.x); ys.push(c.c.y); }
  }
  if (!xs.length) return empty();
  return { x: Math.min(...xs), y: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
}

export function bbox(el: any): B {
  const tag = el.tagName?.toLowerCase();
  if (!tag) return empty();
  if (styleValue(el, "display") === "none") return empty();
  switch (tag) {
    case "rect": case "foreignobject": case "image": case "use": return { x: num(el, "x"), y: num(el, "y"), width: num(el, "width"), height: num(el, "height") };
    case "circle": { const r = num(el, "r"); return { x: num(el, "cx") - r, y: num(el, "cy") - r, width: 2 * r, height: 2 * r }; }
    case "ellipse": { const rx = num(el, "rx"), ry = num(el, "ry"); return { x: num(el, "cx") - rx, y: num(el, "cy") - ry, width: 2 * rx, height: 2 * ry }; }
    case "line": { const x1 = num(el, "x1"), y1 = num(el, "y1"), x2 = num(el, "x2"), y2 = num(el, "y2"); return { x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) }; }
    case "polygon": case "polyline": { const p = (el.getAttribute("points") ?? "").trim(); return p ? pathBox(`M${p.replace(/\s+(?=[-\d.])/g, " ")}`) : empty(); }
    case "path": { const d = el.getAttribute("d"); try { return d ? pathBox(d) : empty(); } catch { return empty(); } }
    case "text": return textBox(el);
    case "tspan": { const m = measureLine(el.textContent ?? "", el); return { x: 0, y: -m.ascent, width: m.width, height: m.ascent + m.descent }; }
    case "defs": case "marker": case "style": case "title": case "desc": case "symbol": return empty();
    default: return unionInto(Array.from(el.children ?? []).map((c: any) => transformBox(bbox(c), matrixOf(c))));
  }
}
function screenMatrix(el: any): DOMMatrix {
  let m = new DOMMatrix();
  for (let e = el.parentNode; e && e.getAttribute; e = e.parentNode) m = matrixOf(e).multiply(m);
  return m.multiply(matrixOf(el));
}
export function pathLength(d: string): number {
  let len = 0, x = 0, y = 0, sx = 0, sy = 0;
  for (const c of parsePath(d)) {
    if (c.op === "moveTo") { x = sx = c.to.x; y = sy = c.to.y; continue; }
    if (c.op === "close") { len += Math.hypot(sx - x, sy - y); x = sx; y = sy; continue; }
    const to = c.to;
    if (c.op === "cubicTo") {
      let px = x, py = y;
      for (let t = 0.05; t <= 1.0001; t += 0.05) {
        const u = 1 - t;
        const qx = u * u * u * x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * to.x;
        const qy = u * u * u * y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * to.y;
        len += Math.hypot(qx - px, qy - py); px = qx; py = qy;
      }
    } else len += Math.hypot(to.x - x, to.y - y);
    x = to.x; y = to.y;
  }
  return len;
}

export const shimStats = { calls: 0, ms: 0, byTag: {} as Record<string, number> };
const proto = window.Element.prototype;
proto.getBBox = function () {
  const t = performance.now();
  const b = bbox(this);
  shimStats.calls++; shimStats.ms += performance.now() - t;
  const tag = this.tagName?.toLowerCase(); shimStats.byTag[tag] = (shimStats.byTag[tag] ?? 0) + 1;
  return b;
};
proto.getComputedTextLength = function () { return measureLine(this.textContent ?? "", this).width; };
proto.getBoundingClientRect = function () {
  const b = transformBox(bbox(this), screenMatrix(this));
  return { ...b, left: b.x, top: b.y, right: b.x + b.width, bottom: b.y + b.height };
};
proto.getTotalLength = function () { const d = this.getAttribute("d"); return d ? pathLength(d) : 0; };
proto.getScreenCTM = function () { return screenMatrix(this); };
proto.getCTM = function () { return screenMatrix(this); };

export { window, document, matrixOf, screenMatrix, styleValue, inherited };
