import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CORE_ENTRY } from "./parser-cases.ts";

/** The parts of the `parseDatasetCsv` result that these tests read (feature 033 FR-001). */
type Cell = string | number | boolean | null;
interface CsvDiagnostic {
  row: number;
  column: string;
  message: string;
}
interface CsvResult {
  table?: { columns: { name: string; type: string; title: string }[]; rows: Cell[][] };
  diagnostics: CsvDiagnostic[];
}
type ParseDatasetCsv = (csv: string, fields: Record<string, unknown>) => CsvResult;

async function loadParseDatasetCsv(): Promise<ParseDatasetCsv> {
  const core: { parseDatasetCsv?: ParseDatasetCsv } = await import(CORE_ENTRY);
  assert.ok(core.parseDatasetCsv !== undefined, "@tavola/core exports parseDatasetCsv");
  return core.parseDatasetCsv;
}

/** One field of each of the nine types of dataset CSV §2, in header order. */
const FIELDS: Record<string, unknown> = {
  text: "string",
  amount: { type: "number", title: "Amount" },
  count: "integer",
  flag: "boolean",
  day: "date",
  stamp: "datetime",
  clock: "time",
  year: "year",
  month: "yearmonth",
};
const HEADER = "text,amount,count,flag,day,stamp,clock,year,month";

/** A good value of each type, for the row that a bad value replaces one cell of. */
const GOOD_ROW = [
  "x",
  "1",
  "1",
  "true",
  "2026-01-01",
  "2026-01-01T00:00:00Z",
  "00:00:00",
  "2026",
  "2026-01",
];

describe("033/S-001 dataset CSV", () => {
  it("033/S-001 reads quoted fields and the nine types into typed columns, and empty fields as absent", async () => {
    const parseDatasetCsv = await loadParseDatasetCsv();
    const csv = [
      HEADER,
      '"a, ""b""\nc", -1.5e3 ,-12,true,2026-02-28,2026-02-28T09:30:00.5+10:00,23:59:59.25,2026,2026-12',
      ",,,,,,,,",
      "",
    ].join("\n");
    const result = parseDatasetCsv(csv, FIELDS);
    assert.deepEqual(result.diagnostics, []);
    assert.ok(result.table !== undefined, "a good dataset gives a table");
    assert.deepEqual(
      result.table.columns.map((column) => [column.name, column.type]),
      [
        ["text", "string"],
        ["amount", "number"],
        ["count", "integer"],
        ["flag", "boolean"],
        ["day", "date"],
        ["stamp", "datetime"],
        ["clock", "time"],
        ["year", "year"],
        ["month", "yearmonth"],
      ],
    );
    assert.equal(result.table.columns[1]?.title, "Amount", "a field title names its column");
    assert.equal(result.table.columns[0]?.title, "text", "a column with no title uses its name");
    assert.deepEqual(result.table.rows, [
      [
        'a, "b"\nc',
        -1500,
        -12,
        true,
        "2026-02-28",
        "2026-02-28T09:30:00.5+10:00",
        "23:59:59.25",
        "2026",
        "2026-12",
      ],
      [null, null, null, null, null, null, null, null, null],
    ]);
  });

  it("033/S-001 gives an error with its row and column for each value in another form, and never guesses", async () => {
    const parseDatasetCsv = await loadParseDatasetCsv();
    const bad: [string, string][] = [
      ["amount", '"1,200"'],
      ["amount", "12%"],
      ["amount", "NaN"],
      ["amount", "+5"],
      ["amount", "007"],
      ["count", "1.0"],
      ["count", "9007199254740992"],
      ["flag", "TRUE"],
      ["day", "2026-02-30"],
      ["day", "01/03/2026"],
      ["stamp", "2026-02-28T09:30:00"],
      ["clock", "9:30"],
      ["year", "26"],
      ["month", "2026-3"],
    ];
    for (const [column, value] of bad) {
      const cells = [...GOOD_ROW];
      cells[Object.keys(FIELDS).indexOf(column)] = value;
      const result = parseDatasetCsv(
        `${HEADER}\n${GOOD_ROW.join(",")}\n${cells.join(",")}\n`,
        FIELDS,
      );
      assert.equal(result.table, undefined, `${value} in ${column} gives no table`);
      assert.ok(
        result.diagnostics.some(
          (diagnostic) => diagnostic.row === 2 && diagnostic.column === column,
        ),
        `${value} in ${column} gives an error at row 2, column ${column}: ${JSON.stringify(result.diagnostics)}`,
      );
    }
  });

  it("033/S-001 gives an error for a record of the wrong width and for a header with no field", async () => {
    const parseDatasetCsv = await loadParseDatasetCsv();
    const short = parseDatasetCsv(`${HEADER}\n${GOOD_ROW.slice(1).join(",")}\n`, FIELDS);
    assert.equal(short.table, undefined);
    assert.ok(short.diagnostics.some((diagnostic) => diagnostic.row === 1));
    const blank = parseDatasetCsv(`${HEADER}\n\n${GOOD_ROW.join(",")}\n`, FIELDS);
    assert.equal(blank.table, undefined, "an empty line is a record of the wrong width");
    const extra = parseDatasetCsv("text,other\nx,y\n", { text: "string" });
    assert.equal(extra.table, undefined);
    assert.ok(extra.diagnostics.some((diagnostic) => diagnostic.column === "other"));
  });
});
