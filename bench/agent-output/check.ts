// Prototype checker for EXP-01 (FR-001, FR-007). It runs the stages Parse, Structure, Schema,
// References, Content and, for a deck, Deck fit, for the rules that EXP-01 needs. The report
// lists these rules. Offsets are UTF-16 string offsets into the file text.
import { Ajv2020, type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import GithubSlugger from "github-slugger";
import type { Blockquote, Code, Heading, Nodes, Paragraph, RootContent } from "mdast";
import { checkFences, splitLines } from "./fences.ts";
import { type ParsedFile, parseFile } from "./parse.ts";
import { parseTavolaYaml, type YamlProblem } from "./yaml-body.ts";
import chartSchema from "../../docs/spec/schemas/chart.schema.json" with { type: "json" };
import datasetSchema from "../../docs/spec/schemas/dataset.schema.json" with { type: "json" };
import frontMatterSchema from "../../docs/spec/schemas/front-matter.schema.json" with { type: "json" };

export type Severity = "error" | "warning" | "note";
export type Applicability = "machineApplicable" | "maybeIncorrect" | "hasPlaceholders";

export interface Edit {
  readonly start: number;
  readonly end: number;
  readonly newText: string;
}

export interface Fix {
  readonly applicability: Applicability;
  readonly description: string;
  readonly edits: readonly Edit[];
}

export interface Diagnostic {
  readonly rule: string;
  readonly severity: Severity;
  readonly message: string;
  readonly start: number;
  readonly end: number;
  readonly block?: string;
  readonly fixes: readonly Fix[];
}

export interface CheckOptions {
  readonly profile?: "deck";
}

// The rules that this prototype runs. The report names this list (spec §5).
export const CHECKED_RULES = [
  "fence.document-wrapper", "fence.unclosed", "fence.length-collision", "fence.premature-close", "fence.info-params",
  "meta.field-required", "meta.version-line", "meta.self-describing", "meta.unknown-key",
  "id.missing", "id.invalid", "id.duplicate", "id.heading-legacy",
  "syntax.yaml-feature", "syntax.yaml-implicit-type", "syntax.setext-heading", "syntax.extension-undeclared",
  "schema.body-parse", "schema.required", "schema.enum", "schema.value", "schema.unknown-property", "schema.diagram-subset",
  "ref.dataset-unknown", "ref.column-unknown", "ref.dataset-unused",
  "content.csv-width", "content.csv-header", "content.value-type", "content.field-type", "content.chart-option",
  "content.duplicate-point", "content.group-count", "content.pie-data", "content.fill-marker",
  "deck.marker-unknown", "deck.marker-empty", "deck.marker-duplicate", "deck.marker-nested", "deck.marker-heading",
  "deck.layout-unknown", "deck.layout-duplicate", "deck.layout-position", "deck.break-empty", "deck.statement-slide",
] as const;

let validators: { chart: ValidateFunction; dataset: ValidateFunction; frontMatter: ValidateFunction } | undefined;

function loadValidators() {
  if (validators === undefined) {
    const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
    ajv.addSchema(datasetSchema);
    validators = {
      dataset: ajv.getSchema(datasetSchema.$id) as ValidateFunction,
      chart: ajv.compile(chartSchema),
      frontMatter: ajv.compile(frontMatterSchema),
    };
  }
  return validators;
}

const ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const NOT_IDS = new Set(["y", "n", "yes", "no", "on", "off", "true", "false", "null"]);
const VIEW_MARKERS = new Set(["slide", "slide-only", "notes-only", "doc-only"]);
const ALERTS = new Set(["note", "tip", "important", "warning", "caution"]);
const LAYOUTS = new Set(["title", "section", "statement", "focus", "split", "columns", "grid", "full"]);
const FRONT_MATTER_KEYS = new Set(["tavola", "id", "title", "description", "topics", "audience", "authors", "date", "updated", "lang", "theme", "deck", "sources", "extensions", "requires"]);
const VERSION_LINE = /^tavola:[ ]+(?:"(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?"|'(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?'|(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?)[ ]*$/;

export function isValidId(value: unknown): boolean {
  return typeof value === "string" && value.length <= 64 && ID.test(value) && !NOT_IDS.has(value);
}

interface Column {
  readonly type: string;
  readonly categories?: readonly string[];
}

interface Dataset {
  readonly id?: string;
  readonly columns: Map<string, Column>;
  readonly rows: readonly Record<string, string>[];
  readonly display?: string;
  readonly node: Code;
}

class Checker {
  readonly diagnostics: Diagnostic[] = [];
  private readonly ids = new Map<string, number>();
  private readonly datasets = new Map<string, Dataset>();
  private readonly charts: { body: Record<string, unknown>; node: Code }[] = [];
  private readonly blockCounts = new Map<string, number>();
  private slideLevel = 2;

  private readonly file: ParsedFile;
  private readonly options: CheckOptions;

  constructor(file: ParsedFile, options: CheckOptions) {
    this.file = file;
    this.options = options;
  }

  private report(rule: string, severity: Severity, message: string, start: number, end: number, fixes: Fix[] = [], block?: string): void {
    this.diagnostics.push({ rule, severity, message, start, end, fixes, block });
  }

  run(): Diagnostic[] {
    const { text } = this.file;
    this.diagnostics.push(...checkFences(text, this.file.bodyStart));
    if (this.diagnostics.some((diagnostic) => diagnostic.rule === "fence.document-wrapper")) {
      return this.diagnostics;
    }
    this.checkFrontMatter();
    this.walk(this.file.tree.children, 0);
    this.checkMarkersAtTop(this.file.tree.children);
    this.checkCharts();
    this.checkFillMarkers();
    if (this.options.profile === "deck") {
      this.checkDeckFit(this.file.tree.children);
    }
    return this.diagnostics;
  }

  private yamlProblems(problems: readonly YamlProblem[], base: number, block?: string): boolean {
    let fatal = false;
    for (const problem of problems) {
      const severity: Severity = problem.rule === "syntax.yaml-implicit-type" ? "warning" : "error";
      if (problem.rule === "schema.body-parse") {
        fatal = true;
      }
      const start = base + problem.offset;
      const fixes: Fix[] =
        problem.rule === "syntax.yaml-implicit-type"
          ? [{ applicability: "maybeIncorrect", description: "Quote the value.", edits: [{ start, end: start + problem.length, newText: JSON.stringify(this.file.text.slice(start, start + problem.length)) }] }]
          : [];
      this.report(problem.rule, severity, problem.message, start, start + Math.max(problem.length, 1), fixes, block);
    }
    return fatal;
  }

  private checkFrontMatter(): void {
    const front = this.file.frontMatter;
    if (front === undefined) {
      this.report("meta.field-required", "error", "The file in Tavola mode has no front matter, so it has no `tavola`, `title`, `description` or `date`.", 0, 0, [
        { applicability: "hasPlaceholders", description: "Add front matter.", edits: [{ start: 0, end: 0, newText: '---\ntavola: "1.0"\ntitle: {{fill: title}}\ndescription: {{fill: description}}\ndate: {{fill: date}}\n---\n\n' }] },
      ]);
      return;
    }
    const lines = splitLines(front.text, 0);
    const versionLines = lines.filter((line) => line.text.startsWith("tavola:"));
    for (const [index, line] of versionLines.entries()) {
      if (index > 0 || !VERSION_LINE.test(line.text)) {
        this.report("meta.version-line", "warning", index > 0 ? "The front matter has a second `tavola:` line." : `The version line \`${line.text}\` does not match the version line form.`, front.start + line.start, front.start + line.end);
      }
    }
    const parsed = parseTavolaYaml(front.text);
    const versionProblems = parsed.problems.filter((problem) => !(problem.rule === "syntax.yaml-feature" && problem.message.includes("duplicate") && front.text.slice(problem.offset).startsWith("tavola")));
    if (this.yamlProblems(versionProblems, front.start) || parsed.value === undefined) {
      return;
    }
    const value = parsed.value;
    const missing = ["title", "description", "date"].filter((key) => value[key] === undefined || value[key] === null);
    if (versionLines.length === 0) {
      missing.unshift("tavola");
    }
    if (missing.length > 0) {
      this.report("meta.field-required", "error", `The front matter has no ${missing.map((key) => `\`${key}\``).join(", ")}.`, front.start - 4, front.start);
    }
    for (const key of ["topics", "audience"]) {
      if (value[key] === undefined) {
        this.report("meta.self-describing", "warning", `The front matter has no \`${key}\`.`, front.start - 4, front.start);
      }
    }
    for (const key of Object.keys(value)) {
      if (!FRONT_MATTER_KEYS.has(key) && !key.startsWith("x-") && !key.includes(".")) {
        this.report("meta.unknown-key", "warning", `The front matter key \`${key}\` is not defined.`, front.start, front.end);
      }
    }
    const deck = value.deck as Record<string, unknown> | undefined;
    if (deck !== undefined && typeof deck === "object" && typeof deck["slide-level"] === "number") {
      this.slideLevel = deck["slide-level"];
    }
    const { frontMatter } = loadValidators();
    const forSchema = { ...value, tavola: "1.0" };
    if (!frontMatter(forSchema)) {
      this.schemaErrors(frontMatter.errors ?? [], front.start, front.end, undefined, new Set(["/tavola"]), true);
    }
  }

  // Maps Ajv errors to one diagnostic for each instance path (one problem, one id).
  private schemaErrors(errors: readonly ErrorObject[], start: number, end: number, block: string | undefined, skip = new Set<string>(), frontMatter = false): void {
    const byPath = new Map<string, ErrorObject>();
    for (const error of errors) {
      let path = error.instancePath;
      if (error.keyword === "required") {
        path = `${path}/${(error.params as { missingProperty: string }).missingProperty}`;
      } else if (error.keyword === "additionalProperties") {
        path = `${path}/${(error.params as { additionalProperty: string }).additionalProperty}`;
      }
      if (skip.has(path) || [...skip].some((prefix) => path.startsWith(`${prefix}/`))) {
        continue;
      }
      const known = byPath.get(path);
      if (known === undefined || (known.keyword === "anyOf" && error.keyword !== "anyOf")) {
        byPath.set(path, error);
      }
    }
    for (const [path, error] of byPath) {
      const key = path.split("/").at(-1) ?? "";
      if (frontMatter && error.keyword === "required" && ["tavola", "title", "description", "date"].includes(key)) {
        continue;
      }
      if (error.keyword === "required") {
        if (key === "id" && path === "/id") {
          continue; // id.missing reports it
        }
        this.report("schema.required", "error", `The body has no \`${key}\`.`, start, end, [], block);
      } else if (error.keyword === "additionalProperties") {
        this.report("schema.unknown-property", "error", `The property \`${key}\` is not in the schema.`, start, end, [], block);
      } else if (error.keyword === "enum" || error.keyword === "const") {
        const allowed = (error.params as { allowedValues?: unknown[] }).allowedValues;
        this.report("schema.enum", "error", `The value of \`${path}\` is not allowed${allowed ? `; use one of ${allowed.join(", ")}` : ""}.`, start, end, [], block);
      } else if (error.keyword === "pattern" && key === "id") {
        this.report("id.invalid", "error", `The id at \`${path}\` breaks the id grammar.`, start, end, [], block);
      } else {
        this.report("schema.value", "error", `The value at \`${path || "/"}\` ${error.message ?? "is not valid"}.`, start, end, [], block);
      }
    }
  }

  private noteId(id: string, start: number, end: number): void {
    if (this.ids.has(id)) {
      this.report("id.duplicate", "error", `The id \`${id}\` is already used.`, start, end);
    } else {
      this.ids.set(id, start);
    }
  }

  private walk(nodes: readonly RootContent[], depth: number): void {
    for (const node of nodes) {
      if (node.type === "heading") {
        this.checkHeading(node);
      } else if (node.type === "code") {
        this.checkCode(node);
      }
      if ("children" in node && node.type !== "heading" && node.type !== "paragraph") {
        this.walk(node.children as RootContent[], depth + 1);
      }
    }
  }

  private source(node: Nodes): string {
    return this.file.text.slice(node.position?.start.offset ?? 0, node.position?.end.offset ?? 0);
  }

  private checkHeading(node: Heading): void {
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? 0;
    const source = this.source(node);
    if (!source.trimStart().startsWith("#")) {
      this.report("syntax.setext-heading", "warning", "The heading uses the setext form; use an ATX heading.", start, end, [
        { applicability: "maybeIncorrect", description: "Add a blank line before the underline.", edits: [] },
      ]);
      return;
    }
    const comment = /\s<!--\s*id:\s*(\S*)\s*-->\s*#*\s*$/.exec(source);
    if (comment !== null) {
      if (!isValidId(comment[1])) {
        this.report("id.invalid", "error", `The heading id \`${comment[1]}\` breaks the id grammar.`, start, end);
      } else {
        this.noteId(comment[1], start, end);
      }
      return;
    }
    const legacy = /\s\{#([^}\s]*)\}\s*$/.exec(source);
    if (legacy !== null) {
      const at = start + legacy.index;
      this.report("id.heading-legacy", "warning", "The heading id uses the `{#id}` form.", start, end, [
        { applicability: "machineApplicable", description: "Change the id to the comment form.", edits: [{ start: at, end: start + legacy.index + legacy[0].trimEnd().length, newText: ` <!-- id: ${legacy[1]} -->` }] },
      ]);
      if (isValidId(legacy[1])) {
        this.noteId(legacy[1], start, end);
      }
    }
  }

  private bodyStart(node: Code): number {
    const start = node.position?.start.offset ?? 0;
    const newline = this.file.text.indexOf("\n", start);
    return newline === -1 ? start : newline + 1;
  }

  private countBlock(name: string): number {
    const count = (this.blockCounts.get(name) ?? 0) + 1;
    this.blockCounts.set(name, count);
    return count;
  }

  private checkCode(node: Code): void {
    const name = node.lang ?? "";
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? 0;
    if (!["chart", "dataset", "mermaid"].includes(name)) {
      if (name.includes(".")) {
        this.report("syntax.extension-undeclared", "note", `The fence name \`${name}\` is not in \`extensions\`, so the block stays code.`, start, end);
      }
      return;
    }
    const count = this.countBlock(name);
    if (node.meta !== null && node.meta !== undefined && node.meta.trim() !== "") {
      this.report("fence.info-params", "warning", `Text follows the block name \`${name}\` on its fence line.`, start, end);
    }
    if (name === "mermaid") {
      this.checkMermaid(node, count);
      return;
    }
    const base = this.bodyStart(node);
    if (node.value.trim() === "" || /^---\s*$/m.test(node.value.split("\n")[0] ?? "")) {
      this.report("schema.body-parse", "error", `The \`${name}\` body is empty or starts with a \`---\` line.`, start, end);
      return;
    }
    const parsed = parseTavolaYaml(node.value);
    const id = typeof parsed.value?.id === "string" ? parsed.value.id : undefined;
    if (this.yamlProblems(parsed.problems, base, id) || parsed.value === undefined) {
      return;
    }
    const body = parsed.value;
    if (body.id === undefined || body.id === null) {
      const title = typeof body.title === "string" ? new GithubSlugger().slug(body.title).slice(0, 64).replace(/-+$/, "") : "";
      const derived = isValidId(title) && !this.ids.has(title) ? title : `${name}-${count}`;
      this.report("id.missing", "error", `The \`${name}\` block has no \`id\`.`, start, end, [
        { applicability: "machineApplicable", description: `Add the id \`${derived}\`.`, edits: [{ start: base, end: base, newText: `id: ${derived}\n` }] },
      ]);
    } else if (!isValidId(body.id)) {
      if (!parsed.problems.some((problem) => problem.key === "id")) {
        this.report("id.invalid", "error", `The id \`${String(body.id)}\` breaks the id grammar.`, start, end);
      }
    } else {
      this.noteId(body.id as string, start, end);
    }
    const { chart, dataset } = loadValidators();
    const validate = name === "chart" ? chart : dataset;
    if (!validate(body)) {
      this.schemaErrors(validate.errors ?? [], start, end, id, new Set(["/id"]));
    }
    if (name === "dataset") {
      this.readDataset(body, node, id);
    } else {
      this.charts.push({ body, node });
    }
  }

  private checkMermaid(node: Code, count: number): void {
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? 0;
    const lines = node.value.split("\n");
    let rest = lines;
    if (lines[0]?.trim() === "---") {
      const close = lines.indexOf("---", 1);
      const header = close === -1 ? [] : lines.slice(1, close);
      if (close === -1 || header.length !== 1 || !/^id: [a-z][a-z0-9-]*$/.test(header[0] ?? "")) {
        this.report("schema.diagram-subset", "error", "The `mermaid` header is not the form `id: <id>` between two `---` lines.", start, end);
      } else {
        const id = (header[0] as string).slice(4);
        if (!isValidId(id)) {
          this.report("id.invalid", "error", `The id \`${id}\` breaks the id grammar.`, start, end);
        } else {
          this.noteId(id, start, end);
        }
      }
      rest = close === -1 ? lines.slice(1) : lines.slice(close + 1);
    } else {
      const base = this.bodyStart(node);
      this.report("id.missing", "error", "The `mermaid` block has no `id` header.", start, end, [
        { applicability: "machineApplicable", description: "Add an id header.", edits: [{ start: base, end: base, newText: `---\nid: mermaid-${count}\n---\n` }] },
      ]);
    }
    const statements = rest.map((line) => line.trim()).filter((line) => line !== "" && !line.startsWith("%%"));
    const first = statements[0] ?? "";
    if (!/^(flowchart|graph)(\s+(TB|TD|BT|LR|RL))?$/.test(first) && first !== "sequenceDiagram") {
      this.report("schema.diagram-subset", "error", `The diagram type \`${first.split(/\s/)[0] ?? ""}\` is not in the Tavola subset.`, start, end);
    }
    if (!statements.some((line) => line.startsWith("accTitle:"))) {
      this.report("schema.required", "error", "The `mermaid` diagram has no `accTitle`.", start, end);
    }
    if (!statements.some((line) => line.startsWith("accDescr"))) {
      this.report("schema.required", "error", "The `mermaid` diagram has no `accDescr`.", start, end);
    }
    const rejected = statements.find((line) => /^(classDef|class|style|linkStyle|click)\s/.test(line) || line.includes(":::") || line.startsWith("%%{"));
    if (rejected !== undefined || rest.some((line) => line.trim().startsWith("%%{"))) {
      this.report("schema.diagram-subset", "error", `The line \`${(rejected ?? "%%{").slice(0, 40)}\` is outside the Tavola subset.`, start, end);
    }
  }

  private readDataset(body: Record<string, unknown>, node: Code, id: string | undefined): void {
    const start = node.position?.start.offset ?? 0;
    const end = node.position?.end.offset ?? 0;
    const columns = readColumns(body.fields);
    const rows = this.readCsv(body.csv, columns, start, end, id);
    const dataset: Dataset = { id, columns, rows, display: typeof body.display === "string" ? body.display : undefined, node };
    if (id !== undefined) {
      this.datasets.set(id, dataset);
    }
  }

  private readCsv(csv: unknown, columns: Map<string, Column>, start: number, end: number, block: string | undefined): Record<string, string>[] {
    if (typeof csv !== "string") {
      return [];
    }
    const records = parseCsv(csv.endsWith("\n") ? csv.slice(0, -1) : csv);
    const header = records[0] ?? [];
    const names = new Set(header);
    if (header.some((name) => name === "") || names.size !== header.length || [...columns.keys()].some((key) => !names.has(key)) || header.some((name) => !columns.has(name))) {
      this.report("content.csv-header", "error", "The `fields` keys differ from the CSV header names.", start, end, [], block);
    }
    const rows: Record<string, string>[] = [];
    for (const [index, record] of records.slice(1).entries()) {
      if (record.length !== header.length) {
        this.report("content.csv-width", "error", `CSV record ${index + 2} has ${record.length} fields, not ${header.length}.`, start, end, [], block);
        continue;
      }
      const row: Record<string, string> = {};
      header.forEach((name, column) => {
        row[name] = record[column] as string;
      });
      rows.push(row);
      for (const [name, cell] of Object.entries(row)) {
        const column = columns.get(name);
        if (column !== undefined && cell !== "" && !matchesType(cell, column)) {
          this.report("content.value-type", "error", `The cell \`${cell.slice(0, 40)}\` in record ${index + 2} is not a \`${column.type}\`.`, start, end, [], block);
        }
      }
    }
    return rows;
  }

  private checkCharts(): void {
    const used = new Map<string, Set<string>>();
    for (const { body, node } of this.charts) {
      const start = node.position?.start.offset ?? 0;
      const end = node.position?.end.offset ?? 0;
      const block = typeof body.id === "string" ? body.id : undefined;
      let dataset: { columns: Map<string, Column>; rows: readonly Record<string, string>[] } | undefined;
      if (typeof body.data === "string") {
        dataset = this.datasets.get(body.data);
        if (dataset === undefined) {
          this.report("ref.dataset-unknown", "error", `The chart names the dataset \`${body.data}\`, which is not in the file.`, start, end, [], block);
          continue;
        }
      } else if (body.data !== null && typeof body.data === "object") {
        const inline = body.data as Record<string, unknown>;
        const columns = readColumns(inline.fields);
        dataset = { columns, rows: this.readCsv(inline.csv, columns, start, end, block) };
      }
      if (dataset === undefined) {
        continue;
      }
      const yList = Array.isArray(body.y) ? (body.y as string[]) : typeof body.y === "string" ? [body.y] : [];
      const keys = [["x", body.x], ...yList.map((y) => ["y", y]), ["series", body.series]].filter((pair) => typeof pair[1] === "string") as [string, string][];
      const missing = keys.filter(([, column]) => !dataset?.columns.has(column));
      for (const [key, column] of missing) {
        this.report("ref.column-unknown", "error", `The chart key \`${key}\` names the column \`${column}\`, which is not in its dataset.`, start, end, [], block);
      }
      if (typeof body.data === "string") {
        const set = used.get(body.data) ?? new Set<string>();
        for (const [, column] of keys) {
          set.add(column);
        }
        used.set(body.data, set);
      }
      if (missing.length > 0) {
        continue;
      }
      this.checkChartContent(body, dataset, yList, start, end, block);
    }
    for (const [id, dataset] of this.datasets) {
      if (dataset.display !== "none") {
        continue;
      }
      const columns = used.get(id);
      if (columns === undefined || [...dataset.columns.keys()].some((name) => !columns.has(name))) {
        const start = dataset.node.position?.start.offset ?? 0;
        this.report("ref.dataset-unused", "error", `No chart uses the hidden dataset \`${id}\`, or one of its columns.`, start, dataset.node.position?.end.offset ?? start, [], id);
      }
    }
  }

  private checkChartContent(body: Record<string, unknown>, dataset: { columns: Map<string, Column>; rows: readonly Record<string, string>[] }, yList: string[], start: number, end: number, block: string | undefined): void {
    const type = body.type as string;
    const xType = dataset.columns.get(body.x as string)?.type ?? "";
    const allowedX: Record<string, string[]> = {
      bar: ["string", "integer", "year", "yearmonth", "date"],
      line: ["date", "datetime", "yearmonth", "year", "integer", "number", "string"],
      area: ["date", "datetime", "yearmonth", "year", "integer", "number", "string"],
      scatter: ["number", "integer", "date", "datetime", "year"],
      pie: ["string"],
      donut: ["string"],
    };
    if (allowedX[type] !== undefined) {
      const badY = yList.filter((y) => !["number", "integer"].includes(dataset.columns.get(y)?.type ?? ""));
      if (!(allowedX[type] as string[]).includes(xType) || badY.length > 0) {
        this.report("content.field-type", "error", `The \`${type}\` chart does not allow a \`${badY.length > 0 ? dataset.columns.get(badY[0] as string)?.type : xType}\` field on that axis.`, start, end, [], block);
      }
    }
    if (body.y === undefined && body.aggregate !== "count") {
      this.report("schema.required", "error", "The chart has no `y`, and its `aggregate` is not `count`.", start, end, [], block);
    }
    const option = (key: string, allowed: string[]) => {
      if (body[key] !== undefined && !allowed.includes(type)) {
        this.report("content.chart-option", "error", `The key \`${key}\` is not allowed on a \`${type}\` chart.`, start, end, [], block);
      }
    };
    option("stack", ["bar", "area"]);
    option("horizontal", ["bar"]);
    option("sort", ["bar", "pie", "donut"]);
    option("labels", ["bar", "line", "pie", "donut"]);
    if (type === "area" && body.stack === false) {
      this.report("content.chart-option", "error", "An `area` chart does not allow `stack: false`; use a `line` chart.", start, end, [], block);
    }
    if (body.zero === false && !["line", "scatter"].includes(type)) {
      this.report("content.chart-option", "error", `A \`${type}\` chart does not allow \`zero: false\`.`, start, end, [], block);
    }
    if (body.series !== undefined && Array.isArray(body.y)) {
      this.report("content.chart-option", "error", "The chart has `series` with a `y` list.", start, end, [], block);
    }
    if (type === "scatter" && body.aggregate !== undefined) {
      this.report("content.chart-option", "error", "A `scatter` chart does not allow `aggregate`.", start, end, [], block);
    }
    if ((type === "pie" || type === "donut") && (body.series !== undefined || Array.isArray(body.y))) {
      this.report("content.chart-option", "error", `A \`${type}\` chart does not allow \`series\` or a \`y\` list.`, start, end, [], block);
    }
    const series = typeof body.series === "string" ? body.series : undefined;
    const groups = series !== undefined ? new Set(dataset.rows.map((row) => row[series])).size : yList.length;
    if (type !== "pie" && type !== "donut" && groups > 8) {
      this.report("content.group-count", "error", `The chart needs ${groups} colour groups, more than 8.`, start, end, [], block);
    }
    if (body.aggregate === undefined && ["bar", "line", "area", "pie", "donut"].includes(type)) {
      const seen = new Set<string>();
      for (const row of dataset.rows) {
        const key = `${row[body.x as string]}\u0000${series === undefined ? "" : row[series]}`;
        if (seen.has(key)) {
          this.report("content.duplicate-point", "error", `Two rows have the same \`x\` value \`${row[body.x as string]}\`${series === undefined ? "" : " and series"}.`, start, end, [], block);
          break;
        }
        seen.add(key);
      }
    }
    if ((type === "pie" || type === "donut") && typeof body.y === "string") {
      const values = dataset.rows.map((row) => Number(row[body.y as string]));
      const slices = new Set(dataset.rows.map((row) => row[body.x as string])).size;
      const sum = values.reduce((total, value) => total + (Number.isFinite(value) ? value : 0), 0);
      if (slices < 2 || slices > 6 || values.some((value) => value < 0) || sum <= 0) {
        this.report("content.pie-data", "error", `The \`${type}\` has ${slices} slices; it needs 2 to 6, with values of 0 or more and a sum above 0.`, start, end, [], block);
      }
    }
  }

  private checkFillMarkers(): void {
    const pattern = /\{\{fill:/g;
    for (const match of this.file.text.matchAll(pattern)) {
      this.report("content.fill-marker", "error", "A `{{fill: …}}` marker is still in the file.", match.index ?? 0, (match.index ?? 0) + match[0].length);
    }
  }

  // Marker blocks: rules 2, 6, 7, 8 and 9 of views-and-deck §4.
  private readMarkers(node: Blockquote): { view: string[]; layouts: string[]; unknown: string[]; alert: boolean; empty: boolean } {
    const first = node.children[0];
    const result = { view: [] as string[], layouts: [] as string[], unknown: [] as string[], alert: false, empty: false };
    if (first?.type !== "paragraph") {
      return result;
    }
    const text = paragraphText(first).replace(/\\\[/g, "[");
    const tokens = /^\s*((?:\[![^\]\s]+(?: [^\]]+)?\]\s*)+)/.exec(text);
    if (tokens === null) {
      return result;
    }
    for (const token of (tokens[1] as string).matchAll(/\[!([^\]\s]+)(?: ([^\]]+))?\]/g)) {
      const name = (token[1] as string).toLowerCase();
      if (VIEW_MARKERS.has(name)) {
        result.view.push(name);
      } else if (name === "layout") {
        result.layouts.push((token[2] ?? "").trim());
      } else if (ALERTS.has(name)) {
        result.alert = true;
      } else {
        result.unknown.push(name);
      }
    }
    result.empty = text.slice(tokens[0].length).trim() === "" && node.children.length === 1;
    return result;
  }

  private checkMarkersAtTop(nodes: readonly RootContent[]): void {
    let lastHeading: Heading | undefined;
    let layoutsOnSlide = 0;
    for (const [index, node] of nodes.entries()) {
      if (node.type === "heading") {
        lastHeading = node;
        if (node.depth <= this.slideLevel) {
          layoutsOnSlide = 0;
        }
        continue;
      }
      if (node.type !== "blockquote") {
        continue;
      }
      const start = node.position?.start.offset ?? 0;
      const end = node.position?.end.offset ?? 0;
      const markers = this.readMarkers(node);
      for (const name of markers.unknown) {
        this.report("deck.marker-unknown", "warning", `The token \`[!${name}]\` is not a view marker, a layout marker or an alert.`, start, end);
      }
      if (markers.view.length === 0 && markers.layouts.length === 0) {
        continue;
      }
      if (markers.view.length > 1 || markers.layouts.length > 1) {
        this.report("deck.marker-duplicate", "error", "The marker block holds two view markers or two layout markers.", start, end);
      }
      this.checkMarkerContent(node.children);
      const previous = nodes[index - 1];
      const followsHeading = previous?.type === "heading";
      for (const layout of markers.layouts) {
        if (!LAYOUTS.has(layout)) {
          this.report("deck.layout-unknown", "error", `The layout \`${layout}\` is not one of the eight layouts.`, start, end);
        }
        layoutsOnSlide += 1;
        if (layoutsOnSlide > 1) {
          this.report("deck.layout-duplicate", "error", "The slide has a second `layout` marker block.", start, end);
        } else if (!(followsHeading && lastHeading !== undefined && lastHeading.depth <= this.slideLevel && markers.empty)) {
          this.report("deck.layout-position", "warning", "The `layout` marker block does not stand directly after the slide heading.", start, end);
        }
      }
      if (markers.view.length > 0 && markers.empty && markers.layouts.length === 0 && (!followsHeading || markers.view.includes("notes-only"))) {
        this.report("deck.marker-empty", "warning", "The empty marker block has no effect: it does not directly follow its heading.", start, end);
      }
    }
  }

  private checkMarkerContent(children: readonly RootContent[]): void {
    for (const child of children) {
      const start = child.position?.start.offset ?? 0;
      const end = child.position?.end.offset ?? 0;
      if (child.type === "heading") {
        this.report("deck.marker-heading", "error", "The marker block holds a heading.", start, end);
      } else if (child.type === "blockquote") {
        const inner = this.readMarkers(child);
        if (inner.view.length > 0 || inner.layouts.length > 0) {
          this.report("deck.marker-nested", "error", "A marker block is inside a marker block.", start, end);
        }
      }
      if ("children" in child && child.type !== "paragraph" && child.type !== "heading") {
        this.checkMarkerContent(child.children as RootContent[]);
      }
    }
  }

  // Deck fit, for a deck only: deck.break-empty and deck.statement-slide.
  private checkDeckFit(nodes: readonly RootContent[]): void {
    interface Part {
      items: number;
      prose: number;
      breakNode?: RootContent;
    }
    let slide: { heading: Heading; parts: Part[]; sectionSlide: boolean; scope: string | undefined } | undefined;
    const finish = () => {
      if (slide === undefined) {
        return;
      }
      for (const part of slide.parts.slice(1)) {
        if (part.items === 0 && part.breakNode !== undefined) {
          const start = part.breakNode.position?.start.offset ?? 0;
          this.report("deck.break-empty", "warning", "The thematic break starts a slide part with no slide items, so it gives no slide.", start, part.breakNode.position?.end.offset ?? start);
        }
      }
      const items = slide.parts.reduce((total, part) => total + part.items, 0);
      const prose = slide.parts.reduce((total, part) => total + part.prose, 0);
      if (!slide.sectionSlide && items === 0 && prose > 0) {
        const start = slide.heading.position?.start.offset ?? 0;
        this.report("deck.statement-slide", "warning", "The slide shows only its title, because all its prose goes to the notes.", start, slide.heading.position?.end.offset ?? start);
      }
    };
    for (const node of nodes) {
      if (node.type === "heading" && node.depth <= this.slideLevel) {
        finish();
        const titleRepeat = node.depth === 1 && slide === undefined;
        slide = titleRepeat ? undefined : { heading: node, parts: [{ items: 0, prose: 0 }], sectionSlide: node.depth < this.slideLevel, scope: undefined };
        continue;
      }
      if (slide === undefined) {
        continue;
      }
      const part = slide.parts.at(-1) as Part;
      if (node.type === "thematicBreak") {
        slide.parts.push({ items: 0, prose: 0, breakNode: node });
        continue;
      }
      if (node.type === "heading") {
        slide.sectionSlide = false;
        continue; // a cell heading or a bold text item
      }
      if (node.type === "blockquote") {
        const markers = this.readMarkers(node);
        if (markers.empty) {
          slide.scope = markers.view[0] ?? slide.scope;
          continue;
        }
        if (markers.view.includes("notes-only") || markers.view.includes("doc-only") || markers.alert) {
          part.prose += 1;
          continue;
        }
        part.items += 1;
        slide.sectionSlide = false;
        continue;
      }
      if (node.type === "paragraph") {
        const onlyImage = node.children.length === 1 && node.children[0]?.type === "image";
        if (onlyImage || slide.scope === "slide" || slide.scope === "slide-only") {
          part.items += 1;
          slide.sectionSlide = false;
        } else if (slide.scope !== "doc-only") {
          part.prose += 1;
        }
        continue;
      }
      if (["list", "code", "table"].includes(node.type) && slide.scope !== "doc-only") {
        part.items += 1;
        slide.sectionSlide = false;
      }
    }
    finish();
  }
}

function paragraphText(node: Paragraph): string {
  return node.children.map((child) => ("value" in child ? child.value : child.type === "break" ? "\n" : "children" in child ? paragraphText(child as unknown as Paragraph) : "")).join("");
}

function readColumns(fields: unknown): Map<string, Column> {
  const columns = new Map<string, Column>();
  if (fields === null || typeof fields !== "object") {
    return columns;
  }
  for (const [name, spec] of Object.entries(fields as Record<string, unknown>)) {
    if (typeof spec === "string") {
      columns.set(name, { type: spec });
    } else if (spec !== null && typeof spec === "object") {
      const field = spec as { type?: unknown; categories?: unknown };
      columns.set(name, { type: String(field.type ?? ""), categories: Array.isArray(field.categories) ? field.categories.map(String) : undefined });
    }
  }
  return columns;
}

export function parseCsv(text: string): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;
  let wasQuoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"' && field.trim() === "") {
      quoted = true;
      wasQuoted = true;
      field = "";
    } else if (char === ",") {
      record.push(wasQuoted ? field : field.trim());
      field = "";
      wasQuoted = false;
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") {
        index += 1;
      }
      record.push(wasQuoted ? field : field.trim());
      records.push(record);
      record = [];
      field = "";
      wasQuoted = false;
    } else {
      field += char;
    }
  }
  record.push(wasQuoted ? field : field.trim());
  records.push(record);
  return records;
}

const TYPE_FORMS: Record<string, RegExp> = {
  number: /^-?(0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?$/,
  integer: /^-?(0|[1-9][0-9]*)$/,
  boolean: /^(true|false)$/,
  date: /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$/,
  datetime: /^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])T([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]{1,9})?(Z|[+-]([01][0-9]|2[0-3]):[0-5][0-9])$/,
  time: /^([01][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9](\.[0-9]{1,9})?$/,
  year: /^[0-9]{4}$/,
  yearmonth: /^[0-9]{4}-(0[1-9]|1[0-2])$/,
};

function matchesType(cell: string, column: Column): boolean {
  if (column.categories !== undefined && !column.categories.includes(cell)) {
    return false;
  }
  const form = TYPE_FORMS[column.type];
  if (form === undefined) {
    return true;
  }
  if (!form.test(cell)) {
    return false;
  }
  if (column.type === "date") {
    const date = new Date(`${cell}T00:00:00Z`);
    return date.toISOString().startsWith(cell);
  }
  return true;
}

export function checkFile(text: string, options: CheckOptions = {}): Diagnostic[] {
  return new Checker(parseFile(text), options).run();
}

export function countErrors(diagnostics: readonly Diagnostic[]): number {
  return diagnostics.filter((diagnostic) => diagnostic.severity === "error").length;
}

// The `agent` format of AGT-05: at most 20 diagnostics, one line each.
export function formatAgent(text: string, diagnostics: readonly Diagnostic[], uri: string): string {
  const order = { error: 0, warning: 1, note: 2 };
  const sorted = [...diagnostics].sort((left, right) => order[left.severity] - order[right.severity] || left.start - right.start);
  const lines = sorted.slice(0, 20).map((diagnostic) => {
    const before = text.slice(0, diagnostic.start);
    const line = before.split("\n").length;
    const column = diagnostic.start - before.lastIndexOf("\n");
    const fix = diagnostic.fixes[0];
    return `${uri}:${line}:${column} ${diagnostic.severity} ${diagnostic.rule}: ${diagnostic.message}${fix !== undefined ? ` Fix: ${fix.description}` : ""}`;
  });
  const errors = countErrors(diagnostics);
  lines.push(`${errors} error(s), ${diagnostics.length - errors} other diagnostic(s).`);
  return lines.join("\n");
}
