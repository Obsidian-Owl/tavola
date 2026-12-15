import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { checkCommits } from "../src/commits.ts";
import { BASE_CONFIG, Fixture } from "./fixture.ts";

const REPOSITORY = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const NAMES_PAGE = readFileSync(join(REPOSITORY, "docs/factory/names.md"), "utf8");

function subjectsAfterBase(...subjects: string[]) {
  const fixture = new Fixture({
    "docs/factory/names.md": NAMES_PAGE,
    "docs/glossary.md": "# Glossary\n",
  });
  const base = fixture.git("rev-parse", "HEAD").trim();
  for (const subject of subjects) fixture.commit(subject);
  return checkCommits(fixture.root, BASE_CONFIG, base).map((problem) => problem.name);
}

describe("commit subjects", () => {
  it("accepts a docs topic file and features as scopes, and skips a revert", () => {
    const faults = subjectsAfterBase(
      "docs(glossary): add a row",
      "docs(features): add a brief",
      'Revert "Added stuff"',
    );
    assert.deepEqual(faults, []);
  });

  it("fails an unknown type, an unknown scope and a capital summary", () => {
    const faults = subjectsAfterBase(
      "feature(factory): add a check",
      "fix(parser): drop a row",
      "fix(factory): Drop a row",
    );
    assert.equal(faults.length, 3);
  });

  it("fails a summary in the past tense or the -ing form, but not embed", () => {
    const faults = subjectsAfterBase(
      "feat(factory): added a check",
      "fix(factory): dropping a row",
      "fix(factory): embed the fixture",
      "feat(factory): proceed with the plan",
    );
    assert.deepEqual(faults.toSorted(), [
      "feat(factory): added a check",
      "fix(factory): dropping a row",
    ]);
  });

  it("rejects a base that git would read as an option", () => {
    const fixture = new Fixture();
    assert.throws(
      () => checkCommits(fixture.root, BASE_CONFIG, "--output=x"),
      /not a valid revision/,
    );
  });
});
