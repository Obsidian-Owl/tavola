/** The few GitHub REST calls that the review commands need. Tests pass a fake. */
export interface GitHubApi {
  json(path: string): Promise<unknown>;
  /** Raw file text, or undefined when the path does not exist. */
  text(path: string): Promise<string | undefined>;
  post(path: string, body: object): Promise<unknown>;
}

export function restApi(token: string, base = "https://api.github.com"): GitHubApi {
  const call = (method: string, path: string, accept: string, body?: object): Promise<Response> =>
    fetch(`${base}${path}`, {
      method,
      headers: {
        accept,
        authorization: `Bearer ${token}`,
        "user-agent": "tavola-factory",
        "x-github-api-version": "2022-11-28",
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return {
    async json(path) {
      const res = await call("GET", path, "application/vnd.github+json");
      if (!res.ok) throw fail("GET", path, res);
      return res.json();
    },
    async text(path) {
      const res = await call("GET", path, "application/vnd.github.raw");
      if (res.status === 404) return undefined;
      if (!res.ok) throw fail("GET", path, res);
      return res.text();
    },
    async post(path, body) {
      const res = await call("POST", path, "application/vnd.github+json", body);
      if (!res.ok) throw fail("POST", path, res);
      return res.json();
    },
  };
}

function fail(method: string, path: string, res: Response): Error {
  return new Error(`${method} ${path}: HTTP ${res.status}`);
}
