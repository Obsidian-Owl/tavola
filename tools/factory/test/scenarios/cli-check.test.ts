import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { childEnvironment, errorCode, runCli, ServeSession } from "./cli-fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;

const FRONT_MATTER =
  '---\ntavola: "1.0"\ntitle: Note\ndescription: A short note for the case.\ndate: 2026-12-29\n' +
  "topics:\n  - cases\naudience:\n  - testers\n---\n\n# Note\n\n";
const CLEAN = `${FRONT_MATTER}Text.\n`;
const WARNING = `${FRONT_MATTER.replace("audience:\n  - testers\n", "")}Text.\n`;
const ERROR = `${FRONT_MATTER.replace("date: 2026-12-29\n", "")}Text.\n`;

/** A temporary folder with the three files of S-005. */
function writeFiles(): string {
  const folder = mkdtempSync(join(tmpdir(), "tavola-check-"));
  writeFileSync(join(folder, "clean.tavola.md"), CLEAN);
  writeFileSync(join(folder, "warning.tavola.md"), WARNING);
  writeFileSync(join(folder, "error.tavola.md"), ERROR);
  return folder;
}

interface JsonDiagnostic {
  rule: string;
  severity: string;
  location: { uri?: string; startLine: number; startColumn: number };
}

function readRegistryIds(): string[] {
  const text = readFileSync(join(REPO_ROOT, "docs/spec/rules.md"), "utf8");
  return [...text.matchAll(/^\| `([a-z0-9]+\.[a-z0-9-]+)` \| (?:error|warning|note)/gm)].map(
    (match) => match[1] ?? "",
  );
}

describe("tavola check", () => {
  it("029/S-005 each format has its form, and the exit codes follow the synopsis", () => {
    const folder = writeFiles();
    const clean = join(folder, "clean.tavola.md");
    const warning = join(folder, "warning.tavola.md");
    const error = join(folder, "error.tavola.md");

    assert.equal(runCli(["check", clean]).status, 0, "a clean file exits 0");
    assert.equal(runCli(["check", warning]).status, 0, "a warning exits 0 at --fail-on error");
    assert.equal(runCli(["check", "--fail-on", "warning", warning]).status, 1);
    assert.equal(runCli(["check", "--fail-on", "note", clean]).status, 0);
    const note = join(mkdtempSync(join(tmpdir(), "tavola-note-")), "note.tavola.md");
    writeFileSync(note, `${FRONT_MATTER}Text.\n\n    indented code\n`);
    assert.equal(runCli(["check", note]).status, 0, "a note exits 0 at --fail-on error");
    assert.equal(runCli(["check", "--fail-on", "warning", note]).status, 0);
    assert.equal(runCli(["check", "--fail-on", "note", note]).status, 1, "a note fails at note");
    assert.equal(runCli(["check", join(folder, "absent.tavola.md")]).status, 2);
    assert.equal(runCli(["check", "--format", "yaml", clean]).status, 2);

    const text = runCli(["check", error]);
    assert.equal(text.status, 1, "an error exits 1");
    assert.match(
      text.stdout,
      /^.*error\.tavola\.md:1:1: error meta\.field-required .+\.$/m,
      "text gives file:line:column: severity rule message",
    );
    assert.match(text.stdout, /1 error, 0 warnings/);

    const agent = runCli(["check", "--format", "agent", warning, error]);
    assert.equal(agent.status, 1);
    const agentLines = agent.stdout.trimEnd().split("\n");
    assert.match(agentLines[0] ?? "", /^error\[meta\.field-required\] .*error\.tavola\.md:1:1$/);
    assert.match(agentLines[1] ?? "", /^ {2}\S.*\.$/);
    assert.ok(
      agentLines.some((line) => line.startsWith("warning[meta.self-describing] ")),
      "agent lists the warning after the error",
    );
    assert.match(agentLines.at(-1) ?? "", /^1 error, 1 warning\.$/);

    const json = runCli(["check", "--format", "json", folder]);
    assert.equal(json.status, 1);
    const report: {
      format: string;
      version: string;
      files: { uri: string; sha256: string; diagnostics: JsonDiagnostic[] }[];
      summary: Record<string, number>;
    } = JSON.parse(json.stdout);
    assert.equal(report.format, "tavola-diagnostics");
    assert.equal(report.version, "1.0");
    assert.deepEqual(
      report.files.map((file) => file.uri.split(/[\\/]/).at(-1)),
      ["clean.tavola.md", "error.tavola.md", "warning.tavola.md"],
      "a folder gives its files in path order",
    );
    assert.match(report.files[0]?.sha256 ?? "", /^[0-9a-f]{64}$/);
    assert.deepEqual(report.summary, { errors: 1, warnings: 1, notes: 0, fixable: 0 });

    const jsonl = runCli(["check", "--format", "jsonl", warning, error]);
    const lines: JsonDiagnostic[] = jsonl.stdout
      .trimEnd()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.deepEqual(
      lines.map((line) => line.rule),
      ["meta.self-describing", "meta.field-required"],
    );
    assert.ok(lines.every((line) => typeof line.location.uri === "string"));

    const sarif = runCli(["check", "--format", "sarif", warning, error]);
    assert.equal(sarif.status, 1);
    const log = JSON.parse(sarif.stdout);
    assert.equal(log.version, "2.1.0");
    const [run] = log.runs;
    assert.equal(run.tool.driver.name, "tavola-check");
    assert.equal(run.columnKind, "unicodeCodePoints");
    const rules: { id: string; helpUri: string }[] = run.tool.driver.rules;
    assert.equal(run.results.length, 2);
    for (const result of run.results) {
      assert.equal(rules[result.ruleIndex]?.id, result.ruleId);
      assert.match(rules[result.ruleIndex]?.helpUri ?? "", /^https:\/\//);
      const region = result.locations[0].physicalLocation.region;
      assert.equal(typeof region.byteOffset, "number");
      assert.equal(region.startLine, 1);
      assert.match(result.partialFingerprints["tavolaFingerprint/v1"], /^[0-9a-f]{16}$/);
    }
    assert.deepEqual(run.results.map((result: { level: string }) => result.level).toSorted(), [
      "error",
      "warning",
    ]);

    const stdin = spawnSync(
      process.execPath,
      [join(REPO_ROOT, "packages/cli/src/cli.ts"), "check", "-"],
      {
        input: ERROR,
        encoding: "utf8",
        env: childEnvironment(),
      },
    );
    assert.equal(stdin.status, 1);
    assert.match(stdin.stdout, /^-:1:1: error meta\.field-required /m);
  });

  it("029/S-006 the configuration raises a rule and turns off a note, but never lowers an error", () => {
    const folder = writeFiles();
    const note = join(mkdtempSync(join(tmpdir(), "tavola-note-")), "note.tavola.md");
    writeFileSync(note, `${FRONT_MATTER}Text.\n\n    indented code\n`);
    writeFileSync(note, `${FRONT_MATTER}Text.\n\n    indented code\n`);
    const config = join(folder, "tavola-check.json");
    writeFileSync(
      config,
      JSON.stringify({ rules: { "meta.self-describing": "error", "syntax.indented-code": "off" } }),
    );
    const raised = runCli(["check", "--format", "jsonl", join(folder, "warning.tavola.md")]);
    assert.equal(raised.status, 1, "the nearest tavola-check.json raises the warning");
    assert.match(raised.stdout, /"rule":"meta\.self-describing","severity":"error"/);
    const quiet = runCli(["check", note]);
    assert.equal(quiet.status, 0);
    assert.doesNotMatch(quiet.stdout, /syntax\.indented-code/);

    const lower = join(folder, "lower.json");
    writeFileSync(lower, JSON.stringify({ rules: { "meta.field-required": "warning" } }));
    const refused = runCli(["check", "--config", lower, join(folder, "error.tavola.md")]);
    assert.equal(refused.status, 2);
    assert.match(refused.stderr, /meta\.field-required/);

    const unknown = join(folder, "unknown.json");
    writeFileSync(unknown, JSON.stringify({ rules: { "meta.no-such-rule": "off" } }));
    assert.equal(runCli(["check", "--config", unknown, note]).status, 2);
  });

  it("029/S-007 --base reports removed ids, and rules and explain print the registry", () => {
    const folder = mkdtempSync(join(tmpdir(), "tavola-base-"));
    const git = (...args: string[]) => {
      const run = spawnSync("git", ["-C", folder, ...args], { encoding: "utf8" });
      assert.equal(run.status, 0, run.stderr);
    };
    git("init", "-q");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    const file = join(folder, "doc.tavola.md");
    writeFileSync(file, `${FRONT_MATTER}## Alpha<!-- id: alpha -->\n\n## Beta<!-- id: beta -->\n`);
    git("add", ".");
    git("commit", "-q", "-m", "first");
    writeFileSync(file, `${FRONT_MATTER}## Beta<!-- id: beta -->\n`);
    git("commit", "-q", "-am", "second");
    const removed = runCli(["check", "--format", "jsonl", "--base", "HEAD~1", file]);
    assert.equal(removed.status, 0, removed.stderr);
    const diagnostics: (JsonDiagnostic & { message: string })[] = removed.stdout
      .trimEnd()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.deepEqual(
      diagnostics.map((diagnostic) => diagnostic.rule),
      ["id.removed"],
    );
    assert.match(diagnostics[0]?.message ?? "", /`alpha`/);
    const outside = mkdtempSync(join(tmpdir(), "tavola-nogit-"));
    mkdirSync(join(outside, "x"));
    writeFileSync(join(outside, "x", "a.tavola.md"), CLEAN);
    assert.equal(runCli(["check", "--base", "HEAD", join(outside, "x", "a.tavola.md")]).status, 2);

    const rules = runCli(["rules", "--format", "json"]);
    assert.equal(rules.status, 0);
    const rows: { id: string; severity: string; stage: string }[] = JSON.parse(rules.stdout);
    assert.deepEqual(
      rows.map((row) => row.id),
      readRegistryIds(),
    );
    const explain = runCli(["explain", "id.missing"]);
    assert.equal(explain.status, 0);
    assert.match(explain.stdout, /A rich block has no `id`/);
    assert.equal(runCli(["explain", "id.no-such-rule"]).status, 2);
  });

  it("029/S-008 serve answers validate with the tree and diagnostics of validate", async () => {
    const core: { validate?: (bytes: Uint8Array, options: { fileName?: string }) => unknown } =
      await import(CORE_ENTRY);
    assert.ok(core.validate !== undefined, "@tavola/core exports validate");
    const session = new ServeSession();
    session.write(
      `${JSON.stringify({ id: 1, op: "validate", input: { text: ERROR, fileName: "a.tavola.md" } })}\n`,
    );
    session.write(`${JSON.stringify({ id: 2, op: "fix", input: { text: ERROR } })}\n`);
    const answer = await session.next();
    assert.equal(answer.ok, true, JSON.stringify(answer));
    const expected = JSON.parse(
      JSON.stringify(core.validate(new TextEncoder().encode(ERROR), { fileName: "a.tavola.md" })),
    );
    assert.deepEqual(answer.result, { tree: expected.tree, diagnostics: expected.diagnostics });
    assert.equal(errorCode(await session.next()), "op.unsupported");
    await session.close();
  });
});
