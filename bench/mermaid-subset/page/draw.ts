// The page entry: draws a diagram with the locked configuration, then runs the page measures.
import mermaid from "mermaid";
import elkLayouts from "@mermaid-js/layout-elk";
import { convertToScene as convertCore } from "./convert.ts";
import { makeDomEnvironment } from "./env-dom.ts";
import type { Scene } from "./scene.ts";
import { checkScene } from "./scene-check.ts";
import { findLoss } from "./loss.ts";
import { countDefects } from "./defects.ts";

// OWN_ELK: use the ELK layout that Mermaid 12.4.1 registers itself, not @mermaid-js/layout-elk (review of PR 28).
declare const OWN_ELK: boolean;
if (!OWN_ELK) mermaid.registerLayoutLoaders(elkLayouts);
const convertToScene = (svg: SVGSVGElement) => convertCore(svg, makeDomEnvironment(svg));

// docs/spec/engine-config.md §1.1, with the values of pins §10. The theme values are the Mermaid base theme.
function initialize(layout: "dagre" | "elk") {
  mermaid.initialize({
    startOnLoad: false, securityLevel: "strict", htmlLabels: false, flowchart: { htmlLabels: false },
    layout, look: "classic", maxTextSize: 20000, maxEdges: 300, suppressErrorRendering: true,
    deterministicIds: true, deterministicIDSeed: "tav", theme: "base", fontFamily: "Arial, sans-serif",
    secure: ["secure", "securityLevel", "startOnLoad", "maxTextSize", "maxEdges", "suppressErrorRendering", "htmlLabels", "flowchart", "sequence", "layout", "look", "theme", "themeVariables", "themeCSS", "darkMode", "fontFamily", "dompurifyConfig", "deterministicIds", "deterministicIDSeed"],
  } as Parameters<typeof mermaid.initialize>[0]);
}

const host = document.getElementById("host") as HTMLElement;
let counter = 0;

function place(svg: string): SVGSVGElement {
  host.innerHTML = svg; // harness only: the product never inserts Mermaid SVG into a page
  const el = host.querySelector("svg") as SVGSVGElement;
  const vb = el.viewBox.baseVal;
  el.setAttribute("width", String(vb.width));
  el.setAttribute("height", String(vb.height));
  el.style.maxWidth = "none";
  return el;
}

export async function drawDiagram(text: string, layout: "dagre" | "elk"): Promise<SVGSVGElement> {
  initialize(layout);
  const { svg } = await mermaid.render(`d${counter++}`, text);
  return place(svg);
}

// Labels whose drawn text runs outside their node shape or edge label background (part 6).
function countOverflow(svg: SVGSVGElement): { labels: number; overflow: number } {
  const o = svg.getBoundingClientRect();
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left - o.left, t: r.top - o.top, r: r.right - o.left, b: r.bottom - o.top }; };
  let labels = 0, overflow = 0;
  for (const node of Array.from(svg.querySelectorAll("g.node, g.edgeLabel"))) {
    const texts = Array.from(node.querySelectorAll("text")).filter((t) => (t.textContent ?? "").trim());
    if (!texts.length) continue;
    const shapes = Array.from(node.querySelectorAll("rect, path, polygon, circle, ellipse")).filter((s) => !s.closest("text")).map(box).filter((b) => b.r - b.l > 1 && b.b - b.t > 1);
    if (!shapes.length) continue;
    const region = shapes.reduce((u, b) => ({ l: Math.min(u.l, b.l), t: Math.min(u.t, b.t), r: Math.max(u.r, b.r), b: Math.max(u.b, b.b) }));
    for (const t of texts) {
      labels++;
      const b = box(t);
      if (b.l < region.l - 1 || b.t < region.t - 1 || b.r > region.r + 1 || b.b > region.b + 1) overflow++;
    }
  }
  return { labels, overflow };
}

let worker: Worker | undefined;
let nextId = 0;
function ask(message: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (!worker) {
    const code = (window as unknown as { workerCode: string }).workerCode;
    worker = new Worker(URL.createObjectURL(new Blob([code], { type: "text/javascript" })));
  }
  const id = nextId++;
  return new Promise((resolve) => {
    const w = worker as Worker;
    const timer = setTimeout(() => resolve({ ok: false, error: "timeout" }), 120000);
    w.onmessage = (e) => { if (e.data.id === id) { clearTimeout(timer); resolve(e.data); } };
    w.postMessage({ id, ...message });
  });
}

async function measureWorker(text: string, layout: "dagre" | "elk" = "dagre") {
  const r = await ask({ text, layout });
  if (!r.ok) return { ok: false, error: r.error };
  const svg = place(r.svg as string);
  const scene = r.scene as Scene;
  const out = {
    ok: true, renderMs: r.renderMs, convertMs: r.convertMs, png: r.png, shim: r.shim, sceneBytes: JSON.stringify(scene).length, unsupported: [...new Set(r.unsupported as string[])],
    sceneProblems: checkScene(scene), sceneNodes: scene.nodes.length, loss: findLoss(svg, scene, host), overflow: countOverflow(svg),
  };
  host.innerHTML = "";
  return out;
}

async function timeWorker(text: string, warmUp: number, count: number, layout: "dagre" | "elk" = "dagre") {
  const r = await ask({ text, layout, timing: { warmUp, count } });
  return r.ok ? (r.ms as number[]) : [];
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).split("\n")[0].slice(0, 200);

async function measure(text: string, options: { layouts: ("dagre" | "elk")[]; loss: boolean; defects?: boolean }) {
  const out: Record<string, unknown> = {};
  for (const layout of options.layouts) {
    try {
      const t0 = performance.now();
      const svg = await drawDiagram(text, layout);
      const r: Record<string, unknown> = { ok: true, drawMs: performance.now() - t0 };
      if (options.defects !== false && svg.classList.contains("flowchart") || svg.getAttribute("aria-roledescription")?.startsWith("flowchart")) r.defects = countDefects(svg);
      r.overflow = countOverflow(svg);
      if (options.loss) {
        const { scene, unsupported } = convertToScene(svg);
        r.sceneProblems = checkScene(scene);
        r.unsupported = [...new Set(unsupported)];
        r.sceneNodes = scene.nodes.length;
        r.sceneBytes = JSON.stringify(scene).length;
        r.loss = findLoss(svg, scene, host);
      }
      out[layout] = r;
    } catch (e) {
      out[layout] = { ok: false, error: message(e) };
    }
  }
  host.innerHTML = "";
  return out;
}

async function time(text: string, warmUp: number, count: number, layout: "dagre" | "elk" = "dagre") {
  const svg = await drawDiagram(text, layout);
  for (let i = 0; i < warmUp; i++) convertToScene(svg);
  const ms: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = performance.now();
    convertToScene(svg);
    ms.push(performance.now() - t);
  }
  host.innerHTML = "";
  return ms;
}

// A check of the loss check: a scene that drops one shape of each kind must lose something.
async function selfTest(text: string) {
  const svg = await drawDiagram(text, "dagre");
  const { scene } = convertToScene(svg);
  const result: Record<string, number> = {};
  for (const kind of ["text", "path", "rect"]) {
    const i = scene.nodes.findIndex((n, k) => k > 0 && n.shape.kind === kind);
    if (i < 0) continue;
    const broken = { ...scene, nodes: scene.nodes.filter((_, k) => k !== i) };
    const l = findLoss(svg, broken, host);
    result[kind] = l.lostNodes + l.lostEdges + l.lostLabels;
  }
  const moved = { ...scene, nodes: scene.nodes.map((n) => (n.shape.kind === "text" ? { ...n, shape: { ...n.shape, x: n.shape.x + 2 } } : n)) };
  const l = findLoss(svg, moved, host);
  result.movedText = l.lostLabels;
  host.innerHTML = "";
  return result;
}

async function snapshot(text: string, layout: "dagre" | "elk" = "dagre") {
  const svg = await drawDiagram(text, layout);
  const { scene } = convertToScene(svg);
  const { drawScene } = await import("./loss.ts");
  host.appendChild(drawScene(scene));
}

async function svgText(text: string, layout: "dagre" | "elk") {
  const svg = await drawDiagram(text, layout);
  const out = svg.outerHTML;
  host.innerHTML = "";
  return out;
}

(window as unknown as { exp08: unknown }).exp08 = { svgText, measure, time, selfTest, snapshot, measureWorker, timeWorker, version: (mermaid as unknown as { version?: string }).version };
