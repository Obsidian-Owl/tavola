#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { checkCalm } from "./calm.ts";
import { checkCommits } from "./commits.ts";
import { type FactoryConfig, loadConfig } from "./config.ts";
import { loadFeatures } from "./features.ts";
import { readText } from "./files.ts";
import { type Lexicon, loadLexicon } from "./lexicon.ts";
import {
  BASELINE_PATH,
  checkNames,
  checkPlanNames,
  checkRatchet,
  findSymbols,
  isBrokenSchema,
  listFiles,
  loadBaseline,
  type NameProblem,
  type RatchetBaseline,
  renderProblem,
  type SymbolRow,
  withoutBaseline,
  writeBaseline,
} from "./names.ts";
import { changedFiles } from "./git.ts";
import {
  fitMutationSet,
  isMutationSet,
  type MutationSet,
  findTreeChanges,
  listMutationFiles,
  MUTATION_SETS,
  renderStrykerRun,
  runStryker,
} from "./mutation.ts";
import { type GitHubApi, restApi } from "./github.ts";
import { checkGoalTracker, GOAL_TRACKER, loadGoalInputs, renderGoalTracker } from "./goals.ts";
import { editBlockReason, guardScenarioTests } from "./guard.ts";
import { findEditedPaths } from "./hook-input.ts";
import { checkPullRequestBody } from "./pull-request-body.ts";
import { quoteProblems } from "./quotes.ts";
import { checkRedFirst } from "./red-first.ts";
import {
  checkFindings,
  assertRepository,
  assertRunId,
  assertSha,
  failureNote,
  parseOutput,
  postReview,
  readBundle,
  renderReview,
  reviewRequested,
  type ReviewPost,
  secretPatterns,
  writeBundle,
} from "./review.ts";
import { checkCodeowners, classify, renderCodeowners } from "./risk.ts";
import { findSkips } from "./skips.ts";
import { buildTrace, traceMarkdown } from "./trace.ts";
import { checkUserDocs, USER_DOCS, writeUserDocs } from "./user-docs.ts";

export interface RunResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}

interface Options {
  readonly base: string | undefined;
  readonly head: string | undefined;
  readonly rev: string | undefined;
  readonly file: string | undefined;
  readonly bundle: string | undefined;
  readonly out: string | undefined;
  readonly requestRun: string | undefined;
  readonly json: boolean;
  /** The term of `names TERM`. */
  readonly term: string | undefined;
  readonly commits: boolean;
  readonly ratchet: boolean;
  readonly hook: boolean;
  readonly plan: string | undefined;
  readonly write: boolean;
  readonly dryRun: boolean;
  readonly stdin: string | undefined;
  /** The test set of `mutation`. */
  readonly set: string | undefined;
  /** The most mutants that `mutation --set all` runs before it falls back to the unit set. */
  readonly cap: string | undefined;
  /** The time limit of a `mutation` run, in minutes. */
  readonly minutes: string | undefined;
}

/** Input that the command reads from outside its arguments. */
export interface RunInput {
  readonly stdin?: string;
  /** The GitHub API. Tests pass a fake; by default the review commands use GH_TOKEN. */
  readonly api?: GitHubApi;
  readonly env?: Readonly<Record<string, string | undefined>>;
}

type Handler = (root: string, config: FactoryConfig, options: Options) => RunResult;

const USAGE = `Usage: factory <command> [options]

Commands:
  check [--base REF]        Trace matrix, skipped tests, CALM conformance, CODEOWNERS;
                            with --base, also the scenario test guard
  trace                     Print the trace matrix as a Markdown table
  goals                     Write the goal tracker page from the traceability table, pins §11,
                            the experiments, the goal results and the parser cases
  user-docs                 Write the user docs to docs/user from the schemas, the rule registry,
                            the requirement tables and the cases
  red-first --base REF      Run the tests of each red commit at that commit; expect failure
  risk --base REF [--head REF] [--json]
                            Print the risk class of the changes from REF to HEAD
  quotes --file FILE [--rev REF]
                            Check that each review finding's quote is in its file at REF;
                            FILE "-" reads the findings from standard input
  codeowners [--write]      Print or write .github/CODEOWNERS from the risk classes
  pr-body --file FILE       Check the layout of a pull request body
  calm                      Check the workspace package graph against the CALM model
  names [TERM] [--ratchet] [--write] [--commits --base REF] [--plan FILE] [--hook]
                            Check names against docs/factory/names.md. TERM lists each symbol
                            that uses the term. --ratchet fails only faults above the baseline;
                            --write writes the baseline. --hook is the PostToolUse hook.
  edit-guard [--base REF] [--json]
                            Hook for Claude Code, Codex, OpenCode and Antigravity: block an edit
                            to a frozen scenario test. Reads the hook JSON on standard input.
                            Exit 2 blocks. With --json, exit 0 and print the decision as JSON.
  review-bundle --head SHA --out DIR [--request-run ID]
                            Copy the changed files of the open pull request at SHA into DIR.
                            With --request-run, first check that the request job of that
                            workflow run passed. Needs GITHUB_REPOSITORY and GH_TOKEN.
  review-scan --file FILE   Fail when the review output matches a secret pattern
  mutation [--set unit|all|cases] [--cap N] [--minutes N] [--base REF | --file FILE]
                            Run Stryker with a test set (default unit), on the source files of
                            the set changed from REF, one FILE or all files. The cases set
                            mutates core and assets, and runs only the conformance cases.
                            --minutes stops Stryker at N minutes and scores the tested mutants.
                            With --cap, the all set over N mutants runs the unit set instead.
                            Print the score table. Exit 0 for any score.
  review-post --bundle DIR --file FILE [--dry-run]
                            Check the review output against the bundle and post one
                            COMMENT review. Needs GH_TOKEN unless --dry-run.`;

class UsageError extends Error {}

const COMMANDS: Readonly<Record<string, Handler>> = {
  check(root, config, options) {
    const features = loadFeatures(root, config.featuresDir);
    const calm = checkCalm(root, config);
    const guard =
      options.base === undefined ? [] : guardScenarioTests(root, config, features, options.base);
    const problems = [
      ...buildTrace(root, config, features).problems,
      ...findSkips(root, config.testFiles),
      ...calm.errors,
      ...checkCodeowners(root, config, config.codeOwner),
      ...checkGoalTracker(root),
      ...checkUserDocs(root),
      ...guard,
    ];
    return report(
      problems,
      calm.warnings,
      `factory check: ${features.length} feature(s), 0 problems`,
    );
  },
  goals(root) {
    const page = renderGoalTracker(loadGoalInputs(root));
    writeFileSync(join(root, GOAL_TRACKER), page);
    return { code: 0, stdout: `factory goals: wrote ${GOAL_TRACKER}\n`, stderr: "" };
  },
  "user-docs"(root) {
    try {
      const count = writeUserDocs(root);
      return {
        code: 0,
        stdout: `factory user-docs: wrote ${count} page(s) to ${USER_DOCS}\n`,
        stderr: "",
      };
    } catch (error) {
      return report([error instanceof Error ? error.message : String(error)], [], "");
    }
  },
  trace(root, config) {
    const trace = buildTrace(root, config, loadFeatures(root, config.featuresDir));
    return report(trace.problems, [], traceMarkdown(trace.rows).trimEnd());
  },
  "red-first"(root, config, options) {
    const features = loadFeatures(root, config.featuresDir);
    const result = checkRedFirst(root, config, features, needBase("red-first", options));
    const lines = result.runs.map(
      (redRun) =>
        `${redRun.commit} layer ${redRun.layer}: exit ${redRun.exitCode}: ${redRun.command}`,
    );
    lines.push(`red-first: ${result.runs.length} run(s), 0 problems`);
    return report(result.problems, [], lines.join("\n"));
  },
  risk(root, config, options) {
    const files = changedFiles(root, needBase("risk", options), options.head ?? "HEAD");
    const result = classify(config, files);
    const text = options.json
      ? JSON.stringify(result, null, 2)
      : [
          `Risk class: ${result.riskClass}`,
          ...(["high", "medium", "low"] as const).map(
            (riskClass) => `${riskClass}: ${result.files[riskClass].join(", ") || "none"}`,
          ),
        ].join("\n");
    return { code: 0, stdout: `${text}\n`, stderr: "" };
  },
  codeowners(root, config, options) {
    const text = renderCodeowners(config, config.codeOwner);
    if (!options.write) return { code: 0, stdout: text, stderr: "" };
    mkdirSync(join(root, ".github"), { recursive: true });
    writeFileSync(join(root, ".github/CODEOWNERS"), text);
    return { code: 0, stdout: "wrote .github/CODEOWNERS\n", stderr: "" };
  },
  "pr-body"(root, _config, options) {
    if (options.file === undefined) throw new UsageError("pr-body needs --file FILE");
    const body = readText(root, options.file);
    if (body === undefined) throw new UsageError(`${options.file} does not exist`);
    return report(checkPullRequestBody(body), [], "pr-body: the layout is complete");
  },
  quotes(root, _config, options) {
    if (options.file === undefined) throw new UsageError("quotes needs --file FILE");
    const text = options.file === "-" ? options.stdin : readText(root, options.file);
    const findings: unknown = JSON.parse(text ?? "null");
    if (!Array.isArray(findings)) throw new UsageError(`${options.file} is not a JSON array`);
    const rev = options.rev ?? "HEAD";
    if (rev !== "HEAD" && !/^[0-9a-f]{40}$/.test(rev)) {
      throw new UsageError("--rev must be HEAD or a full commit SHA");
    }
    return report(
      quoteProblems(root, findings, rev),
      [],
      `quotes: ${findings.length} finding(s), each quote found at ${rev}`,
    );
  },
  "edit-guard"(root, config, options) {
    const features = loadFeatures(root, config.featuresDir);
    const base = options.base ?? "origin/main";
    const paths = findEditedPaths(root, options.stdin ?? "{}");
    const reasons: string[] = [];
    for (const edited of paths) {
      const reason = editBlockReason(root, features, base, edited.path);
      if (reason !== undefined) reasons.push(reason);
    }
    if (options.json) {
      const decision = reasons.length === 0 ? {} : { decision: "deny", reason: reasons.join("\n") };
      return { code: 0, stdout: `${JSON.stringify(decision)}\n`, stderr: "" };
    }
    if (reasons.length === 0) return { code: 0, stdout: "", stderr: "" };
    return { code: 2, stdout: "", stderr: `${reasons.join("\n")}\n` };
  },
  names(root, config, options) {
    if (options.commits) {
      return reportNames(checkCommits(root, config, needBase("names --commits", options)));
    }
    const lexicon = loadLexicon(root);
    if (options.plan !== undefined) return reportNames(checkPlan(root, lexicon, options.plan));
    if (options.term !== undefined) return listSymbols(findSymbols(root, config, options.term));
    if (options.hook) return namesHook(root, config, lexicon, options.stdin);
    const problems = checkNames(root, config, lexicon);
    if (options.write) {
      writeBaseline(root, problems);
      return {
        code: 0,
        stdout: `wrote ${BASELINE_PATH}: ${problems.length} fault(s)\n`,
        stderr: "",
      };
    }
    if (options.ratchet) return ratchetResult(problems, loadBaseline(root));
    return reportNames(problems);
  },
  calm(root, config) {
    const calm = checkCalm(root, config);
    return report(calm.errors, calm.warnings, "calm: the package graph matches the model");
  },
  mutation(root, _config, options) {
    const asked = options.set ?? "unit";
    if (!isMutationSet(asked))
      throw new UsageError(`unknown set "${asked}": use unit, all or cases`);
    const { cap, minutes } = toMutationLimits(options);
    // One deadline covers the dry run that counts the mutants for the cap and the scored run.
    const limit =
      minutes === undefined ? undefined : { minutes, endsAt: Date.now() + minutes * 60_000 };
    const files = listFilesWithGit(root, options, asked);
    if (!Array.isArray(files)) return files;
    if (files.length === 0) {
      return {
        code: 0,
        stdout:
          "No core parser file changed, so no mutant ran. SL-58 adds packages/core/src/yaml/.\n",
        stderr: "",
      };
    }
    const { set, note, timedOut } = fitMutationSet(root, asked, cap, files, limit);
    if (timedOut) return { code: 0, stdout: note, stderr: "" };
    const before = guardInPlace(
      root,
      set,
      "commit or stash these changes first, or restore a mutant that a stopped run left with git checkout",
    );
    if (before !== undefined) return before;
    const stryker = runStryker(root, set, files, limit);
    const after = guardInPlace(
      root,
      set,
      "Stryker left these changes: restore them with git checkout",
    );
    if (after !== undefined) return after;
    if (stryker === undefined) {
      return { code: 1, stdout: "", stderr: "mutation: Stryker failed\n" };
    }
    return { code: 0, stdout: `${note}${renderStrykerRun(stryker, set)}`, stderr: "" };
  },
};

/** The mutant cap and the time limit of `mutation`, each `undefined` when not given. */
function toMutationLimits(options: Options): {
  cap: number | undefined;
  minutes: number | undefined;
} {
  const cap = options.cap === undefined ? undefined : Number(options.cap);
  if (cap !== undefined && !(Number.isInteger(cap) && cap > 0)) {
    throw new UsageError(`--cap needs a positive whole number, not "${options.cap}"`);
  }
  const minutes = options.minutes === undefined ? undefined : Number(options.minutes);
  if (minutes !== undefined && !(Number.isFinite(minutes) && minutes > 0)) {
    throw new UsageError(`--minutes needs a positive number of minutes, not "${options.minutes}"`);
  }
  return { cap, minutes };
}

/** The files to mutate, or a plain message when git cannot list them. */
function listFilesWithGit(
  root: string,
  options: { readonly base?: string | undefined; readonly file?: string | undefined },
  set: MutationSet,
): string[] | RunResult {
  try {
    return listMutationFiles(root, options, set);
  } catch {
    return { code: 1, stdout: "", stderr: "mutation: git could not list the files to mutate\n" };
  }
}

/** A set that mutates the source in place stops on a change to the tree before or after the run. */
function guardInPlace(root: string, set: MutationSet, action: string): RunResult | undefined {
  if (!MUTATION_SETS[set].inPlace) return undefined;
  let paths: string[];
  try {
    paths = findTreeChanges(root);
  } catch {
    return { code: 1, stdout: "", stderr: `mutation: the ${set} set needs git status to run\n` };
  }
  if (paths.length === 0) return undefined;
  return {
    code: 1,
    stdout: "",
    stderr: `mutation: the ${set} set mutates the source in place, so ${action}: ${paths.join(", ")}\n`,
  };
}

/** Runs one factory command in the repository at `root`. */
export function run(argv: readonly string[], root: string, input: RunInput = {}): RunResult {
  const parsed = parse(argv, input);
  if ("code" in parsed) return parsed;
  const handler = COMMANDS[parsed.command];
  if (handler === undefined) return usageError(`unknown command "${parsed.command}"`);
  try {
    return handler(root, loadConfig(root), parsed.options);
  } catch (error) {
    if (error instanceof UsageError) return usageError(error.message);
    throw error;
  }
}

/** Runs any factory command, including the review commands that call GitHub. */
export async function runAsync(
  argv: readonly string[],
  root: string,
  input: RunInput = {},
): Promise<RunResult> {
  const parsed = parse(argv, input);
  if ("code" in parsed) return parsed;
  const handler = ASYNC_COMMANDS[parsed.command];
  if (handler === undefined) return run(argv, root, input);
  const env = input.env ?? process.env;
  const api = (): GitHubApi => input.api ?? restApi(needEnv(env, "GH_TOKEN"));
  try {
    return await handler({ root, options: parsed.options, env, api });
  } catch (error) {
    if (error instanceof UsageError) return usageError(error.message);
    throw error;
  }
}

function parse(
  argv: readonly string[],
  input: RunInput,
): { command: string; options: Options } | RunResult {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      base: { type: "string" },
      head: { type: "string" },
      rev: { type: "string" },
      file: { type: "string" },
      bundle: { type: "string" },
      out: { type: "string" },
      "request-run": { type: "string" },
      json: { type: "boolean", default: false },
      commits: { type: "boolean", default: false },
      ratchet: { type: "boolean", default: false },
      hook: { type: "boolean", default: false },
      plan: { type: "string" },
      write: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
      set: { type: "string" },
      cap: { type: "string" },
      minutes: { type: "string" },
      help: { type: "boolean", default: false },
    },
  });
  const command = positionals[0];
  if (command === undefined) return { code: 2, stdout: `${USAGE}\n`, stderr: "" };
  if (values.help) return { code: 0, stdout: `${USAGE}\n`, stderr: "" };
  return {
    command,
    options: {
      base: values.base,
      head: values.head,
      rev: values.rev,
      file: values.file,
      bundle: values.bundle,
      out: values.out,
      requestRun: values["request-run"],
      json: values.json,
      term: positionals[1],
      commits: values.commits,
      ratchet: values.ratchet,
      hook: values.hook,
      plan: values.plan,
      write: values.write,
      dryRun: values["dry-run"],
      stdin: input.stdin,
      set: values.set,
      cap: values.cap,
      minutes: values.minutes,
    },
  };
}

interface AsyncContext {
  readonly root: string;
  readonly options: Options;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly api: () => GitHubApi;
}

const ASYNC_COMMANDS: Readonly<Record<string, (context: AsyncContext) => Promise<RunResult>>> = {
  async "review-bundle"({ root, options, env, api }) {
    if (options.head === undefined || options.out === undefined) {
      throw new UsageError("review-bundle needs --head SHA and --out DIR");
    }
    const head = usage(() => assertSha(options.head ?? "", "--head"));
    const repository = usage(() => assertRepository(needEnv(env, "GITHUB_REPOSITORY")));
    const out = resolve(root, options.out);
    const github = api();
    if (options.requestRun !== undefined) {
      const runId = usage(() => assertRunId(options.requestRun ?? ""));
      if (!(await reviewRequested(github, repository, runId))) {
        const skip = { run: false, reason: "the triggering run did not request a review" };
        return { code: 0, stdout: `${JSON.stringify(skip)}\n`, stderr: "" };
      }
    }
    const result = await writeBundle(github, loadConfig(root), repository, head, out);
    return { code: 0, stdout: `${JSON.stringify(result)}\n`, stderr: "" };
  },
  async "review-scan"({ root, options }) {
    const text = readFileSync(resolve(root, needFile("review-scan", options)), "utf8");
    const names = secretPatterns(text);
    return report(
      names.map((name) => `withheld: the text matches the ${name} pattern`),
      [],
      "review-scan: no secret patterns",
    );
  },
  async "review-post"({ root, options, env, api }) {
    if (options.bundle === undefined) throw new UsageError("review-post needs --bundle DIR");
    const dir = resolve(root, options.bundle);
    const { meta, files } = readBundle(dir);
    const file = resolve(root, needFile("review-post", options));
    const runUrl = runLink(env);
    if (!existsSync(file)) {
      const reason = "the panel job produced no output";
      await postReview(api(), meta, failureNote(meta, reason, runUrl));
      return report([reason], [], "");
    }
    const text = readFileSync(file, "utf8");
    const review = parseOutput(text);
    const leaks = secretPatterns(
      typeof review === "string" ? text : `${text}\n${JSON.stringify(review)}`,
    );
    let post: ReviewPost;
    let problems: string[] = [];
    if (leaks.length > 0) {
      problems = leaks.map((name) => `withheld: the text matches the ${name} pattern`);
      post = failureNote(
        meta,
        "the review output matched a secret pattern, so it was withheld",
        runUrl,
      );
    } else if (typeof review === "string") {
      problems = [review];
      post = failureNote(meta, review, runUrl);
    } else {
      post = renderReview(meta, review, checkFindings(dir, files, review.findings));
    }
    if (options.dryRun) {
      const preview = [
        post.body,
        ...post.comments.map((comment) => `--- ${comment.path}:${comment.line}\n${comment.body}`),
      ];
      return {
        code: problems.length > 0 ? 1 : 0,
        stdout: `${preview.join("\n\n")}\n`,
        stderr: errorLines(problems),
      };
    }
    await postReview(api(), meta, post);
    return report(problems, [], `review-post: posted a review on pull request ${meta.pullRequest}`);
  },
};

/** The link to this workflow run, from the variables that GitHub Actions sets. */
function runLink(env: Readonly<Record<string, string | undefined>>): string | undefined {
  const server = env["GITHUB_SERVER_URL"];
  const repository = env["GITHUB_REPOSITORY"];
  const id = env["GITHUB_RUN_ID"];
  if (server === undefined || repository === undefined || id === undefined) return undefined;
  if (!/^https:\/\/[\w.-]+$/.test(server) || !/^\d+$/.test(id)) return undefined;
  return `${server}/${assertRepository(repository)}/actions/runs/${id}`;
}

function needFile(command: string, options: Options): string {
  if (options.file === undefined) throw new UsageError(`${command} needs --file FILE`);
  return options.file;
}

function needEnv(env: Readonly<Record<string, string | undefined>>, name: string): string {
  const value = env[name];
  if (value === undefined || value === "") throw new UsageError(`${name} is not set`);
  return value;
}

function usage<T>(check: () => T): T {
  try {
    return check();
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

function errorLines(messages: readonly string[]): string {
  return messages.length === 0
    ? ""
    : `${messages.map((message) => `error: ${message}`).join("\n")}\n`;
}

function reportNames(problems: readonly NameProblem[]): RunResult {
  const summary = `factory names: ${problems.length} fault(s)\n`;
  if (problems.length === 0) return { code: 0, stdout: summary, stderr: "" };
  return {
    code: 1,
    stdout: problems.map((problem) => `${renderProblem(problem)}\n`).join(""),
    stderr: summary,
  };
}

function listSymbols(rows: readonly SymbolRow[]): RunResult {
  const lines = rows.map((row) => `${row.kind} ${row.name} ${row.file}:${row.line}\n`);
  return { code: 0, stdout: lines.join(""), stderr: "" };
}

function ratchetResult(problems: readonly NameProblem[], baseline: RatchetBaseline): RunResult {
  const result = checkRatchet(problems, baseline);
  const advice = result.advice.map((line) => `${line}\n`).join("");
  if (result.failures.length === 0) {
    return {
      code: 0,
      stdout: `factory names: ${problems.length} fault(s), none above the baseline\n${advice}`,
      stderr: "",
    };
  }
  const lines = result.failures.map((problem) => `${renderProblem(problem)}\n`).join("");
  const summary = `factory names: ${result.failures.length} new fault(s) above the baseline in ${BASELINE_PATH}\n`;
  return { code: 1, stdout: lines + advice, stderr: summary };
}

/**
 * The Claude Code PostToolUse hook: checks the edited file only, and skips the faults of the
 * baseline. Exit 2 gives the faults to the agent on standard error.
 */
function namesHook(
  root: string,
  config: FactoryConfig,
  lexicon: Lexicon,
  stdin: string | undefined,
): RunResult {
  const edited = findEditedPaths(root, stdin ?? "{}").filter((entry) => !entry.deleted);
  if (edited.length === 0) return { code: 0, stdout: "", stderr: "" };
  const listed = new Set(listFiles(root, config));
  const files = edited
    .map((entry) => entry.path)
    .filter((file) => listed.has(file) && !isBrokenSchema(root, file));
  const problems = withoutBaseline(checkNames(root, config, lexicon, files), loadBaseline(root));
  if (problems.length === 0) return { code: 0, stdout: "", stderr: "" };
  return {
    code: 2,
    stdout: "",
    stderr: problems.map((problem) => `${renderProblem(problem)}\n`).join(""),
  };
}

/** The plan Names check. A plan that does not exist, or that has no Names table, is a usage error. */
function checkPlan(root: string, lexicon: Lexicon, plan: string): NameProblem[] {
  try {
    return checkPlanNames(root, lexicon, toRepositoryFile(root, plan));
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}

/** A path from a hook or a command line, relative to the repository root. */
function toRepositoryFile(root: string, path: string): string {
  return isAbsolute(path) ? relative(root, path) : path;
}

function needBase(command: string, options: Options): string {
  if (options.base === undefined) throw new UsageError(`${command} needs --base REF`);
  return options.base;
}

function usageError(message: string): RunResult {
  return { code: 2, stdout: "", stderr: `${message}\n\n${USAGE}\n` };
}

function report(problems: readonly string[], warnings: readonly string[], ok: string): RunResult {
  const warn = warnings.map((warning) => `warning: ${warning}`);
  if (problems.length > 0) {
    const lines = [...problems.map((problem) => `error: ${problem}`), ...warn];
    return { code: 1, stdout: "", stderr: `${lines.join("\n")}\n` };
  }
  return { code: 0, stdout: `${ok}\n`, stderr: warn.length > 0 ? `${warn.join("\n")}\n` : "" };
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const readsStdin = argv[0] === "edit-guard" || argv.includes("-") || argv.includes("--hook");
  const stdin = readsStdin ? readFileSync(0, "utf8") : undefined;
  const result = await runAsync(argv, process.cwd(), stdin === undefined ? {} : { stdin });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
