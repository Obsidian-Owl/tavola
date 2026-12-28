/**
 * Checks one request line of `tavola serve --stdio` (SL-13 FR-003, FR-004 and FR-006).
 */

export type RequestId = number | string;
type Operation = "parse" | "validate" | "fix";

export interface Request {
  ok: true;
  id: RequestId;
  op: Operation;
  bytes: Uint8Array;
  fileName?: string;
}

export interface RequestFault {
  ok: false;
  id: RequestId | null;
  message: string;
}

const OPERATIONS: ReadonlySet<string> = new Set(["parse", "validate", "fix"]);
/**
 * Base64 alphabet with up to two pad characters at the end. With a length that is a multiple
 * of 4, that is base64 with padding, as RFC 4648 §4 gives it. A repeated group would overflow
 * the regular expression stack on a 30 MB input, so the pattern has none.
 */
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;

function isBase64(text: string): boolean {
  return text.length % 4 === 0 && BASE64.test(text);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOperation(value: unknown): value is Operation {
  return typeof value === "string" && OPERATIONS.has(value);
}

function isRequestId(value: unknown): value is RequestId {
  return typeof value === "string" || Number.isSafeInteger(value);
}

/** The bytes of `input`: exactly one of `text` and `bytes`. */
function readBytes(input: Record<string, unknown>): Uint8Array | string {
  const { text, bytes } = input;
  if ((text === undefined) === (bytes === undefined))
    return "input holds exactly one of text and bytes";
  if (text !== undefined) {
    return typeof text === "string" ? Buffer.from(text, "utf8") : "input.text is not a string";
  }
  if (typeof bytes !== "string" || !isBase64(bytes)) {
    return "input.bytes is not base64 with padding";
  }
  return Buffer.from(bytes, "base64");
}

/** The request of one line, or the fault that the error response names. */
export function readRequest(line: string): Request | RequestFault {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return { ok: false, id: null, message: "the line is not JSON" };
  }
  if (!isRecord(value)) return { ok: false, id: null, message: "the request is not an object" };
  const { id, op, input } = value;
  if (!isRequestId(id)) return { ok: false, id: null, message: "id is not an integer or a string" };
  if (!isOperation(op)) {
    return { ok: false, id, message: "op is not parse, validate or fix" };
  }
  if (!isRecord(input)) return { ok: false, id, message: "input is not an object" };
  const { fileName } = input;
  if (fileName !== undefined && typeof fileName !== "string") {
    return { ok: false, id, message: "input.fileName is not a string" };
  }
  const bytes = readBytes(input);
  if (typeof bytes === "string") return { ok: false, id, message: bytes };
  const request: Request = { ok: true, id, op, bytes };
  if (fileName !== undefined) request.fileName = fileName;
  return request;
}
