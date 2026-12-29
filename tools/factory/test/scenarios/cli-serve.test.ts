import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { describe, it } from "node:test";
import {
  errorCode,
  errorMessage,
  expectedResult,
  parseLine,
  runCli,
  ServeSession,
} from "./cli-fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const VERSION: string = JSON.parse(
  readFileSync(join(REPO_ROOT, "packages/cli/package.json"), "utf8"),
).version;
const FILES = [
  {
    text: '---\ntavola: "1.0"\ntitle: Note\n---\n\n# Note\n\nSome *text*.\n',
    fileName: "a.tavola.md",
  },
  { text: "- one\n- two\n\n> quote\n", fileName: "b.md" },
  { text: "| a | b |\n|---|---|\n| 1 | 2 |\n", fileName: "c.tavola.md" },
];

/** The binary reads no V8 code cache from NODE_COMPILE_CACHE, so that folder holds no file. */
async function checkCompileCache(): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), "tavola-cache-"));
  try {
    for (const id of [1, 2]) {
      const session = new ServeSession({ NODE_COMPILE_CACHE: folder });
      session.write(parseLine(id, { text: "# cache\n" }));
      // oxlint-disable-next-line no-await-in-loop -- the second run would read the first run's cache.
      assert.equal((await session.next()).ok, true);
      // oxlint-disable-next-line no-await-in-loop -- one process at a time.
      assert.equal(await session.close(), 0);
    }
    // Node makes an empty version folder at start-up, but the Worker must write no cache file.
    const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) =>
      entry.isFile(),
    );
    assert.deepEqual(
      files.map((entry) => entry.name),
      [],
    );
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** SIGUSR1 opens no inspector on a running serve, which still answers. */
async function checkInspectorSignal(): Promise<void> {
  const session = new ServeSession();
  session.write(parseLine(1, { text: "# before\n" }));
  assert.equal((await session.next()).ok, true);
  session.child.kill("SIGUSR1");
  await delay(500);
  session.write(parseLine(2, { text: "# after\n" }));
  assert.equal((await session.next()).ok, true);
  assert.equal(await session.close(), 0);
  assert.doesNotMatch(session.stderr, /Debugger listening/);
}

describe("021 binary and serve protocol", () => {
  it("021/S-001 version prints the package version, and a bad command prints usage", async () => {
    const text = runCli(["version"]);
    assert.equal(text.status, 0);
    assert.equal(text.stdout, `tavola ${VERSION}\n`);
    const json = runCli(["version", "--json"]);
    assert.equal(json.status, 0);
    assert.equal(json.stdout.split("\n").length, 2, "one line");
    assert.deepEqual(JSON.parse(json.stdout), { version: VERSION });
    if (process.env.TAVOLA_BIN !== undefined && process.env.TAVOLA_BIN !== "") {
      // The binary ignores NODE_OPTIONS, so the environment cannot load code into it.
      const guarded = runCli(["version", "--json"], { NODE_OPTIONS: "--require=/nonexistent.js" });
      assert.equal(guarded.status, 0, guarded.stderr);
      assert.deepEqual(JSON.parse(guarded.stdout), { version: VERSION });
      await checkCompileCache();
      if (process.platform !== "win32") await checkInspectorSignal();
    }
    for (const args of [["frobnicate"], ["serve"], ["version", "--yaml"], ["version --json"]]) {
      const bad = runCli(args);
      assert.equal(bad.status, 2, `exit code of ${args.join(" ")}`);
      assert.equal(bad.stdout, "");
      assert.match(bad.stderr, /usage/i);
    }
  });

  it("021/S-002 serve answers parse requests with text in request order", async () => {
    const session = new ServeSession();
    session.write(FILES.map((file, index) => parseLine(index + 1, file)).join(""));
    for (const [index, file] of FILES.entries()) {
      // oxlint-disable-next-line no-await-in-loop -- responses come in request order.
      const [response, result] = await Promise.all([
        session.next(),
        expectedResult(Buffer.from(file.text), file.fileName),
      ]);
      assert.deepEqual(response, { id: index + 1, ok: true, result });
    }
    assert.equal(await session.close(), 0);
    // A CRLF line and a last line with no newline both count. Requests still pending
    // when standard input ends get their answers in order, then serve exits 0.
    const ending = new ServeSession();
    const [crlf, unended] = FILES.map((file, index) => parseLine(index + 1, file));
    ending.write(`${crlf?.replace(/\n$/, "\r\n")}${unended?.replace(/\n$/, "")}`);
    ending.child.stdin.end();
    for (const [index, file] of FILES.slice(0, 2).entries()) {
      // oxlint-disable-next-line no-await-in-loop -- responses come in request order.
      const [response, result] = await Promise.all([
        ending.next(),
        expectedResult(Buffer.from(file.text), file.fileName),
      ]);
      assert.deepEqual(response, { id: index + 1, ok: true, result });
    }
    assert.equal(await ending.exited, 0);
  });

  it("021/S-003 serve answers parse requests with base64 bytes, valid or not", async () => {
    const session = new ServeSession();
    const files = [
      Buffer.from("# Title\n\nText.\n"),
      Buffer.from([0x23, 0x20, 0xff, 0xfe, 0x0a, 0x61, 0xc3, 0x0a]),
      Buffer.alloc(0),
    ];
    for (const [index, bytes] of files.entries()) {
      session.write(
        parseLine(`b${index}`, { bytes: bytes.toString("base64"), fileName: "x.tavola.md" }),
      );
      // oxlint-disable-next-line no-await-in-loop -- one request at a time.
      const [response, result] = await Promise.all([
        session.next(),
        expectedResult(bytes, "x.tavola.md"),
      ]);
      assert.deepEqual(response, { id: `b${index}`, ok: true, result });
    }
    assert.equal(await session.close(), 0);
  });

  it("021/S-004 serve answers each bad line with an error and stays alive", async () => {
    const session = new ServeSession();
    const bad: Array<[string, unknown]> = [
      ["not json\n", null],
      ["[1, 2]\n", null],
      ["\n", null],
      [`${JSON.stringify({ op: "parse", input: { text: "a" } })}\n`, null],
      [`${JSON.stringify({ id: 1.5, op: "parse", input: { text: "a" } })}\n`, null],
      [`${JSON.stringify({ id: 3, op: "parse", input: { text: "a", bytes: "YQ==" } })}\n`, 3],
      [`${JSON.stringify({ id: 4, op: "parse", input: { bytes: "not base64!" } })}\n`, 4],
      [`${JSON.stringify({ id: 5, op: "parse", input: { bytes: "YQ" } })}\n`, 5],
      [`${JSON.stringify({ id: 6, op: "parse", input: {} })}\n`, 6],
      [`${JSON.stringify({ id: 7, op: "parse", input: { text: 7 } })}\n`, 7],
      [`${JSON.stringify({ id: 8, op: "parse", input: { text: "a", fileName: 1 } })}\n`, 8],
      [`${JSON.stringify({ id: 9, op: "render", input: { text: "a" } })}\n`, 9],
      [`${JSON.stringify({ id: 10, op: "parse" })}\n`, 10],
    ];
    for (const [line, id] of bad) {
      session.write(line);
      // oxlint-disable-next-line no-await-in-loop -- one request at a time.
      const response = await session.next();
      assert.equal(response.ok, false, line);
      assert.equal(response.id, id, line);
      assert.equal(errorCode(response), "request.invalid", line);
      assert.equal(typeof errorMessage(response), "string", line);
    }
    session.write(parseLine(11, { text: "# ok\n" }));
    assert.deepEqual(await session.next(), {
      id: 11,
      ok: true,
      result: await expectedResult(Buffer.from("# ok\n")),
    });
    assert.equal(await session.close(), 0);
  });

  it("021/S-005 serve answers fix with op.unsupported, and validate since SL-27", async () => {
    const session = new ServeSession();
    session.write(`${JSON.stringify({ id: "fix", op: "fix", input: { text: "# a\n" } })}\n`);
    session.write(
      `${JSON.stringify({ id: "validate", op: "validate", input: { text: "# a\n" } })}\n`,
    );
    const fix = await session.next();
    const validate = await session.next();
    // Close first, so a failed check below never leaves serve running.
    assert.equal(await session.close(), 0);
    assert.equal(fix.id, "fix");
    assert.equal(fix.ok, false);
    assert.equal(errorCode(fix), "op.unsupported");
    assert.equal(validate.id, "validate");
    assert.equal(validate.ok, true, JSON.stringify(validate));
  });
});
