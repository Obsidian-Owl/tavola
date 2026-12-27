/**
 * The binary adapter: it claims the parser class and answers each case through one
 * `tavola serve --stdio` process (conformance §4, SL-13 FR-012). `TAVOLA_BIN` names the
 * binary. Without it, the adapter runs the CLI from source with Node.
 */
import { spawn, spawnSync } from "node:child_process";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const SOURCE_CLI = fileURLToPath(new URL("../../../packages/cli/src/cli.ts", import.meta.url));

function command(): [string, ...string[]] {
  const binary = process.env.TAVOLA_BIN;
  return binary === undefined || binary === "" ? [process.execPath, SOURCE_CLI] : [binary];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const [program, ...first] = command();
const version: unknown = JSON.parse(
  spawnSync(program, [...first, "version", "--json"], { encoding: "utf8" }).stdout,
);
const serve = spawn(program, [...first, "serve", "--stdio"], {
  stdio: ["pipe", "pipe", "inherit"],
});

createInterface({ input: serve.stdout }).on("line", (line) => {
  const response: unknown = JSON.parse(line);
  if (!isRecord(response)) return;
  const { id, ok, result, error } = response;
  const answer = ok === true && isRecord(result) ? { id, ...result } : { id, error };
  process.stdout.write(`${JSON.stringify(answer)}\n`);
});

createInterface({ input: process.stdin })
  .on("line", (line) => {
    const request: unknown = JSON.parse(line);
    if (!isRecord(request)) return;
    if (request.type === "hello") {
      const hello = {
        protocol: 1,
        implementation: "tavola-binary",
        version: isRecord(version) ? version.version : undefined,
        classes: ["parser"],
      };
      process.stdout.write(`${JSON.stringify(hello)}\n`);
      return;
    }
    if (request.type !== "case" || typeof request.bytes !== "string") return;
    const input =
      typeof request.fileName === "string"
        ? { bytes: request.bytes, fileName: request.fileName }
        : { bytes: request.bytes };
    serve.stdin.write(`${JSON.stringify({ id: request.id, op: "parse", input })}\n`);
  })
  .on("close", () => serve.stdin.end());
