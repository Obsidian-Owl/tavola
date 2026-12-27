/** The asset section reader: the grammar, the limits and the checks of asset section §2 and §3. */
import { fromBase64, getBase64Length } from "./from-base64.ts";
import { hashSha256 } from "./hash-sha256.ts";
import { hasMagicBytes } from "./has-magic-bytes.ts";
import { type HeaderLine, parseHeaderLine } from "./parse-header-line.ts";

/** `limit`: the asset or an earlier one is over a limit of pins §10, so it is not checked (U65). */
export type AssetStatus = "ok" | "mismatch" | "limit";

export interface AssetSectionEntry extends HeaderLine {
  status: AssetStatus;
  /** The code units of the section text from the header line to the end of its last base64 line. */
  start: number;
  end: number;
  /** The decoded bytes, only for status `ok`. */
  bytes?: Uint8Array;
}

export interface AssetSectionDiagnostic {
  rule: "asset.invalid" | "asset.mismatch" | "limit.exceeded";
  message: string;
  /** The code units of the section text that the diagnostic covers. */
  start: number;
  end: number;
}

export interface AssetSection {
  /** False when the section shows as text: no entry is usable (R-PKG-006). */
  isValid: boolean;
  entries: AssetSectionEntry[];
  diagnostics: AssetSectionDiagnostic[];
}

/** The limits of pins §10 for assets: count, each size and total size, decoded. */
const COUNT_LIMIT = 100;
const SIZE_LIMIT = 8 * 1024 * 1024;
const TOTAL_LIMIT = 22 * 1024 * 1024;

const START_LINE = /^<!-- tavola-assets[ \t]*$/;
/** Only spaces or tabs, or nothing. */
const BLANK = /^[ \t]*$/;
const FULL_LINE = /^[A-Za-z0-9+/=]{64}$/;
const SHORT_LINE = /^[A-Za-z0-9+/=]{1,63}$/;

/** The end line of asset section §2: `-->`, then only spaces or tabs. String methods keep it plain. */
function isEndLine(text: string): boolean {
  return text.startsWith("-->") && BLANK.test(text.slice(3));
}

interface Line {
  text: string;
  start: number;
  end: number;
}

/** An open entry: its header line and the base64 lines read so far. */
interface Draft {
  header: HeaderLine;
  line: Line;
  end: number;
  base64: string[];
}

/** A closed entry: the base64 joined once, with its canonical decoded length. */
interface Closed {
  header: HeaderLine;
  line: Line;
  end: number;
  text: string;
  length: number;
}

/** Where the first pass is: after the start line, in an entry, after its short line, in empty lines, or past the end line. */
type State = "first" | "entry" | "closed" | "gap" | "end";

/**
 * The lines of the section text, split at CRLF, LF or CR, without their line ends. It yields one
 * line at a time, so a reader that stops early holds no array of lines.
 */
function* splitLines(text: string): Generator<Line, void, undefined> {
  const ends = /\r\n|\r|\n/g;
  let start = 0;
  for (let match = ends.exec(text); match !== null; match = ends.exec(text)) {
    yield { text: text.slice(start, match.index), start, end: match.index };
    start = match.index + match[0].length;
  }
  yield { text: text.slice(start), start, end: text.length };
}

function buildInvalid(line: Line, message: string): AssetSection {
  return {
    isValid: false,
    entries: [],
    diagnostics: [{ rule: "asset.invalid", message, start: line.start, end: line.end }],
  };
}

/** A failure of the first pass: the line and its message. */
interface Failure {
  line: Line;
  message: string;
}

/** The first pass over the lines after the start line: the entries, or the first failure. */
class EntryReader {
  readonly drafts: Closed[] = [];
  state: State = "first";
  readonly #paths = new Set<string>();
  #draft: Draft | undefined;

  /** Read one line, and give a failure when it breaks the grammar or a rule. */
  readLine(line: Line): Failure | undefined {
    if (this.state === "entry") {
      const read = this.#readBase64(line);
      if (read !== "other") return read === "full" ? undefined : this.#closeDraft();
      const failure = this.#closeDraft();
      if (failure !== undefined) return failure;
    }
    if (this.state === "end") {
      return line.text === ""
        ? undefined
        : { line, message: "Only empty lines may follow the asset section." };
    }
    if (line.text === "" && (this.state === "closed" || this.state === "gap")) {
      this.state = "gap";
      return undefined;
    }
    if (isEndLine(line.text) && this.state === "closed") {
      this.state = "end";
      return undefined;
    }
    return this.#openDraft(line);
  }

  /** Close the last entry at the end of the text, and give a failure when the end line is absent. */
  finish(startLine: Line): Failure | undefined {
    const failure = this.state === "entry" ? this.#closeDraft() : undefined;
    if (failure !== undefined) return failure;
    return this.state === "end"
      ? undefined
      : { line: startLine, message: "The asset section has no end line." };
  }

  /** Add a base64 line to the open entry: `full` keeps it open, `short` ends it, `other` is not base64. */
  #readBase64(line: Line): "full" | "short" | "other" {
    const draft = this.#draft;
    const isFull = FULL_LINE.test(line.text);
    if (draft === undefined || (!isFull && !SHORT_LINE.test(line.text))) return "other";
    draft.base64.push(line.text);
    draft.end = line.end;
    return isFull ? "full" : "short";
  }

  #openDraft(line: Line): Failure | undefined {
    const header = parseHeaderLine(line.text);
    if (header === undefined) {
      const message = line.text.startsWith("asset ")
        ? "The header line breaks the grammar or a path rule (R-PKG-004)."
        : "A stray line breaks the grammar of the asset section.";
      return { line, message };
    }
    if (this.#paths.has(header.path)) return { line, message: `The path ${header.path} repeats.` };
    this.#paths.add(header.path);
    this.#draft = { header, line, end: line.end, base64: [] };
    this.state = "entry";
    return undefined;
  }

  #closeDraft(): Failure | undefined {
    const draft = this.#draft;
    this.state = "closed";
    this.#draft = undefined;
    if (draft === undefined) return undefined;
    const { header, line, end } = draft;
    const text = draft.base64.join("");
    const length = getBase64Length(text);
    if (length === undefined) {
      return { line, message: "The base64 of the asset is not canonical (R-PKG-003)." };
    }
    this.drafts.push({ header, line, end, text, length });
    return undefined;
  }
}

/** The index of the first asset over a limit, counted in file order, or the count of assets. */
function findLimitIndex(drafts: Closed[]): number {
  let total = 0;
  for (const [index, draft] of drafts.entries()) {
    total += draft.header.size;
    if (index >= COUNT_LIMIT || draft.header.size > SIZE_LIMIT || total > TOTAL_LIMIT) return index;
  }
  return drafts.length;
}

/** An entry of a draft, with no bytes. */
function buildEntry(draft: Closed, status: AssetStatus): AssetSectionEntry {
  const { path, mediaType, size, sha256 } = draft.header;
  return { path, mediaType, size, sha256, status, start: draft.line.start, end: draft.end };
}

/** One asset within the limits after its checks. `fault` names the check that failed. */
interface Checked {
  entry: AssetSectionEntry;
  fault?: { kind: "size" | "magic"; diagnostic: AssetSectionDiagnostic };
}

/** Check one asset within the limits: its size and SHA-256, then its magic bytes. */
function buildChecked(draft: Closed): Checked {
  const { header, line } = draft;
  const entry = buildEntry(draft, "mismatch");
  const fail = (kind: "size" | "magic", message: string): Checked => {
    const diagnostic: AssetSectionDiagnostic = {
      rule: "asset.mismatch",
      message,
      start: line.start,
      end: line.end,
    };
    return { entry, fault: { kind, diagnostic } };
  };
  if (draft.length !== header.size) {
    return fail("size", `The base64 of ${header.path} does not decode to ${header.size} bytes.`);
  }
  const bytes = fromBase64(draft.text) ?? new Uint8Array();
  if (hashSha256(bytes) !== header.sha256) {
    return fail("size", `The SHA-256 of ${header.path} does not match its header line.`);
  }
  if (!hasMagicBytes(header.mediaType, bytes)) {
    return fail(
      "magic",
      `${header.path} does not start with the magic bytes of ${header.mediaType}.`,
    );
  }
  entry.status = "ok";
  entry.bytes = bytes;
  return { entry };
}

/** The `asset.mismatch` diagnostics of one kind of check. */
function findFaults(checked: Checked[], kind: "size" | "magic"): AssetSectionDiagnostic[] {
  return checked.flatMap(({ fault }) => (fault?.kind === kind ? [fault.diagnostic] : []));
}

/** The entries and diagnostics of a section that passed the first pass (FR-004 to FR-008). */
function buildEntries(drafts: Closed[]): AssetSection {
  const limitIndex = findLimitIndex(drafts);
  const checked = drafts.slice(0, limitIndex).map(buildChecked);
  const sizeFaults = findFaults(checked, "size");
  if (sizeFaults.length > 0) return { isValid: false, entries: [], diagnostics: sizeFaults };
  const diagnostics = findFaults(checked, "magic");
  const over = drafts[limitIndex];
  if (over !== undefined) {
    const message = `${over.header.path} is over an asset limit, so it and each later asset do not show.`;
    const { start, end } = over.line;
    diagnostics.push({ rule: "limit.exceeded", message, start, end });
  }
  const limited = drafts.slice(limitIndex).map((draft) => buildEntry(draft, "limit"));
  return {
    isValid: true,
    entries: [...checked.map(({ entry }) => entry), ...limited],
    diagnostics,
  };
}

/**
 * Read the asset section text, from its start line to the end of its last line with content. It
 * never throws. Offsets count code units of `text`.
 */
export function parseAssetSection(text: string): AssetSection {
  const lines = splitLines(text);
  const first = lines.next();
  const startLine = first.done === true ? { text, start: 0, end: 0 } : first.value;
  if (!START_LINE.test(startLine.text)) {
    return buildInvalid(startLine, "The text has no start line.");
  }
  const reader = new EntryReader();
  for (const line of lines) {
    const failure = reader.readLine(line);
    if (failure !== undefined) return buildInvalid(failure.line, failure.message);
  }
  const failure = reader.finish(startLine);
  if (failure !== undefined) return buildInvalid(failure.line, failure.message);
  return buildEntries(reader.drafts);
}
