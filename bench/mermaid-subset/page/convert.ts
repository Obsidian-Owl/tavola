// Prototype scene converter (FR-008): reads the SVG that Mermaid drew, writes a scene.
// The core reads attributes; an environment gives styles, matrices and text boxes.
// page/env-dom.ts serves a page with a DOM; worker/env-worker.ts serves a Worker (part 6). Throw-away.
import type { Paint, PathCommand, Point, Scene, SceneNode, Stroke } from "./scene.ts";

const SKIP = new Set(["defs", "marker", "symbol", "style", "title", "desc", "clipPath", "mask", "pattern", "linearGradient", "radialGradient", "filter", "metadata", "script"]);
const SHAPES = new Set(["rect", "circle", "ellipse", "line", "path", "polygon", "polyline", "text"]);

export interface Conversion { scene: Scene; unsupported: string[] }

const round = (n: number) => Math.round(n * 100) / 100;
const pt = (m: DOMMatrix, x: number, y: number): Point => ({ x: round(m.a * x + m.c * y + m.e), y: round(m.b * x + m.d * y + m.f) });


// Parses a path "d" into absolute commands, with H, V, S and T made explicit.
export function parsePath(d: string): PathCommand[] {
  const out: PathCommand[] = [];
  let i = 0;
  const ws = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  const num = (): number => {
    ws();
    const m = /^[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/.exec(d.slice(i));
    if (!m) throw new Error(`path number at ${i}`);
    i += m[0].length;
    return Number(m[0]);
  };
  const flag = (): boolean => { ws(); const c = d[i++]; if (c !== "0" && c !== "1") throw new Error("arc flag"); return c === "1"; };
  let cx = 0, cy = 0, sx = 0, sy = 0;
  let lastC: Point | undefined, lastQ: Point | undefined;
  let cmd = "";
  for (;;) {
    ws();
    if (i >= d.length) break;
    if (/[A-Za-z]/.test(d[i])) cmd = d[i++];
    else if (!cmd) throw new Error("path start");
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? cx : 0, oy = rel ? cy : 0;
    const C = cmd.toUpperCase();
    let nextC: Point | undefined, nextQ: Point | undefined;
    if (C === "M") {
      cx = ox + num(); cy = oy + num(); sx = cx; sy = cy;
      out.push({ op: "moveTo", to: { x: cx, y: cy } });
      cmd = rel ? "l" : "L";
    } else if (C === "L") { cx = ox + num(); cy = oy + num(); out.push({ op: "lineTo", to: { x: cx, y: cy } }); }
    else if (C === "H") { cx = ox + num(); out.push({ op: "lineTo", to: { x: cx, y: cy } }); }
    else if (C === "V") { cy = (rel ? cy : 0) + num(); out.push({ op: "lineTo", to: { x: cx, y: cy } }); }
    else if (C === "C" || C === "S") {
      let c1: Point;
      if (C === "C") c1 = { x: ox + num(), y: oy + num() };
      else c1 = lastC ? { x: 2 * cx - lastC.x, y: 2 * cy - lastC.y } : { x: cx, y: cy };
      const c2 = { x: ox + num(), y: oy + num() };
      cx = ox + num(); cy = oy + num();
      out.push({ op: "cubicTo", c1, c2, to: { x: cx, y: cy } });
      nextC = c2;
    } else if (C === "Q" || C === "T") {
      let c: Point;
      if (C === "Q") c = { x: ox + num(), y: oy + num() };
      else c = lastQ ? { x: 2 * cx - lastQ.x, y: 2 * cy - lastQ.y } : { x: cx, y: cy };
      cx = ox + num(); cy = oy + num();
      out.push({ op: "quadTo", c, to: { x: cx, y: cy } });
      nextQ = c;
    } else if (C === "A") {
      const rx = num(), ry = num(), rotation = num(), large = flag(), sweep = flag();
      cx = ox + num(); cy = oy + num();
      out.push({ op: "arcTo", rx, ry, rotation, large, sweep, to: { x: cx, y: cy } });
    } else if (C === "Z") { out.push({ op: "close" }); cx = sx; cy = sy; cmd = ""; }
    else throw new Error(`path command ${cmd}`);
    lastC = nextC; lastQ = nextQ;
  }
  return out;
}

function transformPath(commands: PathCommand[], m: DOMMatrix): PathCommand[] {
  const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  const angle = (Math.atan2(m.b, m.a) * 180) / Math.PI;
  const flip = m.a * m.d - m.b * m.c < 0;
  return commands.map((c) => {
    switch (c.op) {
      case "moveTo": case "lineTo": return { op: c.op, to: pt(m, c.to.x, c.to.y) };
      case "cubicTo": return { op: "cubicTo", c1: pt(m, c.c1.x, c.c1.y), c2: pt(m, c.c2.x, c.c2.y), to: pt(m, c.to.x, c.to.y) };
      case "quadTo": return { op: "quadTo", c: pt(m, c.c.x, c.c.y), to: pt(m, c.to.x, c.to.y) };
      case "arcTo": return { op: "arcTo", rx: round(c.rx * scale), ry: round(c.ry * scale), rotation: round(c.rotation + angle), large: c.large, sweep: flip ? !c.sweep : c.sweep, to: pt(m, c.to.x, c.to.y) };
      default: return c;
    }
  });
}


export interface Style {
  fill: string; stroke: string; strokeWidth: string; strokeDasharray: string; strokeOpacity: string; fillOpacity: string;
  opacity: string; display: string; visibility: string; markerStart: string; markerEnd: string;
  fontFamily: string; fontSize: string; fontWeight: string;
}
export interface TextLine { content: string; x: number; y: number; width: number; height: number; style: Style }
export interface Environment {
  style(el: Element): Style;
  matrix(el: Element): DOMMatrix;            // element space to the root space of the SVG (its viewBox)
  textLines(text: Element): TextLine[];      // boxes in root space
  colour(value: string): [number, number, number, number] | undefined;
}

const num = (el: Element, k: string) => parseFloat(el.getAttribute(k) ?? "0") || 0;

function paintOf(env: Environment, value: string, alpha: number): Paint {
  if (!value || value === "none" || value.startsWith("url(")) return { kind: "none" };
  const c = env.colour(value);
  if (!c) return { kind: "none" };
  const a = Math.round(c[3] * alpha);
  return a <= 0 ? { kind: "none" } : { kind: "color", rgba: [c[0], c[1], c[2], a] };
}

function strokeOf(env: Environment, style: Style, scale: number): Stroke | undefined {
  const paint = paintOf(env, style.stroke, Number(style.strokeOpacity || 1));
  const width = parseFloat(style.strokeWidth || "1") * scale;
  if (paint.kind === "none" || !(width > 0)) return undefined;
  const dash = style.strokeDasharray && style.strokeDasharray !== "none"
    ? style.strokeDasharray.split(/[\s,]+/).map((v) => round(parseFloat(v) * scale)).filter((v) => Number.isFinite(v)).slice(0, 4)
    : [];
  const solid = dash.length === 2 && dash[1] === 0; // "1, 0" is a solid line
  return { paint, width: Math.min(20, round(width)), dash: solid ? [] : dash };
}

// The end point and the direction there, in element space, from the path commands.
function endOf(commands: PathCommand[], atStart: boolean): { p: Point; angle: number } | undefined {
  const draw = commands.filter((c) => c.op !== "close");
  if (draw.length < 2) return undefined;
  const from = (i: number): Point => { const c = draw[i]; return "to" in c ? c.to : { x: 0, y: 0 }; };
  if (atStart) {
    const p = from(0), c = draw[1];
    const q = c.op === "cubicTo" ? c.c1 : c.op === "quadTo" ? c.c : from(1);
    const r = q.x === p.x && q.y === p.y ? from(1) : q;
    return { p, angle: Math.atan2(r.y - p.y, r.x - p.x) };
  }
  const p = from(draw.length - 1), c = draw[draw.length - 1];
  const q = c.op === "cubicTo" ? c.c2 : c.op === "quadTo" ? c.c : from(draw.length - 2);
  const r = q.x === p.x && q.y === p.y ? from(draw.length - 2) : q;
  return { p, angle: Math.atan2(p.y - r.y, p.x - r.x) };
}

function viewBoxOf(el: Element) {
  const v = (el.getAttribute("viewBox") ?? "").split(/[\s,]+/).map(Number);
  return v.length === 4 && v.every(Number.isFinite) ? { x: v[0], y: v[1], width: v[2], height: v[3] } : undefined;
}

export function convertToScene(svg: Element, env: Environment): Conversion {
  const unsupported: string[] = [];
  const vb = viewBoxOf(svg) ?? { x: 0, y: 0, width: num(svg, "width"), height: num(svg, "height") };
  const shift = new DOMMatrix().translate(-vb.x, -vb.y);
  const nodes: SceneNode[] = [{ shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object" }];
  const push = (n: Omit<SceneNode, "parent">) => nodes.push({ parent: 0, ...n });
  const markers = new Map<string, Element>();
  for (const m of Array.from(svg.querySelectorAll("marker"))) markers.set(m.getAttribute("id") ?? "", m);

  const opacities = new Map<Element, number>();
  const opacityOf = (el: Element): number => {
    if (el === svg || !el.parentElement) return 1;
    let o = opacities.get(el);
    if (o === undefined) { o = round(Number(env.style(el).opacity || 1) * opacityOf(el.parentElement)); opacities.set(el, o); }
    return o;
  };

  const emitPath = (commands: PathCommand[], m: DOMMatrix, style: Style, opacity: number, fillAllowed = true) => {
    const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    push({
      shape: { kind: "path", commands: transformPath(commands, m) },
      fill: fillAllowed ? paintOf(env, style.fill, Number(style.fillOpacity || 1)) : { kind: "none" },
      stroke: strokeOf(env, style, scale), opacity, role: "none",
    });
  };

  const emitMarkers = (commands: PathCommand[], m: DOMMatrix, style: Style, opacity: number) => {
    for (const [ref, atStart] of [[style.markerStart, true], [style.markerEnd, false]] as const) {
      if (!ref || ref === "none") continue;
      const id = /url\(["']?#([^"')]+)["']?\)/.exec(ref)?.[1] ?? "";
      const marker = markers.get(id);
      const end = endOf(commands, atStart);
      if (!marker || !end) { unsupported.push(`marker ${ref}`); continue; }
      let angle = end.angle;
      const orient = marker.getAttribute("orient") ?? "0";
      if (orient === "auto-start-reverse" && atStart) angle += Math.PI;
      else if (orient !== "auto" && orient !== "auto-start-reverse") angle = (parseFloat(orient) * Math.PI) / 180;
      const units = marker.getAttribute("markerUnits") ?? "strokeWidth";
      const k = units === "userSpaceOnUse" ? 1 : parseFloat(style.strokeWidth || "1");
      const mvb = viewBoxOf(marker);
      const mw = parseFloat(marker.getAttribute("markerWidth") ?? "3"), mh = parseFloat(marker.getAttribute("markerHeight") ?? "3");
      const s = mvb && mvb.width > 0 ? Math.min(mw / mvb.width, mh / mvb.height) : 1;
      const base = m.translate(end.p.x, end.p.y).rotate((angle * 180) / Math.PI).scale(k * s).translate(-num(marker, "refX"), -num(marker, "refY"));
      for (const child of Array.from(marker.children)) emitShape(child, base.multiply(localMatrix(child)), env.style(child), opacity);
    }
  };

  function emitShape(el: Element, m: DOMMatrix, style: Style, opacity: number) {
    const tag = el.tagName.toLowerCase();
    const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
    const fill = paintOf(env, style.fill, Number(style.fillOpacity || 1));
    const stroke = strokeOf(env, style, scale);
    if (tag === "rect") {
      const x = num(el, "x"), y = num(el, "y"), w = num(el, "width"), h = num(el, "height");
      if (w <= 0 || h <= 0) return;
      const rx = num(el, "rx") || num(el, "ry");
      if (m.b === 0 && m.c === 0) {
        const a = pt(m, x, y), b = pt(m, x + w, y + h);
        push({ shape: { kind: "rect", x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: round(Math.abs(b.x - a.x)), height: round(Math.abs(b.y - a.y)), radius: round(rx * scale) }, fill, stroke, opacity, role: "none" });
      } else emitPath(parsePath(`M${x},${y}H${x + w}V${y + h}H${x}Z`), m, style, opacity);
    } else if (tag === "circle") {
      const p = pt(m, num(el, "cx"), num(el, "cy"));
      push({ shape: { kind: "circle", cx: p.x, cy: p.y, r: round(num(el, "r") * scale) }, fill, stroke, opacity, role: "none" });
    } else if (tag === "ellipse") {
      const cx = num(el, "cx"), cy = num(el, "cy"), rx = num(el, "rx"), ry = num(el, "ry");
      emitPath(parsePath(`M${cx - rx},${cy}A${rx},${ry} 0 1 0 ${cx + rx},${cy}A${rx},${ry} 0 1 0 ${cx - rx},${cy}Z`), m, style, opacity);
    } else if (tag === "line") {
      const x1 = num(el, "x1"), y1 = num(el, "y1"), x2 = num(el, "x2"), y2 = num(el, "y2");
      const a = pt(m, x1, y1), b = pt(m, x2, y2);
      if (stroke) push({ shape: { kind: "line", x1: a.x, y1: a.y, x2: b.x, y2: b.y }, fill: { kind: "none" }, stroke, opacity, role: "none" });
      emitMarkers([{ op: "moveTo", to: { x: x1, y: y1 } }, { op: "lineTo", to: { x: x2, y: y2 } }], m, style, opacity);
    } else if (tag === "path" || tag === "polygon" || tag === "polyline") {
      let commands: PathCommand[];
      if (tag === "path") {
        const d = el.getAttribute("d");
        if (!d) return;
        commands = parsePath(d);
      } else {
        const p = (el.getAttribute("points") ?? "").trim().split(/[\s,]+/).map(Number);
        if (p.length < 4) return;
        commands = [];
        for (let i = 0; i + 1 < p.length; i += 2) commands.push({ op: i === 0 ? "moveTo" : "lineTo", to: { x: p[i], y: p[i + 1] } });
        if (tag === "polygon") commands.push({ op: "close" });
      }
      emitPath(commands, m, style, opacity, tag !== "polyline" || style.fill !== "none");
      emitMarkers(commands, m, style, opacity);
    } else if (tag === "text") {
      for (const line of env.textLines(el)) {
        const weight = Number(line.style.fontWeight) >= 700 || line.style.fontWeight === "bold" ? "bold" : Number(line.style.fontWeight) >= 600 ? "semibold" : "regular";
        push({
          shape: {
            kind: "text", content: line.content, x: round(line.x + line.width / 2 - vb.x), y: round(line.y + line.height / 2 - vb.y),
            font: /mono/i.test(line.style.fontFamily) ? "mono" : "body", size: round(parseFloat(line.style.fontSize || "16") * scale),
            weight, anchor: "middle", baseline: "middle", angle: 0,
          },
          fill: paintOf(env, line.style.fill, Number(line.style.fillOpacity || 1)), opacity, role: "none",
        });
      }
    }
  }

  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      const tag = child.tagName.toLowerCase();
      if (SKIP.has(child.tagName) || SKIP.has(tag) || tag === "clippath" || tag === "lineargradient" || tag === "radialgradient") continue;
      const style = env.style(child);
      if (style.display === "none") continue;
      if (tag === "g" || tag === "a") { walk(child); continue; }
      if (!SHAPES.has(tag)) { if (tag !== "tspan") unsupported.push(tag); continue; }
      if (style.visibility === "hidden") continue;
      emitShape(child, shift.multiply(env.matrix(child)), style, opacityOf(child));
    }
  };
  walk(svg);
  return { scene: { width: round(vb.width), height: round(vb.height), nodes, details: [] }, unsupported };
}

export function localMatrix(el: Element): DOMMatrix {
  const t = el.getAttribute("transform");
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
