#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative } from "node:path";
import { parseArgs } from "node:util";
import { checkCalm } from "./calm.ts";
import { type FactoryConfig, loadConfig } from "./config.ts";
import { loadFeatures } from "./features.ts";
import { readText } from "./files.ts";
import { field } from "./json.ts";
import { changedFiles } from "./git.ts";
import { editBlockReason, guardScenarioTests } from "./guard.ts";
import { checkPrBody } from "./prbody.ts";
import { quoteProblems } from "./quotes.ts";
import { checkRedFirst } from "./redfirst.ts";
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
  readonly json: boolean;
  readonly write: boolean;
  readonly stdin: string | undefined;
}

/** Input that the command reads from outside its arguments. */
export interface RunInput {
  readonly stdin?: string;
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
  pr-body --file FILE       Check the layout of a pull request body
  calm                      Check the workspace package graph against the CALM model
  edit-guard [--base REF]   Claude Code PreToolUse hook: block an edit to a frozen scenario
                            test. Reads the hook JSON on standard input. Exit 2 blocks.`;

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
  calm(root, config) {
    const calm = checkCalm(root, config);
    return report(calm.errors, calm.warnings, "calm: the package graph matches the model");
  },
};

/** Runs one factory command in the repository at `root`. */
export function run(argv: readonly string[], root: string, input: RunInput = {}): RunResult {
  const { values, positionals } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      base: { type: "string" },
      head: { type: "string" },
      rev: { type: "string" },
      file: { type: "string" },
      json: { type: "boolean", default: false },
      write: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  const command = positionals[0];
  if (command === undefined) return { code: 2, stdout: `${USAGE}\n`, stderr: "" };
  if (values.help) return { code: 0, stdout: `${USAGE}\n`, stderr: "" };
  const handler = COMMANDS[command];
  if (handler === undefined) return usageError(`unknown command "${command}"`);
  const options: Options = {
    base: values.base,
    head: values.head,
    rev: values.rev,
    file: values.file,
    json: values.json,
    write: values.write,
    stdin: input.stdin,
  };
  try {
    return handler(root, loadConfig(root), options);
  } catch (error) {
    if (error instanceof UsageError) return usageError(error.message);
    throw error;
  }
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
  const readsStdin = argv[0] === "edit-guard" || argv.includes("-");
  const stdin = readsStdin ? readFileSync(0, "utf8") : undefined;
  const result = run(argv, process.cwd(), stdin === undefined ? {} : { stdin });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  process.exitCode = result.code;
}
