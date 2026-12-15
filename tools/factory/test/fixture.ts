import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { FactoryConfig } from "../src/config.ts";

export const BASE_CONFIG: FactoryConfig = {
  featuresDir: "features",
  testFiles: ["conformance/**/*.ts", "packages/**/*.test.ts"],
  scenarioLayers: [3, 5, 6],
  layerCommands: { "5": "node run-tests.mjs {grep}" },
  riskClasses: { high: [".github/**", "packages/core/**"], medium: ["packages/**"] },
  calm: {
    model: "calm/model.json",
    ignoreFolders: ["tools/**"],
    decisionRegister: "docs/register.md",
  },
  codeOwner: "@owner",
  names: { paths: [], exclude: [], schemaCases: {}, externalKeys: [] },
};

/** A temporary git repository with the factory config and the given files in one commit. */
export class Fixture {
  readonly root: string;

  constructor(files: Record<string, string> = {}, config: object = BASE_CONFIG) {
    this.root = mkdtempSync(join(tmpdir(), "factory-test-"));
    this.git("init", "-q", "-b", "main");
    this.git("config", "user.email", "test@example.invalid");
    this.git("config", "user.name", "Test");
    this.git("config", "commit.gpgsign", "false");
    this.write({ "tools/factory/factory.config.json": JSON.stringify(config), ...files });
    this.commit("base");
  }

  git(...args: string[]): string {
    return execFileSync("git", args, { cwd: this.root, encoding: "utf8" });
  }

  write(files: Record<string, string>): this {
    for (const [path, text] of Object.entries(files)) {
      mkdirSync(dirname(join(this.root, path)), { recursive: true });
      writeFileSync(join(this.root, path), text);
    }
    return this;
  }

  commit(message: string): this {
    this.git("add", "-A");
    this.git("commit", "-q", "--allow-empty", "-m", message);
    return this;
  }
}

export function spec(scenarios: string[], status = "current"): string {
  return [
    "# Feature",
    "",
    `**Status:** ${status}.`,
    "",
    "| Id | Given | When | Then |",
    "|---|---|---|---|",
    ...scenarios.map((scenario) => `| ${scenario} | a | b | c |`),
    "",
  ].join("\n");
}

export function testMap(tests: { scenario: string; layer: number; file: string }[]): string {
  return JSON.stringify({ tests });
}
