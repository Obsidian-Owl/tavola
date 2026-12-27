/**
 * `tavola serve --stdio`: one JSON request on each line in, one JSON response on each line out
 * (implementation §3.2). Each parse runs in a Worker with the parse time limit of pins §10.
 */
import { once } from "node:events";
import type { Readable, Writable } from "node:stream";
import { Worker } from "node:worker_threads";
import { type Request, type RequestId, readRequest } from "./request.ts";

/** The parse time limit of pins §10 (FR-007). */
const PARSE_TIME_LIMIT = 2000;
/** A 32 MiB file as base64, with room for its envelope (FR-008). */
const LINE_CAP = 48 * 1024 * 1024;
const NEWLINE = 0x0a;

/** The Worker source that the build bundles in. From source, the Worker runs its own file. */
declare const TAVOLA_WORKER_SOURCE: string | undefined;

type Outcome =
  | { kind: "result"; result: unknown }
  | { kind: "timeout" }
  | { kind: "failed"; message: string };

function startWorker(): Worker {
  return typeof TAVOLA_WORKER_SOURCE === "string"
    ? new Worker(TAVOLA_WORKER_SOURCE, { eval: true })
    : new Worker(new URL("./parse-worker.ts", import.meta.url));
}

/** Keeps one Worker, and replaces it after a timeout or a fault. */
class ParseRunner {
  private worker: Worker | undefined;

  run(request: Request): Promise<Outcome> {
    const worker = this.worker ?? startWorker();
    this.worker = worker;
    return new Promise((resolve) => {
      const onMessage = (result: unknown): void => finish({ kind: "result", result }, true);
      const onError = (cause: Error): void =>
        finish({ kind: "failed", message: cause.message }, false);
      const onExit = (): void =>
        finish({ kind: "failed", message: "the parse Worker ended" }, false);
      const finish = (outcome: Outcome, keep: boolean): void => {
        clearTimeout(timer);
        worker.off("message", onMessage).off("error", onError).off("exit", onExit);
        if (!keep) {
          this.worker = undefined;
          void worker.terminate();
        }
        resolve(outcome);
      };
      const timer = setTimeout(() => finish({ kind: "timeout" }, false), PARSE_TIME_LIMIT);
      worker.once("message", onMessage).once("error", onError).once("exit", onExit);
      const message =
        request.fileName === undefined
          ? { bytes: request.bytes }
          : { bytes: request.bytes, fileName: request.fileName };
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads Worker has no origin.
      worker.postMessage(message);
    });
  }

  async end(): Promise<void> {
    await this.worker?.terminate();
    this.worker = undefined;
  }
}

function failure(id: RequestId | null, code: string, message: string): object {
  return { id, ok: false, error: { code, message } };
}

async function answer(runner: ParseRunner, line: string): Promise<object> {
  const request = readRequest(line);
  if (!request.ok) return failure(request.id, "request.invalid", request.message);
  if (request.op !== "parse") {
    return failure(request.id, "op.unsupported", `${request.op} needs the validator of SL-27`);
  }
  const outcome = await runner.run(request);
  if (outcome.kind === "result") return { id: request.id, ok: true, result: outcome.result };
  if (outcome.kind === "timeout") {
    return failure(request.id, "limit.exceeded", "the parse ran past the 2 s time limit");
  }
  return failure(request.id, "parse.failed", outcome.message);
}

/** Splits a byte stream into lines, and drops each line over the cap after its first bytes. */
async function* readLines(input: Readable): AsyncGenerator<string | undefined> {
  let parts: Buffer[] = [];
  let size = 0;
  let dropping = false;
  for await (const chunk of input) {
    let rest: Buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    let end = rest.indexOf(NEWLINE);
    while (end !== -1) {
      const tooLarge = dropping || size + end > LINE_CAP;
      const line = tooLarge ? undefined : Buffer.concat([...parts, rest.subarray(0, end)]);
      parts = [];
      size = 0;
      dropping = false;
      // `undefined` stands for a line over the cap.
      yield line?.toString("utf8").replace(/\r$/, "");
      rest = rest.subarray(end + 1);
      end = rest.indexOf(NEWLINE);
    }
    if (dropping) continue;
    size += rest.length;
    if (size > LINE_CAP) {
      parts = [];
      dropping = true;
    } else if (rest.length > 0) {
      parts.push(rest);
    }
  }
  if (dropping) yield undefined;
  else if (size > 0) yield Buffer.concat(parts).toString("utf8").replace(/\r$/, "");
}

/** Answers each request line of `input` on `output`, in order, until `input` ends (FR-009). */
export async function serve(input: Readable, output: Writable): Promise<void> {
  const runner = new ParseRunner();
  try {
    for await (const line of readLines(input)) {
      let response: object;
      try {
        response =
          line === undefined
            ? failure(null, "request.too-large", "the line is over the 48 MiB cap")
            : await answer(runner, line);
      } catch (cause) {
        // A fault in serve itself still gives one response, so the process stays alive (FR-009).
        response = failure(
          null,
          "parse.failed",
          cause instanceof Error ? cause.message : String(cause),
        );
      }
      if (!output.write(`${JSON.stringify(response)}\n`)) await once(output, "drain");
    }
  } finally {
    await runner.end();
  }
}
