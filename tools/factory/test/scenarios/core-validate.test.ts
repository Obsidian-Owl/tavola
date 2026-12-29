import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { childEnvironment } from "./child-environment.ts";
import { REPO_ROOT } from "./names-fixture.ts";

/** The parts of `@tavola/core` and `@tavola/schemas` that these tests call (plan §3 of feature 029). */
interface Location {
  byteStart: number;
  byteEnd: number;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  block?: string;
  pointer?: string;
  snippet?: string;
}

interface Diagnostic {
  rule: string;
  severity: string;
  message: string;
  help?: string;
  url?: string;
  fingerprint?: string;
  fixes?: unknown[];
  location: Location;
}

type Validate = (
  bytes: Uint8Array,
  options: { fileName: string },
) => { tree: { type: string }; diagnostics: Diagnostic[] };

type FindSchemaMismatches = (schema: string, value: unknown) => unknown[];

const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;
const SCHEMAS_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/schemas/src/index.ts")).href;
const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const VAL_CASES = join(REPO_ROOT, "conformance/cases/val");
const EXAMPLE = join(REPO_ROOT, "docs/architecture/examples/quarterly-review.tavola.md");
const RULE_URL = "https://obsidian-owl.github.io/tavola/rules/";

const FRONT_MATTER =
  '---\ntavola: "1.0"\ntitle: Note\ndescription: A short note for the case.\ndate: 2026-12-29\n' +
  "topics:\n  - cases\naudience:\n  - testers\n---\n\n# Note\n\n";

/** One file with a problem of each kind that this slice reports. */
const MIXED =
  FRONT_MATTER.replace("date: 2026-12-29\n", "date: 2026-12-29\ncolour: blue\n") +
  "Summary\n=======\n\n<div>Boxed.</div>\n\n## Plan {#plan}\n\n" +
  "```dataset\nid: Sales\ntitle: Sales\nfields:\n  quarter: string\ncsv: |\n  quarter\n  Q1\n```\n\n" +
  "```chart\nid: sales-chart\ntype: bars\ntitle: Sales\ndescription: Sales rose.\ndata: sales\nx: quarter\n```\n\n" +
  "![Logo](assets/logo.png)\n";

async function loadValidate(): Promise<Validate> {
  const core: { validate?: Validate } = await import(CORE_ENTRY);
  assert.ok(core.validate !== undefined, "@tavola/core exports validate");
  return core.validate;
}

async function loadSchemaCheck(): Promise<FindSchemaMismatches> {
  const schemas: { findSchemaMismatches: FindSchemaMismatches } = await import(SCHEMAS_ENTRY);
  return schemas.findSchemaMismatches;
}

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** The first 16 hexadecimal digits of the fingerprint hash of diagnostic §field rules. */
function computeFingerprint(diagnostic: Diagnostic): string {
  const { block = "", pointer = "", snippet = "" } = diagnostic.location;
  const input = [diagnostic.rule, block, pointer, snippet].join("\n");
  return createHash("sha256").update(input).digest("hex").slice(0, 16);
}

interface CaseResult {
  id: string;
  outcome: string;
  differences: string[];
}

/** Run the `val` cases whose ids start with one of the prefixes, in the validator class only. */
function assertValidatorCasesPass(prefixes: string[]): void {
  const suite = mkdtempSync(join(tmpdir(), "tavola-sl27-"));
  mkdirSync(join(suite, "cases"), { recursive: true });
  cpSync(join(REPO_ROOT, "conformance/files"), join(suite, "files"), { recursive: true });
  const ids: string[] = [];
  for (const prefix of prefixes) {
    const files = readdirSync(VAL_CASES).filter((file) => file.startsWith(prefix));
    assert.ok(files.length > 0, `no case starts with ${prefix}`);
    for (const file of files) {
      cpSync(join(VAL_CASES, file), join(suite, "cases", file));
      ids.push(file.replace(/\.json$/, ""));
    }
  }
  const run = spawnSync(
    process.execPath,
    [
      HARNESS,
      "run",
      "--suite",
      suite,
      "--adapter",
      `node ${NODE_ADAPTER}`,
      "--classes",
      "validator",
    ],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 120_000 },
  );
  const folder = join(suite, "results", "tavola-core");
  const [file] = existsSync(folder) ? readdirSync(folder) : [];
  assert.ok(file !== undefined, `the harness wrote no results file: ${run.stdout}${run.stderr}`);
  const results: { cases: CaseResult[] } = JSON.parse(readFileSync(join(folder, file), "utf8"));
  assert.deepEqual(results.cases.map((result) => result.id).toSorted(), ids.toSorted());
  for (const result of results.cases) {
    assert.equal(result.outcome, "pass", `${result.id}: ${result.differences.join("; ")}`);
  }
}

/** The rule ids of the conformance set: every error rule of a category marked Yes in rules §rule ids. */
function loadConformanceErrorRules(): Set<string> {
  const text = readFileSync(join(REPO_ROOT, "docs/spec/rules.md"), "utf8");
  const inSet = new Set(
    [...text.matchAll(/^\| \[`([a-z0-9]+)`\]\(#[a-z-]+\) \| [^|]+ \| Yes \|$/gm)].map(
      (match) => match[1],
    ),
  );
  const rules = new Set<string>();
  for (const match of text.matchAll(/^\| `([a-z0-9]+)\.([a-z0-9-]+)` \| error/gm)) {
    if (inSet.has(match[1] ?? "")) rules.add(`${match[1]}.${match[2]}`);
  }
  return rules;
}

/** The rule ids that `parse` reports, which keep the messages of SL-09 to SL-11. */
const PARSE_RULES = new Set([
  "syntax.encoding",
  "syntax.bom",
  "meta.version-unsupported",
  "limit.exceeded",
  "fence.info-params",
  "asset.invalid",
  "asset.mismatch",
]);

const PROBLEM_PHRASES = [
  "has no",
  "is not closed",
  "appears twice",
  "is not allowed",
  "needs",
  "is longer than",
  "has more",
  "is not valid",
];

/** The template faults of one message or help text: one sentence, a word limit and no banned word. */
function findTemplateFaults(text: string, wordLimit: number): string[] {
  const faults: string[] = [];
  const plain = text.replaceAll(/`[^`]*`/g, "CODE");
  if (!/^[A-Z`].*\.$/s.test(text))
    faults.push("is not one sentence with a capital and a full stop");
  if (/[.!?] [A-Z]/.test(plain)) faults.push("has more than one sentence");
  if (plain.split(/\s+/).length > wordLimit) faults.push(`has more than ${wordLimit} words`);
  if (text.length > 300) faults.push("has more than 300 characters");
  if (/\binvalid\b|\billegal\b|\byou\b/i.test(plain)) faults.push("uses a banned word");
  return faults;
}

describe("validator", () => {
  it("029/S-001 validate gives no problem for the example file and full locations for each diagnostic", async () => {
    const validate = await loadValidate();
    const findSchemaMismatches = await loadSchemaCheck();
    const example = validate(new Uint8Array(readFileSync(EXAMPLE)), {
      fileName: "quarterly-review.tavola.md",
    });
    assert.deepEqual(
      example.diagnostics.filter((diagnostic) => diagnostic.severity !== "note"),
      [],
      "the example file has no error and no warning",
    );
    const { diagnostics } = validate(encode(MIXED), { fileName: "mixed.tavola.md" });
    const rules = new Set(diagnostics.map((diagnostic) => diagnostic.rule));
    for (const rule of [
      "meta.unknown-key",
      "syntax.setext-heading",
      "syntax.raw-html",
      "id.heading-legacy",
      "id.invalid",
      "schema.enum",
      "asset.missing",
    ]) {
      assert.ok(rules.has(rule), `the mixed file gives ${rule}`);
    }
    const starts = diagnostics.map((diagnostic) => diagnostic.location.byteStart);
    assert.deepEqual(
      starts,
      starts.toSorted((left, right) => left - right),
      "diagnostics are in byte order",
    );
    const bytes = encode(MIXED);
    for (const diagnostic of diagnostics) {
      assert.deepEqual(findSchemaMismatches("diagnostic", diagnostic), [], diagnostic.rule);
      assert.equal(diagnostic.fixes, undefined, `${diagnostic.rule} has no fixes in SL-27`);
      assert.equal(diagnostic.url, `${RULE_URL}${diagnostic.rule}`);
      assert.equal(diagnostic.fingerprint, computeFingerprint(diagnostic), diagnostic.rule);
      const { byteStart, byteEnd, snippet } = diagnostic.location;
      const source = new TextDecoder().decode(bytes.slice(byteStart, byteEnd));
      assert.ok(snippet !== undefined, `${diagnostic.rule} has a snippet`);
      assert.ok(source.startsWith(snippet.slice(0, 20)), `${diagnostic.rule}: snippet ${snippet}`);
    }
    const inBlock = diagnostics.find((diagnostic) => diagnostic.rule === "schema.enum");
    assert.equal(inBlock?.location.block, "sales-chart");
    assert.equal(inBlock?.location.pointer, "/type");
  });

  it("029/S-002 the Structure rule cases pass in the validator class", () => {
    assertValidatorCasesPass([
      "val-valid-",
      "val-syntax-",
      "val-meta-",
      "val-id-",
      "val-location-",
    ]);
  });

  it("029/S-003 the Schema, asset and one problem, one id cases pass in the validator class", () => {
    assertValidatorCasesPass(["val-schema-", "val-asset-", "val-limit-", "val-stage-"]);
  });

  it("029/S-004 each message and help keeps the message template", async () => {
    const validate = await loadValidate();
    const conformanceErrors = loadConformanceErrorRules();
    assert.ok(conformanceErrors.has("id.missing"), "the registry lists id.missing in the set");
    const faults: string[] = [];
    let count = 0;
    for (const file of readdirSync(VAL_CASES)) {
      const entry: { input: { text?: string; path?: string; fileName?: string } } = JSON.parse(
        readFileSync(join(VAL_CASES, file), "utf8"),
      );
      const bytes =
        entry.input.path === undefined
          ? encode(entry.input.text ?? "")
          : new Uint8Array(readFileSync(join(REPO_ROOT, entry.input.path)));
      const { diagnostics } = validate(bytes, { fileName: entry.input.fileName ?? "case.md" });
      for (const diagnostic of diagnostics) {
        count += 1;
        const where = `${file} ${diagnostic.rule}`;
        for (const fault of findTemplateFaults(diagnostic.message, 25)) {
          faults.push(`${where}: message ${fault}: ${diagnostic.message}`);
        }
        if (diagnostic.help !== undefined) {
          for (const fault of findTemplateFaults(diagnostic.help, 20)) {
            faults.push(`${where}: help ${fault}: ${diagnostic.help}`);
          }
        }
        const isOwn = !PARSE_RULES.has(diagnostic.rule);
        const hasPhrase = PROBLEM_PHRASES.some((phrase) => diagnostic.message.includes(phrase));
        if (isOwn && conformanceErrors.has(diagnostic.rule) && !hasPhrase) {
          faults.push(`${where}: message has no problem phrase: ${diagnostic.message}`);
        }
      }
    }
    assert.ok(count > 40, `the cases give ${count} diagnostics`);
    assert.deepEqual(faults, []);
  });
});
