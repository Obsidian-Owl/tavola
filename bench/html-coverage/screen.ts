// SL-64 FR-002 to FR-005: order the GitHub pool by seed, fetch each page at its commit,
// and record the automatic checks. A person adds the judgement parts in judgements.json.
// Never merges.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { rankKey, SEED } from "./gallery.ts";

// A hit redacted for privacy keeps placeholder ranks between its neighbours, so the draw stays the same (review R3-SEC-01).
type Hit = { repo: string; path: string; commit: string; blob: string; query: string; rank?: { file: string; repo: string } };

const fileRank = (h: Hit): string => h.rank?.file ?? rankKey(SEED, `${h.repo}/${h.path}`);
const repoRank = (h: Hit): string => h.rank?.repo ?? rankKey(SEED, h.repo);

export const MARKER =
  /generated\s+(?:by|with|using)\s+(?:\[?\s*)(claude(?:\s+code)?|anthropic|codex|openai\s+codex|gemini(?:\s+cli)?|cursor|github\s+copilot|copilot|chatgpt|gpt-[\w.]+)/i;
const GENERATOR_META = /<meta[^>]+name=["']generator["'][^>]+content=["']([^"']*(?:claude|codex|gemini|copilot|chatgpt|cursor)[^"']*)["']/i;
const PERMISSIVE = ["MIT", "Apache-2.0", "BSD", "ISC", "CC0-1.0", "CC-BY-4.0", "Unlicense"];

export function listCandidates(pool: Hit[]): Hit[] {
  const seenBlob = new Set<string>();
  const byRepo = new Map<string, Hit>();
  const ordered = [...pool].sort((a, b) => (fileRank(a) < fileRank(b) ? -1 : 1));
  for (const h of ordered) {
    if (seenBlob.has(h.blob)) continue;
    seenBlob.add(h.blob);
    if (!byRepo.has(h.repo)) byRepo.set(h.repo, h);
  }
  return [...byRepo.values()].sort((a, b) => (repoRank(a) < repoRank(b) ? -1 : 1));
}

function git(dir: string, args: string[], timeout = 120_000): string {
  return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", timeout, maxBuffer: 256 << 20, stdio: ["ignore", "pipe", "ignore"] });
}

export function findLicence(text: string): string {
  if (/MIT License|Permission is hereby granted, free of charge/i.test(text)) return "MIT";
  if (/Apache License[\s\S]{0,40}Version 2\.0/i.test(text)) return "Apache-2.0";
  if (/GNU AFFERO GENERAL PUBLIC LICENSE/i.test(text)) return "AGPL-3.0";
  if (/GNU LESSER GENERAL PUBLIC LICENSE/i.test(text)) return "LGPL";
  if (/GNU GENERAL PUBLIC LICENSE/i.test(text)) return "GPL";
  if (/Mozilla Public License/i.test(text)) return "MPL-2.0";
  if (/Redistribution and use in source and binary forms/i.test(text)) return "BSD";
  if (/Permission to use, copy, modify, and\/or distribute/i.test(text)) return "ISC";
  if (/CC0|Creative Commons Zero/i.test(text)) return "CC0-1.0";
  if (/Attribution 4\.0 International/i.test(text) && !/NonCommercial|NoDerivatives|ShareAlike/i.test(text)) return "CC-BY-4.0";
  if (/unlicense\.org/i.test(text)) return "Unlicense";
  return "other";
}

export function screenPage(h: Hit, work: string) {
  const dir = `${work}/${h.repo.replace("/", "__")}`;
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    git(dir, ["init", "-q"]);
    git(dir, ["remote", "add", "origin", `https://github.com/${h.repo}.git`]);
  }
  git(dir, ["fetch", "-q", "--filter=blob:none", "origin", h.commit], 180_000);
  const text = git(dir, ["show", `${h.commit}:${h.path}`]);
  const sha256 = createHash("sha256").update(text).digest("hex");
  const lastCommit = git(dir, ["log", "-1", "--format=%cI", h.commit, "--", h.path]).trim();
  const tree = git(dir, ["ls-tree", "--name-only", h.commit]).split("\n");
  const licFile = tree.find((n) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(n));
  const licence = licFile ? findLicence(git(dir, ["show", `${h.commit}:${licFile}`])) : "none";
  const marker = (text.match(MARKER) ?? text.match(GENERATOR_META))?.[0] ?? null;
  const title = (text.match(/<title[^>]*>([^<]*)/i)?.[1] ?? "").trim();
  const emails = [...new Set(text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? [])].filter((e) => !/example|noreply|anthropic|\.png|\.svg/.test(e));
  return { ...h, sha256, bytes: Buffer.byteLength(text), lastCommit, licence, permissive: PERMISSIVE.includes(licence), marker, title, emails, text };
}

// A page rejected for personal data keeps only its order and reason (reviews R1-SEC-02, R3-SEC-01).
const PRIVATE = new Set(
  existsSync("judgements.json")
    ? Object.entries(JSON.parse(readFileSync("judgements.json", "utf8")).reject as Record<string, string>)
        .filter(([, reason]) => reason === "privacy")
        .map(([order]) => Number(order))
    : [],
);

function redact(e: { order: number; sha256?: string; bytes?: number }): object {
  return PRIVATE.has(e.order) ? { order: e.order, redacted: "privacy" } : e;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pool: Hit[] = JSON.parse(readFileSync("pool.json", "utf8")).pool;
  const candidates = listCandidates(pool);
  const limit = Number(process.argv[2] ?? 60);
  const out: object[] = [];
  mkdirSync("cache", { recursive: true });
  for (const [i, h] of candidates.slice(0, limit).entries()) {
    try {
      const r = screenPage(h, "/tmp/sl64-git");
      writeFileSync(`cache/${String(i).padStart(3, "0")}.html`, r.text);
      const { text, emails, ...rest } = r;
      out.push(redact({ order: i, ...rest, emailCount: emails.length }));
      console.error(i, h.repo, h.path, r.lastCommit.slice(0, 10), r.licence, r.marker ? "marker" : "NO-MARKER", r.title.slice(0, 60));
    } catch (e) {
      out.push({ order: i, ...h, error: String(e).slice(0, 200) });
      console.error(i, h.repo, "ERROR");
    }
  }
  writeFileSync("candidates.json", JSON.stringify({ seed: SEED, poolSize: pool.length, candidates: candidates.length, screened: out }, null, 1));
}
