/**
 * A fixture adapter for the conformance harness scenarios of feature 007.
 * Its first argument picks a mode: pass, differ, exit, noise, bare, trailing, hang or linger.
 */
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";

const mode = process.argv[2] ?? "pass";
const lines = createInterface({ input: process.stdin });

function writeLine(value: unknown): void {
  process.stdout.write(`${JSON.stringify(value)}\n`);
}

lines.on("line", (line) => {
  const request: { type: string; id?: string; bytes?: string } = JSON.parse(line);
  if (request.type === "hello") {
    writeLine({ protocol: 1, implementation: "fixture", version: "1.0.0", classes: ["parser"] });
    return;
  }
  process.stderr.write("fixture adapter: a case request\n");
  if (mode === "exit") process.exit(3);
  if (mode === "hang") return;
  if (mode === "linger") {
    setInterval(() => {}, 1000);
    return;
  }
  if (mode === "bare") {
    writeLine({ id: request.id });
    return;
  }
  if (mode === "noise") {
    process.stdout.write("this line is not a response\n");
    return;
  }
  const sha256 = createHash("sha256")
    .update(Buffer.from(request.bytes ?? "", "base64"))
    .digest("hex");
  const diagnostic = {
    rule: "meta.self-describing",
    severity: "warning",
    message: "A member outside the four diagnostic members.",
    location: { startLine: 1, startColumn: 1, endLine: 1 },
  };
  if (mode === "differ") {
    writeLine({
      id: request.id,
      tree: { type: "root", sha256 },
      diagnostics: [
        { ...diagnostic, location: { startLine: 1, startColumn: 2 } },
        { rule: "id.missing", severity: "error", location: { startLine: 3, startColumn: 1 } },
      ],
    });
    return;
  }
  const response = {
    id: request.id,
    tree: { type: "root", mode: "tavola", sha256, extra: true },
    diagnostics: [diagnostic],
  };
  // trailing: a valid response, then a line that answers no request, in one write.
  const tail = mode === "trailing" ? "this line answers no request\n" : "";
  process.stdout.write(`${JSON.stringify(response)}\n${tail}`);
});
