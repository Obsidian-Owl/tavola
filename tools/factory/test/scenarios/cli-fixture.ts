/**
 * Runs the tavola CLI for the SL-13 scenario tests: the binary that `TAVOLA_BIN` names,
 * or the CLI from source with Node.
 */
import { type ChildProcessWithoutNullStreams, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "./names-fixture.ts";

const SOURCE_CLI = join(REPO_ROOT, "packages/cli/src/cli.ts");
const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;

type ParseFunction = (bytes: Uint8Array, options: { fileName?: string }) => unknown;

/** The command and its first arguments. */
function cliCommand(): [string, ...string[]] {
  const binary = process.env.TAVOLA_BIN;
  return binary === undefined || binary === "" ? [process.execPath, SOURCE_CLI] : [binary];
}

/**
 * The environment of a child process with coverage off, so the gates of factory:test stay the same.
 * Node puts a deleted NODE_V8_COVERAGE back into a child's environment, but an empty value turns
 * coverage off.
 */
export function childEnvironment(): NodeJS.ProcessEnv {
  return { ...process.env, NODE_V8_COVERAGE: "" };
}

export interface CliRun {
  status: number | null;
  stdout: string;
  stderr: string;
}

export function runCli(args: string[], environment: NodeJS.ProcessEnv = {}): CliRun {
  const [command, ...first] = cliCommand();
  const result = spawnSync(command, [...first, ...args], {
    encoding: "utf8",
    env: { ...childEnvironment(), ...environment },
    timeout: 30_000,
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

export type Response = Record<string, unknown>;

/** A response line as a record of its members. */
function readResponse(line: string): Response {
  const value: unknown = JSON.parse(line);
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`the response is not a JSON object: ${line}`);
  }
  return Object.fromEntries(Object.entries(value));
}

/** The `code` of the error of a response. */
export function errorCode(response: Response): unknown {
  const error = response.error;
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

/** The `message` of the error of a response. */
export function errorMessage(response: Response): unknown {
  const error = response.error;
  return typeof error === "object" && error !== null && "message" in error
    ? error.message
    : undefined;
}

/** One `serve --stdio` process. Each `next` call gives the next response line. */
export class ServeSession {
  readonly child: ChildProcessWithoutNullStreams;
  private buffer = "";
  private readonly lines: string[] = [];
  private readonly waiters: Array<(line: string) => void> = [];
  readonly exited: Promise<number | null>;
  /** Everything serve wrote to standard error. */
  stderr = "";

  constructor(environment: NodeJS.ProcessEnv = {}) {
    const [command, ...first] = cliCommand();
    this.child = spawn(command, [...first, "serve", "--stdio"], {
      env: { ...childEnvironment(), ...environment },
    });
    this.child.stdout.setEncoding("utf8");
    this.child.stdout.on("data", (chunk: string) => {
      this.buffer += chunk;
      let end = this.buffer.indexOf("\n");
      while (end !== -1) {
        const line = this.buffer.slice(0, end);
        this.buffer = this.buffer.slice(end + 1);
        const waiter = this.waiters.shift();
        if (waiter === undefined) this.lines.push(line);
        else waiter(line);
        end = this.buffer.indexOf("\n");
      }
    });
    this.child.stderr.setEncoding("utf8");
    this.child.stderr.on("data", (chunk: string) => {
      this.stderr += chunk;
    });
    this.exited = new Promise((resolve) => this.child.on("close", resolve));
  }

  write(text: string): void {
    this.child.stdin.write(text);
  }

  /** Write text and wait until the pipe drains, so a large line never sits in this process. */
  async writeAndDrain(text: string): Promise<void> {
    if (!this.child.stdin.write(text)) await once(this.child.stdin, "drain");
  }

  /** The next response, parsed. Fails after the timeout. */
  next(timeoutMilliseconds = 20_000): Promise<Response> {
    const ready = this.lines.shift();
    if (ready !== undefined) return Promise.resolve(readResponse(ready));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error(`no response within ${timeoutMilliseconds} ms`)),
        timeoutMilliseconds,
      );
      this.waiters.push((line) => {
        clearTimeout(timer);
        resolve(readResponse(line));
      });
      this.child.on("close", () => {
        clearTimeout(timer);
        reject(new Error("serve ended before it answered"));
      });
    });
  }

  async close(): Promise<number | null> {
    this.child.stdin.end();
    const timer = setTimeout(() => this.child.kill(), 20_000);
    const code = await this.exited;
    clearTimeout(timer);
    return code;
  }
}

/** A parse request line. */
export function parseLine(id: number | string, input: Record<string, string>): string {
  return `${JSON.stringify({ id, op: "parse", input })}\n`;
}

/** The result that `parse` of the core gives, as JSON. */
export async function expectedResult(bytes: Uint8Array, fileName?: string): Promise<unknown> {
  const core: { parse?: ParseFunction } = await import(CORE_ENTRY);
  if (core.parse === undefined) throw new Error("@tavola/core exports no parse");
  const result = core.parse(bytes, fileName === undefined ? {} : { fileName });
  return JSON.parse(JSON.stringify(result));
}
