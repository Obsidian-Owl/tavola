# Dataset CSV dialect and field types

**Status:** current. **Purpose:** the CSV dialect of the `csv` key and the lexical form of each field type. **Owner:** [components](../architecture/components.md).

These rules apply to `dataset` blocks and to inline chart data. The block limits are in [pins](../architecture/pins.md#10-resource-limits).

## 1. Dialect

The `csv` text is RFC 4180 CSV with these rules:

| Entry | Rule |
|---|---|
| Delimiter | Comma |
| Quote | Double quote. A quote inside a quoted field is `""`. |
| Header | The first record. Each `fields` key MUST equal one header name, and each header name MUST have a `fields` key (`content.csv-header`). |
| Width | Each record has as many fields as the header (`content.csv-width`). |
| Blank records | The dialect has none. An empty line gives `content.csv-width`. In a dataset with one column, write an absent value as `""`. |
| Comments | None. A line that starts with `#` is a normal record. |
| Quoted fields | Can hold commas, quotes and line breaks |
| Unquoted fields | The parser removes spaces and tabs at both ends. |
| Absent value | An empty field. It is the only absent value. A `string` column has no separate empty string. |
| Header names | Not empty, unique, within the length limit in [pins](../architecture/pins.md#10-resource-limits), and with no control characters (`content.csv-header`). A `fields` key that breaks this rule gives only `content.csv-header`, not `schema.value` ([one problem, one id](rules.md#rule-ids)). They SHOULD match `^[A-Za-z_][A-Za-z0-9_]*$`. |
| Column order | The header row sets it. The order of the `fields` keys has no effect. |

## 2. Field types

Each type has exactly one lexical form. The validator reports each other form as `content.value-type`, and never guesses.

| Type | Lexical form | Not accepted |
|---|---|---|
| `string` | Any text | — |
| `number` | `-?(0\|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?`, finite | `+5`, `007`, `1,200`, `12%`, `$5`, `NaN`, `INF` |
| `integer` | `-?(0\|[1-9][0-9]*)`, from −9,007,199,254,740,991 to 9,007,199,254,740,991 | `007`, `1.0`, `1e3` |
| `boolean` | `true` or `false` | `TRUE`, `yes`, `1` |
| `date` | `YYYY-MM-DD`, a valid calendar date | `2026-3-1`, `01/03/2026` |
| `datetime` | `YYYY-MM-DDThh:mm:ss`, an optional fraction of 1–9 digits, then `Z` or `±hh:mm` | A datetime with no offset |
| `time` | `hh:mm:ss`, an optional fraction of 1–9 digits, 24-hour clock | `9:30`, `9:30 pm` |
| `year` | `YYYY` | `26` |
| `yearmonth` | `YYYY-MM` | `2026-3` |

Each value in these forms is valid [Frictionless Table Schema](../architecture/pins.md#3-standards) data with the default formats. Tavola 1.0 has no `object`, `array`, `list`, `duration`, `geopoint`, `geojson` or `any` type.

## 3. Field options

| Option | Rule |
|---|---|
| `title` | Not empty, within the length limit in [pins](../architecture/pins.md#10-resource-limits). Tables, axes and hover detail show it in place of the header name. |
| `description` | Not empty, within the length limit in [pins](../architecture/pins.md#10-resource-limits). Hover on the column header shows it. |
| `number-format` | `number` and `integer` only (`content.chart-option`). `style` is `number`, `percent` or `currency`. `decimals` is 0–6. `currency` is an ISO 4217 code, and `style: currency` requires it (`schema.required`). `percent` multiplies by 100. |
| `categories` | One or more unique strings, within the count limit in [pins](../architecture/pins.md#10-resource-limits). The list sets the sort order of the column. A value outside the list gives `content.value-type`. |
