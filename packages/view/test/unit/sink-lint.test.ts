import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../../../..");
const FIXTURE = "packages/view/test/lint/fixtures/html-sinks.ts";

interface Override {
  files: string[];
  rules: Record<string, unknown>;
}

function readOverrides(): Override[] {
  const config: { overrides: Override[] } = JSON.parse(
    readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"),
  );
  return config.overrides.filter(
    (override) =>
      "no-restricted-properties" in override.rules &&
      override.files.every((glob) => glob.startsWith("packages/view/")),
  );
}

test("lint bans HTML sinks in packages/view/src, except trusted-types.ts", () => {
  expect(readOverrides().map((override) => override.files)).toEqual([
    ["packages/view/src/**/*.ts"],
    ["packages/view/src/frames/trusted-types.ts"],
  ]);
});

test("the sink rule reports each line of the seeded bad file", () => {
  const [ban] = readOverrides();
  const configPath = join(mkdtempSync(join(tmpdir(), "tavola-sink-lint-")), "oxlintrc.json");
  writeFileSync(configPath, JSON.stringify({ rules: ban?.rules }));
  const run = spawnSync(
    "pnpm",
    ["exec", "oxlint", "--disable-nested-config", "-c", configPath, "-f", "json", FIXTURE],
    { cwd: ROOT, encoding: "utf8" },
  );
  const report: { diagnostics: { labels: { span: { line: number } }[] }[] } = JSON.parse(
    run.stdout,
  );
  const lines = report.diagnostics.map((diagnostic) => diagnostic.labels[0]?.span.line);
  // Each statement in the body of the seeded function is one sink, so lint must report each one.
  const sinkLines = readFileSync(join(ROOT, FIXTURE), "utf8")
    .split("\n")
    .flatMap((text, index) => (/^ {2}\S.*;$/u.test(text) ? [index + 1] : []));
  expect(sinkLines).toHaveLength(17);
  expect(lines.toSorted((left = 0, right = 0) => left - right)).toEqual(sinkLines);
});
