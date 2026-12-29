/** Scenario tests of feature 031: the `theme` rule cases in the validator class (S-001 to S-004). */
import { describe, it } from "node:test";
import { assertCasesPass } from "./parser-cases.ts";

describe("031 theme rules", () => {
  it("031/S-001 the theme.value cases pass in the validator class", () => {
    assertCasesPass(["val-theme-value-"], "val", "validator");
  });

  it("031/S-002 the theme.required-token cases pass in the validator class", () => {
    assertCasesPass(["val-theme-required-"], "val", "validator");
  });

  it("031/S-003 the theme.contrast cases pass in the validator class", () => {
    assertCasesPass(["val-theme-contrast-"], "val", "validator");
  });

  it("031/S-004 the theme.unknown cases pass in the validator class", () => {
    assertCasesPass(["val-theme-unknown-"], "val", "validator");
  });
});
