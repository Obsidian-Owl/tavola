/**
 * Add the list entry events that micromark leaves out, and mark loose lists and items.
 * The rules follow mdast-util-from-markdown, which the differential test checks.
 */

import type { Event, Token } from "micromark-util-types";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    listItem: "listItem";
  }
}

/** A token of micromark, or a list entry token that this module adds. */
export type MarkToken = Token;

export type MarkEvent = Event;

/** The loose state of each list and list entry token. */
export type SpreadMap = Map<MarkToken, boolean>;

const CONTAINERS = new Set(["listUnordered", "listOrdered", "blockQuote"]);
const MARKER_PARTS = new Set([
  "linePrefix",
  "listItemValue",
  "listItemMarker",
  "listItemPrefix",
  "listItemPrefixWhitespace",
]);
const PREFIXES = new Set([
  "linePrefix",
  "blockQuotePrefix",
  "blockQuotePrefixWhitespace",
  "blockQuoteMarker",
  "listItemIndent",
]);

interface ListState {
  balance: number;
  spread: boolean;
  entry?: MarkToken;
  firstBlank?: number;
  atMarker: boolean;
  insertions: { at: number; event: MarkEvent }[];
}

/** Track the container balance and the first blank line of the open entry. */
function trackEvent(state: ListState, event: MarkEvent, index: number): void {
  const [kind, token] = event;
  if (CONTAINERS.has(token.type)) {
    state.balance += kind === "enter" ? 1 : -1;
    state.atMarker = false;
  } else if (token.type === "lineEndingBlank") {
    if (kind === "enter") {
      if (state.entry && !state.atMarker && state.balance === 0 && state.firstBlank === undefined) {
        state.firstBlank = index;
      }
      state.atMarker = false;
    }
  } else if (!MARKER_PARTS.has(token.type)) {
    state.atMarker = false;
  }
}

/**
 * The last line end of the open entry before `index`, past the line prefixes. Each earlier line
 * end of that run becomes a blank line, which makes the list loose.
 */
function findLastLineEnd(events: MarkEvent[], state: ListState, index: number): number | undefined {
  let lineIndex: number | undefined;
  for (let tail = index - 1; tail >= 0; tail -= 1) {
    const [kind, token] = events[tail] ?? [];
    if (token === undefined) break;
    const isLineEnd = token.type === "lineEnding" || token.type === "lineEndingBlank";
    if (!isLineEnd && !PREFIXES.has(token.type)) break;
    if (!isLineEnd || kind === "exit") continue;
    const previous = lineIndex === undefined ? undefined : events[lineIndex]?.[1];
    if (previous !== undefined) {
      previous.type = "lineEndingBlank";
      state.spread = true;
    }
    token.type = "lineEnding";
    lineIndex = tail;
  }
  return lineIndex;
}

/** Close the open entry before `index`: set its end and its loose state. */
function closeItem(events: MarkEvent[], state: ListState, index: number, spreads: SpreadMap): void {
  const entry = state.entry;
  if (entry === undefined) return;
  const lineIndex = findLastLineEnd(events, state, index);
  if (state.firstBlank !== undefined && (lineIndex === undefined || state.firstBlank < lineIndex)) {
    spreads.set(entry, true);
  }
  const at = lineIndex ?? index;
  const [, endToken, context] = events[at] ?? [];
  if (endToken === undefined || context === undefined) return;
  entry.end = { ...(lineIndex === undefined ? endToken.end : endToken.start) };
  state.insertions.push({ at, event: ["exit", entry, context] });
}

/** Add the list entry events of the list that opens at `start` and ends at the last event. */
function prepareList(events: MarkEvent[], start: number, spreads: SpreadMap): void {
  const state: ListState = { balance: -1, spread: false, atMarker: false, insertions: [] };
  for (let index = start; index < events.length; index += 1) {
    const event = events[index];
    if (event === undefined) break;
    trackEvent(state, event, index);
    const [kind, token, context] = event;
    const opensItem = state.balance === 0 && kind === "enter" && token.type === "listItemPrefix";
    const endsList = state.balance === -1 && kind === "exit" && CONTAINERS.has(token.type);
    if (!opensItem && !endsList) continue;
    closeItem(events, state, index, spreads);
    if (opensItem) {
      const entry: MarkToken = {
        type: "listItem",
        start: { ...token.start },
        end: { ...token.end },
      };
      spreads.set(entry, false);
      state.entry = entry;
      state.insertions.push({ at: index, event: ["enter", entry, context] });
      delete state.firstBlank;
      state.atMarker = true;
    }
  }
  const tail = events.splice(start);
  let insertion = 0;
  tail.forEach((event, offset) => {
    while (state.insertions[insertion]?.at === start + offset) {
      const added = state.insertions[insertion]?.event;
      if (added) events.push(added);
      insertion += 1;
    }
    events.push(event);
  });
  const list = events[start]?.[1];
  if (list) spreads.set(list, state.spread);
}

/** The events with list entry events added, as mdast-util-from-markdown prepares them. */
export function prepareLists(source: MarkEvent[], spreads: SpreadMap): MarkEvent[] {
  const events: MarkEvent[] = [];
  const open: number[] = [];
  for (const event of source) {
    events.push(event);
    const type = event[1].type;
    if (type !== "listOrdered" && type !== "listUnordered") continue;
    if (event[0] === "enter") open.push(events.length - 1);
    else prepareList(events, open.pop() ?? 0, spreads);
  }
  return events;
}
