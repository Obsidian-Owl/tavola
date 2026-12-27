import { expect, test } from "vitest";
import * as core from "../../src/index.ts";

test("@tavola/core exports the Tavola YAML parser", () => {
  expect(Object.keys(core).toSorted()).toEqual(["parseTavolaYaml", "toJsonValue"]);
});
