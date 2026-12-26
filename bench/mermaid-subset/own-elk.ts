// Compares the ELK layout that Mermaid 12.4.1 registers itself with @mermaid-js/layout-elk 1.0.2 (review of PR 28).
// It checks the SVG, the FR-006 defects and the FR-009 loss on the 50 grouped flowcharts and on each flowchart that passes the fit reading.
import { readFileSync } from "node:fs";
import { openPage } from "./browser.ts";
import { fetchDiagram } from "./fetch.ts";
const results = JSON.parse(readFileSync(process.argv[2] ?? "results.json", "utf8"));
const wanted = new Set<string>([...results.layout.map((d: any) => d.source), ...results.diagrams.filter((d: any) => d.type === "flowchart" && d.dom?.ok && d.fit.passes).map((d: any) => d.source)]);
const sample = JSON.parse(readFileSync("sample.json", "utf8")).sources;
const sourceOf = (s: any) => `${s.repository}/blob/${s.commit}/${s.path}#${s.block}`;
const a = await openPage("dist"), b = await openPage("dist-own");
const strip = (svg: string) => svg.replace(/\bid="[^"]*"/g, "").replace(/url\(#[^)]*\)/g, "").replace(/#[a-z0-9_-]+/gi, "");
const tot = { n: 0, same: 0, defectsPkg: 0, defectsOwn: 0, lossless: 0, lostAny: 0, layoutSet: 0, layoutPkg: 0, layoutOwn: 0 };
const layoutSources = new Set(results.layout.map((d: any) => d.source));
for (const s of sample.filter((x: any) => wanted.has(sourceOf(x)))) {
  const text = await fetchDiagram(s); if (!text) continue;
  tot.n++;
  const [ra, rb]: any[] = await Promise.all([a, b].map((p) => p.page.evaluate(([t]) => (window as any).exp08.measure(t, { layouts: ["elk"], loss: true }), [text])));
  const sa: string = await a.page.evaluate(([t]) => (window as any).exp08.svgText(t, "elk"), [text]);
  const sb: string = await b.page.evaluate(([t]) => (window as any).exp08.svgText(t, "elk"), [text]);
  if (sa && sb && strip(sa) === strip(sb)) tot.same++;
  const da = ra.elk.defects?.total ?? 0, db = rb.elk.defects?.total ?? 0;
  tot.defectsPkg += da; tot.defectsOwn += db;
  if (layoutSources.has(sourceOf(s))) { tot.layoutSet++; tot.layoutPkg += da; tot.layoutOwn += db; }
  const L = rb.elk.loss;
  if (L.lostNodes + L.lostEdges + L.lostLabels === 0 && !rb.elk.sceneProblems.length) tot.lossless++; else tot.lostAny++;
}
console.log(JSON.stringify(tot));
await a.browser.close(); await b.browser.close();
