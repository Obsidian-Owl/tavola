/**
 * `toTypedValue`: the JSON value of a Tavola YAML node, typed by its JSON Schema (grammar §8)
 * (FR-003 of feature 018). A plain scalar keeps its value when the place allows its type. Else it
 * takes its source text when the place allows a string, so `tavola: 1.10` gives `"1.10"`.
 */
import { SCHEMA_DOCUMENTS, type SchemaName } from "@tavola/schemas";
import { type JsonValue, toJsonValue, type YamlNode } from "../yaml/index.ts";

type SchemaObject = Record<string, unknown>;

/** One schema that applies at a place, with the document that its `$ref` values resolve in. */
interface PlaceSchema {
  schema: SchemaObject;
  document: SchemaName;
}

/** The longest `$ref` and `anyOf` chain that the walk follows, so a cycle cannot loop. */
const EXPAND_LIMIT = 16;
const SCHEMA_SUFFIX = ".schema.json";

function isSchemaObject(value: unknown): value is SchemaObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSchemaName(name: string): name is SchemaName {
  return Object.hasOwn(SCHEMA_DOCUMENTS, name);
}

/** The schema that a `$ref` names: a JSON Pointer in this document or in another schema file. */
function resolveReference(reference: string, document: SchemaName): PlaceSchema | undefined {
  const [file = "", pointer = ""] = reference.split("#");
  const name = file === "" ? document : file.slice(0, -SCHEMA_SUFFIX.length);
  if (!isSchemaName(name)) return undefined;
  let target: unknown = SCHEMA_DOCUMENTS[name];
  for (const segment of pointer.split("/").slice(1)) {
    const key = segment.replaceAll("~1", "/").replaceAll("~0", "~");
    target = isSchemaObject(target) && Object.hasOwn(target, key) ? target[key] : undefined;
  }
  return isSchemaObject(target) ? { schema: target, document: name } : undefined;
}

/** Each schema object that applies at a place, after `$ref` and `anyOf`. A boolean adds none. */
function expandPlace(schema: unknown, document: SchemaName, depth = 0): PlaceSchema[] {
  if (!isSchemaObject(schema) || depth > EXPAND_LIMIT) return [];
  const found: PlaceSchema[] = [{ schema, document }];
  if (typeof schema.$ref === "string") {
    const target = resolveReference(schema.$ref, document);
    if (target !== undefined) found.push(...expandPlace(target.schema, target.document, depth + 1));
  }
  if (Array.isArray(schema.anyOf)) {
    for (const branch of schema.anyOf) found.push(...expandPlace(branch, document, depth + 1));
  }
  return found;
}

/** The JSON Schema type name of a value. */
function getJsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/** The types that a place allows, or undefined when no schema there names a type. */
function findAllowedTypes(place: readonly PlaceSchema[]): Set<string> | undefined {
  const types = new Set<string>();
  for (const { schema } of place) {
    const named = Array.isArray(schema.type) ? schema.type : [schema.type];
    for (const type of named) {
      if (typeof type === "string") types.add(type === "integer" ? "number" : type);
    }
    if (Array.isArray(schema.enum)) for (const value of schema.enum) types.add(getJsonType(value));
    if (Object.hasOwn(schema, "const")) types.add(getJsonType(schema.const));
  }
  return types.size === 0 ? undefined : types;
}

/** The place of a mapping value: the `properties` entry of its key, else `additionalProperties`. */
function findKeyPlace(place: readonly PlaceSchema[], key: string): PlaceSchema[] {
  return place.flatMap(({ schema, document }) => {
    const properties = isSchemaObject(schema.properties) ? schema.properties : {};
    const child = Object.hasOwn(properties, key) ? properties[key] : schema.additionalProperties;
    return expandPlace(child, document);
  });
}

function findItemPlace(place: readonly PlaceSchema[]): PlaceSchema[] {
  return place.flatMap(({ schema, document }) => expandPlace(schema.items, document));
}

/** The typed JSON value of a node at a place. An empty place allows every type. */
function typeAtPlace(node: YamlNode, place: readonly PlaceSchema[]): JsonValue {
  if (place.length === 0) return toJsonValue(node);
  if (node.kind === "sequence") {
    const items = findItemPlace(place);
    return node.items.map((child) => typeAtPlace(child, items));
  }
  if (node.kind === "mapping") {
    const object: { [key: string]: JsonValue } = {};
    for (const entry of node.entries) {
      // defineProperty, so a key such as `__proto__` stays an own property.
      Object.defineProperty(object, entry.keyString, {
        value: typeAtPlace(entry.value, findKeyPlace(place, entry.keyString)),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return object;
  }
  const allowed = findAllowedTypes(place);
  if (node.style !== "plain" || allowed === undefined) return node.value;
  if (allowed.has(getJsonType(node.value)) || !allowed.has("string")) return node.value;
  return node.source;
}

/** The keys that mean the same in every rich block (grammar §4 rule 4): each is a string. */
const COMMON_PLACE: readonly PlaceSchema[] = [
  {
    schema: {
      properties: {
        id: { type: "string" },
        title: { type: "string" },
        description: { type: "string" },
      },
    },
    document: "chart",
  },
];

/** The JSON value of a block body or header with no block schema. Only the common keys are typed. */
export function toCommonValue(node: YamlNode): JsonValue {
  return typeAtPlace(node, COMMON_PLACE);
}

/** The JSON value of a node, typed by one schema of `@tavola/schemas`, or untyped with none. */
export function toTypedValue(node: YamlNode, schema?: SchemaName): JsonValue {
  if (schema === undefined) return toJsonValue(node);
  return typeAtPlace(node, expandPlace(SCHEMA_DOCUMENTS[schema], schema));
}
