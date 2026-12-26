/**
 * A fixture adapter for the conformance harness scenarios of feature 007.
 * Its first argument picks a behaviour: pass, differ, exit, noise, bare, trailing, late, hang or linger.
 */
import { createHash } from "node:crypto";
import { createInterface } from "node:readline";

const behaviour = process.argv[2] ?? "pass";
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
  if (behaviour === "exit") process.exit(3);
  if (behaviour === "hang") return;
  if (behaviour === "linger") {
    setInterval(() => {}, 1000);
    return;
  }
  if (behaviour === "bare") {
    writeLine({ id: request.id });
    return;
  }
  if (behaviour === "noise") {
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
  if (behaviour === "differ") {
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
  const tail = behaviour === "trailing" ? "this line answers no request\n" : "";
  process.stdout.write(`${JSON.stringify(response)}\n${tail}`);
  // late: a line that answers no request, after the harness has the last response.
  if (behaviour === "late") setTimeout(() => process.stdout.write("a late line\n"), 200);
});
