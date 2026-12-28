// SL-64 FR-009 and FR-010: bins, Wilson intervals, pattern counts and agreement. Never merges.
import { readFileSync } from "node:fs";

type Code = { id: string; patterns: string[]; main: string; mixed: boolean; bin: string };
const BINS = ["v1", "layout", "gap", "app"];
const norm = (b: string) => (b === "v1 now" ? "v1" : b);
const first: Code[] = JSON.parse(readFileSync("codes.json", "utf8"));
const second: Code[] = JSON.parse(readFileSync("codes-2.json", "utf8"));

export function wilson(k: number, n: number, z = 1.96): [number, number] {
  if (n === 0) return [0, 0];
  const p = k / n;
  const d = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / d;
  const h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, c - h), Math.min(1, c + h)];
}

const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
export function countBins(codes: Code[], label: string) {
  const n = codes.length;
  console.log(`\n${label} (n=${n})`);
  let cumulative = 0;
  for (const b of BINS) {
    const k = codes.filter((c) => norm(c.bin) === b).length;
    const [lo, hi] = wilson(k, n);
    console.log(`  ${b.padEnd(7)} ${String(k).padStart(2)}  ${pct(k / n).padStart(6)}  [${pct(lo)}, ${pct(hi)}]`);
    if (b === "v1" || b === "layout") {
      cumulative += k;
      const [clo, chi] = wilson(cumulative, n);
      console.log(`  ${(b === "v1" ? "v1 only" : "v1+layout").padEnd(10)} ${cumulative}  ${pct(cumulative / n)}  [${pct(clo)}, ${pct(chi)}]`);
    }
  }
}

export function measureAgreement(a: Code[], b: Code[]) {
  const byId = new Map(b.map((c) => [c.id, c]));
  const n = a.length;
  let same = 0;
  const pa: Record<string, number> = {};
  const pb: Record<string, number> = {};
  for (const x of a) {
    const y = byId.get(x.id)!;
    if (norm(x.bin) === norm(y.bin)) same++;
    pa[norm(x.bin)] = (pa[norm(x.bin)] ?? 0) + 1;
    pb[norm(y.bin)] = (pb[norm(y.bin)] ?? 0) + 1;
  }
  const po = same / n;
  const pe = BINS.reduce((s, k) => s + ((pa[k] ?? 0) / n) * ((pb[k] ?? 0) / n), 0);
  return { same, n, po, kappa: (po - pe) / (1 - pe) };
}

const all = first;
countBins(all, "All pages");
countBins(all.filter((c) => c.bin !== "app"), "Documents only");
countBins(all.filter((c) => c.id.startsWith("G")), "Gallery");
countBins(all.filter((c) => c.id.startsWith("H")), "GitHub");
countBins(all.filter((c) => c.id.startsWith("H") && c.bin !== "app"), "GitHub documents");

const freq = new Map<string, string[]>();
for (const c of all) for (const p of c.patterns) freq.set(p, [...(freq.get(p) ?? []), c.id]);
console.log("\nPattern counts");
for (const [p, ids] of [...freq].sort()) console.log(`  ${p} ${ids.length} ${ids.join(" ")}`);

console.log("\nGap pages and their gap patterns");
for (const c of all.filter((c) => c.bin === "gap")) console.log(`  ${c.id} ${c.patterns.filter((p) => p.startsWith("X")).join(" ")}`);

console.log("\nMixed:", all.filter((c) => c.mixed).map((c) => c.id).join(" "));
const before = JSON.parse(process.env.FIRST_BEFORE ?? "null") as Code[] | null;
const ag = measureAgreement(before ?? first, second);
console.log(`\nAgreement on bins: ${ag.same} of ${ag.n} (${pct(ag.po)}), Cohen's kappa ${ag.kappa.toFixed(2)}`);
// H15, H16 and H19: the first coder read the second coder's notes on them first (report §4).
const SEEN = new Set(["H15", "H16", "H19"]);
const clean = measureAgreement((before ?? first).filter((c) => !SEEN.has(c.id)), second);
console.log(`Agreement without H15, H16, H19: ${clean.same} of ${clean.n} (${pct(clean.po)}), Cohen's kappa ${clean.kappa.toFixed(2)}`);
