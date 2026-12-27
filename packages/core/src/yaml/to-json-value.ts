import type { JsonValue, YamlNode } from "./types.ts";

/** The JSON value of a YAML node: mappings to objects by key string, sequences to arrays. */
export function toJsonValue(node: YamlNode): JsonValue {
  if (node.kind === "scalar") return node.value;
  if (node.kind === "sequence") return node.items.map((child) => toJsonValue(child));
  const object: { [key: string]: JsonValue } = {};
  for (const entry of node.entries) {
    // defineProperty, so a key such as `__proto__` stays an own property.
    Object.defineProperty(object, entry.keyString, {
      value: toJsonValue(entry.value),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return object;
}
