/** Drive one adapter process: one JSON request line out, one JSON response line back. */
import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { isRecord, RunStop } from "./case.ts";

interface Waiting {
  resolve: (response: Record<string, unknown>) => void;
  reject: (stop: RunStop) => void;
  timer: NodeJS.Timeout;
}

export interface Adapter {
  child: ChildProcess;
  timeoutMilliseconds: number;
  waiting: Waiting | undefined;
  stop: RunStop | undefined;
  ending: boolean;
  closed: Promise<void>;
}

function recordStop(adapter: Adapter, stop: RunStop): void {
  adapter.stop ??= stop;
  const { waiting } = adapter;
  adapter.waiting = undefined;
  if (waiting !== undefined) {
    clearTimeout(waiting.timer);
    waiting.reject(adapter.stop);
  }
}

/** Start the adapter command in a shell. Its standard error passes through to the harness. */
export function startAdapter(command: string, timeoutMilliseconds: number): Adapter {
  // A process group of its own, so that endAdapter can end the shell and each process it started.
  // Windows has no process groups, and on the Windows CI runners an adapter in a detached shell
  // never answered. So there the shell stays attached, and endAdapter ends its tree with taskkill.
  const child = spawn(command, {
    shell: true,
    detached: process.platform !== "win32",
    stdio: ["pipe", "pipe", "inherit"],
  });
  const closed = new Promise<void>((resolve) => child.on("close", () => resolve()));
  const adapter: Adapter = {
    child,
    timeoutMilliseconds,
    waiting: undefined,
    stop: undefined,
    ending: false,
    closed,
  };
  child.stdin?.on("error", () => {});
  child.on("error", (cause) =>
    recordStop(adapter, new RunStop(`the adapter did not start: ${cause.message}`)),
  );
  child.on("exit", (code, signal) => {
    if (!adapter.ending)
      recordStop(adapter, new RunStop(`the adapter exited with ${signal ?? `code ${code}`}`));
  });
  if (child.stdout !== null) {
    createInterface({ input: child.stdout }).on("line", (line) => {
      const { waiting } = adapter;
      if (waiting === undefined) {
        recordStop(adapter, new RunStop("the adapter wrote a line that answers no request"));
        return;
      }
      let response: unknown;
      try {
        response = JSON.parse(line);
      } catch {
        response = undefined;
      }
      if (!isRecord(response)) {
        recordStop(
          adapter,
          new RunStop(`the adapter wrote a line that is not a JSON object: ${line.slice(0, 80)}`),
        );
        return;
      }
      adapter.waiting = undefined;
      clearTimeout(waiting.timer);
      waiting.resolve(response);
    });
  }
  return adapter;
}

/** Send one request line, and wait for one response line within the time limit. */
export function sendRequest(adapter: Adapter, request: object): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    if (adapter.stop !== undefined) {
      reject(adapter.stop);
      return;
    }
    const timer = setTimeout(
      () =>
        recordStop(
          adapter,
          new RunStop(`the adapter did not answer in ${adapter.timeoutMilliseconds} ms`),
        ),
      adapter.timeoutMilliseconds,
    );
    adapter.waiting = { resolve, reject, timer };
    adapter.child.stdin?.write(`${JSON.stringify(request)}\n`);
  });
}

/** Throw the recorded stop, such as a line after the last response. */
export function assertRunning(adapter: Adapter): void {
  if (adapter.stop !== undefined) throw adapter.stop;
}

/**
 * Close standard input, and wait within the time limit for the adapter to exit, so that a late line still stops the run.
 * Then end the adapter process group, and stop reading its output.
 */
export async function endAdapter(adapter: Adapter): Promise<void> {
  const { child } = adapter;
  adapter.ending = true;
  child.stdin?.end();
  let timer: NodeJS.Timeout | undefined;
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, adapter.timeoutMilliseconds);
  });
  await Promise.race([adapter.closed, limit]);
  clearTimeout(timer);
  child.stdout?.destroy();
  if (child.pid === undefined) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(-child.pid, "SIGKILL");
  } catch {
    // The group has already exited.
  }
}
