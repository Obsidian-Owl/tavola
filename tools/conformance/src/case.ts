/** Read the conformance cases of a suite, and check each against conformance §2. */
import { lstatSync, readdirSync, readFileSync, realpathSync, type Stats } from "node:fs";
import { basename, isAbsolute, join, relative } from "node:path";

/** A fault that stops the run: a broken case, a broken adapter or a bad option. */
export class RunStop extends Error {}

export const CLASSES: readonly string[] = [
  "parser",
  "producer",
  "validator",
  "viewer",
  "browser-viewer",
  "exporter",
  "indexer",
];

export interface ExpectedDiagnostic {
  rule: string;
  severity: string;
  location: { startLine: number; startColumn: number };
}

export interface ConformanceCase {
  id: string;
  requirement: string;
  classes: string[];
  fileName: string;
  bytes: Buffer;
  tree: Record<string, unknown>;
  diagnostics: ExpectedDiagnostic[];
}

/** A case id: groups of lowercase letters and digits, joined by single hyphens. */
export const CASE_ID: RegExp = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** A requirement id, such as `R-SYN-101`. */
export const REQUIREMENT: RegExp = /^R-[A-Z]+-[0-9]{3}$/;
const VERSION = /^[0-9]+\.[0-9]+$/;
const FILES_PREFIX = "conformance/files/";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function assertRule(holds: boolean, file: string, rule: string): asserts holds {
  if (!holds) throw new RunStop(`${file}: ${rule}`);
}

function findCaseFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted();
}

function isDiagnostic(value: unknown): value is ExpectedDiagnostic {
  if (!isRecord(value) || !isRecord(value.location)) return false;
  return (
    typeof value.rule === "string" &&
    typeof value.severity === "string" &&
    Number.isInteger(value.location.startLine) &&
    Number.isInteger(value.location.startColumn)
  );
}

/** The exact bytes of a `path` input, which MUST resolve inside the files folder of the suite. */
function readPathInput(suite: string, path: string, file: string): Buffer {
  assertRule(path.startsWith(FILES_PREFIX), file, `input.path must start with ${FILES_PREFIX}`);
  const filesFolder = join(realpathSync(suite), "files");
  let folder: Stats;
  try {
    folder = lstatSync(filesFolder);
  } catch {
    throw new RunStop(`${file}: the suite has no files folder`);
  }
  assertRule(!folder.isSymbolicLink(), file, "the files folder of the suite must not be a link");
  let target: string;
  try {
    target = realpathSync(join(filesFolder, path.slice(FILES_PREFIX.length)));
  } catch {
    throw new RunStop(`${file}: input.path ${path} does not exist`);
  }
  const inside = relative(filesFolder, target);
  assertRule(
    inside !== "" && !inside.startsWith("..") && !isAbsolute(inside),
    file,
    `input.path ${path} is outside ${FILES_PREFIX}`,
  );
  return readFileSync(target);
}

/** The most bytes that a `parts` input may give: above the file limit of pins §10 (U73). */
const PARTS_LIMIT = 40 * 1024 * 1024;

/** The bytes of a `parts` input: each part's text, `times` times, in order (U73). */
function readPartsInput(parts: unknown, file: string): Buffer {
  assertRule(
    Array.isArray(parts) && parts.length > 0,
    file,
    "input.parts must list one or more parts",
  );
  const pieces: { bytes: Buffer; times: number }[] = [];
  let total = 0;
  for (const part of parts) {
    assertRule(isRecord(part) && typeof part.text === "string", file, "each part must hold text");
    const times: unknown = part.times ?? 1;
    assertRule(
      typeof times === "number" && Number.isSafeInteger(times) && times >= 1,
      file,
      "part times must be a whole number of 1 or more",
    );
    const bytes = Buffer.from(part.text, "utf8");
    total += bytes.length * times;
    assertRule(total <= PARTS_LIMIT, file, "input.parts gives more than 40 MiB");
    pieces.push({ bytes, times });
  }
  const output = Buffer.alloc(total);
  let at = 0;
  for (const { bytes, times } of pieces) {
    const end = at + bytes.length * times;
    if (end > at) output.fill(bytes, at, end);
    at = end;
  }
  return output;
}

/** The file name and the exact bytes of a case input: `{"text", "fileName"}`, `{"parts", "fileName"}` or `{"path"}`. */
function readInput(
  suite: string,
  input: Record<string, unknown>,
  file: string,
): { fileName: string; bytes: Buffer } {
  const keys = Object.keys(input).toSorted().join();
  if (
    keys === "fileName,text" &&
    typeof input.text === "string" &&
    typeof input.fileName === "string"
  ) {
    return { fileName: input.fileName, bytes: Buffer.from(input.text, "utf8") };
  }
  if (keys === "fileName,parts" && typeof input.fileName === "string") {
    return { fileName: input.fileName, bytes: readPartsInput(input.parts, file) };
  }
  if (keys === "path" && typeof input.path === "string") {
    return { fileName: basename(input.path), bytes: readPathInput(suite, input.path, file) };
  }
  throw new RunStop(
    `${file}: input must be {"text", "fileName"}, {"parts", "fileName"} or {"path"}`,
  );
}

function loadCase(suite: string, file: string): ConformanceCase {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new RunStop(`${file}: the case is not valid JSON`);
  }
  assertRule(isRecord(value), file, "the case must be a JSON object");
  const { id, requirement, classes, since, input, expect } = value;
  assertRule(
    typeof id === "string" && CASE_ID.test(id),
    file,
    "id must hold lowercase letters, digits and hyphens",
  );
  assertRule(
    typeof requirement === "string" && REQUIREMENT.test(requirement),
    file,
    "requirement must be R-<AREA>-<NNN>",
  );
  assertRule(
    Array.isArray(classes) && classes.length > 0 && classes.every((name) => CLASSES.includes(name)),
    file,
    "classes must list one or more conformance classes",
  );
  assertRule(
    typeof since === "string" && VERSION.test(since),
    file,
    "since must be a format version",
  );
  assertRule(isRecord(input), file, "input must be an object");
  assertRule(isRecord(expect), file, "expect must be an object");
  assertRule(expect.treeMatch === "subset", file, 'expect.treeMatch must be "subset"');
  assertRule(isRecord(expect.tree), file, "expect.tree must be an object");
  assertRule(
    Array.isArray(expect.diagnostics) && expect.diagnostics.every(isDiagnostic),
    file,
    "expect.diagnostics must list rule, severity, location.startLine and location.startColumn",
  );
  const { fileName, bytes } = readInput(suite, input, file);
  const { tree, diagnostics } = expect;
  return { id, requirement, classes, fileName, bytes, tree, diagnostics };
}

/** Each case under the cases folder of the suite, in path order. Throws RunStop on the first broken case. */
export function loadCases(suite: string): ConformanceCase[] {
  let files: string[];
  try {
    files = findCaseFiles(join(suite, "cases"));
  } catch {
    throw new RunStop(`${join(suite, "cases")}: the suite has no cases folder`);
  }
  const cases = files.map((file) => loadCase(suite, file));
  const ids = new Set<string>();
  for (const [index, entry] of cases.entries()) {
    assertRule(!ids.has(entry.id), files[index] ?? "", `id ${entry.id} is not unique in the suite`);
    ids.add(entry.id);
  }
  return cases;
}
