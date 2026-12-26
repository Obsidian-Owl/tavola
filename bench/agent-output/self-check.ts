// The self-check of quickstart §1. It fails if a trap fixture misses its trap, if a Skill
// example has a diagnostic, if a Skill file looks over its token budget, or if the task set
// breaks FR-003. The real token counts come from the pilot on the Mac (research row "Token budgets").
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkFile, formatAgent } from "./check.ts";
import { readTasks } from "./run.ts";
import { findTrap } from "./traps.ts";

let failures = 0;
const fail = (message: string) => {
  failures += 1;
  process.stdout.write(`FAIL ${message}\n`);
};
const pass = (message: string) => process.stdout.write(`ok   ${message}\n`);

for (const name of readdirSync("fixtures").sort()) {
  const text = readFileSync(join("fixtures", name), "utf8");
  const trap = name.replace(/^trap-/, "").replace(/\.tavola\.md$/, "");
  const diagnostics = checkFile(text, { profile: "deck" });
  const traps = findTrap(text, diagnostics);
  (traps.includes(trap as never) ? pass : fail)(`${name} gives the trap ${trap} (${diagnostics.map((item) => item.rule).join(", ")})`);
}

for (const [name, profile] of [["report.tavola.md", undefined], ["deck.tavola.md", "deck"]] as const) {
  const path = join("skill", "tavola", "assets", name);
  const text = readFileSync(path, "utf8");
  const diagnostics = checkFile(text, profile === undefined ? {} : { profile });
  (diagnostics.length === 0 ? pass : fail)(`${name} has no diagnostic${diagnostics.length === 0 ? "" : `:\n${formatAgent(text, diagnostics, name)}`}`);
}

// About 1.4 tokens a word for Markdown with code; a rough guard only.
const budgets: [string, number][] = [
  ["SKILL.md", 2000],
  ["references/vocabulary-card.md", 2500],
  ["references/chart.md", 1500],
  ["references/dataset.md", 1500],
  ["references/front-matter.md", 1500],
  ["references/deck.md", 1500],
  ["assets/report.tavola.md", 2000],
  ["assets/deck.tavola.md", 2000],
];
for (const [file, budget] of budgets) {
  const text = readFileSync(join("skill", "tavola", file), "utf8");
  const body = file === "SKILL.md" ? text.replace(/^---[\s\S]*?\n---\n/, "") : text;
  const estimate = Math.round(body.split(/\s+/).filter((word) => word !== "").length * 1.4);
  (estimate <= budget * 0.8 ? pass : fail)(`${file}: about ${estimate} tokens, budget ${budget}`);
}

const tasks = readTasks();
const reports = tasks.filter((task) => task.kind === "report").length;
const decks = tasks.filter((task) => task.kind === "deck");
(tasks.length === 40 && reports === 20 ? pass : fail)(`40 tasks: ${reports} reports and ${decks.length} decks`);
for (const block of ["front-matter", "chart", "dataset", "mermaid", "markers"]) {
  const count = tasks.filter((task) => task.blocks.includes(block)).length;
  (count >= 8 ? pass : fail)(`${block} in ${count} tasks`);
}
(decks.every((task) => task.intendedSlides.length > 0) ? pass : fail)("each deck task states its intended slides");

process.stdout.write(failures === 0 ? "Self-check passed.\n" : `Self-check failed: ${failures} problem(s).\n`);
process.exit(failures === 0 ? 0 : 1);
