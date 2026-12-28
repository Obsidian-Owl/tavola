// A seeded file for regex-lint.test.ts. Lint MUST report each line that ends in "// quadratic" and no
// other line. Each quadratic pattern ran in quadratic time on hostile input before its fix.
const WORD = "[a-z][a-z0-9]*(?:-[a-z0-9]+)*";
const QUOTED = String.raw`"((?:[\x20\x21\x23-\x5b\x5d-\x7e\u{80}-\u{10ffff}]|\\")*)"`;
const ATTRIBUTE = String.raw`[ \t]*(?:#(${WORD})|\.(${WORD})|(${WORD})=(?:([a-z0-9._-]+)|${QUOTED}))`;

export const patterns: RegExp[] = [
  // The old trailing blanks of build-mapped-html.ts, and its linear fix.
  /[ \t]+$/, // quadratic
  /^[ \t]*$/,
  // The old id comment of SL-59, and its linear fix.
  /^[ \t]*id:[ \t]*([^ \t]*)[ \t]*$/, // quadratic
  /^[ \t]*id:[ \t]*([^ \t]+)[ \t]*$/,
  // The old attribute scan of parse-container-fence.ts, built from constants, and its sticky fix.
  new RegExp(ATTRIBUTE, "gu"), // quadratic
  new RegExp(ATTRIBUTE, "guy"),
];
