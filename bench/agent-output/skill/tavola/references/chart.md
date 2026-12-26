# Chart

| Key | Rule |
|---|---|
| `id`, `type`, `title`, `description`, `data`, `x` | Required |
| `y` | Required, unless `aggregate: count`. One column, or a list of up to 8 columns. |
| `series` | The column that splits marks into colour groups. Not with a `y` list. At most 8 groups. |
| `aggregate` | `sum`, `mean`, `median`, `min`, `max` or `count` |
| `stack` | `bar` and `area` only: `true`, `false` or `percent`. An `area` never has `stack: false`. |
| `horizontal` | `bar` only |
| `sort` | `bar`, `pie` and `donut` only: `data`, `ascending` or `descending` |
| `labels` | `bar`, `line`, `pie` and `donut` only |
| `zero: false` | `line` and `scatter` only |
| `x-title`, `y-title` | Axis titles, up to 80 characters |

| Type | `x` column types | `y` column types |
|---|---|---|
| `bar` | `string`, `integer`, `year`, `yearmonth`, `date` | `number`, `integer` |
| `line`, `area` | `date`, `datetime`, `yearmonth`, `year`, `integer`, `number`, `string` | `number`, `integer` |
| `scatter` | `number`, `integer`, `date`, `datetime`, `year` | `number`, `integer` |
| `pie`, `donut` | `string`, 2 to 6 slices | `number`, `integer`, 0 or more |

Without `aggregate`, two rows with the same `x` and `series` are an error for `bar`, `line`, `area`, `pie` and `donut`.

`data` can also be inline:

````markdown
```chart
id: share-by-channel
type: donut
title: Share by channel
description: Online sales are more than half of the total.
data:
  fields:
    channel: string
    share: number
  csv: |
    channel,share
    Online,54
    Stores,46
x: channel
y: share
```
````

Common mistakes: `x` and `y` swapped; a `y` column of type `string`; a title with `: ` and no quotes; `data:` naming a dataset id that is not in the file.
