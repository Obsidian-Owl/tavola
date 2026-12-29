/**
 * `tavola serve --stdio`: one JSON request on each line in, one JSON response on each line out
 * (implementation §3.2). Each parse or validate runs in a Worker with the parse time limit of
 * pins §10. `check` runs its files in the same Worker.
 */
import { once } from "node:events";
import type { Readable, Writable } from "node:stream";
import { Worker } from "node:worker_threads";
import { type RequestId, readRequest } from "./request.ts";

/** The parse time limit of pins §10 (FR-007). */
const PARSE_TIME_LIMIT = 2000;
/** A 32 MiB file as base64, with room for its envelope (FR-008). */
const LINE_CAP = 48 * 1024 * 1024;
const NEWLINE = 0x0a;

/** The Worker source that the build bundles in. From source, the Worker runs its own file. */
declare const TAVOLA_WORKER_SOURCE: string | undefined;

/** What the Worker runs: `validate` takes the base and rule options of `check`. */
export interface WorkerJob {
  op: "parse" | "validate";
  bytes: Uint8Array;
  fileName?: string;
  base?: Uint8Array;
  rules?: Record<string, string>;
}

export type Outcome =
  | { kind: "result"; result: unknown }
  | { kind: "timeout" }
  | { kind: "failed"; message: string };

/** One Worker, and whether it has loaded the core and can take a request. */
interface Slot {
  worker: Worker;
  /** `undefined` once the Worker is ready, or why it failed to start. */
  ready: Promise<string | undefined>;
  ended: boolean;
}

function startWorker(): Slot {
  const worker =
    typeof TAVOLA_WORKER_SOURCE === "string"
      ? new Worker(TAVOLA_WORKER_SOURCE, { eval: true })
      : new Worker(new URL("./parse-worker.ts", import.meta.url));
  const slot: Slot = { worker, ready: Promise.resolve(undefined), ended: false };
  // An idle Worker that fails must not end serve: the next request sees `ended` instead.
  worker.on("error", () => {});
  worker.on("exit", () => {
    slot.ended = true;
  });
  slot.ready = new Promise((resolve) => {
    const settle = (fault: string | undefined): void => {
      worker.off("message", onReady).off("error", onError).off("exit", onExit);
      resolve(fault);
    };
    const onReady = (): void => settle(undefined);
    const onError = (cause: Error): void => settle(cause.message);
    const onExit = (): void => settle("the parse Worker ended as it started");
    worker.once("message", onReady).once("error", onError).once("exit", onExit);
  });
  return slot;
}

/** The result or the fault that the Worker posts for one request. */
function readReply(reply: unknown): Outcome {
  if (typeof reply === "object" && reply !== null && "result" in reply) {
    return { kind: "result", result: reply.result };
  }
  const fault =
    typeof reply === "object" && reply !== null && "fault" in reply ? reply.fault : reply;
  return { kind: "failed", message: String(fault) };
}

/**
 * Keeps one Worker ready, and starts a new one at once after a timeout or a fault. The time
 * limit starts only when the Worker is ready, so start-up never counts against a parse (FR-007).
 */
export class ParseRunner {
  private slot: Slot = startWorker();

  private replace(): void {
    void this.slot.worker.terminate();
    this.slot = startWorker();
  }

  async run(job: WorkerJob): Promise<Outcome> {
    if (this.slot.ended) this.replace();
    const fault = await this.slot.ready;
    if (fault !== undefined) {
      this.replace();
      return { kind: "failed", message: fault };
    }
    const { worker } = this.slot;
    return new Promise((resolve) => {
      const onMessage = (reply: unknown): void => finish(readReply(reply), true);
      const onError = (cause: Error): void =>
        finish({ kind: "failed", message: cause.message }, false);
      const onExit = (): void =>
        finish({ kind: "failed", message: "the parse Worker ended" }, false);
      const finish = (outcome: Outcome, keep: boolean): void => {
        clearTimeout(timer);
        worker.off("message", onMessage).off("error", onError).off("exit", onExit);
        if (!keep) this.replace();
        resolve(outcome);
      };
      const timer = setTimeout(() => finish({ kind: "timeout" }, false), PARSE_TIME_LIMIT);
      worker.once("message", onMessage).once("error", onError).once("exit", onExit);
      // oxlint-disable-next-line unicorn/require-post-message-target-origin -- a worker_threads Worker has no origin.
      worker.postMessage(job);
    });
  }

  async end(): Promise<void> {
    await this.slot.worker.terminate();
  }
}

function failure(id: RequestId | null, code: string, message: string): object {
  return { id, ok: false, error: { code, message } };
}

async function answer(runner: ParseRunner, line: string): Promise<object> {
  const request = readRequest(line);
  if (!request.ok) return failure(request.id, "request.invalid", request.message);
  if (request.op === "fix") {
    return failure(request.id, "op.unsupported", "fix needs the fixes of SL-74");
  }
  let outcome: Outcome;
  try {
    const job: WorkerJob = { op: request.op, bytes: request.bytes };
    if (request.fileName !== undefined) job.fileName = request.fileName;
    outcome = await runner.run(job);
  } catch (cause) {
    // A fault in the runner keeps the request id, so the caller can match the answer.
    return failure(
      request.id,
      "parse.failed",
      cause instanceof Error ? cause.message : String(cause),
    );
  }
  if (outcome.kind === "result") return { id: request.id, ok: true, result: outcome.result };
  if (outcome.kind === "timeout") {
    return failure(request.id, "parse.timeout", "the parse ran past the parse time limit");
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
        // Last defence: no input is known to reach here. A fault before the request id
        // is read still gives one response, so the process stays alive (FR-009).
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
