# Dataset

| Key | Rule |
|---|---|
| `id`, `title` | Required |
| `fields` | Required. One key for each CSV header name. A value is a type name, or a mapping with `type`, `title`, `description`, `number-format` and `categories`. |
| `csv` | Required. A YAML literal block: `csv: |`, then the CSV lines, indented. |
| `display` | `table` (default) or `none`. With `none`, charts must use every column. |
| `source`, `description` | Optional text |

| Type | Form | Not accepted |
|---|---|---|
| `number` | `-12.5`, `3e6` | `+5`, `007`, `1,200`, `12%`, `$5`, `NaN` |
| `integer` | `42` | `007`, `1.0` |
| `boolean` | `true`, `false` | `yes`, `TRUE`, `1` |
| `date` | `2026-03-01` | `1/3/2026` |
| `datetime` | `2026-03-01T09:30:00Z` | no offset |
| `time` | `09:30:00` | `9:30` |
| `year`, `yearmonth` | `2026`, `2026-03` | `26`, `2026-3` |

CSV rules: comma delimiter; quote a field that holds a comma, a quote or a line break; double a quote inside a quoted field; no blank lines; each record as wide as the header; an empty field is an absent value.

`number-format` has `style` (`number`, `percent` or `currency`), `decimals` (0 to 6) and `currency` (an ISO 4217 code, required with `style: currency`).
