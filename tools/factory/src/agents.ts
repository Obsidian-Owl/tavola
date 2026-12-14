import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readText } from "./files.ts";

const CLAUDE_DIR = ".claude/agents";
const AGY_DIR = ".agents/plugins/tavola-factory/agents";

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
  const srcDir = join(root, CLAUDE_DIR);
  const out = new Map<string, string>();
  if (!existsSync(srcDir)) return out;
  const files = readdirSync(srcDir)
    .filter((f) => f.endsWith(".md"))
    .toSorted();
  for (const file of files) {
    const raw = readText(root, `${CLAUDE_DIR}/${file}`);
    if (raw !== undefined) out.set(file, convertAgent(file, raw));
  }
  return out;
}

/** Writes `.agents/plugins/tavola-factory/agents/*.md` from `.claude/agents/*.md`. */
export function writeAntigravityAgents(root: string): number {
  const expected = buildAntigravityAgents(root);
  const destDir = join(root, AGY_DIR);
  mkdirSync(destDir, { recursive: true });
  for (const existing of readdirSync(destDir)) {
    if (existing.endsWith(".md") && !expected.has(existing)) {
      rmSync(join(destDir, existing));
    }
  }
  for (const [file, content] of expected) {
    writeFileSync(join(destDir, file), content);
  }
  return expected.size;
}

/** Reports any drift between `.claude/agents/*.md` and `.agents/plugins/tavola-factory/agents/*.md`. */
export function antigravityAgentProblems(root: string): string[] {
  const expected = buildAntigravityAgents(root);
  const problems: string[] = [];
  for (const [file, want] of expected) {
    const rel = `${AGY_DIR}/${file}`;
    const actual = readText(root, rel);
    if (actual !== want) {
      problems.push(`${rel} is out of date; run 'mise run factory:agents'`);
    }
  }
  const destDir = join(root, AGY_DIR);
  if (existsSync(destDir)) {
    for (const file of readdirSync(destDir).toSorted()) {
      if (file.endsWith(".md") && !expected.has(file)) {
        problems.push(
          `${AGY_DIR}/${file} has no source in ${CLAUDE_DIR}; run 'mise run factory:agents'`,
        );
      }
    }
  }
  return problems;
}

function convertAgent(file: string, raw: string): string {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw);
  if (match === null) throw new Error(`${CLAUDE_DIR}/${file} has no YAML frontmatter`);
  const meta = parseFrontmatter(match[1] ?? "");
  const name = meta.get("name") ?? file.replace(/\.md$/, "");
  const description = meta.get("description") ?? "";
  const tools = mapTools(meta.get("tools"));
  const body = (match[2] ?? "").replace(/\r\n/g, "\n").trimStart();
  return [
    "---",
    `name: ${name}`,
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

function parseFrontmatter(block: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const line of block.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const val = line
      .slice(idx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    out.set(key, val);
  }
  return out;
}

function mapTools(raw: string | undefined): string[] {
  if (raw === undefined || raw === "") return [...TOOL_ORDER];
  const mapped = new Set<string>();
  for (const item of raw.split(",")) {
    const grants = TOOL_MAP[item.trim()];
    if (grants !== undefined) for (const g of grants) mapped.add(g);
  }
  return TOOL_ORDER.filter((t) => mapped.has(t));
}
