/**
 * The dataset CSV reader of docs/spec/dataset-csv.md: the dialect of §1 and the lexical forms of
 * §2. It never guesses a value, and never throws for bad input.
 */
import { byteLength } from "../validate/context.ts";

/** One typed cell. `null` is the absent value, an empty field. */
export type DatasetCell = string | number | boolean | null;

/** A field type of dataset CSV §2. */
export type FieldType =
  | "string"
  | "number"
  | "integer"
  | "boolean"
  | "date"
  | "datetime"
  | "time"
  | "year"
  | "yearmonth";

/** The `number-format` field option of dataset CSV §3. */
export interface NumberFormat {
  style?: "number" | "percent" | "currency";
  decimals?: number;
  currency?: string;
}

/** One column of a read table, in header order. The title defaults to the header name. */
export interface DatasetColumn {
  name: string;
  type: FieldType;
  title: string;
  description?: string;
  numberFormat?: NumberFormat;
  /** The sort order of a column with a `categories` list. */
  categories?: string[];
}

/** A dataset read from its CSV text: columns in header order and one array of cells per record. */
export interface DatasetTable {
  columns: DatasetColumn[];
  rows: DatasetCell[][];
  /**
   * The written text of each number cell that differs from its shortest form, such as `418.0`
   * or `1e3`, by the key `row * columns.length + column`. A view shows numbers as written.
   */
  numberTexts?: Map<number, string>;
}

/** A problem in the CSV text. `row` counts records after the header from 1; the header is 0. */
export interface CsvDiagnostic {
  row: number;
  column: string;
  message: string;
}

/** The result of `parseDatasetCsv`: a table when the text has no problem, and its diagnostics. */
export interface CsvReadResult {
  table?: DatasetTable;
  diagnostics: CsvDiagnostic[];
}

/** The most diagnosticList one read reports. */
const DIAGNOSTIC_LIMIT = 100;

const NUMBER_FORM = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/u;
const INTEGER_FORM = /^-?(?:0|[1-9]\d*)$/u;
const DATE_FORM = /^(\d{4})-(\d{2})-(\d{2})$/u;
const TIME_PART = String.raw`([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,9})?`;
const TIME_FORM = new RegExp(`^${TIME_PART}$`, "u");
const DATETIME_FORM = new RegExp(
  String.raw`^(\d{4}-\d{2}-\d{2})T${TIME_PART}(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$`,
  "u",
);
const YEAR_FORM = /^\d{4}$/u;
const YEARMONTH_FORM = /^\d{4}-(?:0[1-9]|1[0-2])$/u;
const FIELD_TYPES: readonly FieldType[] = [
  "string",
  "number",
  "integer",
  "boolean",
  "date",
  "datetime",
  "time",
  "year",
  "yearmonth",
];

/** Whether `text` names a field type of dataset CSV §2. */
function isFieldType(text: unknown): text is FieldType {
  return FIELD_TYPES.some((type) => type === text);
}

/** Whether `text` is `YYYY-MM-DD` and names a real calendar day. */
function isCalendarDate(text: string): boolean {
  const match = DATE_FORM.exec(text);
  if (match === null) {
    return false;
  }
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  // setUTCFullYear sets the year, month and day together, so years 0 to 99 keep their leap days.
  const stamp = new Date(0);
  stamp.setUTCFullYear(year, month - 1, day);
  return stamp.getUTCMonth() === month - 1 && stamp.getUTCDate() === day;
}

/** Gives `text` when `form` holds, else `undefined`. */
function keepIf(form: boolean, text: string): string | undefined {
  return form ? text : undefined;
}

/** The reader of one non-empty field for each type: `undefined` is a value in another form. */
const READERS: Record<FieldType, (text: string) => DatasetCell | undefined> = {
  string: (text) => text,
  number: (text) => {
    const number = Number(text);
    return NUMBER_FORM.test(text) && Number.isFinite(number) ? number : undefined;
  },
  integer: (text) => {
    const number = Number(text);
    return INTEGER_FORM.test(text) && Number.isSafeInteger(number) ? number : undefined;
  },
  boolean: (text) => (text === "true" || text === "false" ? text === "true" : undefined),
  date: (text) => keepIf(isCalendarDate(text), text),
  datetime: (text) => {
    const match = DATETIME_FORM.exec(text);
    return keepIf(match !== null && isCalendarDate(match[1] ?? ""), text);
  },
  time: (text) => keepIf(TIME_FORM.test(text), text),
  year: (text) => keepIf(YEAR_FORM.test(text), text),
  yearmonth: (text) => keepIf(YEARMONTH_FORM.test(text), text),
};

/** One field as read: its text, and whether it was quoted (a quoted empty field is still absent). */
interface RawField {
  text: string;
  quoted: boolean;
}

/** An unquoted field (dataset CSV §1): a sticky pattern tried once at the start of a field. */
const PLAIN_FIELD = /[^,\r\n]*/uy;

/** The `dataset` block limits of pins §10, checked before the rows are read (security §7). */
/** Dataset CSV §1: a header name has 1 to 64 characters (pins §10) and no control character. */
const NAME_LENGTH = 64;
const CONTROL = /\p{Cc}/u;
const LIMITS = { bytes: 512 * 1024, records: 10_000, columns: 64, fieldLength: 2_000 };

/** Removes spaces and tabs at both ends of an unquoted field. */
function trimSpaces(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && (text[start] === " " || text[start] === "\t")) start += 1;
  while (end > start && (text[end - 1] === " " || text[end - 1] === "\t")) end -= 1;
  return text.slice(start, end);
}

/** Reads one field at `index`: the field, and the index after it. */
function parseRawField(csv: string, index: number): { field: RawField; next: number } {
  let start = index;
  while (csv[start] === " " || csv[start] === "\t") start += 1;
  if (csv[start] === '"') {
    // A loop of indexOf, not a pattern with a repeated group, so a long field cannot overflow.
    let text = "";
    let from = start + 1;
    let close = csv.indexOf('"', from);
    while (close !== -1 && csv[close + 1] === '"') {
      text += csv.slice(from, close + 1);
      from = close + 2;
      close = csv.indexOf('"', from);
    }
    if (close !== -1) {
      let next = close + 1;
      while (csv[next] === " " || csv[next] === "\t") next += 1;
      return { field: { text: text + csv.slice(from, close), quoted: true }, next };
    }
  }
  PLAIN_FIELD.lastIndex = index;
  const plain = PLAIN_FIELD.exec(csv)?.[0] ?? "";
  return { field: { text: trimSpaces(plain), quoted: false }, next: PLAIN_FIELD.lastIndex };
}

/** The records of RFC 4180 text, or the 0-based record where a quote breaks the dialect. */
interface SplitResult {
  records: RawField[][];
  badQuote?: number;
}

/** Splits RFC 4180 text into records. A final line break ends the last record. */
function splitRecords(csv: string): SplitResult {
  const records: RawField[][] = [];
  let record: RawField[] = [];
  let index = 0;
  while (index < csv.length) {
    const { field, next } = parseRawField(csv, index);
    record.push(field);
    const after = csv[next];
    if (!field.quoted && field.text.includes('"')) {
      return { records, badQuote: records.length };
    }
    index = next + 1;
    if (after === ",") {
      if (index === csv.length) record.push({ text: "", quoted: false });
      continue;
    }
    if (after !== undefined && after !== "\n" && after !== "\r") {
      return { records, badQuote: records.length };
    }
    if (after === "\r" && csv[index] === "\n") index += 1;
    records.push(record);
    record = [];
  }
  if (record.length > 0) records.push(record);
  return { records };
}

/** The options of one field entry of the dataset schema: a type name, or a mapping with `type`. */
type FieldEntry = Omit<DatasetColumn, "name" | "title"> & { title?: string };

/** The text value at `key` of a mapping, if any. */
function findText(entry: object, key: string): string | undefined {
  const text: unknown = Reflect.get(entry, key);
  return typeof text === "string" ? text : undefined;
}

/** A `number-format` value of dataset CSV §3, from a field entry or a chart body. */
export function toNumberFormat(format: unknown): NumberFormat | undefined {
  if (typeof format !== "object" || format === null) return undefined;
  const style = findText(format, "style");
  const decimals: unknown = Reflect.get(format, "decimals");
  const currency = findText(format, "currency");
  return {
    ...(style === "number" || style === "percent" || style === "currency" ? { style } : {}),
    ...(typeof decimals === "number" ? { decimals } : {}),
    ...(currency === undefined ? {} : { currency }),
  };
}

/** Reads a field entry of the dataset schema: a type name, or a mapping with `type`. */
function toFieldEntry(entry: unknown): FieldEntry | undefined {
  if (typeof entry === "string") {
    return isFieldType(entry) ? { type: entry } : undefined;
  }
  if (typeof entry !== "object" || entry === null) {
    return undefined;
  }
  const type: unknown = Reflect.get(entry, "type");
  if (!isFieldType(type)) {
    return undefined;
  }
  const [title, description] = [findText(entry, "title"), findText(entry, "description")];
  const numberFormat = toNumberFormat(Reflect.get(entry, "number-format"));
  const categories: unknown = Reflect.get(entry, "categories");
  return {
    type,
    ...(title === undefined ? {} : { title }),
    ...(description === undefined ? {} : { description }),
    ...(numberFormat === undefined ? {} : { numberFormat }),
    ...(Array.isArray(categories)
      ? { categories: categories.filter((name) => typeof name === "string") }
      : {}),
  };
}

/** Collects diagnosticList up to the limit. */
class DiagnosticList {
  readonly list: CsvDiagnostic[] = [];

  add(row: number, column: string, message: string): void {
    if (this.list.length < DIAGNOSTIC_LIMIT) this.list.push({ row, column, message });
  }
}

const NO_FIELD = "The header name has no field with a type.";

/** The problem with one header name by dataset CSV §1, if it has one. */
function findNameProblem(name: string, names: Set<string>): string | undefined {
  if (name === "" || names.has(name)) return "The header has an empty or repeated name.";
  if (Array.from(name).length > NAME_LENGTH || CONTROL.test(name))
    return "The header name is over 64 characters or has a control character.";
  return undefined;
}

/** The columns of the header record, with a problem for each name that breaks dataset CSV §1. */
function buildColumns(
  header: RawField[],
  fields: Record<string, unknown>,
  diagnosticList: DiagnosticList,
): DatasetColumn[] {
  const columns: DatasetColumn[] = [];
  const names = new Set<string>();
  for (const { text: name } of header) {
    const field = Object.hasOwn(fields, name) ? toFieldEntry(fields[name]) : undefined;
    const message = findNameProblem(name, names) ?? (field === undefined ? NO_FIELD : undefined);
    if (message !== undefined) diagnosticList.add(0, name, message);
    names.add(name);
    columns.push({ ...field, name, type: field?.type ?? "string", title: field?.title ?? name });
  }
  for (const key of Object.keys(fields)) {
    if (!names.has(key)) diagnosticList.add(0, key, "The field has no header name.");
  }
  return columns;
}

/** The typed cells of one record, with a problem for each value in another form. */
function buildCells(
  record: RawField[],
  row: number,
  columns: DatasetColumn[],
  diagnosticList: DiagnosticList,
  numberTexts: Map<number, string>,
): DatasetCell[] | undefined {
  // An empty line is one empty unquoted field: the dialect has no blank records.
  const emptyLine = record.length === 1 && record[0]?.quoted === false && record[0].text === "";
  if (record.length !== columns.length || emptyLine) {
    const column = columns[Math.min(record.length, columns.length - 1)]?.name ?? "";
    diagnosticList.add(
      row,
      column,
      `The record has ${String(record.length)} fields, not ${String(columns.length)}.`,
    );
    return undefined;
  }
  return columns.map((column, position) => {
    const text = record[position]?.text ?? "";
    const cell = text === "" ? null : READERS[column.type](text);
    if (cell === undefined) {
      diagnosticList.add(row, column.name, `The value is not in the ${column.type} form.`);
    } else if (cell !== null && column.categories?.includes(String(cell)) === false) {
      diagnosticList.add(row, column.name, "The value is not in the categories of its field.");
    }
    // A table comes only from text with no problem, so record `row` is table row `row - 1`.
    if (typeof cell === "number" && String(cell) !== text)
      numberTexts.set((row - 1) * columns.length + position, text);
    return cell ?? null;
  });
}

/** The record, column or field limit of pins §10 that the records go over, if any. */
function findOverLimit(records: RawField[][]): string | undefined {
  // The header record comes first, then at most LIMITS.records records.
  if (records.length > LIMITS.records + 1) return "The CSV has more than 10,000 records.";
  if ((records[0]?.length ?? 0) > LIMITS.columns) return "The CSV has more than 64 columns.";
  const long = records.some((record) =>
    // A field counts code points; only a field over the limit in UTF-16 units needs the count.
    record.some(
      ({ text }) =>
        text.length > LIMITS.fieldLength && Array.from(text).length > LIMITS.fieldLength,
    ),
  );
  return long ? "A field has more than 2,000 characters." : undefined;
}

/**
 * Reads the `csv` text of a dataset with its `fields` mapping. Gives a table only when no record
 * has a problem; otherwise gives the diagnostics with their row and column.
 */
export function parseDatasetCsv(csv: string, fields: Record<string, unknown>): CsvReadResult {
  const diagnosticList = new DiagnosticList();
  if (byteLength(csv) > LIMITS.bytes) {
    return { diagnostics: [{ row: 0, column: "", message: "The CSV text is over 512 KiB." }] };
  }
  const { records, badQuote } = splitRecords(csv);
  const overLimit = findOverLimit(records);
  if (overLimit !== undefined) return { diagnostics: [{ row: 0, column: "", message: overLimit }] };
  const header = records[0] ?? [];
  const columns = buildColumns(header, fields, diagnosticList);
  if (badQuote !== undefined) {
    diagnosticList.add(badQuote, "", "A quote is not closed, or text follows a closing quote.");
  }
  const rows: DatasetCell[][] = [];
  const numberTexts = new Map<number, string>();
  for (const [index, record] of records.slice(1).entries()) {
    const cells = buildCells(record, index + 1, columns, diagnosticList, numberTexts);
    if (cells !== undefined) rows.push(cells);
  }
  const diagnostics = diagnosticList.list;
  return diagnostics.length === 0
    ? { table: { columns, rows, numberTexts }, diagnostics }
    : { diagnostics };
}
