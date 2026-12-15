import type { FactoryConfig } from "./config.ts";
import type { Feature } from "./features.ts";
import { readText } from "./files.ts";

export interface TraceRow {
  readonly feature: string;
  readonly scenario: string;
  readonly tests: readonly string[];
}

export interface TraceResult {
  readonly rows: readonly TraceRow[];
  readonly problems: readonly string[];
}

/**
 * Checks that each scenario maps to a test in a proof layer, that the test file exists,
 * and that the file holds the scenario token. Each test-map entry must name a real scenario.
 */
export function buildTrace(
  root: string,
  config: FactoryConfig,
  features: readonly Feature[],
): TraceResult {
  const rows: TraceRow[] = [];
  const problems: string[] = features.flatMap((feature) => feature.problems);
  for (const feature of features) {
    problems.push(...unknownScenarios(feature));
    const needsProof = !feature.draft && feature.tests.length > 0;
    for (const scenario of feature.scenarios) {
      const proofs = proofsOf(root, config, feature, scenario.id, problems);
      if (proofs.length === 0 && needsProof) {
        problems.push(`${scenario.token}: no browser or conformance test proves this scenario`);
      }
      rows.push({ feature: feature.id, scenario: scenario.id, tests: proofs });
    }
    if (feature.scenarios.length > 0 && feature.tests.length === 0 && !feature.draft) {
      problems.push(`${feature.dir}: no test-map.json, so no scenario has a proof`);
    }
  }
  return { rows, problems };
}

function unknownScenarios(feature: Feature): string[] {
  const known = new Set(feature.scenarios.map((scenario) => scenario.id));
  return feature.tests
    .filter((ref) => !known.has(ref.scenario))
    .map((ref) => `${feature.dir}/test-map.json: ${ref.scenario} is not a scenario in spec.md`);
}

function proofsOf(
  root: string,
  config: FactoryConfig,
  feature: Feature,
  scenario: string,
  problems: string[],
): string[] {
  const token = `${feature.id}/${scenario}`;
  const proofs: string[] = [];
  for (const ref of feature.tests.filter((candidate) => candidate.scenario === scenario)) {
    const body = readText(root, ref.file);
    if (!config.scenarioLayers.includes(ref.layer)) {
      problems.push(`${token}: layer ${ref.layer} cannot prove a scenario (${ref.file})`);
    } else if (body === undefined) {
      problems.push(`${token}: test file ${ref.file} does not exist`);
    } else if (body.includes(token)) {
      proofs.push(`${ref.file} (layer ${ref.layer})`);
    } else {
      problems.push(`${token}: ${ref.file} has no test name with "${token}"`);
    }
  }
  return proofs;
}

export function traceMarkdown(rows: readonly TraceRow[]): string {
  const head = "| Feature | Scenario | Proof |\n|---|---|---|\n";
  const body = rows.map(
    (row) => `| ${row.feature} | ${row.scenario} | ${row.tests.join("; ") || "None"} |`,
  );
  return `${head}${body.join("\n")}\n`;
}
