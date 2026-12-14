import { existsSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { FactoryConfig } from "./config.ts";
import type { Feature } from "./features.ts";
import { matchesAny } from "./files.ts";
import { type Commit, commits, git } from "./git.ts";
import { field } from "./json.ts";

const RED_TRAILER = /^Factory-Step:\s*red\s*$/im;

export function isRedCommit(commit: Commit): boolean {
  return RED_TRAILER.test(commit.message);
}

/**
 * Scenario tests change only in red commits, unless the spec of their feature changes after
 * its red commit. A red commit changes only test files, test maps, and the status of the spec
 * of a feature whose test map it holds, from draft to current (factory overview §5, rules 2 and 3).
 */
export function guardScenarioTests(
  root: string,
  config: FactoryConfig,
  features: readonly Feature[],
  base: string,
): string[] {
  const owner = new Map<string, Feature>();
  for (const feature of features) {
    for (const testCase of feature.tests) owner.set(testCase.file, feature);
  }
  const list = commits(root, base);
  return list.flatMap((commit) => {
    const short = commit.sha.slice(0, 8);
    if (isRedCommit(commit)) {
      return commit.files.flatMap((file) => {
        const problem = redProblem(root, config, commit, file);
        return problem === undefined ? [] : [`${short}: red commit changes ${file}${problem}`];
      });
    }
    return commit.files.flatMap((file) => {
      const feature = owner.get(file);
      if (feature === undefined || specChangedAfterRed(list, feature)) return [];
      return [
        `${short}: changes scenario test ${file} outside a red commit, and ${feature.dir}/spec.md did not change after its red commit`,
      ];
    });
  });
}

/**
 * Why a red commit may not change the file, or undefined when it may: a test file, a test map,
 * or the status of the spec of a feature whose test map the same commit holds, from draft to
 * current and with no other change.
 */
function redProblem(
  root: string,
  config: FactoryConfig,
  commit: Commit,
  file: string,
): string | undefined {
  if (matchesAny(file, config.testFiles) || file.endsWith("/test-map.json")) return undefined;
  const ownSpec =
    file.endsWith("/spec.md") && commit.files.includes(file.replace(/spec\.md$/, "test-map.json"));
  if (!ownSpec) return ", which is not a test file or a test map";
  const before = fileAt(root, `${commit.sha}^`, file);
  const after = fileAt(root, commit.sha, file);
  const promoted =
    before !== undefined &&
    after !== undefined &&
    statusOf(before) === "draft" &&
    statusOf(after) === "current" &&
    before.replace(STATUS_WORD, "$1.") === after.replace(STATUS_WORD, "$1.");
  return promoted ? undefined : " beyond the status change from draft to current";
}

const STATUS_WORD = /^(\*\*Status:\*\*\s*)([a-z]+)\./m;

function statusOf(text: string): string | undefined {
  return STATUS_WORD.exec(text)?.[2];
}

/** The file at a revision, or undefined when the revision does not hold it. */
function fileAt(root: string, rev: string, file: string): string | undefined {
  try {
    return git(root, ["show", "--end-of-options", `${rev}:${file}`]);
  } catch {
    return undefined;
  }
}

/** Whether a commit that is not red changes the feature's spec after its last red commit. */
function specChangedAfterRed(list: readonly Commit[], feature: Feature): boolean {
  const lastRed = list.findLastIndex(
    (commit) => isRedCommit(commit) && commit.files.includes(`${feature.dir}/test-map.json`),
  );
  return list
    .slice(lastRed + 1)
    .some((commit) => !isRedCommit(commit) && commit.files.includes(`${feature.dir}/spec.md`));
}

/**
 * The PreToolUse hook rule: after a feature's red commit, its scenario tests and test map
 * stay as they are until its spec changes (factory overview §5, rule 3).
 * Returns the reason to block the edit, or undefined to allow it.
 */
export function editBlockReason(
  root: string,
  features: readonly Feature[],
  base: string,
  file: string,
): string | undefined {
  const feature = features.find(
    (entry) =>
      file === `${entry.dir}/test-map.json` ||
      entry.tests.some((testCase) => testCase.file === file),
  );
  if (feature === undefined) return undefined;
  const red = commits(root, base).findLast(
    (commit) => isRedCommit(commit) && commit.files.includes(`${feature.dir}/test-map.json`),
  );
  if (red === undefined || specChangedSince(root, red.sha, `${feature.dir}/spec.md`)) {
    return undefined;
  }
  return [
    `${file} is a scenario test of ${feature.dir}, and its red commit ${red.sha.slice(0, 8)} exists.`,
    "The implementer never edits a scenario test. If the test is wrong, stop and change the spec",
    "with /speckit-specify first. Then the test author updates the test.",
  ].join("\n");
}

function specChangedSince(root: string, sha: string, spec: string): boolean {
  return git(root, ["diff", "--name-only", sha, "--", spec]).trim().length > 0;
}

const CREDENTIAL_DIRS = [".ssh", ".aws", ".config/gh"];
const TOKEN_PATTERN =
  /&&|\|\||[;&|\n]|(?:\$'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|'[^']*'|\\.|[^\s;&|"'`\\])+/g;
const SUBSTITUTION_PATTERN = /\$\(([^()]+)\)|`([^`]+)`/g;
const SHELL_SEPARATORS = new Set([";", "&", "&&", "|", "||", "\n"]);
const SUBSHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const SHELL_VALUE_FLAGS = new Set(["-o", "+o"]);
const GIT_VALUE_FLAGS = new Set([
  "-C",
  "-c",
  "--git-dir",
  "--work-tree",
  "--namespace",
  "--super-project-working-tree",
  "--config-env",
]);

/**
 * The Antigravity PreToolUse hook rule (schema: https://antigravity.google/docs/hooks):
 * blocks frozen scenario test edits, reads or writes of secret and credential files, and
 * force pushes (--force, --force-with-lease, --mirror, -f or a +refspec).
 */
export function antigravityBlockReason(
  root: string,
  features: readonly Feature[],
  base: string,
  input: unknown,
  home: string = homedir(),
): string | undefined {
  const call = field(input, "toolCall");
  const name = field(call, "name");
  if (typeof name !== "string" || name === "") {
    return "Malformed PreToolUse hook payload: missing toolCall.name.";
  }
  const args = field(call, "args");
  if (name === "run_command") return commandBlockReason(field(args, "CommandLine"));
  if (name === "read_file" || name === "edit_file" || name === "write_file") {
    return fileBlockReason(root, features, base, home, name, field(args, "Path"));
  }
  return undefined;
}

function commandBlockReason(command: unknown): string | undefined {
  if (typeof command !== "string") return "Malformed run_command call: missing CommandLine.";
  return hasForcePush(shellTokens(command))
    ? "Force pushes (--force, --force-with-lease, --mirror, -f or a +refspec) are blocked by Tavola guardrails."
    : undefined;
}

function shellTokens(command: string, depth: number = 0): string[] {
  const joined = command.replace(/\\\r?\n/g, "");
  const rawTokens = joined.match(TOKEN_PATTERN) ?? [];
  const tokens = rawTokens.map(unquoteToken);
  if (depth >= 3) return tokens;
  const expanded = expandSubshellTokens(tokens, depth);
  for (const inner of extractSubstitutions(joined)) {
    expanded.push(";", ...shellTokens(inner, depth + 1));
  }
  return expanded;
}

function expandSubshellTokens(tokens: readonly string[], depth: number): string[] {
  const expanded = [...tokens];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (token === "eval") {
      expanded.push(";", ...shellTokens(collectUntilSeparator(tokens, i + 1), depth + 1));
      continue;
    }
    const payload = SUBSHELLS.has(basename(token)) ? findShellCommandArg(tokens, i + 1) : undefined;
    if (payload !== undefined) expanded.push(";", ...shellTokens(payload, depth + 1));
  }
  return expanded;
}

function findShellCommandArg(tokens: readonly string[], start: number): string | undefined {
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (SHELL_SEPARATORS.has(token)) return undefined;
    if (SHELL_VALUE_FLAGS.has(token)) {
      i++;
      continue;
    }
    if (/^-[A-Za-z]*c$/.test(token)) return tokens[i + 1];
    if (!token.startsWith("-") && !token.startsWith("+")) return undefined;
  }
  return undefined;
}

function collectUntilSeparator(tokens: readonly string[], start: number): string {
  const parts: string[] = [];
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (SHELL_SEPARATORS.has(token)) break;
    parts.push(token);
  }
  return parts.join(" ");
}

function extractSubstitutions(command: string): string[] {
  const found: string[] = [];
  for (const match of command.matchAll(SUBSTITUTION_PATTERN)) {
    const inner = match[1] ?? match[2];
    if (inner !== undefined && inner.trim() !== "") found.push(inner);
  }
  return found;
}

function unquoteToken(token: string): string {
  if (SHELL_SEPARATORS.has(token)) return token;
  return token.replace(
    /\$'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|'([^']*)'|\\(.)/g,
    (
      _match,
      ansiSingle?: string,
      doubleQuoted?: string,
      singleQuoted?: string,
      escapedChar?: string,
    ) => {
      if (ansiSingle !== undefined) return ansiSingle.replace(/\\(.)/g, "$1");
      if (doubleQuoted !== undefined) return doubleQuoted.replace(/\\(.)/g, "$1");
      return singleQuoted ?? escapedChar ?? "";
    },
  );
}

function hasForcePush(tokens: readonly string[]): boolean {
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (token !== "git" && !token.endsWith("/git")) continue;
    const pushIndex = findGitPushSubcommand(tokens, i + 1);
    if (pushIndex !== -1 && pushSegmentIsForce(tokens, pushIndex + 1)) return true;
  }
  return false;
}

function findGitPushSubcommand(tokens: readonly string[], start: number): number {
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (SHELL_SEPARATORS.has(token)) return -1;
    if (GIT_VALUE_FLAGS.has(token)) {
      i++;
      continue;
    }
    if (token.startsWith("-")) continue;
    return token === "push" ? i : -1;
  }
  return -1;
}

function pushSegmentIsForce(tokens: readonly string[], start: number): boolean {
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (SHELL_SEPARATORS.has(token)) return false;
    if (token === "--") continue;
    if (isForcePushToken(token)) return true;
  }
  return false;
}

function isForcePushToken(token: string): boolean {
  if (
    token === "--force" ||
    token === "--mirror" ||
    token.startsWith("--force-") ||
    token.startsWith("--force=")
  ) {
    return true;
  }
  if (/^-[A-Za-z]+$/.test(token) && token.includes("f")) return true;
  return token.startsWith("+") && token.length > 1;
}

function fileBlockReason(
  root: string,
  features: readonly Feature[],
  base: string,
  home: string,
  toolName: string,
  rawPath: unknown,
): string | undefined {
  if (typeof rawPath !== "string" || rawPath.trim() === "") {
    return `Malformed ${toolName} call: missing Path.`;
  }
  const fullPath = resolvePath(root, home, rawPath);
  const secret = secretFileReason(home, fullPath);
  if (secret !== undefined || toolName === "read_file") return secret;
  const realRoot = resolveRealPath(resolve(root));
  const relativePath = toPosix(relative(realRoot, fullPath));
  return relativePath === "" ||
    relativePath === ".." ||
    relativePath.startsWith("../") ||
    isAbsolute(relativePath)
    ? undefined
    : editBlockReason(root, features, base, relativePath);
}

function resolvePath(root: string, home: string, rawPath: string): string {
  const target =
    rawPath === "~"
      ? resolve(home)
      : rawPath.startsWith("~/") || rawPath.startsWith("~\\")
        ? resolve(home, rawPath.slice(2))
        : isAbsolute(rawPath)
          ? resolve(rawPath)
          : resolve(root, rawPath);
  return resolveRealPath(target);
}

function resolveRealPath(target: string): string {
  try {
    if (existsSync(target)) return realpathSync(target);
    const parent = dirname(target);
    return existsSync(parent) ? join(realpathSync(parent), basename(target)) : target;
  } catch {
    return target;
  }
}

function secretFileReason(home: string, fullPath: string): string | undefined {
  const cleanHome = toPosix(resolveRealPath(resolve(home))).replace(/\/+$/, "");
  const cleanFull = toPosix(fullPath);
  for (const folder of CREDENTIAL_DIRS) {
    const prefix = `${cleanHome}/${folder}`;
    if (cleanFull === prefix || cleanFull.startsWith(`${prefix}/`)) {
      return `Access to ~/${folder} is blocked by Tavola guardrails.`;
    }
  }
  const name = basename(cleanFull);
  return isSecretName(name)
    ? `Access to secret or key file ${name} is blocked by Tavola guardrails.`
    : undefined;
}

function isSecretName(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower === ".env" ||
    lower.startsWith(".env.") ||
    lower.endsWith(".pem") ||
    lower.endsWith(".key") ||
    lower.endsWith(".p12") ||
    lower.startsWith("id_rsa") ||
    lower.startsWith("id_ed25519")
  );
}

function toPosix(pathText: string): string {
  return pathText.split(sep).join("/");
}
