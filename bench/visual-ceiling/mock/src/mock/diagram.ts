/**
 * Mock of the SL-24 diagram path (components §5, engine-config §1). Mermaid draws with the locked
 * configuration and ELK layout; the scene converter reads its SVG and writes a scene; arrowheads
 * become paths (engine-config §1.2). Live Mermaid SVG never reaches the page: it is drawn off-screen
 * for measurement only, then removed.
 *
 * Mock difference: Mermaid runs in the page window, not in the Worker of the Diagram frame (U45).
 */
import mermaid from "mermaid";
import { toCommands, toPaint } from "./chart.ts";
import type { PathCommand, Scene, SceneNode } from "./scene.ts";
import { type Theme, contextOf, mermaidVariables } from "./theme.ts";

let counter = 0;

/** engine-config §1.1, with themeVariables and fontFamily from the theme compiler. */
function initialise(theme: Theme, scheme: "light" | "dark"): void {
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    htmlLabels: false,
    flowchart: { htmlLabels: false },
    layout: "elk",
    look: "classic",
    maxTextSize: 20000, // pins §10
    maxEdges: 300, // pins §10
    suppressErrorRendering: true,
    deterministicIds: true,
    deterministicIDSeed: "tav",
    theme: "base",
    themeVariables: { ...mermaidVariables(theme, scheme), useGradient: false },
    fontFamily: theme.fonts.body.join(", "),
    darkMode: scheme === "dark",
    secure: [
      "secure", "securityLevel", "startOnLoad", "maxTextSize", "maxEdges",
      "suppressErrorRendering", "htmlLabels", "flowchart", "sequence", "layout", "look",
      "theme", "themeVariables", "themeCSS", "darkMode", "fontFamily",
      "dompurifyConfig", "deterministicIds", "deterministicIDSeed",
    ],
  } as never);
}

type M = DOMMatrix;

function apply(m: M, x: number, y: number): { x: number; y: number } {
  return { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f };
}

function transformCommands(cmds: PathCommand[], m: M): PathCommand[] {
  const s = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
  return cmds.map((c) => {
    if (c.op === "close") return c;
    if (c.op === "cubicTo") return { ...c, c1: apply(m, c.c1.x, c.c1.y), c2: apply(m, c.c2.x, c.c2.y), to: apply(m, c.to.x, c.to.y) };
    if (c.op === "quadTo") return { ...c, c: apply(m, c.c.x, c.c.y), to: apply(m, c.to.x, c.to.y) };
    if (c.op === "arcTo") return { ...c, rx: c.rx * s, ry: c.ry * s, to: apply(m, c.to.x, c.to.y) };
    return { ...c, to: apply(m, c.to.x, c.to.y) } as PathCommand;
  });
}

function num(el: Element, name: string): number {
  return Number.parseFloat(el.getAttribute(name) ?? "0") || 0;
}

/** Each shape element as path commands in its own user space. */
function elementCommands(el: SVGElement): PathCommand[] | undefined {
  const tag = el.tagName.toLowerCase();
  const P = (x: number, y: number) => ({ x, y });
  if (tag === "path") return toCommands(el.getAttribute("d") ?? "");
  if (tag === "rect") {
    const x = num(el, "x"), y = num(el, "y"), w = num(el, "width"), h = num(el, "height");
    const r = Math.min(num(el, "rx") || num(el, "ry"), w / 2, h / 2);
    if (w <= 0 || h <= 0) return undefined;
    if (r <= 0) return [{ op: "moveTo", to: P(x, y) }, { op: "lineTo", to: P(x + w, y) }, { op: "lineTo", to: P(x + w, y + h) }, { op: "lineTo", to: P(x, y + h) }, { op: "close" }];
    const A = (tx: number, ty: number): PathCommand => ({ op: "arcTo", rx: r, ry: r, rotation: 0, large: false, sweep: true, to: P(tx, ty) });
    return [
      { op: "moveTo", to: P(x + r, y) }, { op: "lineTo", to: P(x + w - r, y) }, A(x + w, y + r),
      { op: "lineTo", to: P(x + w, y + h - r) }, A(x + w - r, y + h), { op: "lineTo", to: P(x + r, y + h) },
      A(x, y + h - r), { op: "lineTo", to: P(x, y + r) }, A(x + r, y), { op: "close" },
    ];
  }
  if (tag === "circle" || tag === "ellipse") {
    const cx = num(el, "cx"), cy = num(el, "cy");
    const rx = tag === "circle" ? num(el, "r") : num(el, "rx");
    const ry = tag === "circle" ? rx : num(el, "ry");
    if (rx <= 0) return undefined;
    return [
      { op: "moveTo", to: P(cx + rx, cy) },
      { op: "arcTo", rx, ry, rotation: 0, large: true, sweep: true, to: P(cx - rx, cy) },
      { op: "arcTo", rx, ry, rotation: 0, large: true, sweep: true, to: P(cx + rx, cy) },
      { op: "close" },
    ];
  }
  if (tag === "polygon" || tag === "polyline") {
    const nums = (el.getAttribute("points") ?? "").trim().split(/[\s,]+/).map(Number);
    const pts: PathCommand[] = [];
    for (let i = 0; i + 1 < nums.length; i += 2) pts.push({ op: i === 0 ? "moveTo" : "lineTo", to: P(nums[i]!, nums[i + 1]!) });
    if (tag === "polygon") pts.push({ op: "close" });
    return pts;
  }
  if (tag === "line") return [{ op: "moveTo", to: P(num(el, "x1"), num(el, "y1")) }, { op: "lineTo", to: P(num(el, "x2"), num(el, "y2")) }];
  return undefined;
}

function cssPaint(value: string, colours: Record<string, string>) {
  return toPaint(value === "none" ? "transparent" : value, colours);
}

/** An arrowhead, circle or cross at the end of an edge path (engine-config §1.2: markers become paths). */
function markerCommands(path: SVGPathElement, m: M, atStart: boolean, kind: string, size: number): PathCommand[] {
  const length = path.getTotalLength();
  if (length < 2) return [];
  const tip = path.getPointAtLength(atStart ? 0 : length);
  const back = path.getPointAtLength(atStart ? Math.min(length, 2) : Math.max(0, length - 2));
  const a = apply(m, tip.x, tip.y);
  const b = apply(m, back.x, back.y);
  const angle = Math.atan2(a.y - b.y, a.x - b.x);
  const P = (dx: number, dy: number) => ({ x: a.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: a.y + dx * Math.sin(angle) + dy * Math.cos(angle) });
  if (kind === "circle") {
    const c = P(-size / 2, 0);
    const r = size / 2.4;
    return [{ op: "moveTo", to: { x: c.x + r, y: c.y } }, { op: "arcTo", rx: r, ry: r, rotation: 0, large: true, sweep: true, to: { x: c.x - r, y: c.y } }, { op: "arcTo", rx: r, ry: r, rotation: 0, large: true, sweep: true, to: { x: c.x + r, y: c.y } }, { op: "close" }];
  }
  if (kind === "cross") {
    const s = size / 2.5;
    return [{ op: "moveTo", to: P(-s * 2, -s) }, { op: "lineTo", to: P(0, s) }, { op: "moveTo", to: P(-s * 2, s) }, { op: "lineTo", to: P(0, -s) }];
  }
  return [{ op: "moveTo", to: P(0, 0) }, { op: "lineTo", to: P(-size, -size * 0.45) }, { op: "lineTo", to: P(-size, size * 0.45) }, { op: "close" }];
}

/** Draw the diagram off-screen with Mermaid, then convert its SVG to a scene. */
export async function diagramScene(text: string, theme: Theme, scheme: "light" | "dark"): Promise<Scene> {
  initialise(theme, scheme);
  counter += 1;
  const { svg } = await mermaid.render(`tav-diagram-${counter}`, text);
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.position = "absolute";
  host.style.left = "-100000px";
  host.style.top = "0";
  // The SVG is parsed as XML, so no HTML sink takes file text; it is only measured, then removed.
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = document.importNode(doc.documentElement, true) as unknown as SVGSVGElement;
  host.append(root);
  document.body.append(host);
  const colours = contextOf(theme, scheme);
  const vb = root.viewBox.baseVal;
  const width = Math.ceil(vb?.width || root.getBBox().width);
  const height = Math.ceil(vb?.height || root.getBBox().height);
  const nodes: SceneNode[] = [{ shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object", translate: { x: -(vb?.x ?? 0), y: -(vb?.y ?? 0) } }];
  const rootInverse = root.getCTM()?.inverse() ?? new DOMMatrix();
  const toRoot = (el: SVGGraphicsElement): M => rootInverse.multiply(el.getCTM() ?? new DOMMatrix());
  const walker = root.querySelectorAll("path, rect, circle, ellipse, polygon, polyline, line, text");
  for (const el of walker) {
    if (el.closest("defs, marker, clipPath")) continue;
    const g = el as SVGGraphicsElement;
    const cs = getComputedStyle(g);
    if (cs.display === "none" || cs.visibility === "hidden") continue;
    const m = toRoot(g);
    if (el.tagName.toLowerCase() === "text") {
      // Labels are SVG text (htmlLabels: false). Each line becomes a text node at its box centre.
      const lines = el.querySelectorAll("tspan.text-outer-tspan, tspan[dy], tspan");
      const parts = lines.length > 0 ? [...lines].filter((t) => t.querySelector("tspan") === null || t.classList.contains("text-outer-tspan")) : [el];
      const seen = new Set<Element>();
      for (const part of parts) {
        if (seen.has(part)) continue;
        seen.add(part);
        const content = (part.textContent ?? "").replace(/\s+/g, " ").trim();
        if (content === "") continue;
        const box = (part as SVGTextContentElement).getBBox();
        const c = apply(m, box.x + box.width / 2, box.y + box.height / 2);
        const size = Number.parseFloat(cs.fontSize) || 14;
        const weight = Number.parseInt(cs.fontWeight, 10) >= 600 ? "semibold" : "regular";
        nodes.push({ parent: 0, shape: { kind: "text", x: c.x, y: c.y, content: content.slice(0, 500), font: "body", size, weight, anchor: "middle", baseline: "middle", angle: 0 }, fill: cssPaint(cs.fill, colours), opacity: 1, role: "none" });
      }
      continue;
    }
    const cmds = elementCommands(g as SVGElement);
    if (cmds === undefined || cmds.length === 0) continue;
    const fill = cssPaint(cs.fill, colours);
    const strokePaint = cssPaint(cs.stroke, colours);
    const sw = Number.parseFloat(cs.strokeWidth) || 0;
    const dash = cs.strokeDasharray === "none" ? [] : cs.strokeDasharray.split(/[ ,]+/).map((v) => Number.parseFloat(v)).filter((v) => Number.isFinite(v)).slice(0, 4);
    const opacity = Math.max(0, Math.min(1, (Number.parseFloat(cs.opacity) || 1) * (Number.parseFloat(cs.fillOpacity) || 1)));
    if (fill.kind === "none" && (strokePaint.kind === "none" || sw === 0)) continue;
    nodes.push({ parent: 0, shape: { kind: "path", commands: transformCommands(cmds, m) }, fill, ...(strokePaint.kind !== "none" && sw > 0 ? { stroke: { paint: strokePaint, width: Math.min(20, sw), dash } } : {}), opacity, role: "none" });
    for (const [attr, atStart] of [["marker-end", false], ["marker-start", true]] as const) {
      const ref = el.getAttribute(attr) ?? "";
      if (ref === "" || !(el instanceof SVGPathElement)) continue;
      const kind = /circle/i.test(ref) ? "circle" : /cross/i.test(ref) ? "cross" : "point";
      const paint = strokePaint.kind === "none" ? fill : strokePaint;
      const marker = markerCommands(el, m, atStart, kind, 9);
      if (kind === "cross") nodes.push({ parent: 0, shape: { kind: "path", commands: marker }, fill: { kind: "none" }, stroke: { paint, width: 2, dash: [] }, opacity: 1, role: "none" });
      else nodes.push({ parent: 0, shape: { kind: "path", commands: marker }, fill: paint, opacity: 1, role: "none" });
    }
  }
  host.remove();
  return { width, height, nodes, details: [] };
}

/** mermaid-subset §4 outline (flowchart: groups with node labels, then each edge; sequence: numbered messages). */
export function diagramOutline(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const labels = new Map<string, string>();
  const clean = (s: string): string => s.replace(/^["'`]|["'`]$/g, "").replace(/<br\s*\/?>/g, " ").replace(/#quot;/g, '"');
  const nodeRe = /([A-Za-z0-9_-]+)\s*(\(\[|\[\[|\[\(|\(\(|\{\{|\[\/|\[\\|\[|\(|\{|>)\s*"?([^"\]\)\}]*)"?\s*(\]\)|\]\]|\)\]|\)\)|\}\}|\/\]|\\\]|\]|\)|\})/g;
  if (/^sequenceDiagram/.test(lines[0] ?? "")) {
    const out: string[] = [];
    let n = 0;
    for (const l of lines) {
      const msg = /^([A-Za-z0-9_]+)\s*(<<->>|-->>|->>|-->|->|--x|-x|--\)|-\))\s*[+-]?\s*([A-Za-z0-9_]+)\s*:\s*(.*)$/.exec(l);
      if (msg !== null) out.push(`${(n += 1)}. ${msg[1]} → ${msg[3]}: ${msg[4]}`);
      const note = /^Note\s+(?:left of|right of|over)\s+[^:]+:\s*(.*)$/i.exec(l);
      if (note !== null) out.push(`Note: ${note[1]}`);
    }
    return out;
  }
  for (const l of lines) for (const m of l.matchAll(nodeRe)) if (m[3] !== undefined && m[3] !== "") labels.set(m[1]!, clean(m[3]));
  const name = (id: string): string => labels.get(id) ?? id;
  const out: string[] = [];
  const stack: { title: string; nodes: string[] }[] = [];
  for (const l of lines) {
    const sg = /^subgraph\s+([A-Za-z0-9_-]+)\s*(?:\[\s*"?([^"\]]*)"?\s*\])?/.exec(l);
    if (sg !== null) { stack.push({ title: sg[2] ?? sg[1]!, nodes: [] }); continue; }
    if (l === "end" && stack.length > 0) { const g = stack.pop()!; out.push(`${g.title}: ${g.nodes.join(", ")}`); continue; }
    const edge = /^(.+?)\s*(<-->|-\.->|-\.-|==>|===|-->|---|--o|--x)\s*(?:\|"?([^|"]*)"?\|)?\s*(.+)$/.exec(l);
    if (edge !== null && !/^(accTitle|accDescr|%%)/.test(l)) {
      const ids = (s: string): string[] => s.split("&").map((p) => /^([A-Za-z0-9_-]+)/.exec(p.trim())?.[1] ?? p.trim());
      for (const a of ids(edge[1]!)) for (const b of ids(edge[4]!)) out.push(`${name(a)} → ${name(b)}${edge[3] ? `: ${edge[3]}` : ""}`);
      continue;
    }
    const node = /^([A-Za-z0-9_-]+)\s*[[({>]/.exec(l);
    if (node !== null && stack.length > 0) stack.at(-1)!.nodes.push(name(node[1]!));
  }
  return out;
}
