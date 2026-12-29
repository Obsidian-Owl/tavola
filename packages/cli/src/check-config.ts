/**
 * `tavola-check.json` (SL-27 FR-008): one member, `rules`, from rule id to a severity or `off`.
 * It may raise a rule, or turn off a warning or a note. It never lowers a conformance rule.
 */
import { closeSync, constants, fstatSync, openSync, readSync } from "node:fs";
import { findSettingFault } from "@tavola/core";
import { UsageError } from "./usage-error.ts";

export type RuleSettings = Record<string, "error" | "warning" | "note" | "off">;

/** True for a setting value. The core decides which settings a rule allows. */
export function isSetting(value: unknown): value is RuleSettings[string] {
  return value === "error" || value === "warning" || value === "note" || value === "off";
}

/** A configuration is a short file; a longer one is not read. */
const CONFIG_LIMIT = 64 * 1024;
const NO_FOLLOW: number = constants.O_NOFOLLOW ?? 0;
const NO_BLOCK: number = constants.O_NONBLOCK ?? 0;

/**
 * The text of a configuration file. A file that the search found sits in the checked tree, which
 * is hostile, so it opens with no link follow (SEC-01). Either file must be a plain short file.
 */
function readText(path: string, isFound: boolean): string {
  let handle: number | undefined;
  try {
    handle = openSync(path, constants.O_RDONLY | NO_BLOCK | (isFound ? NO_FOLLOW : 0));
    const buffer = new Uint8Array(CONFIG_LIMIT + 1);
    const isFile = fstatSync(handle).isFile();
    const read = isFile ? readSync(handle, buffer) : CONFIG_LIMIT + 1;
    if (read > CONFIG_LIMIT) throw new RangeError("not a short plain file");
    return new TextDecoder().decode(buffer.subarray(0, read));
  } catch {
    throw new UsageError(`${path}: cannot read the configuration, a plain file of at most 64 KiB`);
  } finally {
    if (handle !== undefined) closeSync(handle);
  }
}

/** The JSON object of a configuration file. The parse message is not shown: it quotes the file. */
function readObject(path: string, isFound: boolean): object {
  const text = readText(path, isFound);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new UsageError(`${path}: the configuration is not valid JSON`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new UsageError(`${path}: the configuration is not a JSON object`);
  }
  return value;
}

/** The setting of one rule, or a usage error for an unknown id or a lowered conformance rule. */
function assertSetting(path: string, id: string, setting: unknown): RuleSettings[string] {
  const fault = findSettingFault(id, setting);
  if (fault !== undefined || !isSetting(setting)) throw new UsageError(`${path}: ${fault ?? id}`);
  return setting;
}

/** The rule settings of one configuration file, or a usage error that names the fault. */
export function readConfig(path: string, isFound = false): RuleSettings {
  const value = readObject(path, isFound);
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
