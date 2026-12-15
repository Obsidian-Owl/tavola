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
  /** The settings of the name checks (names §7, U30). */
  readonly names: NamesConfig;
}

/** The case that a path or a format key must have. */
export type NameCase = "kebab-case" | "camelCase" | "NNN-kebab-case";

interface PathRule {
  /** A glob that ends with `/` matches folders. Any other glob matches files. */
  readonly glob: string;
  readonly case: NameCase;
}

interface NamesConfig {
  readonly paths: readonly PathRule[];
  /** Globs of the files and folders that no name check reads. */
  readonly exclude: readonly string[];
  /** The case of the format keys of each schema, by its path. */
  readonly schemaCases: Readonly<Record<string, NameCase>>;
  /** Keys of an external standard, such as `$defs` or DTCG `colorSpace`, in any case (names §5.2). */
  readonly externalKeys: readonly string[];
}

const CONFIG_PATH = "tools/factory/factory.config.json";

const CHECKS: readonly ((value: unknown) => boolean)[] = [
  (value) => typeof field(value, "featuresDir") === "string",
  (value) => typeof field(value, "codeOwner") === "string",
  (value) => isStringArray(field(value, "testFiles")),
  (value) => isNumberArray(field(value, "scenarioLayers")),
  (value) => isRecord(field(value, "layerCommands")),
  (value) => isStringArray(field(field(value, "riskClasses"), "high")),
  (value) => isStringArray(field(field(value, "riskClasses"), "medium")),
  (value) => typeof field(field(value, "calm"), "model") === "string",
  (value) => isStringArray(field(field(value, "calm"), "ignoreFolders")),
  (value) => typeof field(field(value, "calm"), "decisionRegister") === "string",
  (value) => isPathRules(field(field(value, "names"), "paths")),
  (value) => isStringArray(field(field(value, "names"), "exclude")),
  (value) => isCaseRecord(field(field(value, "names"), "schemaCases")),
  (value) => isStringArray(field(field(value, "names"), "externalKeys")),
];

const CASES: ReadonlySet<string> = new Set(["kebab-case", "camelCase", "NNN-kebab-case"]);

export function loadConfig(root: string): FactoryConfig {
  const raw: unknown = JSON.parse(readFileSync(join(root, CONFIG_PATH), "utf8"));
  if (!isConfig(raw)) throw new Error(`${CONFIG_PATH}: missing or wrong fields`);
  return raw;
}

function isConfig(value: unknown): value is FactoryConfig {
  return CHECKS.every((check) => check(value));
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.every((entry) => typeof entry === "number");
}

function isPathRules(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (rule) => typeof field(rule, "glob") === "string" && CASES.has(String(field(rule, "case"))),
    )
  );
}

function isCaseRecord(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((entry) => CASES.has(String(entry)));
}
