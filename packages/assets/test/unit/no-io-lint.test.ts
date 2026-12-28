import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

interface Override {
  files: string[];
  rules: Record<string, unknown>;
}

test("the no-I/O lint override of the core also covers @tavola/assets (FR-012)", () => {
  const url = new URL("../../../../.oxlintrc.json", import.meta.url);
  const config: { overrides: Override[] } = JSON.parse(readFileSync(url, "utf8"));
  const override = config.overrides.find(({ files }) =>
    files.includes("packages/core/src/**/*.ts"),
  );
  expect(override?.files).toContain("packages/assets/src/**/*.ts");
  expect(Object.keys(override?.rules ?? {})).toEqual(
    expect.arrayContaining(["no-restricted-imports", "no-restricted-globals"]),
  );
});
