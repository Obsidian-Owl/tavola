import type { Node } from "@tavola/schemas";
import type { RichContext } from "../mock/rich.ts";

/** What the builders share for one document. */
export interface BuildContext {
  /** The URL of each link reference definition, by its identifier, which core normalises. */
  definitions: ReadonlyMap<string, string>;
  /** The number of each footnote, in the order of its first reference. */
  footnoteNumbers: Map<string, number>;
  /** The label of each footnote, in number order: note N is at index N - 1. */
  footnoteLabels: string[];
  /** Each footnote definition, by its identifier, which core normalises. */
  footnoteDefinitions: ReadonlyMap<string, Node>;
  /** The id of each heading, which wins over a heading slug as a link target (fragment §2). */
  headingIds: ReadonlySet<string>;
  /** The `blob:` URL of each checked raster asset, by its path (FR-008). */
  imageUrls: ReadonlyMap<string, string>;
  /** Mock: the theme, view and render queue of the planned slices (FR-008). */
  rich: RichContext;
  /** The contents entries, for each `toc` block (layout-blocks §4). */
  contents: { id: string; depth: number; text: string }[];
}
