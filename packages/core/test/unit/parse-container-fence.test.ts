import { expect, test } from "vitest";
import { findCloseColons, parseContainerFence } from "../../src/parse/parse-container-fence.ts";

test("an opener gives its colons, name, label, id and attributes", () => {
  expect(parseContainerFence(':::: box[A \\[b\\]]{#c .d tone=f.g title="i \\"j\\""}')).toEqual({
    colons: 4,
    name: "box",
    label: "A [b]",
    id: "c",
    attributes: { tone: "f.g", title: 'i "j"' },
  });
});

test("an opener with no label or attributes has empty attributes", () => {
  expect(parseContainerFence("   :::a-b2 \t")).toEqual({ colons: 3, name: "a-b2", attributes: {} });
});

test.each([
  ["two colons", "::a"],
  ["four spaces of indent", "    :::a"],
  ["a capital", ":::A"],
  ["text after the name", ":::a b"],
  ["a bracket in the label", ":::a[b[c]"],
  ["an unclosed attribute list", ":::a{b=c"],
  ["a reserved id", ":::a{#true}"],
  ["an id over 64 characters", `:::a{#${"i".repeat(65)}}`],
  ["a name over 32 characters", `:::${"n".repeat(33)}`],
  ["a class over 32 characters", `:::a{.${"c".repeat(33)}}`],
  ["a key that is not a name word", ":::a{_k=v}"],
  ["a lone backslash in a quoted value", ':::a{k="\\x"}'],
])("an opener with %s is no fence", (_why, line) => {
  expect(parseContainerFence(line)).toBeUndefined();
});

test("the last id and the last value of a name win", () => {
  expect(parseContainerFence(":::a{#b #c key=1 key=2}")).toMatchObject({
    id: "c",
    attributes: { key: "2" },
  });
});

test("a closer gives its colon count, and any other line gives none", () => {
  expect(findCloseColons("  :::: \t")).toBe(4);
  expect(findCloseColons(":::a")).toBeUndefined();
  expect(findCloseColons("::")).toBeUndefined();
  expect(findCloseColons("    :::")).toBeUndefined();
});

test("a long line that fails the grammar takes linear time", () => {
  const started = performance.now();
  expect(parseContainerFence(`:::a{${"b=c ".repeat(100_000)}`)).toBeUndefined();
  expect(parseContainerFence(`:::a[${"\\x".repeat(100_000)}`)).toBeUndefined();
  expect(parseContainerFence(`:::a{${" ".repeat(64_000)}!`)).toBeUndefined();
  expect(
    parseContainerFence(`:::a{b=c${" ".repeat(64_000)}}${" ".repeat(64_000)}!`),
  ).toBeUndefined();
  expect(performance.now() - started).toBeLessThan(2_000);
});

test("an opener as long as the 512 KiB body reads each repeated group in full", () => {
  const units = (512 * 1024) / 4;
  const started = performance.now();
  // Each line repeats one group of the grammar up to the body limit, with no stack overflow.
  expect(parseContainerFence(`:::a[${"\\]".repeat(units * 2 - 4)}]`)?.label).toBe(
    "]".repeat(units * 2 - 4),
  );
  expect(parseContainerFence(`:::a{key="${'\\"'.repeat(units * 2 - 8)}"}`)?.attributes).toEqual({
    key: '"'.repeat(units * 2 - 8),
  });
  // One-character units give the most repeats of each group, and the shortest attribute is "#a".
  expect(parseContainerFence(`:::a[${"x".repeat(units * 4 - 8)}]`)?.label).toBe(
    "x".repeat(units * 4 - 8),
  );
  expect(parseContainerFence(`:::a{key="${"x".repeat(units * 4 - 16)}"}`)?.attributes).toEqual({
    key: "x".repeat(units * 4 - 16),
  });
  expect(parseContainerFence(`:::a{${"#a ".repeat(Math.floor((units * 4) / 3) - 4)}#b}`)?.id).toBe(
    "b",
  );
  // The last value at the size limit wins. Lint, not this test, guards the sticky flag.
  expect(
    parseContainerFence(`:::a{${"to=1 ".repeat(Math.floor((units * 4) / 5) - 4)}to=2}`)?.attributes,
  ).toEqual({
    to: "2",
  });
  expect(parseContainerFence(`:::a${"-b".repeat(units * 2 - 4)}`)).toBeUndefined();
  // The word hyphen group in each place it can sit: the name, an id, a class and a key.
  for (const lead of ["#a", ".a", "a"]) {
    const tail = lead === "a" ? "=b}" : "}";
    expect(parseContainerFence(`:::a{${lead}${"-b".repeat(units * 2 - 8)}${tail}`)).toBeUndefined();
  }
  expect(performance.now() - started).toBeLessThan(2_000);
});
