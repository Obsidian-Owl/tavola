// Runs the FR-009 loss check with ELK on each flowchart that passes the fit reading (review finding R1-TST-01).
import { readFileSync } from "node:fs";
import { openPage } from "./browser.ts";
import { fetchDiagram } from "./fetch.ts";
const results = JSON.parse(readFileSync("/tmp/exp08d/results.json", "utf8"));
const pass = new Set(results.diagrams.filter((d: any) => d.type === "flowchart" && d.dom?.ok && d.fit.passes).map((d: any) => d.source));
const sample = JSON.parse(readFileSync("sample.json", "utf8")).sources;
const sourceOf = (s: any) => `${s.repository}/blob/${s.commit}/${s.path}#${s.block}`;
const list = sample.filter((s: any) => pass.has(sourceOf(s)));
const { browser, page } = await openPage();
const tot = { n: 0, ok: 0, lossless: 0, nodes: [0, 0], edges: [0, 0], labels: [0, 0], checkFails: 0, wOk: 0, wLossless: 0 };
for (const s of list) {
  const text = await fetchDiagram(s); if (!text) continue;
  tot.n++;
  const r: any = await page.evaluate(([t]) => (window as any).exp08.measure(t, { layouts: ["elk"], loss: true, defects: false }), [text]);
  const e = r.elk; if (!e?.ok) continue; tot.ok++;
  const L = e.loss; if (e.sceneProblems.length) tot.checkFails++;
  
  tot.nodes[0] += L.lostNodes; tot.nodes[1] += L.nodes;
  tot.edges[0] += L.lostEdges; tot.edges[1] += L.edges;
  tot.labels[0] += L.lostLabels; tot.labels[1] += L.labels;
  if (L.lostNodes + L.lostEdges + L.lostLabels === 0 && !e.sceneProblems.length) tot.lossless++;
  const w: any = await page.evaluate(([t]) => (window as any).exp08.measureWorker(t, "elk"), [text]);
  if (w.ok) { tot.wOk++; const W = w.loss; if (W.lostNodes + W.lostEdges + W.lostLabels === 0 && !w.sceneProblems.length) tot.wLossless++; }
}
console.log(list.length, JSON.stringify(tot));
await browser.close();
