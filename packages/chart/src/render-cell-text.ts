import type { DatasetCell, DatasetColumn, NumberFormat } from "@tavola/core";

/** The `Intl.NumberFormat` options of a number format of dataset CSV §3. */
function toIntlOptions(format: NumberFormat | undefined): Intl.NumberFormatOptions {
  const digits =
    format?.decimals === undefined
      ? {}
      : { minimumFractionDigits: format.decimals, maximumFractionDigits: format.decimals };
  if (format?.style === "currency" && format.currency !== undefined) {
    return { ...digits, style: "currency", currency: format.currency };
  }
  return { ...digits, style: format?.style === "percent" ? "percent" : "decimal" };
}

const formatters = new Map<string, Intl.NumberFormat>();
/** The key of each format object, so the cells of a column build their key once (first screen time). */
const formatKeys = new WeakMap<NumberFormat, string>();

/** One `Intl.NumberFormat` for each language and format, made once. */
function getFormatter(lang: string, format: NumberFormat): Intl.NumberFormat {
  let formatKey = formatKeys.get(format);
  if (formatKey === undefined) {
    formatKey = JSON.stringify(format);
    formatKeys.set(format, formatKey);
  }
  const key = `${lang} ${formatKey}`;
  let formatter = formatters.get(key);
  if (formatter === undefined) {
    let locale: string | undefined;
    try {
      [locale] = Intl.NumberFormat.supportedLocalesOf([lang]);
    } catch {
      // A language tag that is not well formed falls back to the default locale.
      locale = undefined;
    }
    formatter = new Intl.NumberFormat(locale ?? "en", toIntlOptions(format));
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * The text that a person sees for one cell: a number in the document language and the number
 * format of its column, or as written without one (components §3). An absent value gives "".
 */
export function renderCellText(
  cell: DatasetCell,
  column: Pick<DatasetColumn, "numberFormat">,
  lang: string,
  format: NumberFormat | undefined = column.numberFormat,
): string {
  if (cell === null) return "";
  if (typeof cell === "number" && format !== undefined)
    return getFormatter(lang, format).format(cell);
  return String(cell);
}
