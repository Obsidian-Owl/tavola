import { expect, test } from "vitest";
import * as core from "../../src/index.ts";

test("@tavola/core exports no name yet", () => {
  expect(Object.keys(core)).toEqual([]);
});
