#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { antigravityAgentProblems, writeAntigravityAgents } from "./agents.ts";
import { checkCalm } from "./calm.ts";
import { type FactoryConfig, loadConfig } from "./config.ts";
import { loadFeatures } from "./features.ts";
import { readText } from "./files.ts";
import { field } from "./json.ts";
import { changedFiles } from "./git.ts";
import { type GitHubApi, restApi } from "./github.ts";
import { antigravityBlockReason, editBlockReason, guardScenarioTests } from "./guard.ts";
import { checkPrBody } from "./prbody.ts";
import { quoteProblems } from "./quotes.ts";
import { checkRedFirst } from "./redfirst.ts";
import {
  checkFindings,
  checkRepository,
  checkRunId,
  checkSha,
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
import { classify, codeowners, codeownersProblems } from "./risk.ts";
import { findSkips } from "./skips.ts";
import { buildTrace, traceMarkdown } from "./trace.ts";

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
  readonly write: boolean;
  readonly dryRun: boolean;
  readonly stdin: string | undefined;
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
  red-first --base REF      Run the tests of each red commit at that commit; expect failure
  risk --base REF [--head REF] [--json]
                            Print the risk class of the changes from REF to HEAD
  quotes --file FILE [--rev REF]
                            Check that each review finding's quote is in its file at REF;
                            FILE "-" reads the findings from standard input
  codeowners [--write]      Print or write .github/CODEOWNERS from the risk classes
  agents [--write]          Check or write .agents/plugins/tavola-factory/agents from .claude/agents
  pr-body --file FILE       Check the layout of a pull request body
  calm                      Check the workspace package graph against the CALM model
  edit-guard [--base REF]   Claude Code PreToolUse hook: block an edit to a frozen scenario
                            test. Reads the hook JSON on standard input. Exit 2 blocks.
  antigravity-guard [--base REF]
                            Antigravity PreToolUse hook: block frozen scenario test edits,
                            secret or credential file access, and force pushes
                            (--force, --force-with-lease, --mirror, -f or a +refspec).
  review-bundle --head SHA --out DIR [--request-run ID]
                            Copy the changed files of the open pull request at SHA into DIR.
                            With --request-run, first check that the request job of that
                            workflow run passed. Needs GITHUB_REPOSITORY and GH_TOKEN.
  review-scan --file FILE   Fail when the review output matches a secret pattern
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
      ...codeownersProblems(root, config, config.codeOwner),
      ...antigravityAgentProblems(root),
      ...guard,
    ];
    return report(
      problems,
      calm.warnings,
      `factory check: ${features.length} feature(s), 0 problems`,
    );
  },
  trace(root, config) {
    const trace = buildTrace(root, config, loadFeatures(root, config.featuresDir));
    return report(trace.problems, [], traceMarkdown(trace.rows).trimEnd());
  },
  "red-first"(root, config, options) {
    const features = loadFeatures(root, config.featuresDir);
    const result = checkRedFirst(root, config, features, needBase("red-first", options));
    const lines = result.runs.map(
      (r) => `${r.commit} layer ${r.layer}: exit ${r.exitCode}: ${r.command}`,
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
            (c) => `${c}: ${result.files[c].join(", ") || "none"}`,
          ),
        ].join("\n");
    return { code: 0, stdout: `${text}\n`, stderr: "" };
  },
  codeowners(root, config, options) {
    const text = codeowners(config, config.codeOwner);
    if (!options.write) return { code: 0, stdout: text, stderr: "" };
    mkdirSync(join(root, ".github"), { recursive: true });
    writeFileSync(join(root, ".github/CODEOWNERS"), text);
    return { code: 0, stdout: "wrote .github/CODEOWNERS\n", stderr: "" };
  },
  agents(root, _config, options) {
    if (!options.write) {
      return report(
        antigravityAgentProblems(root),
        [],
        "agents: Antigravity subagents match .claude/agents",
      );
    }
    const count = writeAntigravityAgents(root);
    return {
      code: 0,
      stdout: `wrote ${count} agent(s) to .agents/plugins/tavola-factory/agents\n`,
      stderr: "",
    };
  },
  "pr-body"(root, _config, options) {
    if (options.file === undefined) throw new UsageError("pr-body needs --file FILE");
    const body = readText(root, options.file);
    if (body === undefined) throw new UsageError(`${options.file} does not exist`);
    return report(checkPrBody(body), [], "pr-body: the layout is complete");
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
    const input: unknown = JSON.parse(options.stdin ?? "{}");
    const path = field(field(input, "tool_input"), "file_path");
    if (typeof path !== "string") return { code: 0, stdout: "", stderr: "" };
    const file = isAbsolute(path) ? relative(root, path) : path;
    const features = loadFeatures(root, config.featuresDir);
    const reason = editBlockReason(root, features, options.base ?? "origin/main", file);
    return reason === undefined
      ? { code: 0, stdout: "", stderr: "" }
      : { code: 2, stdout: "", stderr: `${reason}\n` };
  },
  "antigravity-guard"(root, config, options) {
    let input: unknown;
    try {
      input = JSON.parse(options.stdin ?? "{}");
    } catch {
      const deny = { decision: "deny", reason: "Malformed PreToolUse hook JSON input." };
      return { code: 0, stdout: `${JSON.stringify(deny)}\n`, stderr: "" };
    }
    const features = loadFeatures(root, config.featuresDir);
    const reason = antigravityBlockReason(root, features, options.base ?? "origin/main", input);
    const out = reason === undefined ? { decision: "allow" } : { decision: "deny", reason };
    return { code: 0, stdout: `${JSON.stringify(out)}\n`, stderr: "" };
  },
  calm(root, config) {
    const calm = checkCalm(root, config);
    return report(calm.errors, calm.warnings, "calm: the package graph matches the model");
  },
};

/** Runs one factory command in the repository at `root`. */
export function run(argv: readonly string[], root: string, input: RunInput = {}): RunResult {
  const parsed = parse(argv, input);
  if ("code" in parsed) return parsed;
  const handler = COMMANDS[parsed.command === "agy-guard" ? "antigravity-guard" : parsed.command];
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
  const handler =
    ASYNC_COMMANDS[parsed.command === "agy-guard" ? "antigravity-guard" : parsed.command];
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
      write: { type: "boolean", default: false },
      "dry-run": { type: "boolean", default: false },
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
      write: values.write,
      dryRun: values["dry-run"],
      stdin: input.stdin,
    },
  };
}

interface AsyncContext {
  readonly root: string;
  readonly options: Options;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly api: () => GitHubApi;
}

const ASYNC_COMMANDS: Readonly<Record<string, (c: AsyncContext) => Promise<RunResult>>> = {
  async "review-bundle"({ root, options, env, api }) {
    if (options.head === undefined || options.out === undefined) {
      throw new UsageError("review-bundle needs --head SHA and --out DIR");
    }
    const head = usage(() => checkSha(options.head ?? "", "--head"));
    const repository = usage(() => checkRepository(needEnv(env, "GITHUB_REPOSITORY")));
    const out = resolve(root, options.out);
    const github = api();
    if (options.requestRun !== undefined) {
      const runId = usage(() => checkRunId(options.requestRun ?? ""));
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
      names.map((n) => `withheld: the text matches the ${n} pattern`),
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
      problems = leaks.map((n) => `withheld: the text matches the ${n} pattern`);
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
        ...post.comments.map((c) => `--- ${c.path}:${c.line}\n${c.body}`),
      ];
      return {
        code: problems.length > 0 ? 1 : 0,
        stdout: `${preview.join("\n\n")}\n`,
        stderr: errorLines(problems),
      };
    }
    await postReview(api(), meta, post);
    return report(problems, [], `review-post: posted a review on pull request ${meta.pr}`);
  },
};

/** The link to this workflow run, from the variables that GitHub Actions sets. */
function runLink(env: Readonly<Record<string, string | undefined>>): string | undefined {
  const server = env["GITHUB_SERVER_URL"];
  const repository = env["GITHUB_REPOSITORY"];
  const id = env["GITHUB_RUN_ID"];
  if (server === undefined || repository === undefined || id === undefined) return undefined;
  if (!/^https:\/\/[\w.-]+$/.test(server) || !/^\d+$/.test(id)) return undefined;
  return `${server}/${checkRepository(repository)}/actions/runs/${id}`;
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
  return messages.length === 0 ? "" : `${messages.map((m) => `error: ${m}`).join("\n")}\n`;
}

function needBase(command: string, options: Options): string {
  if (options.base === undefined) throw new UsageError(`${command} needs --base REF`);
  return options.base;
}

function usageError(message: string): RunResult {
  return { code: 2, stdout: "", stderr: `${message}\n\n${USAGE}\n` };
}

function report(problems: readonly string[], warnings: readonly string[], ok: string): RunResult {
  const warn = warnings.map((w) => `warning: ${w}`);
  if (problems.length > 0) {
    const lines = [...problems.map((p) => `error: ${p}`), ...warn];
    return { code: 1, stdout: "", stderr: `${lines.join("\n")}\n` };
  }
  return { code: 0, stdout: `${ok}\n`, stderr: warn.length > 0 ? `${warn.join("\n")}\n` : "" };
}

if (import.meta.main) {
  const argv = process.argv.slice(2);
  const readsStdin =
    argv[0] === "edit-guard" ||
    argv[0] === "antigravity-guard" ||
    argv[0] === "agy-guard" ||
    argv.includes("-");
  const stdin = readsStdin ? readFileSync(0, "utf8") : undefined;
  const result = await runAsync(argv, process.cwd(), stdin === undefined ? {} : { stdin });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
