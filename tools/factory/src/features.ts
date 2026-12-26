import { existsSync, readdirSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { readText } from "./files.ts";
import { field } from "./json.ts";

interface Scenario {
  readonly feature: string;
  readonly id: string;
  /** The text that a test name holds, such as `001/S-004`. */
  readonly token: string;
}

interface TestRef {
  readonly scenario: string;
  readonly layer: number;
  readonly file: string;
}

export interface Feature {
  readonly id: string;
  readonly dir: string;
  readonly scenarios: readonly Scenario[];
  readonly tests: readonly TestRef[];
  /** A spec with `**Status:** draft` has no code yet, so its scenarios need no proof. */
  readonly draft: boolean;
  readonly problems: readonly string[];
}

const FEATURE_DIR = /^(\d{3})-[a-z0-9-]+$/;
const DRAFT = /^\*\*Status:\*\*\s*draft\b/m;
const SCENARIO_ROW = /^\|\s*(S-\d{3})\s*\|/;

/** Reads each `features/NNN-name/` folder: its scenarios from `spec.md` and its `test-map.json`. */
export function loadFeatures(root: string, featuresDir: string): Feature[] {
  const base = join(root, featuresDir);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink())
    .map((entry) => entry.name)
    .toSorted()
    .flatMap((name) => {
      const match = FEATURE_DIR.exec(name);
      return match?.[1] === undefined
        ? []
        : [loadFeature(root, `${featuresDir}/${name}`, match[1])];
    });
}

function loadFeature(root: string, dir: string, id: string): Feature {
  const problems: string[] = [];
  const realRoot = realpathSync(root);
  for (const path of [dir, `${dir}/spec.md`, `${dir}/test-map.json`]) {
    const full = join(root, path);
    if (existsSync(full) && realpathSync(full) !== join(realRoot, path)) {
      problems.push(
        `${path}: a symbolic link leads here, so a low-risk file could change it (U41)`,
      );
    }
  }
  const spec = readText(root, `${dir}/spec.md`) ?? "";
  const ids = spec
    .split("\n")
    .map((line) => SCENARIO_ROW.exec(line)?.[1])
    .filter((scenarioId): scenarioId is string => scenarioId !== undefined);
  const seen = new Set<string>();
  for (const scenarioId of ids) {
    if (seen.has(scenarioId)) problems.push(`${dir}/spec.md: scenario ${scenarioId} appears twice`);
    seen.add(scenarioId);
  }
  const scenarios = [...seen].map((scenarioId) => ({
    feature: id,
    id: scenarioId,
    token: `${id}/${scenarioId}`,
  }));
  return {
    id,
    dir,
    scenarios,
    tests: loadTestMap(root, dir, problems),
    draft: DRAFT.test(spec),
    problems,
  };
}

function loadTestMap(root: string, dir: string, problems: string[]): TestRef[] {
  const text = readText(root, `${dir}/test-map.json`);
  if (text === undefined) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    problems.push(`${dir}/test-map.json: not valid JSON`);
    return [];
  }
  const tests = field(raw, "tests");
  if (!Array.isArray(tests) || !tests.every(isTestRef)) {
    problems.push(`${dir}/test-map.json: "tests" must list { scenario, layer, file } entries`);
    return [];
  }
  return tests;
}

function isTestRef(value: unknown): value is TestRef {
  return (
    typeof field(value, "scenario") === "string" &&
    typeof field(value, "layer") === "number" &&
    typeof field(value, "file") === "string"
  );
}
