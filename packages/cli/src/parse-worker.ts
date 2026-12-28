/**
 * The Worker of `tavola serve` and `tavola check`: it runs `parse` or `validate` of the core on
 * the bytes of one job. It posts `ready` once the core has loaded. The caller ends it at the
 * parse time limit (SL-13 FR-007, SL-27 FR-013).
 */
import { parentPort } from "node:worker_threads";
import { parse, type ValidateOptions, validate } from "@tavola/core";

interface Job {
  op: "parse" | "validate";
  bytes: Uint8Array;
  options: ValidateOptions;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

type Setting = "error" | "warning" | "note" | "off";
const SETTINGS: ReadonlySet<string> = new Set(["error", "warning", "note", "off"]);

function isSetting(value: unknown): value is Setting {
  return typeof value === "string" && SETTINGS.has(value);
}

/** The rule settings of a job. `check` has checked them, so this only keeps their type. */
function toRules(rules: Record<string, unknown>): Record<string, Setting> {
  const settings: Record<string, Setting> = {};
  for (const [id, setting] of Object.entries(rules)) if (isSetting(setting)) settings[id] = setting;
  return settings;
}

/** The job that the caller posts. The caller builds it, so a wrong shape is a fault there. */
function readMessage(message: unknown): Job | undefined {
  if (!isRecord(message)) return undefined;
  const { op, bytes, fileName, base, rules } = message;
  if (!(bytes instanceof Uint8Array) || (op !== "parse" && op !== "validate")) return undefined;
  const options: ValidateOptions = {};
  if (typeof fileName === "string") options.fileName = fileName;
  if (base instanceof Uint8Array) options.base = base;
  if (isRecord(rules)) options.rules = toRules(rules);
  return { op, bytes, options };
}

parentPort?.on("message", (message: unknown) => {
  const job = readMessage(message);
  let reply: object;
  if (job === undefined) reply = { fault: "the caller posted a job with no bytes" };
  else if (job.op === "parse") reply = { result: parse(job.bytes, job.options) };
  else reply = { result: validate(job.bytes, job.options) };
  // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads port has no origin.
  parentPort?.postMessage(reply);
});
// oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads port has no origin.
parentPort?.postMessage("ready");
