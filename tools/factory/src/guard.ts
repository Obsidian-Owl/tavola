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
const REDIRECT_TOKEN = /^(?:\d+)?(?:>>|<<-|<<<|<<|[<>]&(?:\d+|-)?|&>>|&>|[<>])$/;
const INLINE_DESCRIPTOR_REDIRECT = /[<>]&(?:\d+|-)$/;
const TOKEN_PATTERN =
  /(?:\d+)?(?:>>|<<-|<<<|<<|[<>]&(?:\d+|-)?|&>>|&>|[<>])|&&|\|\||[;&|()\n]|(?:\$'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|'[^']*'|\\.|[^\s;&|()<>"'`\\])+/g;
const SHELL_SEPARATORS = new Set([";", "&", "&&", "|", "||", "(", ")", "\n"]);
const SUBSHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh"]);
const SHELL_VALUE_FLAGS = new Set(["-o", "+o", "-O", "+O", "--rcfile", "--init-file"]);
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
    if (!SUBSHELLS.has(basename(token))) continue;
    const payload =
      findShellCommandArg(tokens, i + 1) ??
      findHereStringArg(tokens, i + 1) ??
      findPipedStage(tokens, i);
    if (payload !== undefined) expanded.push(";", ...shellTokens(payload, depth + 1));
  }
  return expanded;
}

function findShellCommandArg(tokens: readonly string[], start: number): string | undefined {
  let hasCommandFlag = false;
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === undefined || SHELL_SEPARATORS.has(token)) return undefined;
    if (token === "--") return hasCommandFlag ? findOperand(tokens, i + 1) : undefined;
    if (isShellCommandFlag(token)) hasCommandFlag = true;
    const step = getShellOptionStep(token);
    if (step > 0) {
      i += step - 1;
      continue;
    }
    return hasCommandFlag ? token : undefined;
  }
  return undefined;
}

function isShellCommandFlag(token: string): boolean {
  return token === "--command" || /^-[A-Za-z]*c[A-Za-z]*$/.test(token);
}

function getShellOptionStep(token: string): number {
  const redirectStep = getRedirectStep(token);
  if (redirectStep > 0) return redirectStep;
  if (SHELL_VALUE_FLAGS.has(token)) return 2;
  return token.startsWith("-") || token.startsWith("+") ? 1 : 0;
}

function findOperand(tokens: readonly string[], index: number): string | undefined {
  const token = tokens[index];
  return token !== undefined && !SHELL_SEPARATORS.has(token) ? token : undefined;
}

function getRedirectStep(token: string): number {
  if (!REDIRECT_TOKEN.test(token)) return 0;
  return INLINE_DESCRIPTOR_REDIRECT.test(token) ? 1 : 2;
}

function findHereStringArg(tokens: readonly string[], start: number): string | undefined {
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i] ?? "";
    if (SHELL_SEPARATORS.has(token)) return undefined;
    if (token.endsWith("<<<")) return findOperand(tokens, i + 1);
  }
  return undefined;
}

function findPipedStage(tokens: readonly string[], shellIndex: number): string | undefined {
  let pipeIndex = shellIndex - 1;
  while (pipeIndex >= 0 && !SHELL_SEPARATORS.has(tokens[pipeIndex] ?? "")) {
    pipeIndex--;
  }
  if (tokens[pipeIndex] !== "|") return undefined;
  let stageStart = pipeIndex - 1;
  while (stageStart >= 0 && !SHELL_SEPARATORS.has(tokens[stageStart] ?? "")) {
    stageStart--;
  }
  const stage = tokens.slice(stageStart + 1, pipeIndex);
  return stage.length > 1 ? stage.slice(1).join(" ") : undefined;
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
  for (let i = 0; i < command.length; i++) {
    if (command[i] === "\\") {
      i++;
      continue;
    }
    if (command[i] === "'") {
      const closeQuote = command.indexOf("'", i + 1);
      if (closeQuote === -1) break;
      i = closeQuote;
      continue;
    }
    const match = findSubstitutionAt(command, i);
    if (match !== undefined) {
      if (match.inner.trim() !== "") found.push(match.inner);
      i = match.nextIndex;
    }
  }
  return found;
}

function findSubstitutionAt(
  command: string,
  index: number,
): { inner: string; nextIndex: number } | undefined {
  const current = command[index];
  if ((current === "$" || current === "<" || current === ">") && command[index + 1] === "(") {
    const end = findClosingParenthesis(command, index + 2);
    return end === -1 ? undefined : { inner: command.slice(index + 2, end), nextIndex: index };
  }
  if (current === "`") {
    const end = findClosingBacktick(command, index + 1);
    return end === -1 ? undefined : { inner: command.slice(index + 1, end), nextIndex: end };
  }
  return undefined;
}

function findClosingParenthesis(command: string, start: number): number {
  let balance = 1;
  for (let i = start; i < command.length; i++) {
    const current = command[i];
    if (current === "\\") {
      i++;
      continue;
    }
    if (current === "'") {
      const closeQuote = command.indexOf("'", i + 1);
      if (closeQuote === -1) return -1;
      i = closeQuote;
      continue;
    }
    if (current === "(") balance++;
    else if (current === ")") {
      balance--;
      if (balance === 0) return i;
    }
  }
  return -1;
}

function findClosingBacktick(command: string, start: number): number {
  for (let i = start; i < command.length; i++) {
    if (command[i] === "\\") {
      i++;
      continue;
    }
    if (command[i] === "`") return i;
  }
  return -1;
}

function unquoteToken(token: string): string {
  if (SHELL_SEPARATORS.has(token) || REDIRECT_TOKEN.test(token)) return token;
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
    if (hasGitForcePush(tokens, i + 1)) return true;
  }
  return false;
}

function hasGitForcePush(tokens: readonly string[], start: number): boolean {
  let forceRemoteOption = false;
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === undefined || SHELL_SEPARATORS.has(token)) return false;
    const configOption = findGitConfigOption(tokens, i);
    if (configOption !== undefined) {
      if (isAliasGitOption(configOption.value)) return true;
      if (isForceRemoteGitOption(configOption.value)) forceRemoteOption = true;
      i += configOption.step - 1;
      continue;
    }
    const step = getGitPrefixStep(token);
    if (step > 0) {
      i += step - 1;
      continue;
    }
    if (token !== "push") return false;
    return forceRemoteOption || pushSegmentIsForce(tokens, i + 1);
  }
  return false;
}

function findGitConfigOption(
  tokens: readonly string[],
  index: number,
): { value: string; step: number } | undefined {
  const token = tokens[index] ?? "";
  if (token === "-c") return { value: tokens[index + 1] ?? "", step: 2 };
  if (token.startsWith("-c") && token.length > 2) return { value: token.slice(2), step: 1 };
  return undefined;
}

function getGitPrefixStep(token: string): number {
  const redirectStep = getRedirectStep(token);
  if (redirectStep > 0) return redirectStep;
  if (GIT_VALUE_FLAGS.has(token)) return 2;
  return token.startsWith("-") ? 1 : 0;
}

function isAliasGitOption(optionValue: string): boolean {
  return /^alias\./i.test(optionValue.trim());
}

function isForceRemoteGitOption(optionValue: string): boolean {
  const trimmed = optionValue.trim();
  return (
    /^remote\.[^=]+\.mirror(?:\s*=\s*(?:true|yes|on|1))?$/i.test(trimmed) ||
    /^remote\.[^=]+\.push\s*=\s*\+/i.test(trimmed)
  );
}

function pushSegmentIsForce(tokens: readonly string[], start: number): boolean {
  for (let i = start; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === undefined || SHELL_SEPARATORS.has(token)) return false;
    const redirectStep = getRedirectStep(token);
    if (redirectStep > 0) {
      i += redirectStep - 1;
      continue;
    }
    if (token === "--") continue;
    if (isForcePushToken(token)) return true;
  }
  return false;
}

function isForcePushToken(token: string): boolean {
  if (token.startsWith("--forc") || token.startsWith("--mirr")) return true;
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
  const targetPath = resolveTargetPath(root, home, rawPath);
  const fullPath = resolveRealPath(targetPath);
  const secret = secretFileReason(home, targetPath, fullPath);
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

function resolveTargetPath(root: string, home: string, rawPath: string): string {
  return rawPath === "~"
    ? resolve(home)
    : rawPath.startsWith("~/") || rawPath.startsWith("~\\")
      ? resolve(home, rawPath.slice(2))
      : isAbsolute(rawPath)
        ? resolve(rawPath)
        : resolve(root, rawPath);
}

export function resolveRealPath(target: string): string {
  try {
    if (existsSync(target)) return realpathSync(target);
    const parent = dirname(target);
    return existsSync(parent) ? join(realpathSync(parent), basename(target)) : target;
  } catch {
    return target;
  }
}

function secretFileReason(home: string, targetPath: string, fullPath: string): string | undefined {
  const lowerHome = toPosix(resolveRealPath(resolve(home)))
    .replace(/\/+$/, "")
    .toLowerCase();
  for (const candidate of [targetPath, fullPath]) {
    const lowerCandidate = toPosix(candidate).toLowerCase();
    for (const folder of CREDENTIAL_DIRS) {
      const prefix = `${lowerHome}/${folder.toLowerCase()}`;
      if (lowerCandidate === prefix || lowerCandidate.startsWith(`${prefix}/`)) {
        return `Access to ~/${folder} is blocked by Tavola guardrails.`;
      }
    }
  }
  for (const candidate of [targetPath, fullPath]) {
    const name = basename(toPosix(candidate));
    if (isSecretName(name)) {
      return `Access to secret or key file ${name} is blocked by Tavola guardrails.`;
    }
  }
  return undefined;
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
