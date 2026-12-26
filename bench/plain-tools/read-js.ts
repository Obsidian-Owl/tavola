// FR-008: js-yaml with its default safe load. Reads a JSON list of YAML texts on stdin; prints typed JSON.
// Throw-away harness for SL-06: this branch never merges.
import { readFileSync } from "node:fs";
import { load } from "js-yaml";

function toTyped(value: unknown): unknown {
  if (value instanceof Date) return { $timestamp: value.toISOString() };
  if (Array.isArray(value)) return value.map(toTyped);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, toTyped(item)]));
  }
  if (typeof value === "number" && !Number.isFinite(value)) return { $number: String(value) };
  return value;
}

export function loadWithJsYaml(texts: string[]): unknown[] {
  return texts.map((text) => {
    try {
      return { value: toTyped(load(text)) };
    } catch (problem) {
      return { error: String(problem) };
    }
  });
}

if (import.meta.main) process.stdout.write(JSON.stringify(loadWithJsYaml(JSON.parse(readFileSync(0, "utf8")))));
