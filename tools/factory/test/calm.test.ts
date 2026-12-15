import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture } from "./fixture.ts";

const WORKSPACE = 'packages:\n  - "packages/*"\n  - tools/factory\ncatalog:\n  x: 1\n';
const packageJson = (name: string, deps: Record<string, string> = {}): string =>
  JSON.stringify({ name, dependencies: deps });
const node = (id: string, folders: string[], decisions: string[] = ["SEC-01"]): object => ({
  "unique-id": id,
  metadata: [{ "tavola-folders": folders, decisions }],
});
const REGISTER = "| Id | Title |\n|---|---|\n| SEC-01 | Trust only viewer code |\n";
const connects = (from: string, to: string): object => ({
  "unique-id": `${from}-${to}`,
  "relationship-type": { connects: { source: { node: from }, destination: { node: to } } },
});

function fixture(
  relationships: object[],
  extra: Record<string, string> = {},
  coreDecisions: string[] = ["SEC-01"],
): Fixture {
  return new Fixture({
    "pnpm-workspace.yaml": WORKSPACE,
    "packages/core/package.json": packageJson("@tavola/core"),
    "packages/view/package.json": packageJson("@tavola/view", {
      "@tavola/core": "workspace:*",
      lodash: "1",
    }),
    "tools/factory/package.json": packageJson("@tavola/factory-tools", {
      "@tavola/core": "workspace:*",
    }),
    "calm/model.json": JSON.stringify({
      nodes: [
        node("core", ["packages/core/**"], coreDecisions),
        node("view", ["packages/view/**"]),
        { "unique-id": "host", metadata: { other: 1 } },
      ],
      relationships,
    }),
    "docs/register.md": REGISTER,
    ...extra,
  });
}

describe("CALM conformance", () => {
  it("passes when each dependency between nodes has a connects relationship", () => {
    const result = run(["calm"], fixture([connects("view", "core")]).root);
    assert.equal(result.code, 0, result.stderr);
  });

  it("fails an undeclared dependency and a folder that no node names", () => {
    const result = run(
      ["calm"],
      fixture([], { "packages/chart/package.json": packageJson("@tavola/chart") }).root,
    );
    assert.equal(result.code, 1);
    assert.match(
      result.stderr,
      /@tavola\/view depends on @tavola\/core, but no CALM relationship connects view to core/,
    );
    assert.match(
      result.stderr,
      /packages\/chart \(@tavola\/chart\): no CALM node names this folder/,
    );
  });

  it("warns on a relationship with no code dependency", () => {
    const result = run(
      ["calm"],
      fixture([connects("view", "core"), connects("core", "view"), { "unique-id": "x" }]).root,
    );
    assert.equal(result.code, 0);
    assert.match(result.stderr, /warning: CALM relationship core->view has no code dependency/);
  });

  it("fails a decision id that the decision register does not hold", () => {
    const model = fixture([connects("view", "core")], {}, ["SEC-01", "SEC-99"]);
    const result = run(["calm"], model.root);
    assert.equal(result.code, 1);
    assert.match(
      result.stderr,
      /CALM names decision SEC-99, but docs\/register.md has no row for it/,
    );
    assert.doesNotMatch(result.stderr, /SEC-01/);
  });

  it("reads the decision in a control config", () => {
    const control = {
      "unique-id": "x",
      controls: { trust: { requirements: [{ config: { decision: "ENG-77" } }] } },
    };
    const result = run(["calm"], fixture([connects("view", "core"), control]).root);
    assert.match(result.stderr, /CALM names decision ENG-77/);
  });

  it("fails when the model is missing", () => {
    assert.match(run(["calm"], new Fixture().root).stderr, /calm\/model.json does not exist/);
  });
});
