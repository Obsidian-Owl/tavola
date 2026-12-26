// Turns results.json into the numbers of report.md.
import { median, p95 } from "./measure.ts";

const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "n/a");
const kib = (b: number) => `${(b / 1024).toFixed(1)} KiB`;
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

// Groups a syntax reject by its first failing line, for the list that SL-08 reads.
export function syntaxKind(line: string): string {
  if (/;\s*$/.test(line)) return "line ends in ;";
  if (/(-->|---|==>|-\.->|-\.-|===)\s+\|/.test(line)) return "space before an edge label";
  if (/~~~/.test(line)) return "invisible link ~~~";
  if (/--\s*[^->|\s][^>]*-->|-\.[^-]+\.->|==[^=>]+==>|--\s*"[^"]*"\s*-->/.test(line)) return "edge text between dashes";
  if (/^subgraph/.test(line)) return "subgraph title form";
  if (/^(flowchart|graph)/.test(line)) return "type line";
  if (/^(note|activate|deactivate|Activate|Deactivate|NOTE)\b/.test(line) && !/^Note\b/.test(line)) return "keyword letter case";
  if (/^(create\s+)?(participant|actor)\s/.test(line) || /^[^:]*(->>|-->>|->|-->|-x|--x|-\)|--\))/.test(line) && /^[^:]*[\s.\/*-][^:]*:/.test(line.replace(/\s*(->>|-->>|->|-->|-x|--x|-\)|--\))\s*[+-]?\s*/, "→"))) return "participant id form";
  if (/^autonumber\s/.test(line)) return "autonumber with a number";
  if (/^title\b/.test(line)) return "title";
  if (/[^\x00-\x7f]/.test(line)) return "non-ASCII id";
  return "other";
}

export function renderReport(r: any, header?: any): string {
  const lines: string[] = [];
  const say = (s = "") => lines.push(s);
  say(`Run: ${r.meta.runner}; ${r.meta.cpu} (${r.meta.cores} cores); Node.js ${r.meta.node}; Chromium ${r.meta.chromium}; Mermaid ${r.meta.mermaid}; ELK layout ${r.meta.elk}; linkedom ${r.meta.linkedom}; commit ${r.meta.commit.slice(0, 7)}; ${r.meta.date}`);
  say();
  say("## Fit");
  say("| Type | Sample | Fetched | Drawn (DOM) | Drawn (Worker) | Pass, fit | Pass, strict |");
  say("|---|---|---|---|---|---|---|");
  for (const type of ["flowchart", "sequence"]) {
    const all = r.diagrams.filter((d: any) => d.type === type);
    const fetched = all.filter((d: any) => d.fetched);
    const drawn = fetched.filter((d: any) => d.dom?.ok);
    const worker = drawn.filter((d: any) => d.worker?.ok);
    const fit = drawn.filter((d: any) => d.fit.passes), strict = drawn.filter((d: any) => d.strict.passes);
    say(`| ${type} | ${all.length} | ${fetched.length} | ${drawn.length} | ${worker.length} | ${fit.length} (${pct(fit.length, drawn.length)}) | ${strict.length} (${pct(strict.length, drawn.length)}) |`);
  }
  const drawn = r.diagrams.filter((d: any) => d.dom?.ok);
  const fitAll = drawn.filter((d: any) => d.fit.passes).length;
  say(`| both | ${r.diagrams.length} | ${r.diagrams.filter((d: any) => d.fetched).length} | ${drawn.length} | ${drawn.filter((d: any) => d.worker?.ok).length} | ${fitAll} (${pct(fitAll, drawn.length)}) | ${drawn.filter((d: any) => d.strict.passes).length} (${pct(drawn.filter((d: any) => d.strict.passes).length, drawn.length)}) |`);
  say(`Verdict: ${fitAll / drawn.length >= 0.7 ? "meets" : "misses"} the 70% target.`);
  say();
  say("Reject reasons (fit reading), diagrams with each reason, of the drawn ones:");
  for (const type of ["flowchart", "sequence"]) {
    const ds = drawn.filter((d: any) => d.type === type);
    const counts = new Map<string, number>();
    for (const d of ds) for (const reason of d.fit.reasons) counts.set(reason, (counts.get(reason) ?? 0) + 1);
    say(`- ${type}: ${[...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} (${pct(v, ds.length)})`).join(", ")}`);
    const only = new Map<string, number>();
    for (const d of ds) if (d.fit.reasons.length === 1) only.set(d.fit.reasons[0], (only.get(d.fit.reasons[0]) ?? 0) + 1);
    say(`  - the only reason: ${[...only.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  }
  const syntax = new Map<string, number>();
  for (const d of drawn) {
    const i = d.fit.reasons.indexOf("syntax");
    if (i < 0) continue;
    const line: string = d.fit.details[i];
    const kind = syntaxKind(line);
    syntax.set(kind, (syntax.get(kind) ?? 0) + 1);
  }
  say(`- syntax rejects by first line: ${[...syntax.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  const failed = r.diagrams.filter((d: any) => d.fetched && !d.dom?.ok);
  say(`- not drawn by Mermaid: ${failed.length}; Worker draw failures among drawn: ${drawn.filter((d: any) => !d.worker?.ok).length}`);
  for (const d of drawn.filter((d: any) => !d.worker?.ok).slice(0, 5)) say(`  - ${d.source}: ${d.worker?.error}`);
  say();

  say("## Header");
  if (header) { say(`GitHub drew the diagram: ${header.drawn}; labels found ${header.found.length} of ${header.expected.length}; header text shown: ${header.headerShown}.`); }
  else say("No header run in this file.");
  say();

  say("## Layout");
  const L = r.layout;
  const tot = (k: string, which: string) => sum(L.map((x: any) => x[which]?.defects?.[k] ?? 0));
  say(`Layout set: ${L.length} grouped flowcharts, ${L.filter((x: any) => x.toppedUp).length} topped up. ELK failures: ${L.filter((x: any) => !x.elk?.ok).length}; dagre failures: ${L.filter((x: any) => !x.dagre?.ok).length}.`);
  say("| Layout | Crossings | Through a node | Through a group | Total |");
  say("|---|---|---|---|---|");
  for (const w of ["dagre", "elk"]) say(`| ${w} | ${tot("crossings", w)} | ${tot("throughNode", w)} | ${tot("throughGroup", w)} | ${tot("total", w)} |`);
  const both = L.filter((x: any) => x.dagre?.ok && x.elk?.ok);
  const dT = sum(both.map((x: any) => x.dagre.defects.total)), eT = sum(both.map((x: any) => x.elk.defects.total));
  say(`On the ${both.length} that both drew: dagre ${dT}, ELK ${eT}; limit ${Math.ceil(1.1 * eT)}. Verdict: dagre is ${dT <= Math.ceil(1.1 * eT) ? "not worse" : "worse"}.`);
  say(`Per diagram: dagre fewer ${both.filter((x: any) => x.dagre.defects.total < x.elk.defects.total).length}, equal ${both.filter((x: any) => x.dagre.defects.total === x.elk.defects.total).length}, ELK fewer ${both.filter((x: any) => x.dagre.defects.total > x.elk.defects.total).length}.`);
  say();

  say("## Loss");
  const lossRows = (label: string, items: any[]) => {
    const ok = items.filter((x) => x?.ok && x.loss);
    const lossless = ok.filter((x) => x.loss.lostNodes + x.loss.lostEdges + x.loss.lostLabels === 0);
    const t = (k: string) => sum(ok.map((x) => x.loss[k]));
    say(`| ${label} | ${ok.length} | ${lossless.length} | ${t("lostNodes")} of ${t("nodes")} | ${t("lostEdges")} of ${t("edges")} | ${t("lostLabels")} of ${t("labels")} | ${ok.filter((x) => x.sceneProblems.length).length} | ${[...new Set(ok.flatMap((x) => x.unsupported))].join(" ") || "none"} |`);
    return ok.filter((x) => x.loss.lostNodes + x.loss.lostEdges + x.loss.lostLabels > 0);
  };
  say("| Path and set | Diagrams | Lossless | Nodes lost | Edges lost | Labels lost | Scene check fails | Unsupported elements |");
  say("|---|---|---|---|---|---|---|---|");
  const passing = drawn.filter((d: any) => d.fit.passes);
  const lost: any[] = [];
  for (const type of ["flowchart", "sequence"]) {
    lost.push(...lossRows(`DOM, ${type}s that pass`, passing.filter((d: any) => d.type === type).map((d: any) => d.dom)));
    lost.push(...lossRows(`Worker, ${type}s that pass`, passing.filter((d: any) => d.type === type).map((d: any) => d.worker)));
  }
  lost.push(...lossRows("DOM, layout set, dagre", L.map((x: any) => x.dagre)));
  lost.push(...lossRows("DOM, layout set, ELK", L.map((x: any) => x.elk)));
  lost.push(...lossRows("Worker, layout set, dagre", L.map((x: any) => x.worker)));
  lost.push(...lossRows("Worker, layout set, ELK", L.map((x: any) => x.workerElk)));
  for (const x of lost.slice(0, 8)) say(`- lost: ${x.loss.examples.slice(0, 2).join("; ")}`);
  const ov = (items: any[]) => `${sum(items.map((x) => x?.overflow?.overflow ?? 0))} of ${sum(items.map((x) => x?.overflow?.labels ?? 0))}`;
  say(`Labels outside their shape: DOM ${ov(passing.map((d: any) => d.dom))}; Worker ${ov(passing.map((d: any) => d.worker))}.`);
  say();

  say("Limit diagrams (pins §10 block limits): scene size and scene check.");
  for (const l of r.limits ?? []) say(`- ${l.name}, ${l.layout ?? "dagre"}: page measure ${l.domMs ?? "?"} ms; DOM ${l.dom?.sceneNodes} scene nodes, ${l.dom?.sceneBytes} bytes, check ${JSON.stringify(l.dom?.sceneProblems)}, lost ${l.dom?.loss?.lostNodes}/${l.dom?.loss?.lostEdges}/${l.dom?.loss?.lostLabels}; Worker ${l.worker?.sceneBytes} bytes, check ${JSON.stringify(l.worker?.sceneProblems)}, draw ${Math.round(l.worker?.renderMs)} ms`);
  const bytes = drawn.filter((d: any) => d.fit.passes && d.dom?.sceneBytes).map((d: any) => d.dom.sceneBytes);
  if (bytes.length) say(`Scene bytes of the passing sample: median ${median(bytes)}, p95 ${p95(bytes)}, max ${Math.max(...bytes)}; over 1 MiB: ${bytes.filter((b: number) => b > 1048576).length}.`);
  say();

  say("## Cost");
  const s = r.sizes;
  say(`Gzip: DOM converter ${kib(s.domConverter)}; Worker converter ${kib(s.workerConverter)}; Worker shim (linkedom and geometry) ${kib(s.shim)}; Worker converter with shim ${kib(s.workerTotal)}. Limit 45 KiB.`);
  const ratios = r.timing.map((t: any) => median(t.domThrottled) / median(t.domPlain)).filter(Number.isFinite);
  for (const layout of ["dagre", "elk"]) {
    const rs = r.timing.filter((t: any) => (t.layout ?? "dagre") === layout);
    if (!rs.length) continue;
    const real = rs.filter((t: any) => !t.name.startsWith("limit"));
    const worstReal = Math.max(...real.map((t: any) => p95(t.domThrottled)));
    say(`- ${layout}: DOM p95 at 4x: limit flowchart ${p95(rs.find((t: any) => t.name === "limit flowchart").domThrottled).toFixed(1)}, limit sequence ${p95(rs.find((t: any) => t.name === "limit sequence").domThrottled).toFixed(1)}, slowest real ${worstReal.toFixed(1)} ms. Worker p95 no throttle: limit flowchart ${p95(rs.find((t: any) => t.name === "limit flowchart").worker).toFixed(1)}, slowest real ${Math.max(...real.map((t: any) => p95(t.worker))).toFixed(1)} ms.`);
  }
  const ratio = median(ratios);
  say(`Throttle ratio on the page (median of medians): ${ratio.toFixed(2)}.`);
  say("| Diagram | DOM p95, 4x throttle | Worker p95, no throttle | Worker p95 x ratio |");
  say("|---|---|---|---|");
  const rows = r.timing.map((t: any) => ({ name: t.name, dom: p95(t.domThrottled), worker: p95(t.worker), scaled: p95(t.worker) * ratio }));
  const real = rows.filter((x: any) => !x.name.startsWith("limit"));
  const worst = (list: any[], k: "dom" | "scaled") => list.reduce((a: any, b: any) => (b[k] > a[k] ? b : a));
  const shown = [...rows.filter((x: any) => x.name.startsWith("limit")), worst(real, "dom"), worst(real, "scaled")];
  for (const row of [...new Set(shown)]) say(`| ${row.name} | ${row.dom.toFixed(1)} | ${row.worker.toFixed(1)} | ${row.scaled.toFixed(1)} |`);
  say(`Slowest DOM p95: ${worst(rows, "dom").dom.toFixed(1)} ms (${worst(rows, "dom").name}); of the real diagrams ${worst(real, "dom").dom.toFixed(1)} ms. Slowest scaled Worker p95: ${worst(rows, "scaled").scaled.toFixed(1)} ms; of the real diagrams ${worst(real, "scaled").scaled.toFixed(1)} ms. Limit 300 ms.`);
  say(`Real diagrams over 300 ms: DOM ${real.filter((x: any) => x.dom > 300).length}, Worker scaled ${real.filter((x: any) => x.scaled > 300).length}, of ${real.length}.`);
  const pageDraw = drawn.map((d: any) => d.dom.drawMs).filter((x: any) => typeof x === "number");
  if (pageDraw.length) say(`Page draw time (Mermaid in the DOM), no throttle: median ${median(pageDraw).toFixed(1)} ms, p95 ${p95(pageDraw).toFixed(1)} ms.`);
  const pngs = drawn.map((d: any) => d.worker?.png).filter(Boolean);
  if (pngs.length) {
    const ok = pngs.filter((p: any) => p.ok);
    say(`PNG in the Worker (O39): ${ok.length} of ${pngs.length} encoded, with the PNG magic bytes; time median ${median(ok.map((p: any) => p.ms)).toFixed(1)} ms, p95 ${p95(ok.map((p: any) => p.ms)).toFixed(1)} ms; size median ${median(ok.map((p: any) => p.bytes))} bytes, p95 ${p95(ok.map((p: any) => p.bytes))} bytes.`);
    for (const l of r.limits ?? []) if (l.worker?.png) say(`- PNG of ${l.name}, ${l.layout}: ${JSON.stringify(l.worker.png)}`);
  }
  const render = drawn.filter((d: any) => d.worker?.ok).map((d: any) => d.worker.renderMs);
  say(`Worker draw time, no throttle: median ${median(render).toFixed(1)} ms, p95 ${p95(render).toFixed(1)} ms.`);
  return `${lines.join("\n")}\n`;
}
