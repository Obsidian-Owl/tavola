import { describe, it } from "node:test";
import { assertCasesPass } from "./parser-cases.ts";

describe("HTML mapper", () => {
  it("017/S-001 the three exact br forms give break nodes, and other br tags stay html", () => {
    assertCasesPass(["syn-html-break-"]);
  });

  it("017/S-002 sub, sup and kbd pairs give subscript, superscript and keyboard nodes", () => {
    assertCasesPass(["syn-html-pair-"]);
  });

  it("017/S-003 tags in capitals, with attributes, unpaired, across parents or overlapping stay html", () => {
    assertCasesPass(["syn-html-unpaired-"]);
  });

  it("017/S-004 whole comments give comment nodes, and every other raw HTML run stays html", () => {
    assertCasesPass(["syn-html-comment-", "syn-html-raw-"]);
  });
});
