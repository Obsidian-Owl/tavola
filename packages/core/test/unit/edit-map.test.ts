import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as micromark, postprocess, preprocess } from "micromark";
import { EditMap as DevelopmentEditMap } from "micromark-util-edit-map";
import type { Event } from "micromark-util-types";
import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";

/**
 * The `default` export, which esbuild bundles into the binary. Vitest resolves the `development`
 * export, so the package's own `exports` field names the other file.
 */
const packageRoot = join(
  dirname(createRequire(import.meta.url).resolve("micromark-util-edit-map")),
  "..",
);
const exportsField: unknown = Reflect.get(
  JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")),
  "exports",
);
const defaultFile = Reflect.get(Object(exportsField), "default");
if (typeof defaultFile !== "string")
  throw new Error("micromark-util-edit-map has no default export");
const defaultPath = join(packageRoot, defaultFile);
const defaultModule: unknown = await import(pathToFileURL(defaultPath).href);
const defaultEditMap: unknown = Reflect.get(Object(defaultModule), "EditMap");

function isEditMapClass(value: unknown): value is typeof DevelopmentEditMap {
  return typeof value === "function";
}
if (!isEditMapClass(defaultEditMap)) throw new Error("index.js exports no EditMap");

/** Each copy of the package that the patch must change. */
const COPIES = [
  ["dev/index.js", DevelopmentEditMap],
  ["index.js", defaultEditMap],
] as const;

test("the two copies are separate files", () => {
  expect(defaultPath).toMatch(/[/\\]micromark-util-edit-map[/\\]index\.js$/);
  expect(defaultEditMap).not.toBe(DevelopmentEditMap);
});

/** A real micromark context, which each test event shares. */
const context = (() => {
  const [first] = postprocess(
    micromark()
      .document()
      .write(preprocess()("x", undefined, true)),
  );
  if (first === undefined) throw new Error("micromark gave no events");
  return first[2];
})();

/** A data event whose offset tells it apart: consume only moves events. */
function testEvent(offset: number): Event {
  const point = { line: 1, column: offset + 1, offset, _index: 0, _bufferIndex: offset };
  return ["enter", { type: "data", start: point, end: point }, context];
}

function testEvents(count: number): Event[] {
  return Array.from({ length: count }, (_value, index) => testEvent(index));
}

/** What consume must give: the edits applied from the last index to the first. */
function applyByHand(events: Event[], edits: [number, number, Event[]][]): Event[] {
  const result = [...events];
  const byIndex = edits.toSorted((left, right) => right[0] - left[0]);
  for (const [at, remove, add] of byIndex) result.splice(at, remove, ...add);
  return result;
}

test.each(COPIES)(
  "%s: consume leaves the events before the first edit in place",
  (_name, editMapClass) => {
    const events = testEvents(1_000);
    const written: number[] = [];
    const watched = new Proxy(events, {
      set(target, key, value) {
        if (typeof key === "string" && Number.isInteger(Number(key))) written.push(Number(key));
        return Reflect.set(target, key, value);
      },
    });
    const map = new editMapClass();
    const added = testEvent(-1);
    map.add(990, 1, [added]);
    map.consume(watched);
    // The unpatched consume copied all 1,000 events, so each sibling block cost O(events so far).
    expect(Math.min(...written)).toBe(990);
    expect(events[990]).toBe(added);
    expect(events).toHaveLength(1_000);
  },
);

test.each(COPIES)(
  "%s: consume gives the same events as applying each edit by hand",
  (_name, editMapClass) => {
    let seed = 7;
    /** A small seeded generator, so a failure repeats. */
    function next(limit: number): number {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % limit;
    }
    for (let round = 0; round < 500; round += 1) {
      const events = testEvents(1 + next(60));
      const edits = new Map<number, [number, number, Event[]]>();
      for (let count = next(5); count >= 0; count -= 1) {
        const at = next(events.length + 1);
        if (edits.has(at)) continue;
        const remove = Math.min(next(3), events.length - at);
        const add = Array.from({ length: next(3) }, () => testEvent(-1 - round));
        edits.set(at, [at, remove, add]);
      }
      // Edits must not overlap, as in micromark.
      const sorted = [...edits.values()].toSorted((left, right) => left[0] - right[0]);
      const kept = sorted.filter((edit, index) => {
        const previous = sorted[index - 1];
        return previous === undefined || previous[0] + previous[1] <= edit[0];
      });
      const expected = applyByHand(events, kept);
      const map = new editMapClass();
      for (const [at, remove, add] of kept) map.add(at, remove, [...add]);
      map.consume(events);
      expect(events).toEqual(expected);
    }
  },
);

/** The least of three timings of one parse of `text`, in milliseconds, so one stall can't fail. */
function parseTime(text: string): number {
  const bytes = new TextEncoder().encode(text);
  let least = Number.POSITIVE_INFINITY;
  for (let run = 0; run < 3; run += 1) {
    const started = performance.now();
    parse(bytes);
    least = Math.min(least, performance.now() - started);
  }
  return least;
}

test.each([
  ["block quotes", "> A.\n\n"],
  ["containers", ":::grid\nA.\n:::\n\n"],
])(
  "sibling %s split by blank lines parse in linear time",
  (_name, shape) => {
    parseTime(shape.repeat(500));
    const small = parseTime(shape.repeat(2_000));
    const large = parseTime(shape.repeat(8_000));
    // Four times the input took 16 to 19 times as long before the patch, and 3 to 5 times after.
    expect(large / small).toBeLessThan(9);
  },
  60_000,
);
