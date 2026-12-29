import type { Node } from "@tavola/schemas";
import type { CellBudget, ChartData, ChartSlot, DatasetIndex } from "../chart/draw-charts.ts";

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
  /** The document language, for number text and sorting. */
  lang: string;
  /** The read data of each dataset block, by its id. The first block with an id wins. */
  datasets: DatasetIndex;
  /** The read data of each dataset block, by its node, so a block with a repeated id keeps its own. */
  datasetBlocks: WeakMap<Node, ChartData>;
  /** The CSV cells that the file may still read (pins §10). */
  cellBudget: CellBudget;
  /** Each chart slot, in document order, for the draw. */
  charts: ChartSlot[];
}
