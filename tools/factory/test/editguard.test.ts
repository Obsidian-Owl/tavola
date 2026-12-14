import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { run } from "../src/cli.ts";
import { loadFeatures } from "../src/features.ts";
import { antigravityBlockReason } from "../src/guard.ts";
import { field } from "../src/json.ts";
import { Repo, spec, testMap } from "./helpers.ts";

const F = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";
const WORKSPACE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function repoWithRed(): Repo {
  const repo = new Repo({ [`${F}/spec.md`]: spec(["S-001"], "draft") });
  repo.git("checkout", "-q", "-b", "work");
  return repo
    .write({
      [`${F}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** Runs the edit guard as the Claude Code PreToolUse hook runs it: JSON on standard input. */
const guard = (repo: Repo, file: string) =>
  run(["edit-guard", "--base", "main"], repo.root, {
    stdin: JSON.stringify({ tool_name: "Edit", tool_input: { file_path: join(repo.root, file) } }),
  });

describe("edit guard hook", () => {
  it("blocks an edit to a scenario test after its red commit", () => {
    const result = guard(repoWithRed(), TEST);
    assert.equal(result.code, 2);
    assert.match(
      result.stderr,
      /conformance\/browser\/deck.ts is a scenario test of features\/001-deck-view/,
    );
    assert.match(result.stderr, /\/speckit-specify/);
  });

  it("blocks an edit to the test map after the red commit", () => {
    assert.equal(guard(repoWithRed(), `${F}/test-map.json`).code, 2);
  });

  it("allows the edit once the spec changes after the red commit", () => {
    const repo = repoWithRed().write({ [`${F}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(guard(repo, TEST).code, 0);
  });

  it("allows an edit to a scenario test before any red commit", () => {
    const repo = new Repo({
      [`${F}/spec.md`]: spec(["S-001"], "draft"),
      [`${F}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: "",
    });
    repo.git("checkout", "-q", "-b", "work");
    assert.equal(guard(repo, TEST).code, 0);
  });

  it("allows an edit to any other file, and ignores input with no file path", () => {
    const repo = repoWithRed();
    assert.equal(guard(repo, "packages/view/src/deck.ts").code, 0);
    assert.equal(run(["edit-guard"], repo.root, { stdin: "{}" }).code, 0);
  });
});

/** Builds a realistic Antigravity PreToolUse hook payload (https://antigravity.google/docs/hooks). */
function preToolPayload(root: string, toolCall: Record<string, unknown>) {
  return {
    conversationId: "ec33ebf9-0cba-4100-8142-c61503f6c587",
    workspacePaths: [root],
    transcriptPath: join(root, ".gemini/antigravity/transcript.jsonl"),
    artifactDirectoryPath: join(root, ".gemini/antigravity/artifacts"),
    modelName: "auto",
    lastUserInput: "Run task",
    hookEventName: "PreToolUse",
    cwd: root,
    stepIdx: 4,
    toolCall: { id: "toolu_01", ...toolCall },
  };
}

const agyGuard = (repo: Repo, toolCall: Record<string, unknown>) => {
  const result = run(["agy-guard", "--base", "main"], repo.root, {
    stdin: JSON.stringify(preToolPayload(repo.root, toolCall)),
  });
  assert.equal(result.code, 0);
  const parsed: unknown = JSON.parse(result.stdout);
  const decision = field(parsed, "decision");
  const reason = field(parsed, "reason");
  assert.equal(typeof decision, "string");
  return {
    decision: String(decision),
    reason: typeof reason === "string" ? reason : undefined,
  };
};

describe("antigravity guard hook", () => {
  it("denies editing or writing a frozen scenario test or test map until the spec changes", () => {
    const repo = repoWithRed();
    const edit = agyGuard(repo, { name: "edit_file", args: { Path: join(repo.root, TEST) } });
    assert.equal(edit.decision, "deny");
    assert.match(edit.reason ?? "", /conformance\/browser\/deck\.ts is a scenario test/);

    const writeMap = agyGuard(repo, {
      name: "write_file",
      args: { Path: `${F}/test-map.json` },
    });
    assert.equal(writeMap.decision, "deny");

    const updated = repo.write({ [`${F}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(
      agyGuard(updated, { name: "edit_file", args: { Path: join(updated.root, TEST) } }).decision,
      "allow",
    );
  });

  it("allows reading a frozen scenario test and editing non-scenario files", () => {
    const repo = repoWithRed();
    assert.equal(
      agyGuard(repo, { name: "read_file", args: { Path: join(repo.root, TEST) } }).decision,
      "allow",
    );
    assert.equal(
      agyGuard(repo, { name: "edit_file", args: { Path: "packages/view/src/deck.ts" } }).decision,
      "allow",
    );
    assert.equal(
      agyGuard(repo, { name: "edit_file", args: { Path: "/tmp/outside.ts" } }).decision,
      "allow",
    );
    assert.equal(agyGuard(repo, { name: "edit_file", args: { Path: ".." } }).decision, "allow");
    assert.equal(agyGuard(repo, { name: "read_file", args: { Path: "~" } }).decision, "allow");
  });

  it("denies secret paths across read_file, edit_file, write_file, and run_command", () => {
    const repo = repoWithRed();
    const badPaths = [
      ".env",
      ".ENV",
      "packages/cli/.env.local",
      "certs/server.pem",
      "certs/SERVER.PEM",
      "certs/private.key",
      "certs/bundle.p12",
      "keys/id_rsa",
      "keys/ID_RSA",
      "keys/id_ed25519.pub",
      "~/.ssh/config",
      "~/.aws/credentials",
      "~/.config/gh/hosts.yml",
    ];
    for (const bad of badPaths) {
      for (const tool of ["read_file", "edit_file", "write_file"]) {
        assert.equal(
          agyGuard(repo, { name: tool, args: { Path: bad } }).decision,
          "deny",
          `expected deny for ${tool} on ${bad}`,
        );
      }
      for (const cmd of [
        `cat ${bad}`,
        `cat < ${bad}`,
        `SECRET_PATH=${bad} node read.js`,
        `bash -lc "cat ${bad}"`,
      ]) {
        assert.equal(
          agyGuard(repo, { name: "run_command", args: { CommandLine: cmd } }).decision,
          "deny",
          `expected deny for run_command: ${cmd}`,
        );
      }
    }
    assert.equal(
      agyGuard(repo, { name: "run_command", args: { CommandLine: 'cat "$HOME/.aws/credentials"' } })
        .decision,
      "deny",
    );
    for (const expanded of [
      "cat .env*",
      "cat .e?v",
      "cat certs/*.pem",
      "cat ~/.a*/credentials",
      'cat "$(printf ~/.aws/credentials)"',
      "cat `printf .env`",
    ]) {
      assert.equal(
        agyGuard(repo, { name: "run_command", args: { CommandLine: expanded } }).decision,
        "deny",
        `expected deny for expanded secret command: ${expanded}`,
      );
    }
    repo.write({ ".env": "SECRET=1\n", "docs/note.md": "ok\n" });
    assert.equal(
      agyGuard(repo, { name: "run_command", args: { CommandLine: "cat *" } }).decision,
      "deny",
    );
    assert.equal(
      agyGuard(repo, { name: "run_command", args: { CommandLine: "cat docs/*" } }).decision,
      "allow",
    );
  });

  it("denies absolute home credential paths and symlinks escaping into credential folders", () => {
    const repo = repoWithRed();
    const tempHome = mkdtempSync(join(tmpdir(), "agy-home-"));
    try {
      mkdirSync(join(tempHome, ".ssh"), { recursive: true });
      mkdirSync(join(tempHome, ".aws"), { recursive: true });
      writeFileSync(join(tempHome, ".ssh/config"), "Host *\n");
      const linkPath = join(repo.root, "ssh-link");
      symlinkSync(join(tempHome, ".ssh/config"), linkPath);
      const features = loadFeatures(repo.root, "features");

      const absCred = antigravityBlockReason(
        repo.root,
        features,
        "main",
        preToolPayload(repo.root, {
          name: "read_file",
          args: { Path: join(tempHome, ".aws/credentials") },
        }),
        tempHome,
      );
      assert.match(absCred ?? "", /Access to ~\/\.aws is blocked/);

      const viaSymlink = antigravityBlockReason(
        repo.root,
        features,
        "main",
        preToolPayload(repo.root, { name: "read_file", args: { Path: "ssh-link" } }),
        tempHome,
      );
      assert.match(viaSymlink ?? "", /Access to ~\/\.ssh is blocked/);
    } finally {
      rmSync(tempHome, { recursive: true, force: true });
    }
  });

  it("denies all force-push variants while allowing normal git and https commands", () => {
    const repo = repoWithRed();
    for (const blocked of [
      "git push --force",
      "git push -f origin main",
      "git push -fu origin main",
      "git push -uf origin main",
      "git push origin +main",
      "git push origin +HEAD:main",
      "git -C . push -f origin main",
      "git -c push.default=current push -f origin main",
      "env GIT_TRACE=1 /usr/bin/git -C . push -fu origin main",
      "sh -c 'git push -f origin main'",
      "git status && git push origin feat --force-with-lease",
      "git push --force=if-includes origin feat",
    ]) {
      const res = agyGuard(repo, { name: "run_command", args: { CommandLine: blocked } });
      assert.equal(res.decision, "deny", `expected deny for ${blocked}`);
      assert.match(res.reason ?? "", /Force pushes/);
    }
    for (const ok of [
      "git push origin feature/fix-docs",
      "git push --follow-tags origin feat",
      "git log -p -n 1",
      "curl -fsSL https://example.com/cert.pem",
      "mise run ci",
    ]) {
      assert.equal(
        agyGuard(repo, { name: "run_command", args: { CommandLine: ok } }).decision,
        "allow",
        `expected allow for ${ok}`,
      );
    }
  });

  it("fails closed on malformed JSON or matched tool calls with missing arguments", () => {
    const repo = repoWithRed();
    assert.equal(agyGuard(repo, { name: "search_web", args: { query: "test" } }).decision, "allow");
    assert.equal(agyGuard(repo, { name: "edit_file", args: {} }).decision, "deny");
    assert.equal(agyGuard(repo, { name: "read_file", args: { Path: "   " } }).decision, "deny");
    assert.equal(agyGuard(repo, { name: "run_command", args: {} }).decision, "deny");
    assert.equal(run(["agy-guard"], repo.root, { stdin: "{}" }).stdout.includes('"deny"'), true);
    const badJson = run(["agy-guard"], repo.root, { stdin: "{not-json" });
    assert.equal(badJson.code, 0);
    assert.equal(field(JSON.parse(badJson.stdout), "decision"), "deny");
  });

  it("covers every permissions.deny rule declared in .claude/settings.json", () => {
    const repo = repoWithRed();
    const raw: unknown = JSON.parse(
      readFileSync(join(WORKSPACE_ROOT, ".claude/settings.json"), "utf8"),
    );
    const denyList = field(field(raw, "permissions"), "deny");
    assert.equal(Array.isArray(denyList), true);
    const samples: Readonly<Record<string, Record<string, unknown>>> = {
      "Read(./.env)": { name: "read_file", args: { Path: "./.env" } },
      "Read(./.env.*)": { name: "read_file", args: { Path: "./.env.local" } },
      "Read(**/.env)": { name: "read_file", args: { Path: "packages/core/.env" } },
      "Read(**/.env.*)": { name: "read_file", args: { Path: "packages/core/.env.test" } },
      "Read(**/*.pem)": { name: "read_file", args: { Path: "certs/ca.pem" } },
      "Read(**/*.key)": { name: "read_file", args: { Path: "certs/tls.key" } },
      "Read(**/*.p12)": { name: "read_file", args: { Path: "certs/client.p12" } },
      "Read(**/id_rsa*)": { name: "read_file", args: { Path: "keys/id_rsa" } },
      "Read(**/id_ed25519*)": { name: "read_file", args: { Path: "keys/id_ed25519" } },
      "Read(~/.ssh/**)": { name: "read_file", args: { Path: "~/.ssh/id_ed25519" } },
      "Read(~/.aws/**)": { name: "read_file", args: { Path: "~/.aws/credentials" } },
      "Read(~/.config/gh/**)": { name: "read_file", args: { Path: "~/.config/gh/hosts.yml" } },
      "Bash(git push --force*)": {
        name: "run_command",
        args: { CommandLine: "git push --force origin main" },
      },
      "Bash(git push -f*)": {
        name: "run_command",
        args: { CommandLine: "git push -fu origin main" },
      },
    };
    for (const rule of Array.isArray(denyList) ? denyList : []) {
      const key = String(rule);
      const sample = samples[key];
      assert.notEqual(sample, undefined, `unmapped .claude/settings.json rule: ${key}`);
      if (sample !== undefined) {
        assert.equal(agyGuard(repo, sample).decision, "deny", `expected deny for ${key}`);
      }
    }
  });
});

describe("antigravity subagent generator", () => {
  it("generates Antigravity subagents from .claude/agents and detects drift or stale files", () => {
    const repo = new Repo({
      ".claude/agents/implementer.md": [
        "---",
        "name: implementer",
        "description: Writes code: task by task.",
        "tools: Read, Grep, Bash, Edit, Write",
        "---",
        "",
        "Follow the plan.",
      ].join("\n"),
      ".claude/agents/review-docs.md": [
        "---",
        "name: review-docs",
        "description: Reviews docs.",
        "tools: Read, Glob, Bash",
        "---",
        "",
        "Read only.",
      ].join("\n"),
      ".claude/agents/verifier.md": [
        "---",
        "name: verifier",
        "description: Runs every factory gate.",
        "tools: Read, Glob, Bash",
        "---",
        "",
        "Run gates.",
      ].join("\n"),
    });

    assert.equal(run(["agents"], repo.root).code, 1);
    const wrote = run(["agents", "--write"], repo.root);
    assert.equal(wrote.code, 0);
    assert.match(wrote.stdout, /wrote 3 agent\(s\)/);
    assert.equal(run(["agents"], repo.root).code, 0);

    const impl = readFileSync(
      join(repo.root, ".agents/plugins/tavola-factory/agents/implementer.md"),
      "utf8",
    );
    assert.match(impl, /description: "Writes code: task by task\."/);
    assert.match(impl, /tools: \[read_file, edit_file, write_file, run_command, manage_task\]/);

    const rev = readFileSync(
      join(repo.root, ".agents/plugins/tavola-factory/agents/review-docs.md"),
      "utf8",
    );
    assert.match(rev, /tools: \[read_file\]/);

    const ver = readFileSync(
      join(repo.root, ".agents/plugins/tavola-factory/agents/verifier.md"),
      "utf8",
    );
    assert.match(ver, /tools: \[read_file, run_command, manage_task\]/);

    repo.write({ ".agents/plugins/tavola-factory/agents/stale.md": "---\nname: stale\n---\n" });
    assert.equal(run(["agents"], repo.root).code, 1);
    assert.equal(run(["agents", "--write"], repo.root).code, 0);
    assert.equal(run(["agents"], repo.root).code, 0);
  });
});
