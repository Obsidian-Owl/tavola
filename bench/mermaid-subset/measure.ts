// Size and time of the converter (FR-010, FR-011).
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import type { Page } from "playwright";

export async function gzipSize(entry: string): Promise<number> {
  const out = await build({ entryPoints: [entry], bundle: true, minify: true, format: "esm", platform: "browser", write: false, logLevel: "silent" });
  return gzipSync(out.outputFiles[0].contents, { level: 9 }).length;
}

export async function measureSizes() {
  const dom = await gzipSize("size/dom.ts");
  const workerWithShim = await gzipSize("size/worker.ts");
  const shim = await gzipSize("size/shim.ts");
  return { domConverter: dom, workerConverter: workerWithShim - shim, shim, workerTotal: workerWithShim };
}

export const p95 = (ms: number[]) => { const s = [...ms].sort((a, b) => a - b); return s[Math.max(0, Math.ceil(0.95 * s.length) - 1)]; };
export const median = (ms: number[]) => { const s = [...ms].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };

// The CDP throttle slows the page, but not a dedicated Worker (SL-04 research). So the page path is timed
// with the throttle, and the Worker path is timed without it and scaled by the ratio measured on the page.
export async function measureConversion(page: Page, texts: { name: string; text: string }[], warmUp = 5, count = 30) {
  const cdp = await page.context().newCDPSession(page);
  const rows: { name: string; layout: string; domThrottled: number[]; domPlain: number[]; worker: number[] }[] = [];
  for (const { name, text } of texts) {
    for (const layout of ["dagre", "elk"]) {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      const domPlain = await page.evaluate(([t, w, c, l]) => (window as any).exp08.time(t, w, c, l), [text, warmUp, count, layout] as const);
      const worker = await page.evaluate(([t, w, c, l]) => (window as any).exp08.timeWorker(t, w, c, l), [text, warmUp, count, layout] as const);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      const domThrottled = await page.evaluate(([t, w, c, l]) => (window as any).exp08.time(t, w, c, l), [text, warmUp, count, layout] as const);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      rows.push({ name, layout, domThrottled, domPlain, worker });
    }
  }
  return rows;
}
