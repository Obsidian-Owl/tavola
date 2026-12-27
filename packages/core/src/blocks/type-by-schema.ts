/**
 * `toTypedValue`: the JSON value of a Tavola YAML node, typed by its JSON Schema (grammar §8).
 * A plain scalar keeps its value when its subschemas allow its type. Else it
 * takes its source text when they allow a string, so `tavola: 1.10` gives `"1.10"`.
 */
import { SCHEMA_DOCUMENTS, type SchemaName } from "@tavola/schemas";
import { type JsonValue, toJsonValue, type YamlNode } from "../yaml/index.ts";

type SchemaObject = Record<string, unknown>;

/** One subschema that applies to a value, with the document that its `$ref` values resolve in. */
interface Subschema {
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
function resolveReference(reference: string, document: SchemaName): Subschema | undefined {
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

/** Each subschema that applies to a value, after `$ref` and `anyOf`. A boolean adds none. */
function expandSubschema(schema: unknown, document: SchemaName, depth = 0): Subschema[] {
  if (!isSchemaObject(schema) || depth > EXPAND_LIMIT) return [];
  const found: Subschema[] = [{ schema, document }];
  if (typeof schema.$ref === "string") {
    const target = resolveReference(schema.$ref, document);
    if (target !== undefined)
      found.push(...expandSubschema(target.schema, target.document, depth + 1));
  }
  if (Array.isArray(schema.anyOf)) {
    for (const branch of schema.anyOf) found.push(...expandSubschema(branch, document, depth + 1));
  }
  return found;
}

/** The JSON Schema type name of a value. */
function getJsonType(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

/** The types that subschemas allow, or undefined when none of them names a type. */
function findAllowedTypes(subschemas: readonly Subschema[]): Set<string> | undefined {
  const types = new Set<string>();
  for (const { schema } of subschemas) {
    const named = Array.isArray(schema.type) ? schema.type : [schema.type];
    for (const type of named) {
      if (typeof type === "string") types.add(type === "integer" ? "number" : type);
    }
    if (Array.isArray(schema.enum)) for (const value of schema.enum) types.add(getJsonType(value));
    if (Object.hasOwn(schema, "const")) types.add(getJsonType(schema.const));
  }
  return types.size === 0 ? undefined : types;
}

/** The subschemas of a mapping value: the `properties` entry of its key, else `additionalProperties`. */
function findKeySubschemas(subschemas: readonly Subschema[], key: string): Subschema[] {
  return subschemas.flatMap(({ schema, document }) => {
    const properties = isSchemaObject(schema.properties) ? schema.properties : {};
    const child = Object.hasOwn(properties, key) ? properties[key] : schema.additionalProperties;
    return expandSubschema(child, document);
  });
}

function findItemSubschemas(subschemas: readonly Subschema[]): Subschema[] {
  return subschemas.flatMap(({ schema, document }) => expandSubschema(schema.items, document));
}

/** The typed JSON value of a node by its subschemas. An empty list allows every type, so the value keeps its default typing. */
function typeBySubschemas(node: YamlNode, subschemas: readonly Subschema[]): JsonValue {
  if (subschemas.length === 0) return toJsonValue(node);
  if (node.kind === "sequence") {
    const items = findItemSubschemas(subschemas);
    return node.items.map((child) => typeBySubschemas(child, items));
  }
  if (node.kind === "mapping") {
    const object: { [key: string]: JsonValue } = {};
    for (const entry of node.entries) {
      // defineProperty, so a key such as `__proto__` stays an own property.
      Object.defineProperty(object, entry.keyString, {
        value: typeBySubschemas(entry.value, findKeySubschemas(subschemas, entry.keyString)),
        enumerable: true,
        writable: true,
        configurable: true,
      });
    }
    return object;
  }
  const allowed = findAllowedTypes(subschemas);
  if (node.style !== "plain" || allowed === undefined) return node.value;
  if (allowed.has(getJsonType(node.value)) || !allowed.has("string")) return node.value;
  return node.source;
}

/** The keys that mean the same in every rich block (grammar §4 rule 4): each is a string. */
const COMMON_SUBSCHEMAS: readonly Subschema[] = [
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
  return typeBySubschemas(node, COMMON_SUBSCHEMAS);
}

/** The JSON value of a node, typed by one schema that core types by (`SCHEMA_DOCUMENTS`). */
export function toTypedValue(node: YamlNode, schema: SchemaName): JsonValue {
  const document = SCHEMA_DOCUMENTS[schema];
  if (document === undefined)
    throw new Error(`@tavola/schemas ships no type keywords for ${schema}`);
  return typeBySubschemas(node, expandSubschema(document, schema));
}
