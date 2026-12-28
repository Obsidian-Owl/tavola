/**
 * The Node adapter of @tavola/core. It claims the parser and validator classes. It answers a
 * parser case with the tree and diagnostics of `parse`, and a validator case with those of
 * `validate` (conformance §4).
 */
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parse, validate } from "../../../packages/core/src/index.ts";

const manifest: { version: string } = JSON.parse(
  readFileSync(new URL("../../../packages/core/package.json", import.meta.url), "utf8"),
);

interface Request {
  type?: unknown;
  id?: unknown;
  class?: unknown;
  fileName?: unknown;
  bytes?: unknown;
}

createInterface({ input: process.stdin }).on("line", (line) => {
  const request: Request = JSON.parse(line);
  if (request.type === "hello") {
    const hello = {
      protocol: 1,
      implementation: "tavola-core",
      version: manifest.version,
      classes: ["parser", "validator"],
    };
    process.stdout.write(`${JSON.stringify(hello)}\n`);
    return;
  }
  if (request.type !== "case" || typeof request.bytes !== "string") return;
  const fileName = typeof request.fileName === "string" ? request.fileName : "case.md";
  const bytes = Buffer.from(request.bytes, "base64");
  const run = request.class === "validator" ? validate : parse;
  const { tree, diagnostics } = run(bytes, { fileName });
  process.stdout.write(`${JSON.stringify({ id: request.id, tree, diagnostics })}\n`);
});
