// Prototype of `parse(bytes)` for EXP-06 (FR-001). It does the work that C08 plans,
// so its time is close to the core: split the front matter, parse the body with
// micromark and GFM, parse each rich block body as YAML, then build an output.
// The HTML compile stands in for the cost of building the Tavola tree.
import { compile, parse as parseMarkdown, postprocess, preprocess } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { parse as parseYaml } from "yaml";

const RICH_BLOCK_NAMES = new Set(["chart", "dataset", "mermaid"]);
const decoder = new TextDecoder("utf-8", { fatal: true });

export interface ParseSummary {
  readonly frontMatterKeys: number;
  readonly richBlocks: number;
  readonly outputLength: number;
}

export function parse(bytes: Uint8Array): ParseSummary {
  const text = decoder.decode(bytes);
  const { frontMatter, body } = splitFrontMatter(text);
  const frontMatterValue = frontMatter === undefined ? {} : parseYaml(frontMatter);
  const events = postprocess(
    parseMarkdown({ extensions: [gfm()] })
      .document()
      .write(preprocess()(body, undefined, true)),
  );
  const richBlocks = parseRichBlocks(events);
  const output = compile({ htmlExtensions: [gfmHtml()] })(events);
  return {
    frontMatterKeys: Object.keys(frontMatterValue ?? {}).length,
    richBlocks,
    outputLength: output.length,
  };
}

function splitFrontMatter(text: string): { frontMatter?: string; body: string } {
  if (!text.startsWith("---\n")) {
    return { body: text };
  }
  const end = text.search(/\n(?:---|\.\.\.)\n/);
  if (end === -1) {
    return { body: text };
  }
  return { frontMatter: text.slice(4, end + 1), body: text.slice(end + 5) };
}

type Events = ReturnType<typeof postprocess>;

// Finds each fenced code block whose info string is a built-in name, and parses its body.
function parseRichBlocks(events: Events): number {
  let count = 0;
  let name: string | undefined;
  let lines: string[] = [];
  for (const [kind, token, context] of events) {
    if (kind === "enter" && token.type === "codeFencedFenceInfo") {
      name = context.sliceSerialize(token).trim();
    } else if (kind === "enter" && token.type === "codeFlowValue" && name !== undefined) {
      lines.push(context.sliceSerialize(token));
    } else if (kind === "exit" && token.type === "codeFenced") {
      if (name !== undefined && RICH_BLOCK_NAMES.has(name) && name !== "mermaid") {
        parseYaml(lines.join("\n"));
        count += 1;
      } else if (name === "mermaid") {
        count += 1;
      }
      name = undefined;
      lines = [];
    }
  }
  return count;
}
