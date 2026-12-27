import { readText } from "./files.ts";

/**
 * The name rules, read from their homes: the verbs of names §3, the words of names §4, and the
 * glossary terms, short forms and synonyms. A docs edit changes the check with no code change.
 */
export interface Lexicon {
  /** The verbs of names §3, such as `parse` and `load`. */
  readonly verbs: ReadonlySet<string>;
  /** Verbs that only `tools/factory` may use, such as `check`. */
  readonly factoryVerbs: ReadonlySet<string>;
  /** Vague verbs that a name never starts with, such as `handle`. */
  readonly vagueVerbs: ReadonlySet<string>;
  /** Names that hold nothing specific, such as `data` (names §4). */
  readonly genericNames: ReadonlySet<string>;
  /** File and module names that hold nothing specific, such as `utils` (names §4). */
  readonly genericModules: ReadonlySet<string>;
  /** Short names that names §4 allows, such as `id` and `ctx`. */
  readonly shortNames: ReadonlySet<string>;
  /** Banned words, each with its replacement, such as `doc` to `document` (names §4). */
  readonly bannedWords: ReadonlyMap<string, string>;
  /** The short forms of glossary §5, such as `csv` and `url`. */
  readonly shortForms: ReadonlySet<string>;
  /** Each synonym with its glossary term (U33). */
  readonly synonyms: ReadonlyMap<string, string>;
  /** Each word of a glossary term. */
  readonly terms: ReadonlySet<string>;
}

const GLOSSARY = "docs/glossary.md";
const NAMES = "docs/factory/names.md";

/** Reads the lexicon from the glossary and names §3 and §4 of the repository at `root`. */
export function loadLexicon(root: string): Lexicon {
  const glossary = readText(root, GLOSSARY) ?? "";
  const names = readText(root, NAMES) ?? "";
  const verbRows = tableRows(names, NAMES, "The verb lexicon", "Verb");
  const vagueRows = tableRows(names, NAMES, "The verb lexicon", "Do not write");
  const avoidRows = tableRows(names, NAMES, "Words to avoid", "Rule");
  const avoid = (label: string): string[] =>
    codeWords(avoidRows.find((row) => row[0] === label)?.[1] ?? "");
  const bannedWords = new Map<string, string>();
  const banRows = avoidRows.filter(
    (cells) => /^`[a-z]+`$/.test(cells[0] ?? "") && (cells[1] ?? "").startsWith("Never"),
  );
  for (const row of banRows) {
    const word = (row[0] ?? "").slice(1, -1);
    const spelled = codeWords(row[1] ?? "").find((name) => /^[A-Z]/.test(name));
    if (spelled !== undefined) bannedWords.set(word, splitWords(spelled)[0] ?? word);
  }
  const glossaryRows = allTableRows(glossary);
  const synonyms = new Map(
    tableRows(glossary, GLOSSARY, "Synonyms not used in code", "Synonym").map((row) => [
      (row[0] ?? "").toLowerCase(),
      (row[1] ?? "").toLowerCase(),
    ]),
  );
  return {
    verbs: new Set(verbRows.flatMap((row) => verbsOf(row[0] ?? ""))),
    factoryVerbs: new Set(
      verbRows
        .filter((row) => (row[1] ?? "").includes("`tools/factory` only"))
        .flatMap((row) => verbsOf(row[0] ?? "")),
    ),
    vagueVerbs: new Set(
      vagueRows
        .filter((row) => (row[1] ?? "").startsWith("A specific verb"))
        .flatMap((row) => verbsOf(row[0] ?? "")),
    ),
    genericNames: new Set(avoid("Generic names")),
    genericModules: new Set(avoid("Generic modules")),
    shortNames: new Set(avoid("Common short names").map((name) => name.toLowerCase())),
    bannedWords,
    shortForms: new Set(
      tableRows(glossary, GLOSSARY, "Abbreviations and units", "Abbreviation").flatMap((row) =>
        wordsOf(row[0] ?? ""),
      ),
    ),
    synonyms,
    terms: new Set(
      glossaryRows.flatMap((row) => wordsOf(row[0] ?? "")).filter((word) => !synonyms.has(word)),
    ),
  };
}

/**
 * Splits an identifier into lower-case words: `parseUrl`, `CSVTable` and `MAX_BYTES` give
 * `parse url`, `csv table` and `max bytes`.
 */
export function splitWords(name: string): string[] {
  return name
    .replaceAll(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word.length > 0)
    .map((word) => word.toLowerCase());
}

/** The body rows of the first table under the heading with `heading` whose first header is `first`. */
export function tableRows(
  markdown: string,
  file: string,
  heading: string,
  first: string,
): string[][] {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => /^#+ /.test(line) && line.includes(heading));
  const end = lines.findIndex((line, index) => index > start && /^#+ /.test(line));
  const section = lines.slice(start, end === -1 ? undefined : end);
  const header = section.findIndex((line) => cellsOf(line)[0] === first);
  if (start === -1 || header === -1) {
    const where = start === -1 ? "" : `:${start + 1}`;
    throw new Error(`${file}${where}: no table "${first}" under the heading "${heading}"`);
  }
  const rows: string[][] = [];
  for (const line of section.slice(header + 2)) {
    if (!line.startsWith("|")) break;
    rows.push(cellsOf(line));
  }
  return rows;
}

/** The rows of every table in `markdown`, header rows included. */
function allTableRows(markdown: string): string[][] {
  return markdown
    .split("\n")
    .filter((line) => line.startsWith("|") && !line.startsWith("|---"))
    .map(cellsOf);
}

/** The trimmed cells of one Markdown table line. */
export function cellsOf(line: string): string[] {
  return line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());
}

/** The names in backticks, such as `data` in "only `data`, `info`". */
export function codeWords(text: string): string[] {
  return [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
}

/** The verbs of a cell such as "`is*`, `has*`, `can*`". */
function verbsOf(cell: string): string[] {
  return codeWords(cell)
    .filter((word) => word.endsWith("*"))
    .map((word) => word.slice(0, -1));
}

function wordsOf(text: string): string[] {
  return splitWords(text.replaceAll(/\[[^\]]*\]\([^)]*\)/g, ""));
}
