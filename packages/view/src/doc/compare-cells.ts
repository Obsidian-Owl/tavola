// A number as a table shows it: an optional sign, digits with comma groups, and a decimal part.
const NUMBER = /^[-+]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?%?$/;

/** The number in a cell, or undefined when the cell holds words. */
export function readCellNumber(text: string): number | undefined {
  const trimmed = text.trim();
  if (!NUMBER.test(trimmed)) return undefined;
  return Number.parseFloat(trimmed.replaceAll(",", ""));
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Compare two cells for an up sort: numbers in numeric order before words, then words by the collator. */
export function compareCells(left: string, right: string): number {
  const leftNumber = readCellNumber(left);
  const rightNumber = readCellNumber(right);
  if (leftNumber !== undefined && rightNumber !== undefined) return leftNumber - rightNumber;
  if (leftNumber !== undefined) return -1;
  if (rightNumber !== undefined) return 1;
  return collator.compare(left.trim(), right.trim());
}
