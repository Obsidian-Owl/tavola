// Runs every part of EXP-08 and writes results.json (FR-012). With --report, prints the report.
// Usage: node run.ts [--out results.json] [--max N]   |   node run.ts --report results.json
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { execSync } from "node:child_process";
import { checkCases } from "./subset-cases.ts";
import { checkSubset } from "./subset-check.ts";
import { fetchDiagram } from "./fetch.ts";
import { openPage } from "./browser.ts";
import { measureConversion, measureSizes } from "./measure.ts";
import { makeLimitFlowchart, makeLimitSequence } from "./limit-diagrams.ts";
import type { Source } from "./search.ts";
import { renderReport } from "./report.ts";

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);

if (args.has("--report")) {
  const header = args.has("--header") ? JSON.parse(readFileSync(args.get("--header") as string, "utf8")) : undefined;
  process.stdout.write(renderReport(JSON.parse(readFileSync(args.get("--report") as string, "utf8")), header));
  process.exit(0);
}

const out = args.get("--out") ?? "results.json";
const max = Number(args.get("--max") ?? Infinity);
const LAYOUT_SET = 50;

const wrong = checkCases();
if (wrong.length) { console.error(`subset check cases wrong:\n${wrong.join("\n")}`); process.exit(1); }

// FR-005: the --fix removal of style lines, for the top-up only.
const removeStyles = (text: string) => text.split("\n").filter((l) => !/^\s*(classDef|class|style|linkStyle)\s/.test(l)).map((l) => l.replace(/:::[A-Za-z0-9_-]+/g, "")).join("\n");
const grouped = (text: string) => /^\s*subgraph\b/m.test(text);

const sample = JSON.parse(readFileSync("sample.json", "utf8")) as { seed: number; sources: Source[] };
const main = sample.sources.filter((s) => !s.grouped);
const pool = sample.sources.filter((s) => s.grouped);
const texts = new Map<string, string | undefined>();
async function fetchAll(list: Source[]) {
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(list.slice(i, i + 8).map(async (s) => { texts.set(s.sha256, await fetchDiagram(s)); }));
  }
}
await fetchAll([...main, ...pool]);
console.error(`fetched ${[...texts.values()].filter(Boolean).length} of ${texts.size}`);

const { browser, page } = await openPage();
const call = <T>(fn: string, ...a: unknown[]) => page.evaluate(([f, a]) => (window as any).exp08[f as string](...(a as unknown[])), [fn, a] as const) as Promise<T>;

const diagrams: Record<string, unknown>[] = [];
let n = 0;
for (const s of main) {
  if (n++ >= max) break;
  const text = texts.get(s.sha256);
  const source = `${s.repository}/blob/${s.commit}/${s.path}#${s.block}`;
  if (!text) { diagrams.push({ source, type: s.type, fetched: false }); continue; }
  const fit = checkSubset(text, "fit");
  const strict = checkSubset(text, "strict");
  const dom = await call<Record<string, any>>("measure", text, { layouts: ["dagre"], loss: fit.passes });
  const worker = await call<Record<string, unknown>>("measureWorker", text);
  diagrams.push({ source, type: s.type, fetched: true, grouped: grouped(text), characters: text.length, fit, strict, dom: dom.dagre, worker });
  if (n % 25 === 0) console.error(`diagrams: ${n}`);
}

// FR-005: the layout set. First the grouped flowcharts that pass unchanged, from the sample and then the pool.
const layoutSet: { source: string; text: string; toppedUp: boolean }[] = [];
const sourceOf = (s: Source) => `${s.repository}/blob/${s.commit}/${s.path}#${s.block}`;
const drawnInPage = new Set(diagrams.filter((d: any) => d.dom?.ok).map((d: any) => d.source));
for (const s of [...main.filter((m) => m.type === "flowchart"), ...pool]) {
  if (layoutSet.length >= LAYOUT_SET) break;
  const text = texts.get(s.sha256);
  if (!text || !grouped(text) || !checkSubset(text, "fit").passes) continue;
  if (!s.grouped && !drawnInPage.has(sourceOf(s))) continue;
  layoutSet.push({ source: sourceOf(s), text, toppedUp: false });
}
for (const s of [...main.filter((m) => m.type === "flowchart"), ...pool]) {
  if (layoutSet.length >= LAYOUT_SET) break;
  const text = texts.get(s.sha256);
  if (!text || !grouped(text) || checkSubset(text, "fit").passes) continue;
  const fixed = removeStyles(text);
  if (!checkSubset(fixed, "fit").passes) continue;
  layoutSet.push({ source: sourceOf(s), text: fixed, toppedUp: true });
}
const layout: Record<string, unknown>[] = [];
for (const l of layoutSet) {
  const r = await call<Record<string, unknown>>("measure", l.text, { layouts: ["dagre", "elk"], loss: true });
  const worker = await call<Record<string, unknown>>("measureWorker", l.text, "dagre");
  const workerElk = await call<Record<string, unknown>>("measureWorker", l.text, "elk");
  layout.push({ source: l.source, toppedUp: l.toppedUp, ...r, worker, workerElk });
}
console.error(`layout set: ${layout.length}`);

// The two limit diagrams: draw, convert and check the scene, without the layout measure.
const limits: Record<string, unknown>[] = [];
for (const [name, text] of [["limit flowchart", makeLimitFlowchart()], ["limit sequence", makeLimitSequence()]]) {
  for (const layout of ["dagre", "elk"] as const) {
    const t = Date.now();
    const dom = await call<Record<string, any>>("measure", text, { layouts: [layout], loss: true, defects: false });
    const domMs = Date.now() - t;
    const worker = await call<Record<string, unknown>>("measureWorker", text, layout);
    limits.push({ name, layout, dom: dom[layout], domMs, worker });
  }
}

const timing = await measureConversion(page, [
  ...layoutSet.map((l) => ({ name: l.source, text: l.text })),
  { name: "limit flowchart", text: makeLimitFlowchart() },
  { name: "limit sequence", text: makeLimitSequence() },
]);
const sizes = await measureSizes();
const results = {
  meta: {
    runner: process.env.RUNNER_NAME ? `GitHub Actions ${process.env.ImageOS ?? ""} ${process.env.ImageVersion ?? ""}`.trim() : "local",
    cpu: cpus()[0]?.model, cores: cpus().length, node: process.version, chromium: browser.version(),
    mermaid: JSON.parse(readFileSync("node_modules/mermaid/package.json", "utf8")).version, elk: `Mermaid's own, elkjs ${JSON.parse(readFileSync("node_modules/.pnpm/node_modules/elkjs/package.json", "utf8")).version}`,
    linkedom: JSON.parse(readFileSync("node_modules/linkedom/package.json", "utf8")).version,
    commit: process.env.GITHUB_SHA ?? execSync("git rev-parse HEAD").toString().trim(), date: new Date().toISOString(), seed: sample.seed,
  },
  diagrams, layout, limits, timing, sizes,
};
writeFileSync(out, JSON.stringify(results));
await browser.close();
console.error(`wrote ${out}`);
