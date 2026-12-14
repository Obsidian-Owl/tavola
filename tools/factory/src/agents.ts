import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readText } from "./files.ts";

const CLAUDE_AGENTS_DIR = ".claude/agents";
const ANTIGRAVITY_AGENTS_DIR = ".agents/plugins/tavola-factory/agents";

const TOOL_MAP: Readonly<Record<string, readonly string[]>> = {
  Read: ["read_file"],
  Grep: ["read_file"],
  Glob: ["read_file"],
  Edit: ["edit_file"],
  MultiEdit: ["edit_file"],
  Write: ["write_file"],
  Bash: ["run_command", "manage_task"],
  WebSearch: ["search_web"],
  WebFetch: ["search_web"],
};

const TOOL_ORDER = [
  "read_file",
  "edit_file",
  "write_file",
  "run_command",
  "manage_task",
  "search_web",
];

/** Builds each Antigravity subagent file from its canonical source in `.claude/agents/`. */
function buildAntigravityAgents(root: string): Map<string, string> {
  const sourceDirectory = join(root, CLAUDE_AGENTS_DIR);
  const generated = new Map<string, string>();
  if (!existsSync(sourceDirectory)) return generated;
  const files = readdirSync(sourceDirectory)
    .filter((fileName) => fileName.endsWith(".md"))
    .toSorted();
  for (const fileName of files) {
    const rawText = readText(root, `${CLAUDE_AGENTS_DIR}/${fileName}`);
    if (rawText !== undefined) generated.set(fileName, toAntigravityAgent(fileName, rawText));
  }
  return generated;
}

/** Writes `.agents/plugins/tavola-factory/agents/*.md` from `.claude/agents/*.md`. */
export function writeAntigravityAgents(root: string): number {
  const expected = buildAntigravityAgents(root);
  const targetDirectory = join(root, ANTIGRAVITY_AGENTS_DIR);
  mkdirSync(targetDirectory, { recursive: true });
  for (const existing of readdirSync(targetDirectory)) {
    if (existing.endsWith(".md") && !expected.has(existing)) {
      rmSync(join(targetDirectory, existing));
    }
  }
  for (const [fileName, content] of expected) {
    writeFileSync(join(targetDirectory, fileName), content);
  }
  return expected.size;
}

/** Reports any drift between `.claude/agents/*.md` and `.agents/plugins/tavola-factory/agents/*.md`. */
export function antigravityAgentProblems(root: string): string[] {
  const expected = buildAntigravityAgents(root);
  const problems: string[] = [];
  for (const [fileName, wanted] of expected) {
    const relativePath = `${ANTIGRAVITY_AGENTS_DIR}/${fileName}`;
    const actual = readText(root, relativePath);
    if (actual !== wanted) {
      problems.push(`${relativePath} is out of date; run 'mise run factory:agents'`);
    }
  }
  const targetDirectory = join(root, ANTIGRAVITY_AGENTS_DIR);
  if (existsSync(targetDirectory)) {
    for (const fileName of readdirSync(targetDirectory).toSorted()) {
      if (fileName.endsWith(".md") && !expected.has(fileName)) {
        problems.push(
          `${ANTIGRAVITY_AGENTS_DIR}/${fileName} has no source in ${CLAUDE_AGENTS_DIR}; run 'mise run factory:agents'`,
        );
      }
    }
  }
  return problems;
}

function toAntigravityAgent(fileName: string, rawText: string): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(rawText);
  if (match === null) throw new Error(`${CLAUDE_AGENTS_DIR}/${fileName} has no YAML frontmatter`);
  const metadata = parseFrontmatter(match[1] ?? "");
  const agentName = metadata.get("name") ?? fileName.replace(/\.md$/, "");
  const description = metadata.get("description") ?? "";
  const tools = isReviewPanelAgent(agentName) ? ["read_file"] : mapTools(metadata.get("tools"));
  const body = (match[2] ?? "").replace(/\r\n/g, "\n").trimStart();
  return [
    "---",
    `name: ${agentName}`,
    `description: ${JSON.stringify(description)}`,
    "subagent: true",
    "mainAgent: false",
    `tools: [${tools.join(", ")}]`,
    "---",
    "",
    body.endsWith("\n") ? body.slice(0, -1) : body,
    "",
  ].join("\n");
}

/** Reviewers and the refuter have read access only (guardrails §3, tools/review-runner/settings.json). */
function isReviewPanelAgent(agentName: string): boolean {
  return agentName === "refuter" || agentName.startsWith("review-");
}

function parseFrontmatter(block: string): Map<string, string> {
  const fields = new Map<string, string>();
  for (const line of block.split(/\r?\n/)) {
    const colonIndex = line.indexOf(":");
    if (colonIndex <= 0) continue;
    const key = line.slice(0, colonIndex).trim();
    const fieldValue = line
      .slice(colonIndex + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    fields.set(key, fieldValue);
  }
  return fields;
}

function mapTools(rawTools: string | undefined): string[] {
  if (rawTools === undefined || rawTools === "") return [...TOOL_ORDER];
  const mapped = new Set<string>();
  for (const toolEntry of rawTools.split(",")) {
    const grants = TOOL_MAP[toolEntry.trim()];
    if (grants !== undefined) for (const grant of grants) mapped.add(grant);
  }
  return TOOL_ORDER.filter((toolName) => mapped.has(toolName));
}
