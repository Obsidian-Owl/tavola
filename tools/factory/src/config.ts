import { readFileSync } from "node:fs";
import { join } from "node:path";
import { field, isRecord, isStringArray } from "./json.ts";

/** The factory settings in `tools/factory/factory.config.json`. */
export interface FactoryConfig {
  readonly featuresDir: string;
  readonly testFiles: readonly string[];
  readonly scenarioLayers: readonly number[];
  readonly layerCommands: Readonly<Record<string, string>>;
  readonly riskClasses: { readonly high: readonly string[]; readonly medium: readonly string[] };
  readonly calm: {
    readonly model: string;
    readonly ignoreFolders: readonly string[];
    /** The Markdown file whose table rows hold each decision id that the model may name. */
    readonly decisionRegister: string;
  };
  /** The GitHub owner of every high and medium risk path. */
  readonly codeOwner: string;
}

const CONFIG_PATH = "tools/factory/factory.config.json";

const CHECKS: readonly ((v: unknown) => boolean)[] = [
  (v) => typeof field(v, "featuresDir") === "string",
  (v) => typeof field(v, "codeOwner") === "string",
  (v) => isStringArray(field(v, "testFiles")),
  (v) => isNumberArray(field(v, "scenarioLayers")),
  (v) => isRecord(field(v, "layerCommands")),
  (v) => isStringArray(field(field(v, "riskClasses"), "high")),
  (v) => isStringArray(field(field(v, "riskClasses"), "medium")),
  (v) => typeof field(field(v, "calm"), "model") === "string",
  (v) => isStringArray(field(field(v, "calm"), "ignoreFolders")),
  (v) => typeof field(field(v, "calm"), "decisionRegister") === "string",
];

export function loadConfig(root: string): FactoryConfig {
  const raw: unknown = JSON.parse(readFileSync(join(root, CONFIG_PATH), "utf8"));
  if (!isConfig(raw)) throw new Error(`${CONFIG_PATH}: missing or wrong fields`);
  return raw;
}

function isConfig(value: unknown): value is FactoryConfig {
  return CHECKS.every((check) => check(value));
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((v) => typeof v === "number");
}
