/**
 * `tavola-check.json` (SL-27 FR-008): one member, `rules`, from rule id to a severity or `off`.
 * It may raise a rule, or turn off a warning or a note. It never lowers a conformance rule.
 */
import { readFileSync } from "node:fs";
import { RULE_ROWS } from "@tavola/core";
import { UsageError } from "./usage-error.ts";

export type RuleSettings = Record<string, "error" | "warning" | "note" | "off">;

const RANK = { off: 0, note: 1, warning: 2, error: 3 } as const;
const ROWS = new Map(RULE_ROWS.map((row) => [row.id, row]));

export function isSetting(value: unknown): value is keyof typeof RANK {
  return typeof value === "string" && Object.hasOwn(RANK, value);
}

/** The JSON object of a configuration file. */
function readObject(path: string): object {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, "utf8"));
  } catch (cause) {
    throw new UsageError(`${path}: ${cause instanceof Error ? cause.message : String(cause)}`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new UsageError(`${path}: the configuration is not a JSON object`);
  }
  return value;
}

/** The setting of one rule, or a usage error for an unknown id or a lowered conformance rule. */
function assertSetting(path: string, id: string, setting: unknown): keyof typeof RANK {
  const row = ROWS.get(id);
  if (row === undefined) throw new UsageError(`${path}: ${id} is not a rule id`);
  if (!isSetting(setting)) {
    throw new UsageError(`${path}: ${id} is not set to error, warning, note or off`);
  }
  if (row.isConformance && RANK[setting] < RANK[row.severity]) {
    throw new UsageError(`${path}: ${id} is a conformance rule, so it cannot be lowered`);
  }
  return setting;
}

/** The rule settings of one configuration file, or a usage error that names the fault. */
export function readConfig(path: string): RuleSettings {
  const value = readObject(path);
  const unknown = Object.keys(value).filter((member) => member !== "rules");
  if (unknown.length > 0) throw new UsageError(`${path}: unknown member ${unknown.join(", ")}`);
  const rules: unknown = Reflect.get(value, "rules") ?? {};
  if (typeof rules !== "object" || rules === null || Array.isArray(rules)) {
    throw new UsageError(`${path}: rules is not an object`);
  }
  const settings: RuleSettings = {};
  for (const [id, setting] of Object.entries(rules))
    settings[id] = assertSetting(path, id, setting);
  return settings;
}
