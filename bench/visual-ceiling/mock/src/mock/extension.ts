/**
 * T2 only: two mocked extensions (FR-008), `acme.map` and `acme.math`. Each stands in for a Wasm
 * core module (components §10). It takes a render request (scene-format §6.2: the body, the named
 * datasets, the theme colours as data, font metrics and the view) and returns a scene and an
 * `accessible` output (§6.3). It uses only the scene types of §2: no gradients, images or fonts.
 */
import type { Table } from "./data.ts";
import { buildTable, formatCell } from "./data.ts";
import type { RichContext } from "./rich.ts";
import { ROLES, type Detail, type Paint, type Scene, type SceneNode } from "./scene.ts";
import { contextOf } from "./theme.ts";

type Rgba = [number, number, number, number];

interface RenderRequest {
  blockName: string;
  body: Record<string, unknown>;
  datasets: Table[];
  theme: { scheme: "light" | "dark"; colors: Record<string, Rgba>; fonts: FontMetrics[]; baseSize: number };
  view: { kind: "doc" | "deck"; width: number; height: number; locale: string };
}
interface FontMetrics { font: "body" | "heading" | "mono"; unitsPerEm: number; defaultAdvance: number; advances: number[] }
export interface RenderResult {
  scene: Scene;
  accessible: { title: string; description: string; tables: { id: string; title: string; columns: { name: string; title: string; type: string }[]; rows: (string | number | null)[][] }[]; outline: { level: number; text: string }[] };
  indexText?: string;
}
export interface RenderError { code: string; message: string }

/** The names the mock installs. Any other dotted name shows the placeholder (components §7). */
export function extensionFor(name: string): boolean {
  return name === "acme.map" || name === "acme.math";
}

function hexToRgba(hex: string): Rgba {
  return [1, 3, 5].map((o) => Number.parseInt(hex.slice(o, o + 2), 16)).concat(255) as Rgba;
}

/** The renderer measures 95 advances (U+0020 to U+007E) of each theme font (scene-format §6.2 FontMetrics). */
function metrics(ctx: RichContext): FontMetrics[] {
  const canvas = document.createElement("canvas");
  const g = canvas.getContext("2d");
  const out: FontMetrics[] = [];
  for (const font of ["body", "heading", "mono"] as const) {
    const list = ctx.theme.fonts[font].map((n) => (/^(serif|sans-serif|monospace)$/.test(n) ? n : `"${n}"`)).join(", ");
    if (g !== null) g.font = `1000px ${list}`;
    const advances: number[] = [];
    for (let c = 0x20; c <= 0x7e; c++) advances.push(g?.measureText(String.fromCharCode(c)).width ?? 550);
    out.push({ font, unitsPerEm: 1000, defaultAdvance: g?.measureText("M").width ?? 700, advances });
  }
  return out;
}

/** Build the request as the renderer would, then call the module. */
export function runExtension(name: string, body: Record<string, unknown>, ctx: RichContext, width: number): RenderResult | RenderError {
  const colours = contextOf(ctx.theme, ctx.scheme);
  const colors: Record<string, Rgba> = {};
  for (const role of ROLES) if (colours[role] !== undefined) colors[role] = hexToRgba(colours[role]!);
  // scene-format §6.2: the request holds the datasets that the body names; inline data resolves the same way.
  const datasets =
    typeof body.data === "string" && ctx.datasets.has(body.data) ? [ctx.datasets.get(body.data)!]
    : typeof body.data === "object" && body.data !== null ? [buildTable(body.data as Record<string, unknown>, "inline", String(body.title ?? ""))]
    : [];
  const request: RenderRequest = {
    blockName: name,
    body,
    datasets,
    theme: { scheme: ctx.scheme, colors, fonts: metrics(ctx), baseSize: ctx.theme.docBase },
    view: { kind: ctx.view, width, height: 0, locale: ctx.lang },
  };
  if (name === "acme.map") return renderMap(request);
  if (name === "acme.math") return renderMath(request);
  return { code: "unsupported-version", message: `No module for ${name}` };
}

// ---------------------------------------------------------------- shared helpers (module code)

function lum(c: Rgba): number {
  const ch = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2]);
}
function ratio(a: Rgba, b: Rgba): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x! + 0.05) / (y! + 0.05);
}
function lerp(a: Rgba, b: Rgba, t: number): Rgba {
  return [0, 1, 2].map((i) => Math.round(a[i]! + (b[i]! - a[i]!) * t)).concat(255) as Rgba;
}
function advance(m: FontMetrics | undefined, text: string, size: number): number {
  if (m === undefined) return text.length * size * 0.55;
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0;
    w += c >= 0x20 && c <= 0x7e ? (m.advances[c - 0x20] ?? m.defaultAdvance) : m.defaultAdvance;
  }
  return (w / m.unitsPerEm) * size;
}

// ---------------------------------------------------------------- acme.map

/**
 * A tile map: each place is one tile, laid out in reading order on a grid, since the places are
 * fictional. Fill follows a sequential ramp from `color.surface` to `chart.category-1`: the
 * documented defaults of `chart.sequential-low/high`, because a request carries only colour roles.
 */
function renderMap(req: RenderRequest): RenderResult | RenderError {
  const b = req.body;
  const table = req.datasets[0] ?? (typeof b.data === "object" && b.data !== null ? undefined : undefined);
  const inline = typeof b.data === "object" && b.data !== null ? (b.data as { rows?: unknown[][]; columns?: unknown[] }) : undefined;
  const regionKey = String(b.region ?? "");
  const valueKey = String(b.value ?? "");
  let names: string[] = [];
  let values: number[] = [];
  let valueTitle = String(b["value-title"] ?? valueKey);
  let valueText: string[] = [];
  if (table !== undefined) {
    const ri = table.columns.findIndex((c) => c.name === regionKey);
    const vi = table.columns.findIndex((c) => c.name === valueKey);
    if (ri < 0 || vi < 0) return { code: "missing-field", message: "The map names a column that the dataset does not hold." };
    names = table.rows.map((r) => String(r[ri]));
    values = table.rows.map((r) => Number(r[vi]));
    valueTitle = String(b["value-title"] ?? table.columns[vi]!.title);
    valueText = table.rows.map((r, i) => formatCell(r[vi] ?? null, table.raw[i]?.[vi] ?? "", table.columns[vi]!, req.view.locale));
  } else if (inline?.rows !== undefined) {
    names = inline.rows.map((r) => String(r[0]));
    values = inline.rows.map((r) => Number(r[1]));
    valueText = values.map((v) => v.toLocaleString(req.view.locale));
  } else return { code: "unknown-dataset", message: "The map has no data." };
  const c = req.theme.colors;
  const low = c["color.surface"]!;
  const high = c["chart.category-1"]!;
  const text = c["color.text"]!;
  const bg = c["color.background"]!;
  const body = req.theme.fonts.find((f) => f.font === "body");
  const min = Math.min(...values);
  const max = Math.max(...values);
  const n = names.length;
  const cols = Math.min(n, req.view.width < 420 ? 2 : Math.ceil(Math.sqrt(n * 1.6)));
  const rows = Math.ceil(n / cols);
  const gap = 8;
  const width = req.view.width;
  const tileW = (width - gap * (cols - 1)) / cols;
  const tileH = Math.min(120, Math.max(76, tileW * 0.55));
  const legendH = 54;
  const height = rows * tileH + (rows - 1) * gap + 16 + legendH;
  const nodes: SceneNode[] = [{ shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object" }];
  const details: Detail[] = [];
  const paintOf = (rgba: Rgba): Paint => {
    for (const [role, v] of Object.entries(c)) if (v.every((x, i) => x === rgba[i])) return { kind: "role", role: role as never };
    return { kind: "color", rgba };
  };
  const label = (size: number) => Math.max(11, Math.min(16, size));
  names.forEach((name, i) => {
    const t = max === min ? 1 : (values[i]! - min) / (max - min);
    const fill = lerp(low, high, 0.08 + 0.92 * t);
    const ink = ratio(text, fill) >= ratio(bg, fill) ? "color.text" : "color.background";
    const x = (i % cols) * (tileW + gap);
    const y = Math.floor(i / cols) * (tileH + gap);
    details.push({ title: name, lines: [{ label: valueTitle, value: valueText[i] ?? String(values[i]) }] });
    nodes.push({ parent: 0, shape: { kind: "rect", x, y, width: tileW, height: tileH, radius: 6 }, fill: paintOf(fill), stroke: { paint: { kind: "role", role: "color.background" }, width: 1, dash: [] }, opacity: 1, role: "symbol", key: `r${i}`, detail: i, focusOrder: i });
    const s = label(tileW / 11);
    nodes.push({ parent: 0, shape: { kind: "text", x: x + 12, y: y + 12, content: name, font: "body", size: s, weight: "semibold", anchor: "start", baseline: "top", angle: 0, maxWidth: tileW - 20 }, fill: { kind: "role", role: ink }, opacity: 1, role: "none" });
    nodes.push({ parent: 0, shape: { kind: "text", x: x + 12, y: y + tileH - 12, content: valueText[i] ?? "", font: "heading", size: s * 1.7, weight: "bold", anchor: "start", baseline: "bottom", angle: 0 }, fill: { kind: "role", role: ink }, opacity: 1, role: "none" });
  });
  // Legend: a stepped sequential scale (no gradients in a scene, scene-format §2).
  const ly = rows * tileH + (rows - 1) * gap + 16;
  const steps = 7;
  const lw = Math.min(280, width * 0.6);
  nodes.push({ parent: 0, shape: { kind: "text", x: 0, y: ly, content: valueTitle, font: "body", size: 12, weight: "semibold", anchor: "start", baseline: "top", angle: 0 }, fill: { kind: "role", role: "color.text" }, opacity: 1, role: "none" });
  for (let s = 0; s < steps; s++) {
    nodes.push({ parent: 0, shape: { kind: "rect", x: (s * lw) / steps, y: ly + 18, width: lw / steps, height: 12, radius: 0 }, fill: paintOf(lerp(low, high, 0.08 + (0.92 * s) / (steps - 1))), opacity: 1, role: "none" });
  }
  const fmt = (v: number) => v.toLocaleString(req.view.locale);
  nodes.push({ parent: 0, shape: { kind: "text", x: 0, y: ly + 34, content: fmt(min), font: "body", size: 12, weight: "regular", anchor: "start", baseline: "top", angle: 0 }, fill: { kind: "role", role: "color.text-muted" }, opacity: 1, role: "none" });
  nodes.push({ parent: 0, shape: { kind: "text", x: lw, y: ly + 34, content: fmt(max), font: "body", size: 12, weight: "regular", anchor: "end", baseline: "top", angle: 0 }, fill: { kind: "role", role: "color.text-muted" }, opacity: 1, role: "none" });
  void advance(body, "", 12);
  const title = String(b.title ?? "Map");
  const description = String(b.description ?? "");
  return {
    scene: { width, height: Math.ceil(height), nodes, details },
    accessible: {
      title,
      description,
      tables: [{ id: "map-data", title, columns: [{ name: "place", title: String(b["region-title"] ?? "Place"), type: "string" }, { name: "value", title: valueTitle, type: "number" }], rows: names.map((nm, i) => [nm, valueText[i] ?? ""]) }],
      outline: [],
    },
    indexText: names.map((nm, i) => `${nm}: ${valueText[i]}`).join("; "),
  };
}

// ---------------------------------------------------------------- acme.math

interface Box { w: number; h: number; d: number; draw: (x: number, y: number, out: SceneNode[]) => void }

const SYMBOLS: Record<string, string> = { alpha: "α", beta: "β", gamma: "γ", kappa: "κ", sum: "Σ", cdot: "·", times: "×", le: "≤", ge: "≥", infty: "∞", log: "log", ln: "ln", exp: "exp" };

/** A small TeX subset: groups, \frac, \sum with limits, ^ and _, \mathrm and \text, Greek, spacing. */
function renderMath(req: RenderRequest): RenderResult | RenderError {
  const tex = String(req.body.tex ?? "");
  const m = req.theme.fonts.find((f) => f.font === "body");
  const base = Math.round(req.theme.baseSize * 1.35);
  let pos = 0;
  const textBox = (content: string, size: number, weight: "regular" | "semibold" = "regular"): Box => {
    const w = advance(m, content, size);
    return { w, h: size * 0.72, d: size * 0.22, draw: (x, y, out) => out.push({ parent: 0, shape: { kind: "text", x, y, content, font: "body", size, weight, anchor: "start", baseline: "alphabetic", angle: 0 }, fill: { kind: "role", role: "color.text" }, opacity: 1, role: "none" }) };
  };
  const space = (w: number): Box => ({ w, h: 0, d: 0, draw: () => {} });
  const row = (boxes: Box[]): Box => {
    const w = boxes.reduce((a, b) => a + b.w, 0);
    return { w, h: Math.max(0, ...boxes.map((b) => b.h)), d: Math.max(0, ...boxes.map((b) => b.d)), draw: (x, y, out) => { let cx = x; for (const b of boxes) { b.draw(cx, y, out); cx += b.w; } } };
  };
  const readArg = (size: number): Box => {
    while (tex[pos] === " ") pos++;
    if (tex[pos] === "{") { pos++; return parseRow(size, "}"); }
    if (tex[pos] === "\\") return parseAtom(size) ?? space(0);
    const ch = tex[pos++] ?? "";
    return textBox(ch, size);
  };
  const scripts = (nucleus: Box, size: number, limits: boolean): Box => {
    let sup: Box | undefined;
    let sub: Box | undefined;
    for (;;) {
      while (tex[pos] === " ") pos++;
      if (tex[pos] === "^") { pos++; sup = readArg(size * 0.68); } else if (tex[pos] === "_") { pos++; sub = readArg(size * 0.68); } else break;
    }
    if (sup === undefined && sub === undefined) return nucleus;
    if (limits) {
      const w = Math.max(nucleus.w, sup?.w ?? 0, sub?.w ?? 0);
      const gap = size * 0.12;
      return {
        w, h: nucleus.h + (sup ? sup.h + sup.d + gap : 0), d: nucleus.d + (sub ? sub.h + sub.d + gap : 0),
        draw: (x, y, out) => {
          nucleus.draw(x + (w - nucleus.w) / 2, y, out);
          sup?.draw(x + (w - sup.w) / 2, y - nucleus.h - gap - sup.d, out);
          sub?.draw(x + (w - sub.w) / 2, y + nucleus.d + gap + sub.h, out);
        },
      };
    }
    const sw = Math.max(sup?.w ?? 0, sub?.w ?? 0);
    const up = Math.max(size * 0.42, nucleus.h - (sup?.h ?? 0) * 0.5);
    const down = size * 0.24;
    return {
      w: nucleus.w + sw + size * 0.05, h: Math.max(nucleus.h, up + (sup?.h ?? 0)), d: Math.max(nucleus.d, down + (sub?.d ?? 0)),
      draw: (x, y, out) => { nucleus.draw(x, y, out); sup?.draw(x + nucleus.w + size * 0.03, y - up, out); sub?.draw(x + nucleus.w + size * 0.03, y + down, out); },
    };
  };
  const parseAtom = (size: number): Box | undefined => {
    const cmd = /^\\([A-Za-z]+|.)/.exec(tex.slice(pos))?.[1] ?? "";
    pos += cmd.length + 1;
    if (cmd === "," || cmd === ";") return space(size * (cmd === "," ? 0.17 : 0.28));
    if (cmd === "frac") {
      const num = readArg(size * 0.9);
      const den = readArg(size * 0.9);
      const w = Math.max(num.w, den.w) + size * 0.3;
      const axis = size * 0.27;
      const gap = size * 0.16;
      return {
        w: w + size * 0.1, h: axis + gap + num.d + num.h, d: den.h + den.d + gap - axis,
        draw: (x, y, out) => {
          num.draw(x + (w - num.w) / 2 + size * 0.05, y - axis - gap - num.d, out);
          den.draw(x + (w - den.w) / 2 + size * 0.05, y - axis + gap + den.h, out);
          out.push({ parent: 0, shape: { kind: "line", x1: x + size * 0.05, y1: y - axis, x2: x + size * 0.05 + w, y2: y - axis }, fill: { kind: "none" }, stroke: { paint: { kind: "role", role: "color.text" }, width: Math.max(1, size * 0.05), dash: [] }, opacity: 1, role: "none" });
        },
      };
    }
    if (cmd === "mathrm" || cmd === "text" || cmd === "operatorname") {
      while (tex[pos] === " ") pos++;
      let s = "";
      if (tex[pos] === "{") { pos++; let depth = 1; while (pos < tex.length) { const c = tex[pos++]!; if (c === "{") depth++; if (c === "}" && --depth === 0) break; s += c; } }
      return textBox(s, size);
    }
    if (cmd === "sum") return scripts(textBox("Σ", size * 1.5), size, true);
    if (cmd === "log" || cmd === "ln" || cmd === "exp") return row([scripts(textBox(SYMBOLS[cmd]!, size), size, false), space(size * 0.1)]);
    const sym = SYMBOLS[cmd];
    return textBox(sym ?? cmd, size);
  };
  const parseRow = (size: number, end?: string): Box => {
    const boxes: Box[] = [];
    while (pos < tex.length) {
      const ch = tex[pos]!;
      if (end !== undefined && ch === end) { pos++; break; }
      if (ch === " ") { pos++; continue; }
      let atom: Box | undefined;
      if (ch === "\\") atom = parseAtom(size);
      else if (ch === "{") { pos++; atom = parseRow(size, "}"); }
      else if ("=<>".includes(ch)) { pos++; atom = row([space(size * 0.28), textBox(ch, size), space(size * 0.28)]); }
      else if ("+-".includes(ch)) { pos++; atom = row([space(size * 0.2), textBox(ch === "-" ? "−" : ch, size), space(size * 0.2)]); }
      else { pos++; atom = textBox(ch, size); }
      if (atom !== undefined) boxes.push(scripts(atom, size, false));
    }
    return row(boxes);
  };
  const formula = parseRow(base);
  const pad = 8;
  const width = Math.max(req.view.width, formula.w + pad * 2);
  const height = Math.ceil(formula.h + formula.d + pad * 2);
  const nodes: SceneNode[] = [{ shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object" }];
  formula.draw((width - formula.w) / 2, pad + formula.h, nodes);
  return {
    scene: { width: Math.ceil(width), height, nodes, details: [] },
    accessible: { title: String(req.body.title ?? "Equation"), description: String(req.body.description ?? ""), tables: [], outline: [{ level: 1, text: tex }] },
    indexText: tex,
  };
}
