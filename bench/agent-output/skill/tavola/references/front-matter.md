# Front matter

The front matter starts on the first line with `---` and ends with the next `---` line. It holds one block-style YAML mapping.

| Key | Required | Rule |
|---|---|---|
| `tavola` | Yes | `"1.0"`, on one line |
| `title` | Yes | 1 to 200 characters. Equals the H1 text. |
| `description` | Yes | One to three sentences, up to 500 characters |
| `date` | Yes | `2026-12-11`, or a date-time with an offset |
| `topics`, `audience` | Recommended | Lists of short strings, one item on each line |
| `authors` | No | A list of names, or mappings with `name`, `kind` and `url` |
| `updated` | No | A date |
| `lang` | No | A BCP 47 tag, such as `en-AU` |
| `deck` | No | `slide-level`: 1, 2 or 3 |

Keys that start with `x-` are private. Any other unknown key gives a warning.
