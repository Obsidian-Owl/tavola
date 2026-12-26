// S-003 and FR-004: GitHub anchors against Tavola slugs (format §7).
// Throw-away harness for SL-06: this branch never merges.
import { slug as toSlug } from "github-slugger";
import MarkdownIt from "markdown-it";

export interface SlugRow {
  heading: string;
  explicitId: string | undefined;
  tavolaSlug: string;
  gitHubSlug: string | undefined;
  equal: boolean;
}

const inline = new MarkdownIt();

function getHeadingText(source: string): string {
  const html = inline.renderInline(source);
  return html
    .replaceAll(/<[^>]+>/gu, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .trim();
}

// Format §7: slug the trimmed text; a slug that equals another node's explicit id, or an earlier slug, takes -N.
export function buildTavolaSlugs(text: string): { heading: string; explicitId: string | undefined; slug: string }[] {
  const lines = text.split("\n").filter((line) => /^#{1,6} /u.test(line));
  const headings = lines.map((line) => {
    const match = /^#{1,6} (.*?)(?:\s+<!-- id: ([a-z0-9-]+) -->)?\s*$/u.exec(line);
    return { heading: line, source: match?.[1] ?? "", explicitId: match?.[2] };
  });
  const explicitIds = new Set(headings.flatMap((heading) => (heading.explicitId ? [heading.explicitId] : [])));
  const taken = new Set<string>();
  return headings.map((heading) => {
    const base = toSlug(getHeadingText(heading.source));
    let slug = base;
    let suffix = 0;
    while (taken.has(slug) || (explicitIds.has(slug) && slug !== heading.explicitId)) {
      suffix += 1;
      slug = `${base}-${suffix}`;
    }
    taken.add(slug);
    return { heading: heading.heading, explicitId: heading.explicitId, slug };
  });
}

export function findGitHubSlugs(html: string): string[] {
  return [...html.matchAll(/<a id="user-content-([^"]+)" class="anchor"/gu)].map((match) =>
    decodeURIComponent(match[1] ?? ""),
  );
}

export function buildSlugRows(text: string, gitHubHtml: string): SlugRow[] {
  const gitHubSlugs = findGitHubSlugs(gitHubHtml);
  return buildTavolaSlugs(text).map((row, index) => ({
    heading: row.heading,
    explicitId: row.explicitId,
    tavolaSlug: row.slug,
    gitHubSlug: gitHubSlugs[index],
    equal: row.slug === gitHubSlugs[index],
  }));
}
