import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { after, before, describe, it } from "node:test";
import { restApi } from "../src/github.ts";

interface Seen {
  method: string | undefined;
  url: string | undefined;
  accept: string | undefined;
  auth: string | undefined;
  body: string;
}

const seen: Seen[] = [];
let server: Server;
let base = "";

function read(req: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on("end", () => resolve(body));
  });
}

async function answer(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const body = await read(req);
  seen.push({
    method: req.method,
    url: req.url,
    accept: req.headers.accept,
    auth: req.headers.authorization,
    body,
  });
  if (req.url === "/missing") res.writeHead(404).end("{}");
  else if (req.url === "/broken") res.writeHead(500).end("{}");
  else if (req.headers.accept === "application/vnd.github.raw") res.end("raw text");
  else res.end(JSON.stringify({ ok: true }));
}

before(async () => {
  server = createServer((req, res) => {
    void answer(req, res);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address !== null && typeof address === "object");
  base = `http://127.0.0.1:${address.port}`;
});

after(() => {
  server.close();
});

describe("GitHub REST client", () => {
  it("sends the token, reads JSON and raw text, and posts JSON", async () => {
    const api = restApi("t0k", base);
    assert.deepEqual(await api.json("/a"), { ok: true });
    assert.equal(await api.text("/b"), "raw text");
    assert.deepEqual(await api.post("/c", { event: "COMMENT" }), { ok: true });
    assert.equal(seen[0]?.auth, "Bearer t0k");
    assert.equal(seen[1]?.accept, "application/vnd.github.raw");
    assert.equal(seen[2]?.method, "POST");
    assert.deepEqual(JSON.parse(seen[2]?.body ?? ""), { event: "COMMENT" });
  });

  it("gives undefined for missing raw text, and throws on other errors", async () => {
    const api = restApi("t0k", base);
    assert.equal(await api.text("/missing"), undefined);
    await assert.rejects(api.json("/broken"), /GET \/broken: HTTP 500/);
    await assert.rejects(api.text("/broken"), /GET \/broken: HTTP 500/);
    await assert.rejects(api.post("/broken", {}), /POST \/broken: HTTP 500/);
  });
});
