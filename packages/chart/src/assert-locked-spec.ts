/**
 * The profile check of feature 033 FR-006: a Vega-Lite spec must use only the keys and marks of the
 * locked Vega-Lite profile (engine config §2.1). The check throws on the first key outside it.
 */

const SCHEMA = "https://vega.github.io/schema/vega-lite/v6.json";
const TOP_KEYS = new Set([
  "$schema",
  "data",
  "mark",
  "encoding",
  "layer",
  "width",
  "height",
  "autosize",
  "padding",
  "description",
  "config",
]);
const MARKS = new Set(["bar", "line", "area", "point", "arc", "text", "rule"]);
const MARK_KEYS = new Set([
  "type",
  "point",
  "filled",
  "innerRadius",
  "outerRadius",
  "padAngle",
  "opacity",
  "strokeWidth",
  "strokeDash",
  "size",
  "shape",
  "align",
  "baseline",
  "dx",
  "dy",
  "orient",
]);
const CHANNELS = new Set([
  "x",
  "y",
  "xOffset",
  "yOffset",
  "color",
  "shape",
  "strokeDash",
  "theta",
  "radius",
  "text",
  "order",
  "detail",
]);
const CHANNEL_KEYS = new Set([
  "field",
  "type",
  "title",
  "sort",
  "format",
  "value",
  "stack",
  "scale",
  "axis",
  "legend",
]);
const TYPES = new Set(["quantitative", "nominal", "ordinal", "temporal"]);
const STACKS = new Set(["zero", "normalize", null]);
const SCALE_TYPES = new Set(["linear", "utc", "band", "point"]);
const AXIS_KEYS = new Set(["title", "format", "labelAngle", "grid", "tickCount", "labelOverlap"]);
const LEGEND_KEYS = new Set(["title", "orient", "direction"]);
const CONFIG_KEYS = new Set([
  "background",
  "font",
  "title",
  "view",
  "axis",
  "axisX",
  "axisY",
  "legend",
  "range",
  "mark",
  "bar",
  "line",
  "area",
  "point",
  "arc",
  "text",
  "locale",
  "aria",
]);
const RANGE_KEYS = new Set(["category", "ramp", "heatmap", "diverging"]);
/** The forbidden keys of engine config §2.1 that can sit anywhere, such as inside `config`. */
const FORBIDDEN_KEYS = new Set([
  "url",
  "datasets",
  "transform",
  "params",
  "selection",
  "expr",
  "signal",
  "labelExpr",
  "condition",
  "calculate",
  "filter",
  "tooltip",
  "href",
  "usermeta",
  "$ref",
  "formatType",
  "customFormatTypes",
  "bin",
  "aggregate",
  "timeUnit",
  "impute",
  "projection",
  "repeat",
  "facet",
  "concat",
]);
const FIELD = /^(?:f(?:\d|[1-5]\d|6[0-3])|_row)$/u;

/** The error of a spec outside the locked Vega-Lite profile. */
export class LockedProfileError extends Error {
  override name = "LockedProfileError";
}

function fail(path: string, rule: string): never {
  throw new LockedProfileError(`${path}: ${rule} (locked Vega-Lite profile)`);
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPrimitive(value: unknown): boolean {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

/** A mapping whose keys all sit in `allowed`, and whose values pass `assertValue`. */
function assertMapping(
  value: unknown,
  path: string,
  allowed: { has(key: string): boolean },
  assertValue: (key: string, entry: unknown, at: string) => void = assertPrimitive,
): Record<string, unknown> {
  if (!isMapping(value)) fail(path, "must be a mapping");
  for (const [key, entry] of Object.entries(value)) {
    if (!allowed.has(key)) fail(`${path}.${key}`, "is not an allowed key");
    assertValue(key, entry, `${path}.${key}`);
  }
  return value;
}

function assertPrimitive(_key: string, value: unknown, path: string): void {
  if (!isPrimitive(value)) fail(path, "must be a literal");
}

/** No forbidden key at any depth, and no value other than literals, lists and mappings. */
function assertNoForbiddenKey(value: unknown, path: string, depth = 0): void {
  if (depth > 16) fail(path, "is nested too deeply");
  if (Array.isArray(value)) {
    for (const [index, entry] of value.entries()) {
      assertNoForbiddenKey(entry, `${path}[${String(index)}]`, depth + 1);
    }
    return;
  }
  if (!isMapping(value)) {
    if (!isPrimitive(value)) fail(path, "must be JSON");
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) fail(`${path}.${key}`, "is a forbidden key");
    assertNoForbiddenKey(entry, `${path}.${key}`, depth + 1);
  }
}

function assertInlineValues(value: unknown): void {
  const { values } = assertMapping(value, "data", new Set(["values"]), (_key, rows, at) => {
    if (!Array.isArray(rows)) fail(at, "must be a list");
  });
  if (!Array.isArray(values)) fail("data.values", "must be present");
  for (const [index, row] of values.entries()) {
    assertMapping(row, `data.values[${String(index)}]`, { has: (key) => FIELD.test(key) });
  }
}

function assertMark(value: unknown, path: string): void {
  if (typeof value === "string") {
    if (!MARKS.has(value)) fail(path, "is not an allowed mark");
    return;
  }
  const mark = assertMapping(value, path, MARK_KEYS);
  if (typeof mark.type !== "string" || !MARKS.has(mark.type))
    fail(`${path}.type`, "is not an allowed mark");
}

function assertScale(value: unknown, path: string): void {
  const scale = assertMapping(
    value,
    path,
    new Set(["type", "zero", "domain"]),
    (key, entry, at) => {
      if (key === "domain") {
        if (!Array.isArray(entry) || !entry.every(isPrimitive)) fail(at, "must be a literal list");
      } else assertPrimitive(key, entry, at);
    },
  );
  if (scale.type !== undefined && !SCALE_TYPES.has(toWord(scale.type)))
    fail(`${path}.type`, "is not allowed");
  if (scale.zero !== undefined && typeof scale.zero !== "boolean")
    fail(`${path}.zero`, "must be true or false");
}

/** A value as a word for a set lookup: text stays, anything else is empty. */
function toWord(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** The check of each channel key that is not a plain primitive. */
const CHANNEL_KEY_CHECKS: Record<string, (entry: unknown, at: string) => void> = {
  field: (entry, at) => {
    if (typeof entry !== "string" || !FIELD.test(entry)) fail(at, "must be f0 to f63 or _row");
  },
  type: (entry, at) => {
    if (!TYPES.has(toWord(entry))) fail(at, "is not an allowed type");
  },
  sort: (entry, at) => {
    if (entry !== null) fail(at, "must be null");
  },
  stack: (entry, at) => {
    if (entry !== null && !STACKS.has(toWord(entry))) fail(at, "must be zero, normalize or null");
  },
  scale: assertScale,
  axis: (entry, at) => {
    if (entry !== null) assertMapping(entry, at, AXIS_KEYS);
  },
  legend: (entry, at) => {
    if (entry !== null) assertMapping(entry, at, LEGEND_KEYS);
  },
};

function assertChannelKey(key: string, entry: unknown, at: string): void {
  const check = Object.hasOwn(CHANNEL_KEY_CHECKS, key) ? CHANNEL_KEY_CHECKS[key] : undefined;
  if (check === undefined) assertPrimitive(key, entry, at);
  else check(entry, at);
}

function assertEncoding(value: unknown, path: string): void {
  const encoding = assertMapping(value, path, CHANNELS, (_channel, definition, at) => {
    assertMapping(definition, at, CHANNEL_KEYS, assertChannelKey);
  });
  const order = encoding.order;
  if (
    !isMapping(order) ||
    order.field !== "_row" ||
    order.type !== "quantitative" ||
    Object.keys(order).length !== 2
  ) {
    fail(`${path}.order`, 'must be {"field": "_row", "type": "quantitative"} (C66)');
  }
}

function assertConfig(value: unknown): void {
  const config = assertMapping(value, "config", CONFIG_KEYS, (key, entry, at) => {
    if (key === "range")
      assertMapping(entry, at, RANGE_KEYS, (_name, list, place) => {
        if (!Array.isArray(list) || !list.every((colour) => typeof colour === "string"))
          fail(place, "must be a list of colours");
      });
    else if (key !== "aria" && !isMapping(entry) && typeof entry !== "string")
      fail(at, "must be a mapping or text");
  });
  if (config.aria !== false) fail("config.aria", "must be false (C65)");
}

/** Throws a `LockedProfileError` unless `spec` keeps to the locked Vega-Lite profile. */
export function assertLockedSpec(spec: unknown): void {
  assertNoForbiddenKey(spec, "spec");
  const top = assertMapping(spec, "spec", TOP_KEYS, (key, entry, at) => {
    if (key === "$schema" && entry !== SCHEMA) fail(at, "must be the Vega-Lite 6 schema");
    if (["width", "height"].includes(key) && typeof entry !== "number")
      fail(at, "must be a number");
  });
  assertInlineValues(top.data);
  assertConfig(top.config);
  if (top.layer === undefined) {
    assertMark(top.mark, "spec.mark");
    assertEncoding(top.encoding, "spec.encoding");
    return;
  }
  if (!Array.isArray(top.layer) || top.mark !== undefined || top.encoding !== undefined) {
    fail("spec.layer", "must be a list of unit specs, with no top-level mark or encoding");
  }
  for (const [index, unit] of top.layer.entries()) {
    const path = `spec.layer[${String(index)}]`;
    const layer = assertMapping(unit, path, new Set(["mark", "encoding"]), () => undefined);
    assertMark(layer.mark, `${path}.mark`);
    assertEncoding(layer.encoding, `${path}.encoding`);
  }
}
