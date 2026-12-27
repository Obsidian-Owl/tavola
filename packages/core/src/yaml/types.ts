import type { Diagnostic } from "@tavola/schemas";

/** How a YAML scalar is written in the text. */
export type ScalarStyle = "plain" | "single-quoted" | "double-quoted" | "literal" | "folded";

/** A UTF-8 byte span in the file, with an exclusive end. */
export interface YamlSpan {
  byteStart: number;
  byteEnd: number;
}

/** One YAML value that is not a collection. */
export interface YamlScalar extends YamlSpan {
  kind: "scalar";
  style: ScalarStyle;
  /** The exact text of the scalar, quotes and block scalar header included. */
  source: string;
  /** The value without a schema: the typing row of grammar §8 for a plain scalar, else a string. */
  value: string | number | boolean | null;
}

/** One key and its value in a YAML mapping. */
export interface YamlEntry {
  key: YamlScalar;
  /** The source text of a plain key, or the value of a quoted key. */
  keyString: string;
  value: YamlNode;
}

export interface YamlMapping extends YamlSpan {
  kind: "mapping";
  entries: YamlEntry[];
}

export interface YamlSequence extends YamlSpan {
  kind: "sequence";
  items: YamlNode[];
}

export type YamlNode = YamlMapping | YamlSequence | YamlScalar;

/** A `#` comment. `text` is the text after the `#`. */
export interface YamlComment extends YamlSpan {
  text: string;
}

/** The byte offset and the line at which a Tavola YAML text starts in its file. */
export interface YamlTextStart {
  byte: number;
  line: number;
}

/** The root YAML node, absent after an error, with the comments and the diagnostics. */
export interface YamlParseResult {
  root?: YamlNode;
  comments: YamlComment[];
  diagnostics: Diagnostic[];
}

export type JsonValue =
  | null
  | boolean
  | number
  | string
  | JsonValue[]
  | { [key: string]: JsonValue };
