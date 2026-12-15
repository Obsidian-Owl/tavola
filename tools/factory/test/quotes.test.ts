import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import { Fixture } from "./fixture.ts";

const SOURCE = "export function gate(url: string) {\n  return fetch(url);\n}\n";

function findings(items: object[]): Fixture {
  return new Fixture({ "packages/view/gate.ts": SOURCE }).write({
    "findings.json": JSON.stringify(items),
  });
}

describe("finding quote check", () => {
  it("passes a quote that the file holds at the revision, with other white space", () => {
    const fixture = findings([
      { id: "R1-SEC-01", location: "packages/view/gate.ts:2", evidence: "return   fetch(url);" },
    ]);
    const result = run(["quotes", "--file", "findings.json", "--rev", "HEAD"], fixture.root);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stdout, /quotes: 1 finding\(s\), each quote found/);
  });

  it("fails an invented quote, a missing file and a finding with no evidence", () => {
    const fixture = findings([
      { id: "R1-COR-01", location: "packages/view/gate.ts:1", evidence: "eval(url)" },
      { id: "R1-COR-02", location: "packages/view/none.ts:1", evidence: "x" },
      { id: "R1-COR-03", location: "packages/view/gate.ts" },
    ]);
    const result = run(["quotes", "--file", "findings.json"], fixture.root);
    assert.equal(result.code, 1);
    assert.match(
      result.stderr,
      /R1-COR-01: packages\/view\/gate.ts at HEAD does not hold the quote/,
    );
    assert.match(result.stderr, /R1-COR-02: packages\/view\/none.ts does not exist at HEAD/);
    assert.match(result.stderr, /R1-COR-03: no evidence quote/);
  });

  it("reads the findings from standard input", () => {
    const fixture = new Fixture({ "packages/view/gate.ts": SOURCE });
    const stdin = JSON.stringify([{ id: "A", location: "packages/view/gate.ts", evidence: "x()" }]);
    const result = run(["quotes", "--file", "-"], fixture.root, { stdin });
    assert.match(result.stderr, /A: packages\/view\/gate.ts at HEAD does not hold the quote/);
  });

  it("rejects a revision that git would read as an option", () => {
    const fixture = findings([{ id: "A", location: "packages/view/gate.ts", evidence: "x" }]);
    const result = run(["quotes", "--file", "findings.json", "--rev=--output=pwned"], fixture.root);
    assert.equal(result.code, 2);
    assert.match(result.stderr, /--rev must be HEAD or a full commit SHA/);
    assert.equal(existsSync(join(fixture.root, "pwned:")), false);
  });

  it("rejects a findings file that is not a JSON array", () => {
    const fixture = new Fixture({ "findings.json": "{}" });
    assert.equal(run(["quotes", "--file", "findings.json"], fixture.root).code, 2);
  });
});
