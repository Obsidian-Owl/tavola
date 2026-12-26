// FR-009: a throw-away canonical writer for Tavola YAML. It writes W02, W12 and W21, and quotes each hazard form.
// SL-09 builds the real writer. Throw-away harness for SL-06: this branch never merges.
import { parse as parseYaml } from "yaml";
import type { TavolaValue } from "./cases.ts";

export type Shape =
  | { kind: "string" | "number" | "boolean" }
  | { kind: "list"; item: Shape }
  | { kind: "map"; fields: [string, Shape][] };

// The hazard table of tavola-grammar §8.
const hazardForms = [
  /^(?:y|Y|yes|Yes|YES|n|N|no|No|NO|on|On|ON|off|Off|OFF)$/u,
  /^0\d+/u,
  /^[-+]?\d+(?::[0-5]?\d)+(?:\.\d*)?$/u,
  /^0[xob]/u,
  /^[-+]?\.(?:inf|Inf|INF|nan|NaN|NAN)$/u,
  /^(?:null|Null|NULL|~)$/u,
  /^\+/u,
  /^\d+\.\d*0$/u,
];
const jsonNumber = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][-+]?\d+)?$/u;

// The YAML 1.1 timestamp form, which PyYAML and go-yaml read as a date. It is not in the hazard table.
export const timestampForm = /^\d{4}-\d{1,2}-\d{1,2}(?:(?:[Tt]|[ \t]+)\d{1,2}:\d{2}:\d{2}(?:\.\d*)?(?:[ \t]*(?:Z|[-+]\d{1,2}(?::\d{2})?))?)?$/u;

let extraForms: RegExp[] = [];

// The proposed fix of FR-010: quote these forms too.
export function setExtraHazardForms(forms: RegExp[]): void {
  extraForms = forms;
}

export function isHazardString(text: string): boolean {
  return [...hazardForms, ...extraForms].some((form) => form.test(text));
}

function isPlainSafe(text: string): boolean {
  if (text === "" || text !== text.trim() || /[\n\t]/u.test(text)) return false;
  if (isHazardString(text) || jsonNumber.test(text) || ["true", "false", "null"].includes(text)) return false;
  if (/^[-?:,[\]{}#&*!|>'"%@`]/u.test(text)) return false;
  return !(text.includes(": ") || text.includes(" #") || text.endsWith(":"));
}

function renderScalar(value: TavolaValue, key: string, indent: string): string {
  if (typeof value === "string") {
    if (value.includes("\n") && !/[ \t]\n|\t/u.test(value)) {
      const body = value.endsWith("\n") ? value.slice(0, -1) : value;
      const header = value.endsWith("\n") ? "|" : "|-";
      return `${header}\n${body.split("\n").map((line) => `${indent}  ${line}`).join("\n")}`;
    }
    return key !== "tavola" && isPlainSafe(value) ? value : JSON.stringify(value);
  }
  return String(value);
}

function renderNode(value: TavolaValue, shape: Shape, indent: string, key: string): string[] {
  if (shape.kind === "map") {
    const map = value as { [key: string]: TavolaValue };
    return shape.fields.flatMap(([field, fieldShape]) => {
      if (!(field in map)) return [];
      const child = map[field] as TavolaValue;
      if (fieldShape.kind === "map" || fieldShape.kind === "list") {
        return [`${indent}${field}:`, ...renderNode(child, fieldShape, `${indent}  `, field)];
      }
      return [`${indent}${field}: ${renderScalar(child, field, indent)}`];
    });
  }
  if (shape.kind === "list") {
    return (value as TavolaValue[]).flatMap((item) => {
      if (shape.item.kind === "map") {
        const lines = renderNode(item, shape.item, `${indent}  `, key);
        return lines.map((line, index) => (index === 0 ? `${indent}- ${line.trimStart()}` : line));
      }
      return [`${indent}- ${renderScalar(item, key, indent)}`];
    });
  }
  return [renderScalar(value, key, indent)];
}

export function renderCanonicalYaml(value: TavolaValue, shape: Shape): string {
  return `${renderNode(value, shape, "", "").join("\n")}\n`;
}

// The formatter reader: the failsafe schema keeps each plain scalar as its source text, then the shape types it.
function toTavolaValue(raw: unknown, shape: Shape): TavolaValue {
  if (shape.kind === "map") {
    const map = raw as Record<string, unknown>;
    const result: { [key: string]: TavolaValue } = {};
    for (const [field, fieldShape] of shape.fields) if (field in map) result[field] = toTavolaValue(map[field], fieldShape);
    return result;
  }
  if (shape.kind === "list") return (raw as unknown[]).map((item) => toTavolaValue(item, shape.item));
  if (shape.kind === "number") return Number(raw);
  if (shape.kind === "boolean") return raw === "true";
  return String(raw);
}

export function formatYaml(text: string, shape: Shape): string {
  return renderCanonicalYaml(toTavolaValue(parseYaml(text, { schema: "failsafe" }), shape), shape);
}
