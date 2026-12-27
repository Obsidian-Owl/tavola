import { parse, postprocess, preprocess } from "micromark";
import type { Event, Point, Token, TokenType } from "micromark-util-types";
import { expect, test, vi } from "vitest";
import { buildBody, cutDeep, DEPTH_LIMIT } from "../../src/parse/build-tree.ts";
import { prepareLists } from "../../src/parse/prepare-lists.ts";

/** The deepest list nesting in the events that each list pass got. */
const seenDepths: number[] = [];

vi.mock(import("../../src/parse/prepare-lists.ts"), async (importOriginal) => {
  const original = await importOriginal();
  return {
    ...original,
    prepareLists: (source, spreads) => {
      seenDepths.push(deepestList(source));
      return original.prepareLists(source, spreads);
    },
  };
});

function deepestList(events: Event[]): number {
  let depth = 0;
  let deepest = 0;
  for (const [kind, entry] of events) {
    if (entry.type !== "listUnordered") continue;
    depth += kind === "enter" ? 1 : -1;
    deepest = Math.max(deepest, depth);
  }
  return deepest;
}

const LEVELS = 100_000;

function point(offset: number): Point {
  return { line: 1, column: offset + 1, offset, _index: 0, _bufferIndex: offset };
}

function token(type: TokenType, offset: number): Token {
  return { type, start: point(offset), end: point(offset + 1) };
}

/** A real micromark context, which the list pass keeps on the events that it adds. */
function buildContext(): Event[2] {
  const events = postprocess(
    parse()
      .document()
      .write(preprocess()("- x", undefined, true)),
  );
  const [first] = events;
  if (first === undefined) throw new Error("micromark gave no events");
  return first[2];
}

/** The events of `LEVELS` nested lists, built without micromark, whose own cost is O46. */
function nestedLists(): Event[] {
  const context = buildContext();
  const lists: Token[] = [];
  const events: Event[] = [];
  for (let level = 0; level < LEVELS; level += 1) {
    const list = token("listUnordered", level * 2);
    const prefix = token("listItemPrefix", level * 2);
    lists.push(list);
    events.push(["enter", list, context], ["enter", prefix, context], ["exit", prefix, context]);
  }
  for (const list of lists.toReversed()) events.push(["exit", list, context]);
  return events;
}

test("the depth cut runs in one pass, so the list pass sees at most the limit of lists", () => {
  const events = nestedLists();
  const started = performance.now();
  const cut = cutDeep(events, 0);
  const prepared = prepareLists(cut.events, new Map());
  expect(performance.now() - started).toBeLessThan(1_000);
  expect(cut.hits).toEqual([{ kind: "block", at: DEPTH_LIMIT * 2 }]);
  const lists = prepared.filter(
    ([kind, entry]) => kind === "enter" && entry.type === "listUnordered",
  );
  expect(lists).toHaveLength(DEPTH_LIMIT + 1);
});

test("buildBody cuts deep content before the list pass sees it", () => {
  seenDepths.length = 0;
  const text = `${"- ".repeat(1_000)}x`;
  buildBody(text, 0, text.length);
  expect(seenDepths).toHaveLength(1);
  expect(seenDepths[0]).toBeLessThanOrEqual(DEPTH_LIMIT + 1);
});
