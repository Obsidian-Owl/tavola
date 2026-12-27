import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { errorCode, expectedResult, parseLine, ServeSession } from "./cli-fixture.ts";

const LINE_CAP = 48 * 1024 * 1024;
const MEBIBYTE = 1024 * 1024;

/** The peak resident memory of a process in bytes, on Linux only. */
function peakMemory(pid: number | undefined): number | undefined {
  const path = `/proc/${pid}/status`;
  if (pid === undefined || !existsSync(path)) return undefined;
  const match = /^VmHWM:\s+(\d+) kB$/m.exec(readFileSync(path, "utf8"));
  return match === null ? undefined : Number(match[1]) * 1024;
}

describe("021 serve limits", () => {
  it("021/S-006 serve ends a parse at the 2 s limit and answers the next request", async () => {
    const session = new ServeSession();
    // An O46 body: micromark takes far more than 2 s on 16,000 `*` pairs.
    const slow = `${"*a".repeat(16_000)}${"a*".repeat(16_000)}\n`;
    const started = performance.now();
    session.write(parseLine(1, { text: slow }));
    const response = await session.next();
    const elapsed = performance.now() - started;
    assert.equal(response.id, 1);
    assert.equal(response.ok, false);
    assert.equal(errorCode(response), "limit.exceeded");
    assert.ok(elapsed < 3000, `answered in ${Math.round(elapsed)} ms`);
    session.write(parseLine(2, { text: "# after\n" }));
    assert.deepEqual(await session.next(), {
      id: 2,
      ok: true,
      result: await expectedResult(Buffer.from("# after\n")),
    });
    assert.equal(await session.close(), 0);
  });

  it("021/S-007 serve answers a line over the cap with request.too-large and stays small", async () => {
    const session = new ServeSession();
    const chunk = "a".repeat(MEBIBYTE);
    session.write('{"id": 1, "op": "parse", "input": {"text": "');
    for (let written = 0; written <= LINE_CAP; written += MEBIBYTE) session.write(chunk);
    session.write('"}}\n');
    const response = await session.next(60_000);
    assert.equal(response.ok, false);
    assert.equal(response.id, null);
    assert.equal(errorCode(response), "request.too-large");
    const peak = peakMemory(session.child.pid);
    if (peak !== undefined) {
      assert.ok(peak < LINE_CAP + 256 * MEBIBYTE, `peak memory ${Math.round(peak / MEBIBYTE)} MiB`);
    }
    session.write(parseLine(2, { text: "# after\n" }));
    assert.deepEqual(await session.next(), {
      id: 2,
      ok: true,
      result: await expectedResult(Buffer.from("# after\n")),
    });
    assert.equal(await session.close(), 0);
  });
});
