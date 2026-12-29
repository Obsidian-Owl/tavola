/* oxlint-disable no-underscore-dangle -- engine config §2.2 names the row key _row */
/**
 * The Vega-Lite step of the frame bundle (engine config §2.3): a checked spec of the locked
 * Vega-Lite profile to a Vega spec. The spec holds its theme config, so no other config applies.
 */
import { compile } from "vega-lite";

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Vega-Lite groups an area path by its `order` field, so the `_row` order of compiler rule 8 would
 * split each area into one path for each row. A path facet and its impute never group by `_row`.
 */
function removeRowGrouping(value: unknown): void {
  if (Array.isArray(value)) {
    for (const entry of value) removeRowGrouping(entry);
    return;
  }
  if (!isMapping(value)) return;
  const isGrouping = isMapping(value.facet) || value.type === "impute";
  const owner = isMapping(value.facet) ? value.facet : value;
  if (isGrouping && Array.isArray(owner.groupby)) {
    owner.groupby = owner.groupby.filter((field) => field !== "_row");
  }
  for (const entry of Object.values(value)) removeRowGrouping(entry);
}

/** Compiles a checked Vega-Lite spec to Vega. */
export function buildVegaSpec(spec: Record<string, unknown>): Record<string, unknown> {
  // The profile check has run on `spec` in the page, and again in the Worker before this step.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- assertLockedSpec checked the spec against the locked profile.
  const { spec: compiled } = compile(spec as unknown as Parameters<typeof compile>[0]);
  removeRowGrouping(compiled);
  return { ...compiled };
}
