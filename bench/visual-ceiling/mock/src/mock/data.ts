/**
 * Typed tables for the dataset and chart blocks (components §3, dataset-csv §1 and §3). The mock
 * reads the CSV text with the RFC 4180 dialect and types each cell by its field type.
 */

export type FieldType = "string" | "number" | "integer" | "boolean" | "date" | "datetime" | "time" | "year" | "yearmonth";

export interface NumberFormat {
  style?: "number" | "percent" | "currency";
  decimals?: number;
  currency?: string;
}

export interface Column {
  name: string;
  title: string;
  type: FieldType;
  description?: string;
  format?: NumberFormat;
  categories?: string[];
}

export type Cell = null | string | number | boolean;

export interface Table {
  id: string;
  title: string;
  description?: string;
  source?: string;
  display: "table" | "none";
  columns: Column[];
  /** Typed values; dates as epoch ms, years as numbers. */
  rows: Cell[][];
  /** The lexical form of each cell, for "Copy as CSV" (C69). */
  raw: string[][];
}

/** RFC 4180 records: quoted fields, doubled quotes, CRLF or LF (dataset-csv §1). */
export function readCsv(text: string): string[][] {
  const records: string[][] = [];
  let field = "";
  let record: string[] = [];
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      record.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }
  return records;
}

function typeValue(raw: string, type: FieldType): Cell {
  if (raw === "") return null;
  switch (type) {
    case "number":
    case "integer":
      return Number(raw);
    case "boolean":
      return raw === "true";
    case "date":
    case "datetime":
      return Date.parse(raw.length === 10 ? `${raw}T00:00:00Z` : raw);
    case "year":
      return Number(raw);
    case "yearmonth":
      return Date.parse(`${raw}-01T00:00:00Z`);
    default:
      return raw;
  }
}

/** Build a typed table from a `fields` map and `csv` text (components §3). */
export function buildTable(params: Record<string, unknown>, id: string, title: string): Table {
  const fields = (params.fields ?? {}) as Record<string, unknown>;
  const records = readCsv(String(params.csv ?? ""));
  const header = records[0] ?? [];
  const columns: Column[] = header.map((name) => {
    const spec = fields[name];
    if (typeof spec === "string") return { name, title: name, type: spec as FieldType };
    const s = (spec ?? {}) as Record<string, unknown>;
    return {
      name,
      title: typeof s.title === "string" ? s.title : name,
      type: (s.type as FieldType) ?? "string",
      description: typeof s.description === "string" ? s.description : undefined,
      format: s["number-format"] as NumberFormat | undefined,
      categories: Array.isArray(s.categories) ? (s.categories as string[]) : undefined,
    };
  });
  const body = records.slice(1).filter((r) => r.length > 1 || r[0] !== "");
  return {
    id,
    title,
    description: typeof params.description === "string" ? params.description : undefined,
    source: typeof params.source === "string" ? params.source : undefined,
    display: params.display === "none" ? "none" : "table",
    columns,
    raw: body,
    rows: body.map((r) => columns.map((c, i) => typeValue(r[i] ?? "", c.type))),
  };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * Format a cell for display (components §3 Display): `number-format` adds group separators in the
 * document language, `percent` multiplies by 100, other values show as written.
 */
export function formatCell(value: Cell, raw: string, column: Column, lang: string): string {
  if (value === null) return "";
  if ((column.type === "number" || column.type === "integer") && typeof value === "number") {
    const f = column.format;
    if (f === undefined) return raw;
    const options: Intl.NumberFormatOptions = { useGrouping: true };
    if (f.decimals !== undefined) {
      options.minimumFractionDigits = f.decimals;
      options.maximumFractionDigits = f.decimals;
    }
    if (f.style === "percent") options.style = "percent";
    if (f.style === "currency" && f.currency !== undefined) {
      options.style = "currency";
      options.currency = f.currency;
    }
    return new Intl.NumberFormat(lang, options).format(value);
  }
  return raw;
}

/** An axis or label format string for Vega-Lite (a literal that the renderer writes, never file text). */
export function d3Format(column: Column): string | undefined {
  const f = column.format;
  if (column.type !== "number" && column.type !== "integer") return undefined;
  if (f === undefined) return column.type === "integer" ? ",d" : undefined;
  const decimals = f.decimals ?? (f.style === "percent" ? 0 : 2);
  if (f.style === "percent") return `.${decimals}%`;
  return `,.${decimals}f`;
}

/** A date for detail text. */
export function formatDate(ms: number, type: FieldType): string {
  const d = new Date(ms);
  if (type === "yearmonth") return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  return d.toISOString().slice(0, 10);
}

/** The sort order of components §3: numbers, dates, false before true, categories, then the collator. */
export function compareValues(a: Cell, b: Cell, column: Column, collator: Intl.Collator): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1; // absent values go last
  if (b === null) return -1;
  if (column.categories !== undefined) return column.categories.indexOf(String(a)) - column.categories.indexOf(String(b));
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "boolean" && typeof b === "boolean") return Number(a) - Number(b);
  return collator.compare(String(a), String(b));
}
