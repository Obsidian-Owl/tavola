// SL-64 FR-001: the gallery pool and its seeded draw. Never merges.
import { createHash } from "node:crypto";

export const SEED = 64;

type Source = { repo: string; commit: string; licence: string; paths: string[] };

const anthropic: Source = {
  repo: "anthropics/html-effectiveness",
  commit: "58c305be97f47b26b678f2c07dec01d4242268ec",
  licence: "MIT",
  paths: [
    "01-exploration-code-approaches.html", "02-exploration-visual-designs.html", "03-code-review-pr.html",
    "04-code-understanding.html", "05-design-system.html", "06-component-variants.html",
    "07-prototype-animation.html", "08-prototype-interaction.html", "09-slide-deck.html",
    "10-svg-illustrations.html", "11-status-report.html", "12-incident-report.html",
    "13-flowchart-diagram.html", "14-research-feature-explainer.html", "15-research-concept-explainer.html",
    "16-implementation-plan.html", "17-pr-writeup.html", "18-editor-triage-board.html",
    "19-editor-feature-flags.html", "20-editor-prompt-tuner.html",
  ],
};
const dogum: Source = {
  repo: "dogum/html-artifacts",
  commit: "d54982f5da13392481f122b533b4ab9a8b2dc3d9",
  licence: "Apache-2.0",
  paths: [
    "01-sse-comparison.html", "02-iri-explainer.html", "03-triage-editor.html", "04-status-report.html",
    "05-flowchart.html", "06-deck.html", "07-code-review.html", "08-design-tokens.html", "09-postmortem.html",
  ].map((p) => `docs/examples/${p}`),
};
const godiao: Source = {
  repo: "GoDiao/show-html",
  commit: "67b01f7a219a4fa76bd1c2232adb8c7dca95d51c",
  licence: "MIT (README only; no licence file, so not copied)",
  paths: ["21-dashboard.html", "22-interactive-table.html", "23-system-architecture.html", "24-timeline-gantt.html"].map(
    (p) => `show-html/assets/${p}`,
  ),
};

export type Page = { id: string; group: "gallery" | "github"; repo: string; commit: string; path: string; licence: string };

export function listGalleryPool(): Page[] {
  return [anthropic, dogum, godiao].flatMap((s) =>
    s.paths.map((path) => ({ id: "", group: "gallery" as const, repo: s.repo, commit: s.commit, path, licence: s.licence })),
  );
}

export function rankKey(seed: number, key: string): string {
  return createHash("sha256").update(`${seed}:${key}`).digest("hex");
}

export function shuffleBySeed<T>(items: T[], keyOf: (item: T) => string, seed = SEED): T[] {
  return [...items].sort((a, b) => (rankKey(seed, keyOf(a)) < rankKey(seed, keyOf(b)) ? -1 : 1));
}

export function drawGallery(count = 10): Page[] {
  return shuffleBySeed(listGalleryPool(), (p) => `${p.repo}/${p.path}`)
    .slice(0, count)
    .map((p, i) => ({ ...p, id: `G${String(i + 1).padStart(2, "0")}` }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const p of drawGallery()) console.log(p.id, p.repo, p.path);
}
