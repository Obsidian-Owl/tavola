// Builds sample.json from GitHub code search (FR-001, FR-002). Run once; commit the output.
// Usage: NODE_USE_ENV_PROXY=1 node search.ts --seed 8 --out sample.json
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { findBlocks, hashText, type DiagramType } from "./extract.ts";

export interface Source {
  repository: string;
  path: string;
  commit: string;
  block: number;
  sha256: string;
  type: DiagramType;
  grouped: boolean;
}

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i], process.argv[i + 1]);
const seed = Number(args.get("--seed") ?? 8);
const out = args.get("--out") ?? "sample.json";
const perType = 250;
const poolSize = Number(args.get("--pool") ?? 150);
// --pool-only keeps the sources of the existing output file, and adds grouped flowcharts to the pool.
const poolOnly = args.has("--pool-only");

const token = process.env.GITHUB_TOKEN;
const headers: Record<string, string> = {
  accept: "application/vnd.github+json",
  "user-agent": "tavola-exp-08",
  ...(token ? { authorization: `Bearer ${token}` } : {}),
};

const SLICES = ["<1000", "1000..2000", "2000..4000", "4000..8000", "8000..16000", "16000..64000", ">64000"];
const TERMS: Record<string, string> = { flowchart: "flowchart", graph: "graph", sequence: "sequenceDiagram", grouped: "subgraph" };
const PAGES = Number(args.get("--pages") ?? 2);

interface Hit { repository: string; path: string; commit: string; term: string }

function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

async function searchOnce(q: string, page: number): Promise<Hit[]> {
  const url = `https://api.github.com/search/code?q=${encodeURIComponent(q)}&per_page=100&page=${page}`;
  for (let attempt = 0; attempt < 8; attempt++) {
    const res = await fetch(url, { headers });
    if (res.status === 403 || res.status === 429) {
      const reset = Number(res.headers.get("x-ratelimit-reset") ?? 0) * 1000;
      const wait = Math.max(Number(res.headers.get("retry-after") ?? 0) * 1000, reset - Date.now(), 15_000);
      console.error(`rate limit, waiting ${Math.round(wait / 1000)} s`);
      await sleep(wait + 1000);
      continue;
    }
    if (res.status === 422) return [];
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const body = (await res.json()) as { items: { path: string; html_url: string; repository: { full_name: string } }[] };
    return body.items.map((it) => ({
      repository: it.repository.full_name,
      path: it.path,
      commit: /\/blob\/([0-9a-f]{40})\//.exec(it.html_url)?.[1] ?? "",
      term: "",
    }));
  }
  throw new Error("rate limit did not clear");
}

function makeRandom(s: number) {
  let a = s >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], s: number): T[] {
  const random = makeRandom(s);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function rawUrl(s: { repository: string; commit: string; path: string }) {
  const path = s.path.split("/").map(encodeURIComponent).join("/");
  return `https://raw.githubusercontent.com/${s.repository}/${s.commit}/${path}`;
}

async function fetchFile(hit: Hit): Promise<string | undefined> {
  mkdirSync("cache", { recursive: true });
  const file = `cache/${hashText(`${hit.repository}/${hit.commit}/${hit.path}`)}.md`;
  if (existsSync(file)) return readFileSync(file, "utf8");
  const res = await fetch(rawUrl(hit), { headers: { "user-agent": "tavola-exp-08" } });
  if (!res.ok) return undefined;
  const text = await res.text();
  writeFileSync(file, text);
  return text;
}

async function main() {
  const hits = new Map<string, Hit[]>(); // term -> hits
  for (const [term, word] of Object.entries(TERMS)) {
    if (poolOnly && term !== "grouped") continue;
    const list: Hit[] = [];
    for (const size of SLICES) {
      for (let page = 1; page <= PAGES; page++) {
        const q = `"\`\`\`mermaid" ${word} extension:md size:${size}`;
        const found = await searchOnce(q, page);
        console.error(`${term} ${size} p${page}: ${found.length}`);
        for (const h of found) if (h.commit) list.push({ ...h, term });
        if (found.length < 100) break;
        await sleep(6500);
      }
      await sleep(6500);
    }
    hits.set(term, list);
  }

  // Candidates for each type, one file for each repository, in a seeded order.
  const candidates = (terms: string[]) => {
    const all = terms.flatMap((t) => hits.get(t) ?? []);
    const byRepository = new Map<string, Hit[]>();
    for (const h of all) {
      if (h.repository.toLowerCase().startsWith("mermaid-js/")) continue;
      const k = h.repository.toLowerCase();
      if (!byRepository.has(k)) byRepository.set(k, []);
      const files = byRepository.get(k)!;
      if (!files.some((f) => f.path === h.path)) files.push(h);
    }
    return shuffle([...byRepository.values()].map((files) => files.sort((a, b) => a.path.localeCompare(b.path))), seed);
  };

  const usedRepositories = new Set<string>();
  const usedHashes = new Set<string>();
  const sample: Source[] = [];

  async function take(type: DiagramType, terms: string[], count: number, grouped: boolean) {
    let taken = 0;
    for (const files of candidates(terms)) {
      if (taken >= count) break;
      const repository = files[0].repository;
      if (usedRepositories.has(repository.toLowerCase())) continue;
      for (const hit of files) {
        const text = await fetchFile(hit);
        if (!text) continue;
        const block = findBlocks(text).find((b) => b.type === type && (!grouped || /^\s*subgraph\b/m.test(b.text)));
        if (!block) continue;
        const sha256 = hashText(block.text);
        if (usedHashes.has(sha256)) continue;
        usedHashes.add(sha256);
        usedRepositories.add(repository.toLowerCase());
        sample.push({ repository, path: hit.path, commit: hit.commit, block: block.index, sha256, type, grouped });
        taken++;
        break;
      }
    }
    console.error(`${type}${grouped ? " pool" : ""}: ${taken} of ${count}`);
  }

  if (poolOnly) {
    const old = JSON.parse(readFileSync(out, "utf8")) as { seed: number; searchedAt: string; sources: Source[] };
    for (const s of old.sources) { usedRepositories.add(s.repository.toLowerCase()); usedHashes.add(s.sha256); sample.push(s); }
    const have = old.sources.filter((s) => s.grouped).length;
    await take("flowchart", ["grouped"], poolSize - have, true);
    writeFileSync(out, `${JSON.stringify({ ...old, poolAddedAt: new Date().toISOString(), sources: sample }, null, 1)}\n`);
    return;
  }
  await take("flowchart", ["flowchart", "graph"], perType, false);
  await take("sequence", ["sequence"], perType, false);
  await take("flowchart", ["grouped"], poolSize, true);

  writeFileSync(out, `${JSON.stringify({ seed, searchedAt: new Date().toISOString(), sources: sample }, null, 1)}\n`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
