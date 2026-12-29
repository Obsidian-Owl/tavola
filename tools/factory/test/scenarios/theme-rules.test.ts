/** Scenario tests of feature 031: the `theme` rule cases in the validator class (S-001 to S-004). */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "./names-fixture.ts";
import { assertCasesPass } from "./parser-cases.ts";

interface Finding {
  rule: string;
  message: string;
  location: { pointer?: string };
}

type Validate = (bytes: Uint8Array, options: { fileName: string }) => { diagnostics: Finding[] };

const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;

/** The diagnostics of `validate` for the input of one `val` case. */
async function validateCase(id: string): Promise<Finding[]> {
  const core: { validate: Validate } = await import(CORE_ENTRY);
  const file = join(REPO_ROOT, "conformance/cases/val", `${id}.json`);
  const testCase: { input: { text: string } } = JSON.parse(readFileSync(file, "utf8"));
  const bytes = new TextEncoder().encode(testCase.input.text);
  return core.validate(bytes, { fileName: "case.tavola.md" }).diagnostics;
}

describe("031 theme rules", () => {
  it("031/S-001 the theme.value cases pass in the validator class", async () => {
    assertCasesPass(["val-theme-value-"], "val", "validator");
    // The `srgb` mismatch of case 005 points at the token in the theme.
    const finding = (await validateCase("val-theme-value-005")).find(
      (diagnostic) => diagnostic.rule === "theme.value",
    );
    assert.equal(finding?.location.pointer, "/modifiers/mode/contexts/light/0/color/text");
  });

  it("031/S-002 the theme.required-token cases pass in the validator class", () => {
    assertCasesPass(["val-theme-required-"], "val", "validator");
  });

  it("031/S-003 the theme.contrast cases pass in the validator class", async () => {
    assertCasesPass(["val-theme-contrast-"], "val", "validator");
    // The message names the pair, the context, the ratio and the minimum.
    const finding = (await validateCase("val-theme-contrast-001")).find(
      (diagnostic) => diagnostic.rule === "theme.contrast",
    );
    assert.match(
      finding?.message ?? "",
      /`color\.text` on `color\.background` in `light` has a contrast of \d+\.\d\d:1, and it needs 4\.5:1/,
    );
  });

  it("031/S-004 the theme.unknown cases pass in the validator class", () => {
    assertCasesPass(["val-theme-unknown-"], "val", "validator");
  });
});
