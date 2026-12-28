import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { childEnvironment } from "./cli-fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const ADAPTER = join(REPO_ROOT, "tools/conformance/src/binary-adapter.ts");
const RESULTS = join(REPO_ROOT, "conformance/results/tavola-binary");

describe("021 binary adapter", () => {
  it("021/S-008 every parser case passes through the binary adapter", () => {
    rmSync(RESULTS, { recursive: true, force: true });
    try {
      const run = spawnSync(
        process.execPath,
        [HARNESS, "run", "--adapter", `"${process.execPath}" "${ADAPTER}"`, "--classes", "parser"],
        { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 300_000 },
      );
      assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
      const version: string = JSON.parse(
        readFileSync(join(REPO_ROOT, "packages/cli/package.json"), "utf8"),
      ).version;
      const results = JSON.parse(readFileSync(join(RESULTS, `${version}.json`), "utf8"));
      assert.equal(results.implementation, "tavola-binary");
      assert.equal(results.failed, 0);
      assert.ok(results.passed > 0, "the suite ran parser cases");
    } finally {
      rmSync(RESULTS, { recursive: true, force: true });
    }
  });
});
