#!/usr/bin/env node
/**
 * `spec-extract [--root DIR] [--check]`: write each `example` fence of `docs/spec/` as a conformance case.
 * Exit 0: done, or the written cases are current. Exit 1: `--check` found a stale case. Exit 2: a broken example.
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isRecord } from "../../conformance/src/case.ts";
import {
  buildExampleCase,
  type ExampleProblem,
  findExamples,
  type SpecExample,
} from "./extract.ts";

const REPO_ROOT = resolve(import.meta.dirname, "../../..");
const FIX = "mise run spec:extract";

/** The files under a folder whose names end with `suffix`, as paths relative to `root`, in path order. */
function findFiles(root: string, folder: string, suffix: string): string[] {
  const start = join(root, folder);
  if (!existsSync(start)) return [];
  return readdirSync(start, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(suffix))
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .toSorted();
}

/** The path that `spec-extract` writes the case of an example to. */
function findCasePath(id: string): string {
  return `conformance/cases/${id.split("-")[0]}/${id}.json`;
}

interface CaseFiles {
  /** The case files with a `source` member: the written cases. */
  written: Set<string>;
  /** The id and the path of each other case file. A file with no id is held by its path alone. */
  hand: Map<string, string>;
}

/** The written cases, and the ids and paths of the hand-written cases, which a write never replaces. */
function readCaseFiles(root: string): CaseFiles {
  const written = new Set<string>();
  const hand = new Map<string, string>();
  for (const path of findFiles(root, "conformance/cases", ".json")) {
    let value: unknown;
    try {
      value = JSON.parse(readFileSync(join(root, path), "utf8"));
    } catch {
      value = undefined;
    }
    const id = isRecord(value) ? value.id : undefined;
    if (isRecord(value) && typeof value.source === "string") written.add(path);
    else hand.set(typeof id === "string" ? id : path, path);
  }
  return { written, hand };
}

/** Each text, formatted as the repository formats JSON, so the formatter and the check agree. */
function formatJson(texts: Map<string, string>): Map<string, string> {
  if (texts.size === 0) return texts;
  const folder = mkdtempSync(join(tmpdir(), "tavola-spec-extract-"));
  try {
    const names = [...texts.keys()];
    names.forEach((path, index) =>
      writeFileSync(join(folder, `${index}.json`), texts.get(path) ?? ""),
    );
    const run = spawnSync(
      join(REPO_ROOT, "node_modules/.bin/biome"),
      ["format", "--write", `--config-path=${join(REPO_ROOT, "biome.json")}`, folder],
      { encoding: "utf8" },
    );
    if (run.status !== 0) throw new Error(`biome format failed: ${run.stderr}${run.stdout}`);
    return new Map(
      names.map((path, index) => [path, readFileSync(join(folder, `${index}.json`), "utf8")]),
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** The examples of every spec file, and the problems that stop the run. */
function findAllExamples(
  root: string,
  hand: Map<string, string>,
): { examples: SpecExample[]; problems: ExampleProblem[] } {
  const handPaths = new Set(hand.values());
  const examples: SpecExample[] = [];
  const problems: ExampleProblem[] = [];
  const seen = new Map<string, SpecExample>();
  for (const source of findFiles(root, "docs/spec", ".md")) {
    const found = findExamples(source, readFileSync(join(root, source), "utf8"));
    problems.push(...found.problems);
    for (const example of found.examples) {
      const holder =
        hand.get(example.id) ??
        (handPaths.has(findCasePath(example.id)) ? findCasePath(example.id) : undefined);
      const earlier = seen.get(example.id);
      if (holder !== undefined) {
        problems.push({ ...example, message: `id ${example.id} is held by ${holder}` });
      } else if (earlier !== undefined) {
        problems.push({
          ...example,
          message: `id ${example.id} repeats ${earlier.source}:${earlier.line}`,
        });
      } else {
        seen.set(example.id, example);
        examples.push(example);
      }
    }
  }
  return { examples, problems };
}

function main(): number {
  const { values } = parseArgs({
    options: { root: { type: "string", default: "." }, check: { type: "boolean", default: false } },
  });
  const root = resolve(values.root);
  const { written, hand } = readCaseFiles(root);
  const { examples, problems } = findAllExamples(root, hand);
  if (problems.length > 0) {
    for (const problem of problems) {
      process.stderr.write(`spec-extract: ${problem.source}:${problem.line}: ${problem.message}\n`);
    }
    return 2;
  }
  const wanted = formatJson(
    new Map(
      examples.map((example) => [
        findCasePath(example.id),
        JSON.stringify(buildExampleCase(example)),
      ]),
    ),
  );
  const stale = [...wanted].filter(([path, text]) => {
    const file = join(root, path);
    return !existsSync(file) || readFileSync(file, "utf8") !== text;
  });
  const orphans = [...written].filter((path) => !wanted.has(path));
  if (values.check) {
    for (const [path] of stale) process.stderr.write(`spec-extract: ${path} is stale\n`);
    for (const path of orphans) process.stderr.write(`spec-extract: ${path} has no example\n`);
    if (stale.length + orphans.length === 0) return 0;
    process.stderr.write(`spec-extract: run \`${FIX}\` to write the cases\n`);
    return 1;
  }
  for (const [path, text] of stale) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  for (const path of orphans) unlinkSync(join(root, path));
  process.stdout.write(
    `spec-extract: ${examples.length} examples, ${stale.length} written, ${orphans.length} removed\n`,
  );
  return 0;
}

process.exitCode = main();
