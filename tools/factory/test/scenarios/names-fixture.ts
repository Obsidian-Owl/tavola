import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE_CONFIG, Fixture } from "../fixture.ts";

/** The repository that holds these tests. The fixtures copy its real rule docs. */
export const REPO_ROOT: string = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const CLI = join(REPO_ROOT, "tools/factory/src/cli.ts");

/** The synonym rows that every fixture glossary holds, so that a test knows one synonym. */
const SYNONYM_ROWS: readonly string[] = ["| presentation | deck |"];

/** The `names` block of the factory config in each fixture (data model: Config `names`). */
interface NamesConfig {
  readonly paths: readonly { readonly glob: string; readonly case: string }[];
  readonly exclude: readonly string[];
  readonly schemaCases: Readonly<Record<string, string>>;
  readonly externalKeys: readonly string[];
}

const NAMES_CONFIG: NamesConfig = {
  paths: [
    { glob: "src/**/*.ts", case: "kebab-case" },
    { glob: "docs/**/*.md", case: "kebab-case" },
    { glob: "tools/*/", case: "kebab-case" },
  ],
  exclude: [],
  schemaCases: {
    "docs/spec/schemas/front-matter.schema.json": "kebab-case",
    "docs/spec/schemas/search-records.schema.json": "camelCase",
  },
  externalKeys: [],
};

/** The real glossary, with the fixture synonym rows in its "Synonyms not used in code" table. */
function fixtureGlossary(): string {
  const text = readFileSync(join(REPO_ROOT, "docs/glossary.md"), "utf8");
  const lines = text.split("\n");
  const heading = lines.findIndex((line) => /^#+ .*Synonyms not used in code/.test(line));
  if (heading === -1) {
    return `${text.trimEnd()}\n\n## Synonyms not used in code\n\n| Synonym | Term |\n|---|---|\n${SYNONYM_ROWS.join("\n")}\n`;
  }
  const separator = lines.findIndex((line, index) => index > heading && line.startsWith("|---"));
  lines.splice(separator + 1, 0, ...SYNONYM_ROWS);
  return lines.join("\n");
}

/** A fixture repository with the real rule docs, a CALM model, the names config and the given files. */
export function namesRepo(files: Record<string, string> = {}): Fixture {
  return new Fixture(
    {
      "docs/glossary.md": fixtureGlossary(),
      "docs/factory/names.md": readFileSync(join(REPO_ROOT, "docs/factory/names.md"), "utf8"),
      "calm/model.json": JSON.stringify({ nodes: [{ "unique-id": "core" }] }),
      ...files,
    },
    { ...BASE_CONFIG, names: NAMES_CONFIG },
  );
}

export interface NamesRun {
  readonly code: number;
  /** Standard output and standard error together. */
  readonly output: string;
  readonly stderr: string;
  readonly milliseconds: number;
}

/** Runs `node tools/factory/src/cli.ts names ARGS` as a process in the fixture repository. */
export function runNames(fixture: Fixture, args: string[], stdin?: string): NamesRun {
  const start = performance.now();
  const result = spawnSync(process.execPath, [CLI, "names", ...args], {
    cwd: fixture.root,
    encoding: "utf8",
    input: stdin ?? "",
  });
  const milliseconds = performance.now() - start;
  return {
    code: result.status ?? 1,
    output: `${result.stdout}\n${result.stderr}`,
    stderr: result.stderr,
    milliseconds,
  };
}

/** The fault lines of a run: one for each fault, each with a names rule (contract §2). */
export function faultLines(output: string): string[] {
  return output.split("\n").filter((line) => / names §\d/.test(line));
}
