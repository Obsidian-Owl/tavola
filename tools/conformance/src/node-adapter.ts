/**
 * The Node adapter of @tavola/core. It answers the handshake and claims no class,
 * because @tavola/core cannot parse yet (SL-09 adds the first class claim).
 */
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const manifest: { version: string } = JSON.parse(
  readFileSync(new URL("../../../packages/core/package.json", import.meta.url), "utf8"),
);

createInterface({ input: process.stdin }).on("line", (line) => {
  const request: { type?: unknown } = JSON.parse(line);
  if (request.type === "hello") {
    const hello = {
      protocol: 1,
      implementation: "tavola-core",
      version: manifest.version,
      classes: [],
    };
    process.stdout.write(`${JSON.stringify(hello)}\n`);
  }
});
