// The parser set-ups of FR-003 that run in the cloud container.
// Throw-away harness for SL-06: this branch never merges.
import { execFileSync } from "node:child_process";
import MarkdownIt from "markdown-it";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";

export const harnessBranch = "test/exp-02-18-plain-tools";

// Research row "GitHub": the HTML of the file view, from the contents API.
export function renderWithGitHub(name: string): string {
  return execFileSync(
    "gh",
    [
      "api",
      "-H",
      "Accept: application/vnd.github.html",
      `repos/Obsidian-Owl/tavola/contents/bench/plain-tools/samples/${name}?ref=${harnessBranch}`,
    ],
    { encoding: "utf8" },
  );
}

// markdown-it with its defaults: raw HTML off.
export function renderWithMarkdownIt(text: string): string {
  return new MarkdownIt().render(text);
}

// A stand-in for the VS Code preview: markdown-it with raw HTML and links on, as VS Code sets it.
export function renderWithVsCodeStandIn(text: string): string {
  return new MarkdownIt({ html: true, linkify: true }).render(text);
}

// micromark with its defaults and GFM: raw HTML off.
export function renderWithMicromark(text: string): string {
  return micromark(text, { extensions: [gfm()], htmlExtensions: [gfmHtml()] });
}
