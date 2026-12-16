import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { FactoryConfig } from "./config.ts";
import { matchesAny, readText } from "./files.ts";
import { field, isRecord, isStringArray, keysOf } from "./json.ts";

interface WorkspacePackage {
  readonly name: string;
  readonly dir: string;
  readonly deps: readonly string[];
}

export interface CalmResult {
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
}

/**
 * Compares the workspace package graph with the CALM model (code intelligence §3).
 * Each package folder needs a node whose `tavola-folders` metadata matches it, and each
 * dependency between two nodes needs a `connects` relationship.
 */
export function checkCalm(root: string, config: FactoryConfig): CalmResult {
  const text = readText(root, config.calm.model);
  if (text === undefined) return { errors: [`${config.calm.model} does not exist`], warnings: [] };
  const model: unknown = JSON.parse(text);
  const edges = connectsEdges(model);
  const packages = workspacePackages(root).filter(
    (workspacePackage) =>
      !matchesAny(`${workspacePackage.dir}/package.json`, config.calm.ignoreFolders),
  );
  const { nodeOf, errors } = bindPackages(model, packages);
  errors.push(...decisionProblems(root, config.calm.decisionRegister, model));
  const used = new Set<string>();
  for (const packageJson of packages) {
    for (const edge of packageEdges(packageJson, nodeOf)) {
      used.add(edge.key);
      if (!edges.has(edge.key)) {
        errors.push(
          `${packageJson.name} depends on ${edge.dep}, but no CALM relationship connects ${edge.key.replace("->", " to ")}`,
        );
      }
    }
  }
  const bound = new Set(nodeOf.values());
  const warnings = [...edges]
    .filter((edge) => !used.has(edge) && edge.split("->").every((nodeId) => bound.has(nodeId)))
    .map((edge) => `CALM relationship ${edge} has no code dependency`);
  return { errors, warnings };
}

/** Each decision id that the model names, in `decisions` lists or `decision` fields, needs a register row. */
function decisionProblems(root: string, registerPath: string, model: unknown): string[] {
  const register = readText(root, registerPath) ?? "";
  const ids = new Set<string>();
  collectDecisions(model, ids);
  return [...ids]
    .toSorted()
    .filter((id) => !register.includes(`\n| ${id} |`))
    .map((id) => `CALM names decision ${id}, but ${registerPath} has no row for it`);
}

function collectDecisions(value: unknown, ids: Set<string>): void {
  if (Array.isArray(value)) {
    for (const child of value) collectDecisions(child, ids);
    return;
  }
  if (!isRecord(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (key === "decision" && typeof child === "string") ids.add(child);
    else if (key === "decisions" && isStringArray(child)) for (const id of child) ids.add(id);
    else collectDecisions(child, ids);
  }
}

function connectsEdges(model: unknown): Set<string> {
  const relationships = field(model, "relationships");
  const list: unknown[] = Array.isArray(relationships) ? relationships : [];
  return new Set(
    list.flatMap((relationship) => {
      const connects = field(field(relationship, "relationship-type"), "connects");
      const from = field(field(connects, "source"), "node");
      const to = field(field(connects, "destination"), "node");
      return typeof from === "string" && typeof to === "string" ? [`${from}->${to}`] : [];
    }),
  );
}

function bindPackages(
  model: unknown,
  packages: readonly WorkspacePackage[],
): { nodeOf: Map<string, string>; errors: string[] } {
  const raw = field(model, "nodes");
  const nodes: unknown[] = Array.isArray(raw) ? raw : [];
  const nodeOf = new Map<string, string>();
  const errors: string[] = [];
  for (const packageJson of packages) {
    const node = nodes.find((candidate) =>
      matchesAny(`${packageJson.dir}/package.json`, foldersOf(candidate)),
    );
    const id = field(node, "unique-id");
    if (typeof id === "string") nodeOf.set(packageJson.name, id);
    else errors.push(`${packageJson.dir} (${packageJson.name}): no CALM node names this folder`);
  }
  return { nodeOf, errors };
}

function packageEdges(
  packageJson: WorkspacePackage,
  nodeOf: ReadonlyMap<string, string>,
): { key: string; dep: string }[] {
  const from = nodeOf.get(packageJson.name);
  return packageJson.deps.flatMap((dep) => {
    const to = nodeOf.get(dep);
    return from === undefined || to === undefined || from === to
      ? []
      : [{ key: `${from}->${to}`, dep }];
  });
}

function foldersOf(node: unknown): string[] {
  const metadata = field(node, "metadata");
  const entries: unknown[] = Array.isArray(metadata) ? metadata : [metadata];
  return entries.flatMap((entry) => {
    const folders = field(entry, "tavola-folders");
    return isStringArray(folders) ? folders : [];
  });
}

function workspacePackages(root: string): WorkspacePackage[] {
  const dirs = new Set(workspaceGlobs(root).flatMap((glob) => expandDirs(root, glob)));
  return [...dirs].toSorted().flatMap((dir) => {
    const text = readText(root, `${dir}/package.json`);
    if (text === undefined) return [];
    const json: unknown = JSON.parse(text);
    const deps = ["dependencies", "devDependencies", "peerDependencies"].flatMap((section) =>
      keysOf(field(json, section)),
    );
    const name = field(json, "name");
    return isRecord(json) && typeof name === "string" ? [{ name, dir, deps }] : [];
  });
}

/** Reads the `packages:` list of `pnpm-workspace.yaml`, which holds one glob on each line. */
function workspaceGlobs(root: string): string[] {
  const globs: string[] = [];
  let inPackages = false;
  for (const line of (readText(root, "pnpm-workspace.yaml") ?? "").split("\n")) {
    if (/^\S/.test(line)) inPackages = line.startsWith("packages:");
    const glob = /^\s+-\s+["']?([^"'\s]+)["']?\s*$/.exec(line)?.[1];
    if (inPackages && glob !== undefined) globs.push(glob);
  }
  return globs;
}

/** Expands a workspace glob such as `packages/*` to existing folders. */
function expandDirs(root: string, glob: string): string[] {
  if (!glob.endsWith("/*")) return existsSync(join(root, glob)) ? [glob] : [];
  const parent = glob.slice(0, -2);
  if (!existsSync(join(root, parent))) return [];
  return readdirSync(join(root, parent), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `${parent}/${entry.name}`);
}
