import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { runCli } from "./cli-fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

type Run = (
  bytes: Uint8Array,
  options: { fileName: string },
) => { diagnostics: { rule: string }[] };

const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;
const FRONT_MATTER =
  '---\ntavola: "1.0"\ntitle: Note\ndescription: A short note for the case.\ndate: 2026-12-29\n' +
  "topics:\n  - cases\naudience:\n  - testers\n---\n\n# Note\n\n";
const COUNT = 20_000;

/** Eight datasets in block quotes, each with 4,900 unknown keys, within the YAML node limit. */
function buildQuotedBlocks(): string {
  const keys = Array.from({ length: 4900 }, (_unused, index) => `> k${index}: 1\n`).join("");
  const block = (index: number): string => `> \`\`\`dataset\n> id: q${index}\n${keys}> \`\`\`\n\n`;
  return Array.from({ length: 8 }, (_unused, index) => block(index)).join("");
}

/** Inputs that a rule with a nested loop over nodes, keys or ids would make slow. */
function buildSlowInputs(): Record<string, string> {
  const keys = Array.from({ length: COUNT }, (_unused, index) => `key-${index}: ${index}\n`).join(
    "",
  );
  return {
    "repeated heading ids": FRONT_MATTER + "## Same<!-- id: same -->\n\n".repeat(COUNT),
    "unknown keys": FRONT_MATTER.replace("date: 2026-12-29\n", `date: 2026-12-29\n${keys}`),
    "raw HTML tags": `${FRONT_MATTER}${"<span>x</span> ".repeat(COUNT)}\n`,
    "missing assets": FRONT_MATTER + "![a](assets/a.png)\n\n".repeat(COUNT),
    "block ids": `${FRONT_MATTER}${"```dataset\nid: same\ntitle: T\nfields:\n  a: string\ncsv: |\n  a\n  x\n```\n\n".repeat(COUNT / 10)}`,
    "legacy ids": FRONT_MATTER + "## A {#same}\n\n".repeat(COUNT),
    "keys of quoted blocks": FRONT_MATTER + buildQuotedBlocks(),
  };
}

/** The fastest of three runs, so that a busy machine does not fail a run that is not slow. */
function time(run: () => void): number {
  let fastest = Number.POSITIVE_INFINITY;
  for (let round = 0; round < 3; round += 1) {
    const start = performance.now();
    run();
    fastest = Math.min(fastest, performance.now() - start);
  }
  return fastest;
}

describe("validator limits", () => {
  it("029/S-009 validate stays near the parse time, and check stops an O46 file", async () => {
    const core: { parse: Run; validate?: Run } = await import(CORE_ENTRY);
    assert.ok(core.validate !== undefined, "@tavola/core exports validate");
    const validate = core.validate;
    for (const [name, text] of Object.entries(buildSlowInputs())) {
      const bytes = new TextEncoder().encode(text);
      const options = { fileName: "slow.tavola.md" };
      const parseTime = time(() => core.parse(bytes, options));
      const validateTime = time(() => validate(bytes, options));
      assert.ok(
        validateTime <= 3 * parseTime + 500,
        `${name}: validate took ${Math.round(validateTime)} ms, parse ${Math.round(parseTime)} ms`,
      );
    }

    const folder = mkdtempSync(join(tmpdir(), "tavola-o46-"));
    const file = join(folder, "o46.tavola.md");
    writeFileSync(file, `${FRONT_MATTER}${"*a".repeat(16_000)}${"a*".repeat(16_000)}\n`);
    const start = performance.now();
    const run = runCli(["check", "--format", "jsonl", file]);
    const elapsed = performance.now() - start;
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stdout, /"rule":"limit\.exceeded"/);
    assert.ok(elapsed < 3000 + 1500, `check took ${Math.round(elapsed)} ms`);
  });
});
