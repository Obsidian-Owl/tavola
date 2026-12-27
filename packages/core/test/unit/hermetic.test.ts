import net from "node:net";
import { expect, test } from "vitest";

test("a core unit test cannot call fetch", () => {
  expect(() => fetch("https://example.com")).toThrow(/Hermetic test/);
});

test("a core unit test cannot open a socket", () => {
  expect(() => net.connect(80, "example.com")).toThrow(/Hermetic test/);
});
