// The Worker entry (part 6): Mermaid and the converter on the shim, with no DOM.
import { document, shimStats } from "./shim.ts";
import mermaid from "mermaid";
import elkLayouts from "@mermaid-js/layout-elk";
import { convertToScene } from "../page/convert.ts";
import { makeWorkerEnvironment } from "./env-worker.ts";
import { drawPng } from "./png.ts";

// OWN_ELK: use the ELK layout that Mermaid 12.4.1 registers itself, not @mermaid-js/layout-elk (review of PR 28).
declare const OWN_ELK: boolean;
if (!OWN_ELK) mermaid.registerLayoutLoaders(elkLayouts);
let counter = 0;

function initialize(layout: "dagre" | "elk") {
  mermaid.initialize({
    startOnLoad: false, securityLevel: "strict", htmlLabels: false, flowchart: { htmlLabels: false },
    layout, look: "classic", maxTextSize: 20000, maxEdges: 300, suppressErrorRendering: true,
    deterministicIds: true, deterministicIDSeed: "tav", theme: "base", fontFamily: "Arial, sans-serif",
  } as Parameters<typeof mermaid.initialize>[0]);
}

const parse = (markup: string): Element => {
  const holder = document.createElement("div");
  holder.innerHTML = markup;
  return holder.querySelector("svg");
};

self.onmessage = async (e: MessageEvent) => {
  const { id, text, layout, timing } = e.data as { id: number; text: string; layout: "dagre" | "elk"; timing?: { warmUp: number; count: number } };
  const post = (m: unknown) => (self as unknown as Worker).postMessage(m);
  try {
    initialize(layout);
    shimStats.calls = 0; shimStats.ms = 0; shimStats.byTag = {};
    let t = performance.now();
    const { svg } = await mermaid.render(`w${counter++}`, text);
    const renderMs = performance.now() - t;
    const el = parse(svg);
    if (timing) {
      for (let i = 0; i < timing.warmUp; i++) convertToScene(el, makeWorkerEnvironment(el));
      const ms: number[] = [];
      for (let i = 0; i < timing.count; i++) { t = performance.now(); convertToScene(el, makeWorkerEnvironment(el)); ms.push(performance.now() - t); }
      post({ id, ok: true, ms, renderMs });
      return;
    }
    t = performance.now();
    const { scene, unsupported } = convertToScene(el, makeWorkerEnvironment(el));
    const convertMs = performance.now() - t;
    let png: Record<string, unknown>;
    try {
      t = performance.now();
      const bytes = await drawPng(scene);
      const magic = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b);
      png = { ok: magic, bytes: bytes.length, ms: performance.now() - t };
    } catch (err) {
      png = { ok: false, width: scene.width, height: scene.height, error: err instanceof Error ? err.message : String(err) };
    }
    post({ id, ok: true, svg, scene, unsupported, renderMs, convertMs, png, shim: { ...shimStats } });
  } catch (err) {
    post({ id, ok: false, error: (err instanceof Error ? err.message : String(err)).split("\n")[0].slice(0, 200) });
  }
};
