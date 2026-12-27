// The EXP-01 runner (FR-004 to FR-006, FR-010). It runs each task 5 times for each agent, in a
// new folder with the Skill, then the repair loop, and appends one line to results.jsonl.
// Usage: node run.ts [--agent claude] [--agent codex] [--tasks N] [--attempts N] [--out results.jsonl] [--profile DIR] [--codex-effort LEVEL]
import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { checkFile, countErrors, type Diagnostic, formatAgent } from "./check.ts";
import { applyFixes, checkFix, machineFix } from "./fixes.ts";
import { checkMarkers, type IntendedMarker } from "./markers.ts";
import { findTrap } from "./traps.ts";

export interface Task {
  readonly id: string;
  readonly kind: "report" | "deck";
  readonly prompt: string;
  readonly blocks: readonly string[];
  readonly intendedSlides: readonly IntendedMarker[];
}

type AgentName = "claude" | "codex";

interface AgentReply {
  readonly sessionId?: string;
  readonly model?: string;
  readonly inputTokens?: number;
  readonly ok: boolean;
  readonly skillFiles?: readonly string[]; // Codex only: Skill files its commands named (a `$tavola` prompt injects SKILL.md without a read)
  readonly text: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const RATE_LIMIT = /rate.?limit|usage limit|too many requests|\b429\b|quota|limit reached|try again (?:later|in)/i;
const CALL_TIMEOUT_MS = 15 * 60 * 1000;
const RETRY_WAIT_MS = 15 * 60 * 1000;
const MAX_RETRIES = 8;
const REPAIR_ROUNDS = 3; // pins §10, repair rounds

export function readTasks(): Task[] {
  const folder = join(here, "tasks");
  return readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => JSON.parse(readFileSync(join(folder, name), "utf8")) as Task);
}

// With --profile DIR, each CLI runs with its own clean profile, signed in once by the project
// lead, so no user-level skills, instructions, MCP servers or hooks load (research row "Run folder").
let profileFolder: string | undefined;
let codexEffort: string | undefined;

export function agentEnv(command: string): NodeJS.ProcessEnv {
  if (profileFolder === undefined) {
    return process.env;
  }
  if (command === "claude") {
    return { ...process.env, CLAUDE_CONFIG_DIR: join(profileFolder, "claude") };
  }
  if (command === "codex") {
    const home = join(profileFolder, "home");
    mkdirSync(home, { recursive: true });
    return { ...process.env, CODEX_HOME: join(profileFolder, "codex"), HOME: home };
  }
  return process.env;
}

function call(command: string, args: string[], cwd: string): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: ["ignore", "pipe", "pipe"], env: agentEnv(command) });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    const timer = setTimeout(() => child.kill("SIGTERM"), CALL_TIMEOUT_MS);
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
  });
}

async function askClaude(prompt: string, cwd: string, sessionId?: string): Promise<AgentReply> {
  const args = ["-p", prompt, "--output-format", "json", "--setting-sources", "project,local", "--permission-mode", "acceptEdits", "--disallowedTools", "Bash", "WebFetch", "WebSearch", "Task"];
  if (sessionId !== undefined) {
    args.push("--resume", sessionId);
  }
  const result = await call("claude", args, cwd);
  try {
    const reply = JSON.parse(result.stdout) as { session_id?: string; is_error?: boolean; result?: string; usage?: { input_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number }; modelUsage?: Record<string, unknown> };
    const usage = reply.usage ?? {};
    return {
      sessionId: reply.session_id,
      model: Object.keys(reply.modelUsage ?? {}).join(","),
      inputTokens: (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0),
      ok: reply.is_error !== true && result.code === 0,
      text: `${reply.result ?? ""}\n${result.stderr}`,
    };
  } catch {
    return { ok: false, text: `${result.stdout}\n${result.stderr}` };
  }
}

async function askCodex(prompt: string, cwd: string, sessionId?: string): Promise<AgentReply> {
  const args = ["exec", "--json", "--sandbox", "workspace-write", "--skip-git-repo-check", "-C", cwd];
  if (codexEffort !== undefined) {
    args.push("-c", `model_reasoning_effort="${codexEffort}"`);
  }
  if (sessionId !== undefined) {
    args.push("resume", sessionId);
  }
  args.push(prompt);
  const result = await call("codex", args, cwd);
  let threadId: string | undefined;
  let model: string | undefined;
  let inputTokens = 0;
  let lastMessage = "";
  const skillFiles = [...new Set(result.stdout.match(/SKILL\.md|references\/[\w-]+\.md|assets\/[\w.-]+\.md/g) ?? [])].sort();
  let failed = result.code !== 0;
  for (const line of result.stdout.split("\n")) {
    if (line.trim() === "") {
      continue;
    }
    try {
      const event = JSON.parse(line) as { type?: string; thread_id?: string; model?: string; usage?: { input_tokens?: number; cached_input_tokens?: number }; item?: { type?: string; text?: string } };
      if (event.type === "item.completed" && event.item?.type === "agent_message" && typeof event.item.text === "string") {
        lastMessage = event.item.text;
      }
      if (event.type === "thread.started" && event.thread_id !== undefined) {
        threadId = event.thread_id;
      }
      if (typeof event.model === "string") {
        model = event.model;
      }
      if (event.type === "turn.completed") {
        inputTokens += event.usage?.input_tokens ?? 0;
      }
      if (event.type === "error" || event.type === "turn.failed") {
        failed = true;
      }
    } catch {
      // Not a JSON line.
    }
  }
  model ??= /^model:\s*(\S+)/m.exec(result.stderr)?.[1] ?? codexConfigModel() ?? codexHeaderModel(cwd);
  return { sessionId: threadId ?? sessionId, model, inputTokens, ok: !failed, skillFiles, text: `${lastMessage}\n${result.stderr.slice(-2000)}` };
}

let headerModel: string | undefined;

// `codex exec --json` does not name its model, so ask once without --json and read the header.
function codexHeaderModel(cwd: string): string | undefined {
  if (headerModel === undefined) {
    const args = ["exec", "--skip-git-repo-check", "-C", cwd];
    if (codexEffort !== undefined) {
      args.push("-c", `model_reasoning_effort="${codexEffort}"`);
    }
    const result = spawnSync("codex", [...args, "Reply with OK."], { encoding: "utf8", env: agentEnv("codex"), stdio: ["ignore", "pipe", "pipe"] });
    headerModel = /^model:\s*(\S+)/m.exec(`${result.stdout}\n${result.stderr}`)?.[1] ?? "unknown";
  }
  return headerModel;
}

function codexConfigModel(): string | undefined {
  const home = agentEnv("codex").CODEX_HOME ?? join(process.env.HOME ?? "", ".codex");
  const config = join(home, "config.toml");
  const model = existsSync(config) ? /^model\s*=\s*"([^"]+)"/m.exec(readFileSync(config, "utf8"))?.[1] : undefined;
  return model === undefined ? undefined : `${model} (config)`;
}

async function ask(agent: AgentName, prompt: string, cwd: string, sessionId: string | undefined, retries: { count: number }): Promise<AgentReply> {
  for (;;) {
    const reply = agent === "claude" ? await askClaude(prompt, cwd, sessionId) : await askCodex(prompt, cwd, sessionId);
    if (reply.ok || !RATE_LIMIT.test(reply.text) || retries.count >= MAX_RETRIES) {
      return reply;
    }
    retries.count += 1;
    process.stdout.write(`  rate limit; waiting ${RETRY_WAIT_MS / 60000} minutes (retry ${retries.count})\n`);
    await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS));
  }
}

function cliVersion(agent: AgentName): string {
  const result = spawnSync(agent, ["--version"], { encoding: "utf8", env: agentEnv(agent) });
  return (result.stdout || result.stderr || "unknown").trim();
}

function installSkill(agent: AgentName, folder: string, withScript: boolean): void {
  const target = join(folder, agent === "claude" ? ".claude/skills/tavola" : ".agents/skills/tavola");
  cpSync(join(here, "skill", "tavola"), target, { recursive: true, filter: (source) => withScript || !source.includes(`${join("tavola", "scripts")}`) });
}

function writtenFiles(folder: string): string[] {
  const found: string[] = [];
  const walk = (current: string) => {
    for (const name of readdirSync(current)) {
      const path = join(current, name);
      if (name === ".claude" || name === ".agents" || name === ".git" || name === ".codex") {
        continue;
      }
      if (statSync(path).isDirectory()) {
        walk(path);
      } else if (name.endsWith(".md")) {
        found.push(relative(folder, path));
      }
    }
  };
  walk(folder);
  return found;
}

function summarise(diagnostics: readonly Diagnostic[]) {
  return diagnostics.map((item) => ({ rule: item.rule, severity: item.severity, message: item.message }));
}

function draftPrompt(agent: AgentName, task: Task, file: string): string {
  // Codex names a skill with `$name` (research row "Skill install").
  const skill = agent === "codex" ? "Use the $tavola skill." : "Use the tavola skill.";
  return `${task.prompt}\n\n${skill} Write the whole document as one file named ${file} in the current folder. Do not create any other file. Do not run any command. When the file is written, stop.`;
}

function repairPrompt(file: string, report: string): string {
  return `The Tavola checker found these problems in ${file}:\n\n${report}\n\nRepair ${file}. Change only what the diagnostics need, and keep the content. Do not run any command. When the file is written, stop.`;
}

export async function runTask(agent: AgentName, task: Task, attempt: number, runsFolder: string): Promise<Record<string, unknown>> {
  const folder = join(runsFolder, agent, `${task.id}-${attempt}`);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  installSkill(agent, folder, false);
  // Codex finds repository skills only from the root of a Git repository, so each run folder is one.
  spawnSync("git", ["init", "-q"], { cwd: folder });
  const file = `${task.id}.tavola.md`;
  const options = task.kind === "deck" ? { profile: "deck" as const } : {};
  const retries = { count: 0 };
  const startedAt = new Date().toISOString();
  const reply = await ask(agent, draftPrompt(agent, task, file), folder, undefined, retries);
  const files = writtenFiles(folder);
  const base = { agent, cliVersion: cliVersion(agent), model: reply.model, taskId: task.id, kind: task.kind, attempt, sessionId: reply.sessionId, startedAt, inputTokens: reply.inputTokens, skillFiles: reply.skillFiles };
  if (files.length !== 1) {
    return { ...base, retries: retries.count, agentOk: reply.ok, files: files.length, valid: false, validAfterRepair: false, agentText: reply.text.slice(0, 2000) };
  }
  const path = join(folder, files[0] as string);
  const draftText = readFileSync(path, "utf8");
  const draft = checkFile(draftText, options);
  const fixChecks = draft.filter((item) => machineFix(item) !== undefined).map((item) => ({ ruleId: item.rule, source: "agent", ...checkFix(draftText, item, options) }));
  const markers = task.kind === "deck" ? checkMarkers(draftText, task.intendedSlides) : [];
  const rounds: Record<string, unknown>[] = [];
  repairFile: {
    let errors = countErrors(draft);
    if (errors === 0) {
      break repairFile;
    }
    // Round 0: --fix applies the machineApplicable fixes.
    const fixed = applyFixes(draftText, options);
    if (fixed.text !== draftText) {
      writeFileSync(path, fixed.text);
    }
    let current = checkFile(fixed.text, options);
    rounds.push({ round: 0, errorCount: countErrors(current), applied: fixed.applied.map((item) => item.rule), diagnostics: summarise(current) });
    errors = countErrors(current);
    let sessionId = reply.sessionId;
    for (let round = 1; round <= REPAIR_ROUNDS && errors > 0; round += 1) {
      const text = readFileSync(path, "utf8");
      const answer = await ask(agent, repairPrompt(file, formatAgent(text, current, file)), folder, sessionId, retries);
      sessionId = answer.sessionId ?? sessionId;
      const repaired = existsSync(path) ? readFileSync(path, "utf8") : "";
      current = checkFile(repaired, options);
      const count = countErrors(current);
      rounds.push({ round, errorCount: count, agentOk: answer.ok, diagnostics: summarise(current) });
      if (count >= errors) {
        break; // the round did not reduce the error count (FR-006)
      }
      errors = count;
    }
  }
  const finalText = existsSync(path) ? readFileSync(path, "utf8") : "";
  const final = checkFile(finalText, options);
  return {
    ...base,
    retries: retries.count,
    agentOk: reply.ok,
    files: 1,
    fileName: files[0],
    draftText,
    errorCount: countErrors(draft),
    diagnostics: summarise(draft),
    traps: findTrap(draftText, draft),
    markers,
    fixChecks,
    rounds,
    valid: countErrors(draft) === 0,
    validAfterRepair: countErrors(final) === 0,
    finalText: finalText === draftText ? undefined : finalText,
    agentText: reply.text.slice(0, 2000),
    codexEffort: agent === "codex" ? (codexEffort ?? "default") : undefined,
    finishedAt: new Date().toISOString(),
  };
}

function finished(out: string): Set<string> {
  const keys = new Set<string>();
  if (!existsSync(out)) {
    return keys;
  }
  for (const line of readFileSync(out, "utf8").split("\n")) {
    if (line.trim() !== "") {
      const row = JSON.parse(line) as { agent: string; taskId: string; attempt: number };
      keys.add(`${row.agent}/${row.taskId}/${row.attempt}`);
    }
  }
  return keys;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const valueOf = (flag: string, fallback: string) => (args.includes(flag) ? (args[args.indexOf(flag) + 1] as string) : fallback);
  const agents = args.flatMap((arg, index) => (args[index - 1] === "--agent" ? [arg as AgentName] : []));
  const chosen: AgentName[] = agents.length > 0 ? agents : ["claude", "codex"];
  const taskLimit = Number(valueOf("--tasks", "40"));
  const attempts = Number(valueOf("--attempts", "5"));
  const out = valueOf("--out", join(here, "results.jsonl"));
  // Outside any repository, so that no project instructions or skills of a parent folder load.
  const runsFolder = valueOf("--runs", join(tmpdir(), "tavola-exp01-runs"));
  if (args.includes("--profile")) {
    profileFolder = valueOf("--profile", "");
  }
  if (args.includes("--codex-effort")) {
    codexEffort = valueOf("--codex-effort", "");
  }
  const allTasks = readTasks();
  // A pilot takes reports and decks in turn, so a small run covers both kinds.
  const reports = allTasks.filter((task) => task.kind === "report");
  const decks = allTasks.filter((task) => task.kind === "deck");
  const ordered = reports.flatMap((task, index) => [task, decks[index]].filter((item): item is Task => item !== undefined));
  const tasks = ordered.slice(0, taskLimit);
  const done = finished(out);
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    for (const task of tasks) {
      for (const agent of chosen) {
        const key = `${agent}/${task.id}/${attempt}`;
        if (done.has(key)) {
          continue;
        }
        const started = Date.now();
        process.stdout.write(`${new Date().toISOString()} ${key}\n`);
        const row = await runTask(agent, task, attempt, runsFolder);
        appendFileSync(out, `${JSON.stringify(row)}\n`);
        process.stdout.write(`  valid ${String(row.valid)}, after repair ${String(row.validAfterRepair)}, ${Math.round((Date.now() - started) / 1000)} s\n`);
      }
    }
  }
}

if (process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
