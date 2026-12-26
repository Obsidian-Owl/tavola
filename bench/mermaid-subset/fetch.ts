// Fetches each diagram of the sample at its commit, and checks its hash (FR-002).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { findBlocks, hashText } from "./extract.ts";
import { rawUrl, type Source } from "./search.ts";

export async function fetchDiagram(s: Source): Promise<string | undefined> {
  mkdirSync("cache", { recursive: true });
  const file = `cache/${hashText(`${s.repository}/${s.commit}/${s.path}`)}.md`;
  let text: string;
  if (existsSync(file)) text = readFileSync(file, "utf8");
  else {
    let res: Response | undefined;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = await fetch(rawUrl(s), { headers: { "user-agent": "tavola-exp-08" } }).catch(() => undefined);
      if (res?.ok) break;
      await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
    }
    if (!res?.ok) return undefined;
    text = await res.text();
    writeFileSync(file, text);
  }
  const block = findBlocks(text)[s.block];
  return block && hashText(block.text) === s.sha256 ? block.text : undefined;
}
