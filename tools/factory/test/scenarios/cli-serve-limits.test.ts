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
  it("021/S-006 serve ends a parse at the 2 s limit and answers the next request", {
    timeout: 60_000,
  }, async (context) => {
    const session = new ServeSession();
    // A failed test must not leave serve running, or the job waits on it.
    context.after(() => session.child.kill());
    // O46 bodies: micromark takes far more than 2 s on each one.
    const bodies = [
      `${"*a".repeat(16_000)}${"a*".repeat(16_000)}\n`,
      `${"- ".repeat(31)}\`\`\`\nx\n\`\`\`\n`.repeat(7000),
    ];
    for (const [index, text] of bodies.entries()) {
      // A small request first, so the Worker is ready and its start-up is not timed.
      session.write(parseLine(`warm-${index}`, { text: "# warm\n" }));
      // oxlint-disable-next-line no-await-in-loop -- one request at a time
      assert.equal((await session.next(5000)).ok, true);
      const started = performance.now();
      session.write(parseLine(index + 1, { text }));
      // oxlint-disable-next-line no-await-in-loop -- one request at a time
      const response = await session.next(5000);
      const elapsed = performance.now() - started;
      assert.equal(response.id, index + 1);
      assert.equal(response.ok, false);
      assert.equal(errorCode(response), "parse.timeout");
      assert.ok(elapsed >= 2000 && elapsed < 3000, `answered in ${Math.round(elapsed)} ms`);
    }
    session.write(parseLine(3, { text: "# after\n" }));
    assert.deepEqual(await session.next(), {
      id: 3,
      ok: true,
      result: await expectedResult(Buffer.from("# after\n")),
    });
    assert.equal(await session.close(), 0);
  });

  it("021/S-007 serve answers a line over the cap with request.too-large and stays small", {
    timeout: 300_000,
  }, async (context) => {
    const session = new ServeSession();
    // A failed test must not leave serve running, or the job waits on it.
    context.after(() => session.child.kill());
    const chunk = "a".repeat(MEBIBYTE);
    await session.writeAndDrain('{"id": 1, "op": "parse", "input": {"text": "');
    // 400 MiB, far over the cap plus the memory margin, so a serve that held the line would fail.
    for (let written = 0; written < 400 * MEBIBYTE; written += MEBIBYTE) {
      // oxlint-disable-next-line no-await-in-loop -- each chunk waits for the pipe to drain.
      await session.writeAndDrain(chunk);
    }
    await session.writeAndDrain('"}}\n');
    const response = await session.next(120_000);
    assert.equal(response.ok, false);
    assert.equal(response.id, null);
    assert.equal(errorCode(response), "request.too-large");
    const peak = peakMemory(session.child.pid);
    if (process.platform === "linux") {
      assert.ok(peak !== undefined, "VmHWM is in /proc on Linux");
      assert.ok(peak < LINE_CAP + 256 * MEBIBYTE, `peak memory ${Math.round(peak / MEBIBYTE)} MiB`);
    } else {
      context.diagnostic("the memory check reads /proc, so it runs on Linux only");
    }
    // A 30 MB file in base64 is under the cap, so serve reads it and parses it (FR-008).
    // A slow runner may reach the parse time limit, so a timeout passes too, but no request fault.
    await session.writeAndDrain(parseLine(2, { bytes: "AAAA".repeat(10_000_000) }));
    const large = await session.next(120_000);
    assert.equal(large.id, 2);
    assert.ok(large.ok === true || errorCode(large) === "parse.timeout", JSON.stringify(large));
    session.write(parseLine(3, { text: "# after\n" }));
    assert.deepEqual(await session.next(), {
      id: 3,
      ok: true,
      result: await expectedResult(Buffer.from("# after\n")),
    });
    assert.equal(await session.close(), 0);
  });
});
