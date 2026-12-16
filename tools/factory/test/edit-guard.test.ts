import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { run } from "../src/cli.ts";
import { loadFeatures } from "../src/features.ts";
import { antigravityBlockReason } from "../src/guard.ts";
import { field } from "../src/json.ts";
import { Fixture, spec, testMap } from "./fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";
const WORKSPACE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function repoWithRed(): Fixture {
  const fixture = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("checkout", "-q", "-b", "work");
  return fixture
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
}

/** Runs the edit guard as the Claude Code PreToolUse hook runs it: JSON on standard input. */
const guard = (fixture: Fixture, file: string) =>
  run(["edit-guard", "--base", "main"], fixture.root, {
    stdin: JSON.stringify({
      tool_name: "Edit",
      tool_input: { file_path: join(fixture.root, file) },
    }),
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
    assert.equal(guard(repoWithRed(), `${FEATURE_DIR}/test-map.json`).code, 2);
  });

  it("allows the edit once the spec changes after the red commit", () => {
    const fixture = repoWithRed().write({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(guard(fixture, TEST).code, 0);
  });

  it("allows an edit to a scenario test before any red commit", () => {
    const fixture = new Fixture({
      [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft"),
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: "",
    });
    fixture.git("checkout", "-q", "-b", "work");
    assert.equal(guard(fixture, TEST).code, 0);
  });

  it("allows an edit to any other file, and ignores input with no file path", () => {
    const fixture = repoWithRed();
    assert.equal(guard(fixture, "packages/view/src/deck.ts").code, 0);
    assert.equal(run(["edit-guard"], fixture.root, { stdin: "{}" }).code, 0);
  });
});

/** Builds a realistic Antigravity PreToolUse hook payload (https://antigravity.google/docs/hooks). */
function buildPreToolPayload(root: string, toolCall: Record<string, unknown>) {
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

const antigravityGuard = (fixture: Fixture, toolCall: Record<string, unknown>) => {
  const result = run(["antigravity-guard", "--base", "main"], fixture.root, {
    stdin: JSON.stringify(buildPreToolPayload(fixture.root, toolCall)),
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
    const fixture = repoWithRed();
    const edit = antigravityGuard(fixture, {
      name: "edit_file",
      args: { Path: join(fixture.root, TEST) },
    });
    assert.equal(edit.decision, "deny");
    assert.match(edit.reason ?? "", /conformance\/browser\/deck\.ts is a scenario test/);

    const writeMap = antigravityGuard(fixture, {
      name: "write_file",
      args: { Path: `${FEATURE_DIR}/test-map.json` },
    });
    assert.equal(writeMap.decision, "deny");

    const updated = fixture.write({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001", "S-002"]) });
    assert.equal(
      antigravityGuard(updated, {
        name: "edit_file",
        args: { Path: join(updated.root, TEST) },
      }).decision,
      "allow",
    );
  });

  it("allows reading a frozen scenario test and editing non-scenario files", () => {
    const fixture = repoWithRed();
    assert.equal(
      antigravityGuard(fixture, { name: "read_file", args: { Path: join(fixture.root, TEST) } })
        .decision,
      "allow",
    );
    assert.equal(
      antigravityGuard(fixture, { name: "edit_file", args: { Path: "packages/view/src/deck.ts" } })
        .decision,
      "allow",
    );
    assert.equal(
      antigravityGuard(fixture, { name: "edit_file", args: { Path: "/tmp/outside.ts" } }).decision,
      "allow",
    );
    assert.equal(
      antigravityGuard(fixture, { name: "edit_file", args: { Path: ".." } }).decision,
      "allow",
    );
    assert.equal(
      antigravityGuard(fixture, { name: "read_file", args: { Path: "~" } }).decision,
      "allow",
    );
  });

  it("denies secret paths across read_file, edit_file, and write_file", () => {
    const fixture = repoWithRed();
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
      "~/.SSH/config",
      "~/.aws/credentials",
      "~/.config/gh/hosts.yml",
      "~/.Config/gh/hosts.yml",
    ];
    for (const badPath of badPaths) {
      for (const toolName of ["read_file", "edit_file", "write_file"]) {
        assert.equal(
          antigravityGuard(fixture, { name: toolName, args: { Path: badPath } }).decision,
          "deny",
          `expected deny for ${toolName} on ${badPath}`,
        );
      }
    }
  });

  it("denies absolute home credential paths and symlinks escaping into credential folders", () => {
    const fixture = repoWithRed();
    const homeDirectory = mkdtempSync(join(tmpdir(), "antigravity-home-"));
    try {
      mkdirSync(join(homeDirectory, ".ssh"), { recursive: true });
      mkdirSync(join(homeDirectory, ".aws"), { recursive: true });
      writeFileSync(join(homeDirectory, ".ssh/config"), "Host *\n");
      const linkPath = join(fixture.root, "ssh-link");
      symlinkSync(join(homeDirectory, ".ssh/config"), linkPath);
      const features = loadFeatures(fixture.root, "features");

      const absoluteCredential = antigravityBlockReason(
        fixture.root,
        features,
        "main",
        buildPreToolPayload(fixture.root, {
          name: "read_file",
          args: { Path: join(homeDirectory, ".aws/credentials") },
        }),
        homeDirectory,
      );
      assert.match(absoluteCredential ?? "", /Access to ~\/\.aws is blocked/);

      const viaSymlink = antigravityBlockReason(
        fixture.root,
        features,
        "main",
        buildPreToolPayload(fixture.root, { name: "read_file", args: { Path: "ssh-link" } }),
        homeDirectory,
      );
      assert.match(viaSymlink ?? "", /Access to ~\/\.ssh is blocked/);

      writeFileSync(join(fixture.root, "plain.txt"), "public\n");
      symlinkSync(join(fixture.root, "plain.txt"), join(fixture.root, ".env"));
      const secretSymlink = antigravityBlockReason(
        fixture.root,
        features,
        "main",
        buildPreToolPayload(fixture.root, { name: "read_file", args: { Path: ".env" } }),
        homeDirectory,
      );
      assert.match(secretSymlink ?? "", /Access to secret or key file \.env is blocked/);
    } finally {
      rmSync(homeDirectory, { recursive: true, force: true });
    }
  });

  it("denies common force-push variants while allowing normal git commands", () => {
    const fixture = repoWithRed();
    for (const blocked of [
      "git push --force",
      "git push --mirror origin",
      "git push -f origin main",
      "git push -fu origin main",
      "git push -uf origin main",
      "git push origin +main",
      "git push origin +HEAD:main",
      "git -C . push -f origin main",
      "git -c push.default=current push -f origin main",
      "env GIT_TRACE=1 /usr/bin/git -C . push -fu origin main",
      "sh -c 'git push -f origin main'",
      "bash -l -c 'git push -f origin main'",
      "sh -e -o pipefail -c 'git push -f origin main'",
      "eval 'git push -f origin main'",
      "echo $(git push -f origin main)",
      "git push -\\f origin main",
      "git pu\\sh -f origin main",
      "git push $'-f' origin main",
      "git push \\\n  -f origin main",
      "git status && git push origin feat --force-with-lease",
      "git push --force=if-includes origin feat",
      "(git push -f origin feat)",
      "(cd sub && git push --force)",
      "git push --force>/dev/null origin feat",
      "cat <(git push -f origin feat)",
      "tee >(git push -f origin feat)",
      'echo "$( (cd sub && git push -f) )"',
      "echo `git push -f origin feat`",
      "git push 2>&1 --force origin feat",
      "git push >/dev/null 2>&1 --force origin feat",
      "sh -ce 'git push -f origin feat'",
      "bash -c -- 'git push -f origin feat'",
      "bash -O extglob -c 'git push -f origin feat'",
      "bash --rcfile /tmp/rc -ec 'git push -f origin feat'",
      "echo 'git push -f origin feat' | sh",
      "bash <<< 'git push -f origin feat'",
      "git push --mirr origin",
      "git push --forc origin feat",
      "git -c remote.origin.mirror=true push origin",
      "git -cremote.origin.mirror=true push origin",
      "git -c remote.origin.push=+refs/heads/*:refs/heads/* push origin",
      "git -c alias.p='push -f' p origin feat",
    ]) {
      const outcome = antigravityGuard(fixture, {
        name: "run_command",
        args: { CommandLine: blocked },
      });
      assert.equal(outcome.decision, "deny", `expected deny for ${blocked}`);
      assert.match(outcome.reason ?? "", /Force pushes/);
    }
    for (const allowed of [
      "git push origin feature/fix-docs",
      "git push --follow-tags origin feat",
      "git -c push.default=current push origin feat",
      "git log -p -n 1",
      "echo 'git status' | sh",
      "sh scripts/check.sh",
      "mise run ci",
    ]) {
      assert.equal(
        antigravityGuard(fixture, { name: "run_command", args: { CommandLine: allowed } }).decision,
        "allow",
        `expected allow for ${allowed}`,
      );
    }
  });

  it("fails closed on malformed JSON or matched tool calls with absent arguments", () => {
    const fixture = repoWithRed();
    assert.equal(
      antigravityGuard(fixture, { name: "search_web", args: { query: "test" } }).decision,
      "allow",
    );
    assert.equal(antigravityGuard(fixture, { name: "edit_file", args: {} }).decision, "deny");
    assert.equal(
      antigravityGuard(fixture, { name: "read_file", args: { Path: "   " } }).decision,
      "deny",
    );
    assert.equal(antigravityGuard(fixture, { name: "run_command", args: {} }).decision, "deny");
    assert.equal(
      run(["antigravity-guard"], fixture.root, { stdin: "{}" }).stdout.includes('"deny"'),
      true,
    );
    const badJson = run(["antigravity-guard"], fixture.root, { stdin: "{not-json" });
    assert.equal(badJson.code, 0);
    assert.equal(field(JSON.parse(badJson.stdout), "decision"), "deny");
    assert.equal(run(["agy-guard"], fixture.root).code, 2);
  });

  it("executes .agents/hooks.json through sh -c and fails closed outside a git work tree", () => {
    const hooksRaw: unknown = JSON.parse(
      readFileSync(join(WORKSPACE_ROOT, ".agents/hooks.json"), "utf8"),
    );
    const preToolUse = field(field(hooksRaw, "tavola-guardrails"), "PreToolUse");
    const firstGroup = Array.isArray(preToolUse) ? preToolUse[0] : undefined;
    const hooksList = field(firstGroup, "hooks");
    const firstHook = Array.isArray(hooksList) ? hooksList[0] : undefined;
    const hookCommand = field(firstHook, "command");
    assert.equal(typeof hookCommand, "string");

    const allowPayload = JSON.stringify(
      buildPreToolPayload(WORKSPACE_ROOT, {
        name: "run_command",
        args: { CommandLine: "git status" },
      }),
    );
    const inWorkspace = spawnSync("sh", ["-c", String(hookCommand)], {
      cwd: join(WORKSPACE_ROOT, ".agents"),
      input: allowPayload,
      encoding: "utf8",
    });
    assert.equal(inWorkspace.status, 0);
    assert.equal(field(JSON.parse(inWorkspace.stdout), "decision"), "allow");

    const denyPayload = JSON.stringify(
      buildPreToolPayload(WORKSPACE_ROOT, {
        name: "read_file",
        args: { Path: ".env" },
      }),
    );
    const secretInWorkspace = spawnSync("sh", ["-c", String(hookCommand)], {
      cwd: join(WORKSPACE_ROOT, ".agents"),
      input: denyPayload,
      encoding: "utf8",
    });
    assert.equal(secretInWorkspace.status, 0);
    assert.equal(field(JSON.parse(secretInWorkspace.stdout), "decision"), "deny");

    const outsideDirectory = mkdtempSync(join(tmpdir(), "antigravity-outside-"));
    try {
      const outsideGit = spawnSync("sh", ["-c", String(hookCommand)], {
        cwd: outsideDirectory,
        input: allowPayload,
        encoding: "utf8",
      });
      assert.equal(outsideGit.status, 0);
      assert.equal(field(JSON.parse(outsideGit.stdout), "decision"), "deny");
    } finally {
      rmSync(outsideDirectory, { recursive: true, force: true });
    }
  });

  it("covers every permissions.deny rule declared in .claude/settings.json", () => {
    const fixture = repoWithRed();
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
        assert.equal(
          antigravityGuard(fixture, sample).decision,
          "deny",
          `expected deny for ${key}`,
        );
      }
    }
  });
});

describe("antigravity subagent generator", () => {
  it("generates Antigravity subagents from .claude/agents and checks drift in factory check", () => {
    const fixture = new Fixture({
      "calm/model.json": JSON.stringify({ nodes: [], relationships: [] }),
      "docs/register.md": "# Decisions\n",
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
    assert.equal(run(["codeowners", "--write"], fixture.root).code, 0);

    const checkBeforeWrite = run(["check"], fixture.root);
    assert.equal(checkBeforeWrite.code, 1);
    assert.match(checkBeforeWrite.stderr, /is out of date/);

    assert.equal(run(["agents"], fixture.root).code, 1);
    const wrote = run(["agents", "--write"], fixture.root);
    assert.equal(wrote.code, 0);
    assert.match(wrote.stdout, /wrote 3 agent\(s\)/);
    assert.equal(run(["agents"], fixture.root).code, 0);
    assert.equal(run(["check"], fixture.root).code, 0);

    const implementerBrief = readFileSync(
      join(fixture.root, ".agents/plugins/tavola-factory/agents/implementer.md"),
      "utf8",
    );
    assert.match(implementerBrief, /description: "Writes code: task by task\."/);
    assert.match(
      implementerBrief,
      /tools: \[read_file, edit_file, write_file, run_command, manage_task\]/,
    );
    assert.equal(implementerBrief.endsWith("Follow the plan.\n"), true);

    const reviewerBrief = readFileSync(
      join(fixture.root, ".agents/plugins/tavola-factory/agents/review-docs.md"),
      "utf8",
    );
    assert.match(reviewerBrief, /tools: \[read_file\]/);
    assert.equal(reviewerBrief.endsWith("Read only.\n"), true);

    const verifierBrief = readFileSync(
      join(fixture.root, ".agents/plugins/tavola-factory/agents/verifier.md"),
      "utf8",
    );
    assert.match(verifierBrief, /tools: \[read_file, run_command, manage_task\]/);
    assert.equal(verifierBrief.endsWith("Run gates.\n"), true);

    fixture.write({ ".agents/plugins/tavola-factory/agents/stale.md": "---\nname: stale\n---\n" });
    const checkWithStale = run(["check"], fixture.root);
    assert.equal(checkWithStale.code, 1);
    assert.match(checkWithStale.stderr, /has no source in \.claude\/agents/);

    assert.equal(run(["agents", "--write"], fixture.root).code, 0);
    assert.equal(run(["check"], fixture.root).code, 0);
  });

  it("keeps .agents/bootstrap-cloud.sh version and digests aligned with mise.toml and pins.md", () => {
    const script = readFileSync(join(WORKSPACE_ROOT, ".agents/bootstrap-cloud.sh"), "utf8");
    const miseToml = readFileSync(join(WORKSPACE_ROOT, "mise.toml"), "utf8");
    const pins = readFileSync(join(WORKSPACE_ROOT, "docs/architecture/pins.md"), "utf8");

    const scriptVersion = /^MISE_VERSION="([^"]+)"$/m.exec(script)?.[1];
    const shaX64 = /^SHA_X64="([0-9a-f]{64})"$/m.exec(script)?.[1];
    const shaArm64 = /^SHA_ARM64="([0-9a-f]{64})"$/m.exec(script)?.[1];
    const minVersion = /^min_version\s*=\s*"([^"]+)"$/m.exec(miseToml)?.[1];

    assert.notEqual(scriptVersion, undefined);
    assert.equal(scriptVersion, minVersion);
    assert.notEqual(shaX64, undefined);
    assert.notEqual(shaArm64, undefined);
    assert.equal(
      pins.includes(
        `| mise | ${scriptVersion} (Linux SHA-256: x64 \`${shaX64}\`, arm64 \`${shaArm64}\`) |`,
      ),
      true,
    );
  });
});
