import { describe, expect, it } from "vitest";
import { readRequest } from "../src/request.ts";

function line(value: unknown): string {
  return JSON.stringify(value);
}

describe("readRequest", () => {
  it("reads text as its UTF-8 bytes, and keeps the file name", () => {
    const request = readRequest(
      line({ id: 1, op: "parse", input: { text: "é", fileName: "a.md" } }),
    );
    expect(request).toEqual({
      ok: true,
      id: 1,
      op: "parse",
      bytes: Buffer.from([0xc3, 0xa9]),
      fileName: "a.md",
    });
  });

  it("reads base64 bytes, and an empty string as an empty file", () => {
    const request = readRequest(line({ id: "x", op: "fix", input: { bytes: "/w==" } }));
    expect(request).toEqual({ ok: true, id: "x", op: "fix", bytes: Buffer.from([0xff]) });
    expect(readRequest(line({ id: 2, op: "parse", input: { bytes: "" } }))).toMatchObject({
      ok: true,
      bytes: Buffer.alloc(0),
    });
  });

  it("reads 30 MB of base64 without a stack overflow", () => {
    const request = readRequest(
      line({ id: 1, op: "parse", input: { bytes: "AAAA".repeat(10_000_000) } }),
    );
    expect(request.ok && request.bytes.length).toBe(30_000_000);
  });

  it("writes a lone surrogate in text as U+FFFD", () => {
    const request = readRequest(line({ id: 1, op: "parse", input: { text: "\ud800" } }));
    expect(request).toMatchObject({ ok: true, bytes: Buffer.from([0xef, 0xbf, 0xbd]) });
  });

  it.each([
    ["not json", null],
    ["null", null],
    ['"text"', null],
    ["[]", null],
    [line({ id: true, op: "parse", input: { text: "" } }), null],
    [line({ id: 1.5, op: "parse", input: { text: "" } }), null],
    [line({ id: 2 ** 53, op: "parse", input: { text: "" } }), null],
    [line({ id: {}, op: "parse", input: { text: "" } }), null],
    [line({ id: 1, op: "Parse", input: { text: "" } }), 1],
    [line({ id: 1, input: { text: "" } }), 1],
    [line({ id: 1, op: "parse", input: [] }), 1],
    [line({ id: 1, op: "parse", input: {} }), 1],
    [line({ id: 1, op: "parse", input: { text: "", bytes: "" } }), 1],
    [line({ id: 1, op: "parse", input: { text: null } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "YQ" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "Y Q==" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "YQ==YQ==" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "-_8=" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "A===" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "AA=A" } }), 1],
    [line({ id: 1, op: "parse", input: { bytes: "AAA" } }), 1],
    [line({ id: 1, op: "parse", input: { text: "", fileName: 3 } }), 1],
  ])("gives a fault for %s", (text, id) => {
    const request = readRequest(text);
    expect(request.ok).toBe(false);
    expect(request.id).toBe(id);
    expect(!request.ok && request.message.length > 0).toBe(true);
  });
});
