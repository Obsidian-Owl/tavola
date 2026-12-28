/**
 * `tavola check` (validator §2, SL-27 FR-008 to FR-011): validate files, folders or standard
 * input in the Worker of `serve`, with its time limit, and write one report format.
 */
import { createHash, type Hash } from "node:crypto";
import { closeSync, lstatSync, openSync, readdirSync, readSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import type { Readable } from "node:stream";
import { buildFileDiagnostic, type Diagnostic, FILE_LIMIT } from "@tavola/core";
import manifest from "../package.json" with { type: "json" };
import { type RuleSettings, readConfig } from "./check-config.ts";
import { readBase } from "./read-base.ts";
import type { FileReport } from "./report.ts";
import { ParseRunner, type WorkerJob } from "./serve.ts";
import { UsageError } from "./usage-error.ts";
import { writeAgent } from "./write-agent.ts";
import { writeJson, writeJsonLines } from "./write-json.ts";
import { writeSarif } from "./write-sarif.ts";
import { writeText } from "./write-text.ts";

const FORMATS = {
  text: writeText,
  agent: writeAgent,
  json: writeJson,
  jsonl: writeJsonLines,
  sarif: (files: readonly FileReport[]) => writeSarif(files, manifest.version),
} as const;
const SEVERITY_RANK = { note: 1, warning: 2, error: 3 } as const;
const CONFIG_NAME = "tavola-check.json";
const TAVOLA_FILE = ".tavola.md";
const STDIN = "-";
const CHUNK = 1024 * 1024;

interface CheckOptions {
  format: keyof typeof FORMATS;
  failOn: keyof typeof SEVERITY_RANK;
  config?: RuleSettings;
  base?: string;
  paths: string[];
}

function isKey<T extends object>(
  table: T,
  key: string | undefined,
): key is Extract<keyof T, string> {
  return key !== undefined && Object.hasOwn(table, key);
}

/** Each option that takes a value, and how it sets the options. */
const SETTERS: Readonly<Record<string, (options: CheckOptions, value: string) => boolean>> = {
  "--format": (options, value) => {
    if (!isKey(FORMATS, value)) return false;
    options.format = value;
    return true;
  },
  "--fail-on": (options, value) => {
    if (!isKey(SEVERITY_RANK, value)) return false;
    options.failOn = value;
    return true;
  },
  "--config": (options, value) => {
    options.config = readConfig(value);
    return true;
  },
  "--base": (options, value) => {
    options.base = value;
    return true;
  },
};

function parseOptions(args: readonly string[]): CheckOptions {
  const options: CheckOptions = { format: "text", failOn: "error", paths: [] };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] ?? "";
    if (arg === STDIN || !arg.startsWith("-")) {
      options.paths.push(arg);
      continue;
    }
    const value = args[index + 1];
    index += 1;
    const setter = Object.hasOwn(SETTERS, arg) ? SETTERS[arg] : undefined;
    if (value === undefined || setter === undefined || !setter(options, value)) {
      throw new UsageError(`check does not take ${arg}${value === undefined ? "" : ` ${value}`}`);
    }
  }
  if (options.paths.length === 0) {
    throw new UsageError("check needs a path, or - for standard input");
  }
  return options;
}

/** The files of one path: the path itself, or each `*.tavola.md` file under a folder. */
function listFiles(path: string): string[] {
  let isFolder: boolean;
  try {
    isFolder = statSync(path).isDirectory();
  } catch {
    throw new UsageError(`cannot read ${path}`);
  }
  if (!isFolder) return [path];
  const entries = readdirSync(path, { recursive: true, encoding: "utf8" });
  return (
    entries
      .filter((name) => name.endsWith(TAVOLA_FILE))
      .map((name) => join(path, name))
      // A link could point outside the folder, so only plain files count (SEC-01).
      .filter((file) => lstatSync(file).isFile())
      .toSorted((left, right) => (left < right ? -1 : left > right ? 1 : 0))
  );
}

/** The settings of the nearest `tavola-check.json` in the folder of a file or above it. */
function findConfig(
  file: string,
  cache: Map<string, RuleSettings | undefined>,
): RuleSettings | undefined {
  let folder = resolve(file === STDIN ? "." : dirname(file));
  const visited: string[] = [];
  for (;;) {
    if (cache.has(folder)) break;
    visited.push(folder);
    const candidate = join(folder, CONFIG_NAME);
    let found: RuleSettings | undefined;
    try {
      if (statSync(candidate).isFile()) found = readConfig(candidate);
    } catch (cause) {
      if (cause instanceof UsageError) throw cause;
    }
    if (found !== undefined) {
      cache.set(folder, found);
      break;
    }
    const parent = dirname(folder);
    if (parent === folder) {
      cache.set(folder, undefined);
      break;
    }
    folder = parent;
  }
  const settings = cache.get(folder);
  for (const seen of visited) cache.set(seen, settings);
  return settings;
}

interface Input {
  /** At most one byte past the file limit, which is enough for `limit.exceeded` (SEC-17). */
  bytes: Uint8Array;
  sha256: string;
}

/** Keeps the first bytes up to one past the file limit, and hashes every byte. */
class InputReader {
  readonly #parts: Uint8Array[] = [];
  readonly #hash: Hash = createHash("sha256");
  #kept = 0;

  add(chunk: Uint8Array): void {
    this.#hash.update(chunk);
    const room = FILE_LIMIT + 1 - this.#kept;
    if (room <= 0) return;
    const part = chunk.subarray(0, room);
    this.#parts.push(part);
    this.#kept += part.length;
  }

  finish(): Input {
    return { bytes: new Uint8Array(Buffer.concat(this.#parts)), sha256: this.#hash.digest("hex") };
  }
}

function readFile(file: string): Input {
  const reader = new InputReader();
  const buffer = new Uint8Array(CHUNK);
  let handle: number | undefined;
  try {
    handle = openSync(file, "r");
    for (let read = readSync(handle, buffer); read > 0; read = readSync(handle, buffer)) {
      reader.add(buffer.slice(0, read));
    }
  } catch {
    throw new UsageError(`cannot read ${file}`);
  } finally {
    if (handle !== undefined) closeSync(handle);
  }
  return reader.finish();
}

async function readInput(file: string, stdin: Readable): Promise<Input> {
  if (file !== STDIN) return readFile(file);
  const reader = new InputReader();
  for await (const chunk of stdin) {
    reader.add(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  return reader.finish();
}

/** The diagnostic of a file that ran past the time limit (S-009): `limit.exceeded` at 1:1. */
const TIMEOUT_DIAGNOSTIC: Diagnostic = buildFileDiagnostic({
  rule: "limit.exceeded",
  message: "The file took longer than the parse time limit, so the check stopped.",
  help: "Split the file, or remove its deepest nesting.",
});

/** True for a `validate` result. The Worker builds it, so only a fault in the Worker fails this. */
function hasDiagnostics(result: unknown): result is { diagnostics: Diagnostic[] } {
  return (
    typeof result === "object" &&
    result !== null &&
    Array.isArray(Reflect.get(result, "diagnostics"))
  );
}

async function validateFile(
  runner: ParseRunner,
  file: string,
  { bytes, sha256 }: Input,
  options: CheckOptions,
  configs: Map<string, RuleSettings | undefined>,
): Promise<FileReport> {
  const job: WorkerJob = {
    op: "validate",
    bytes,
    fileName: file === STDIN ? STDIN : basename(file),
  };
  const rules = options.config ?? findConfig(file, configs);
  if (rules !== undefined) job.rules = rules;
  if (options.base !== undefined && file !== STDIN) {
    const base = readBase(file, options.base);
    if (base !== undefined) job.base = base;
  }
  const outcome = await runner.run(job);
  if (outcome.kind === "timeout") return { uri: file, sha256, diagnostics: [TIMEOUT_DIAGNOSTIC] };
  // A fault inside the validator: the command exits with code 3 (FR-014).
  if (outcome.kind === "failed")
    throw new Error(`the validator failed on ${file}: ${outcome.message}`);
  if (!hasDiagnostics(outcome.result)) {
    throw new Error(`the validator gave no diagnostics for ${file}`);
  }
  return { uri: file, sha256, diagnostics: outcome.result.diagnostics };
}

/** Run `tavola check`, write the report to `write`, and return the exit code. */
export async function runCheck(
  args: readonly string[],
  stdin: Readable,
  write: (text: string) => void,
): Promise<number> {
  const options = parseOptions(args);
  const files = options.paths.flatMap((path) => (path === STDIN ? [STDIN] : listFiles(path)));
  const configs = new Map<string, RuleSettings | undefined>();
  const runner = new ParseRunner();
  const reports: FileReport[] = [];
  try {
    for (const file of files) {
      // One file at a time, so at most one file is in memory (SEC-17).
      // oxlint-disable-next-line no-await-in-loop -- one Worker checks one file at a time.
      const input = await readInput(file, stdin);
      // oxlint-disable-next-line no-await-in-loop -- one Worker checks one file at a time.
      const report = await validateFile(runner, file, input, options, configs);
      reports.push(report);
    }
  } finally {
    await runner.end();
  }
  write(FORMATS[options.format](reports));
  const limit = SEVERITY_RANK[options.failOn];
  const fails = reports.some((report) =>
    report.diagnostics.some((diagnostic) => SEVERITY_RANK[diagnostic.severity] >= limit),
  );
  return fails ? 1 : 0;
}
