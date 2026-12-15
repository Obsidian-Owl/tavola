import type { FactoryConfig } from "./config.ts";
import { matchesAny, readText } from "./files.ts";

type RiskClass = "high" | "medium" | "low";

export interface RiskResult {
  readonly riskClass: RiskClass;
  readonly files: Readonly<Record<RiskClass, readonly string[]>>;
}

/** Paths set the risk class. The highest class of any changed file wins (ENG-21). */
export function classify(config: FactoryConfig, files: readonly string[]): RiskResult {
  const out: Record<RiskClass, string[]> = { high: [], medium: [], low: [] };
  for (const file of files) out[classOf(config, file)].push(file);
  const riskClass: RiskClass =
    out.high.length > 0 ? "high" : out.medium.length > 0 ? "medium" : "low";
  return { riskClass, files: out };
}

function classOf(config: FactoryConfig, file: string): RiskClass {
  if (matchesAny(file, config.riskClasses.high)) return "high";
  if (matchesAny(file, config.riskClasses.medium)) return "medium";
  return "low";
}

/** The CODEOWNERS file that the risk classes imply: every high and medium path needs a code owner. */
export function codeowners(config: FactoryConfig, owner: string): string {
  const header = [
    "# Generated from tools/factory/factory.config.json by `mise run factory:codeowners`. Do not edit.",
    "# Paths not listed here are low risk and can merge with no person (ENG-21).",
  ];
  const patterns = [...config.riskClasses.medium, ...config.riskClasses.high].map(toCodeowners);
  return [...header, ...patterns.map((pattern) => `${pattern} ${owner}`)].join("\n") + "\n";
}

export function codeownersProblems(root: string, config: FactoryConfig, owner: string): string[] {
  const actual = readText(root, ".github/CODEOWNERS");
  if (actual === codeowners(config, owner)) return [];
  return [".github/CODEOWNERS does not match the risk classes. Run `mise run factory:codeowners`."];
}

function toCodeowners(glob: string): string {
  return `/${glob}`;
}
