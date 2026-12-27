import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const CORE_GLOB = "packages/core/src/**/*.ts";
const HERMETIC_TEST = "packages/core/test/unit/hermetic.test.ts";

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** The eval rules of the root config, which the core source also gets. */
const EVAL_RULES = new Set(["no-eval", "no-new-func", "no-implied-eval"]);

/**
 * The lint rules of the core source: the eval rules of the root config and the rules of its
 * override. Undefined when the config has no override for the core source.
 */
function readCoreRules(): Record<string, unknown> | undefined {
  const config: {
    rules: Record<string, unknown>;
    overrides: { files: string[]; rules: Record<string, unknown> }[];
  } = JSON.parse(readFileSync(join(REPO_ROOT, ".oxlintrc.json"), "utf8"));
  const override = config.overrides.find((entry) => entry.files.includes(CORE_GLOB))?.rules;
  if (override === undefined) return undefined;
  const evalRules = Object.fromEntries(
    Object.entries(config.rules).filter(([name]) => EVAL_RULES.has(name)),
  );
  return { ...evalRules, ...override };
}

const BAD_FILE = [
  'import { readFileSync } from "node:fs";',
  'import { join } from "path";',
  'import { spawn } from "child_process";',
  "export const reader = readFileSync;",
  "export const joiner = join;",
  "export const runner = spawn;",
  'export const request = fetch("https://example.com");',
  "export const code = eval;",
  "export function setHtml(element: { innerHTML: string }): void {",
  '  element.innerHTML = "<b>x</b>";',
  "}",
  'export const make = new Function("return 1");',
  'import { readFile } from "fs/promises";',
  "export const browser = globalThis.navigator;",
  "export const later = globalThis.fetch;",
  'export const send = (nav: { sendBeacon(url: string): boolean }) => nav.sendBeacon("u");',
  "export const transport = globalThis.WebTransport;",
  "export const peer = RTCPeerConnection;",
  "",
].join("\n");

describe("core parse: guards", () => {
  it("013/S-006 lint rejects I/O, network globals, eval and HTML sinks in the core, and core tests are hermetic", () => {
    const rules = readCoreRules();
    assert.ok(rules !== undefined, `.oxlintrc.json has no override for ${CORE_GLOB}`);
    const folder = mkdtempSync(join(tmpdir(), "tavola-core-lint-"));
    const configPath = join(folder, "oxlintrc.json");
    writeFileSync(configPath, JSON.stringify({ plugins: ["import"], rules }));
    writeFileSync(join(folder, "bad.ts"), BAD_FILE);
    const lint = spawnSync(
      "pnpm",
      [
        "exec",
        "oxlint",
        "--disable-nested-config",
        "-c",
        configPath,
        "-f",
        "json",
        join(folder, "bad.ts"),
      ],
      { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment() },
    );
    const report: { diagnostics: { labels: { span: { line: number } }[] }[] } = JSON.parse(
      lint.stdout,
    );
    const lines = new Set(report.diagnostics.map((diagnostic) => diagnostic.labels[0]?.span.line));
    assert.deepEqual(
      [...lines].toSorted((first = 0, second = 0) => first - second),
      [1, 2, 3, 7, 8, 10, 12, 13, 14, 15, 16, 17, 18],
    );

    const unit = spawnSync("pnpm", ["exec", "vitest", "run", HERMETIC_TEST], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: { ...childEnvironment(), NO_COLOR: "1" },
      timeout: 60_000,
    });
    assert.equal(
      unit.status,
      0,
      `the hermetic setup lets a core test reach the network:\n${unit.stdout}`,
    );
  });
});
