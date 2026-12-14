import type { FactoryConfig } from "./config.ts";
import { findFiles, readText } from "./files.ts";
import { git } from "./git.ts";
import { field } from "./json.ts";
import { codeWords, tableRows } from "./lexicon.ts";
import type { NameProblem } from "./names.ts";

const NAMES = "docs/factory/names.md";
/** Scopes that are not a CALM node or a docs topic file (names §5.3, U35). */
const FIXED_SCOPES: readonly string[] = ["factory", "review", "features"];

/** Imperative verbs that end like a past tense or an -ing form. */
const NOT_PAST: ReadonlySet<string> = new Set([
  "embed",
  "shed",
  "shred",
  "bring",
  "string",
  "ping",
]);

/**
 * Checks the subject of each commit from `base` to `HEAD` against names §5.3: Conventional
 * Commits, a type of the list, a known scope and a lower-case summary. Merge and revert commits
 * that Git writes are skipped.
 */
export function checkCommits(root: string, config: FactoryConfig, base: string): NameProblem[] {
  if (base.startsWith("-") || /\s/.test(base)) throw new Error(`"${base}" is not a valid revision`);
  const types = commitTypes(root);
  const scopes = new Set([...FIXED_SCOPES, ...calmNodes(root, config), ...topicFiles(root)]);
  const log = git(root, ["log", "--no-merges", "--format=%h%x1f%s", `${base}..HEAD`]);
  const problems: NameProblem[] = [];
  for (const line of log.split("\n").filter((row) => row.length > 0)) {
    const [sha = "", subject = ""] = line.split("\u001f");
    if (subject.startsWith('Revert "')) continue;
    const fix = subjectFault(subject, types, scopes);
    if (fix !== undefined) {
      problems.push({ file: sha, line: 1, rule: "names §5.3", name: subject, fix });
    }
  }
  return problems;
}

function subjectFault(
  subject: string,
  types: ReadonlySet<string>,
  scopes: ReadonlySet<string>,
): string | undefined {
  const match = /^([a-z]+)(?:\(([^)]*)\))?!?: (.+)$/.exec(subject);
  if (match === null) {
    return "write type(scope): summary, as Conventional Commits 1.0 gives";
  }
  const [, type = "", scope, summary = ""] = match;
  if (!types.has(type)) return `"${type}" is not a commit type of names §5.3`;
  if (scope !== undefined && !scopes.has(scope)) {
    return `"${scope}" is not a scope: use a CALM node, factory, review, features or a docs topic file`;
  }
  if (/^[A-Z]/.test(summary)) return "start the summary in lower case";
  const verb = summary.split(" ")[0] ?? "";
  if (/(?<!e)ed$|ing$/.test(verb) && !NOT_PAST.has(verb)) {
    return `"${verb}" is not imperative: write the summary as a command, such as "add"`;
  }
  return undefined;
}

/** The commit types of the names §5.3 row "Commit types". */
function commitTypes(root: string): Set<string> {
  const rows = tableRows(readText(root, NAMES) ?? "", NAMES, "Commands, files and records", "Item");
  return new Set(codeWords(rows.find((row) => row[0] === "Commit types")?.[1] ?? ""));
}

function calmNodes(root: string, config: FactoryConfig): string[] {
  const text = readText(root, config.calm.model);
  if (text === undefined) return [];
  const nodes = field(JSON.parse(text), "nodes");
  return Array.isArray(nodes) ? nodes.map((node: unknown) => String(field(node, "unique-id"))) : [];
}

/** The base names of the current docs, such as `glossary` and `delivery-roadmap`. */
function topicFiles(root: string): string[] {
  return findFiles(root, ["docs/**/*.md"])
    .filter((file) => !file.startsWith("docs/archive/"))
    .map((file) => (file.split("/").pop() ?? "").replace(/\.md$/, "").toLowerCase());
}
