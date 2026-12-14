// The SEA entry of EXP-06 (FR-006). It reads one JSON request on standard input,
// parses the file that the request names, and writes one JSON line.
import { readFileSync } from "node:fs";
import { parse } from "./parse.ts";

const request = JSON.parse(readFileSync(0, "utf8")) as { method: string; path: string };
const summary = parse(readFileSync(request.path));
process.stdout.write(`${JSON.stringify({ method: request.method, ...summary })}\n`);
