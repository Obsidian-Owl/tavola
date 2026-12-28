import type { Node } from "@tavola/schemas";

/** What the builders share for one document. */
export interface BuildContext {
  /** The URL of each link reference definition, by its normalised label. */
  definitions: ReadonlyMap<string, string>;
  /** The number of each footnote, in the order of its first reference. */
  footnoteNumbers: Map<string, number>;
  /** The label of each footnote, in number order: note N is at index N - 1. */
  footnoteLabels: string[];
  /** Each footnote definition, by its normalised label. */
  footnoteDefinitions: ReadonlyMap<string, Node>;
  /** The id of each heading, which wins over a heading slug as a link target (fragment §2). */
  headingIds: ReadonlySet<string>;
  /** The `blob:` URL of each checked raster asset, by its path (FR-008). */
  imageUrls: ReadonlyMap<string, string>;
}

/** A label as CommonMark matches it: case folded, with runs of white space as one space. */
export function normaliseLabel(label: string): string {
  return label.trim().replaceAll(/\s+/g, " ").toLowerCase().toUpperCase();
}
