import { readFileSync } from "node:fs";

/** Each leak probe uses its own name under this domain, such as `lc1-fetch.canary.test`. */
const CANARY_DOMAIN = "canary.test";

/** Chromium flags: map each canary name to the runner, and write every network event to the net log. */
export function buildLaunchArguments(netLogPath: string): string[] {
  return [
    "--no-proxy-server",
    `--host-resolver-rules=MAP *.${CANARY_DOMAIN} 127.0.0.1`,
    `--log-net-log=${netLogPath}`,
    "--net-log-capture-mode=Everything",
  ];
}

/** The canary names in a net log: each one is a DNS job, a socket or a request that a probe started. */
export function findCanaryNames(netLogPath: string): string[] {
  const text = readFileSync(netLogPath, "utf8");
  const names = new Set<string>();
  for (const match of text.matchAll(/([a-z0-9-]+)\.canary\.test/g)) {
    if (match[1] !== undefined) names.add(match[1]);
  }
  return [...names].toSorted();
}
