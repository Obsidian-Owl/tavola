# IANA template: the variant `tavola`

> **Summary**
> - **What:** the filled template of [RFC 7763 §6.1](https://www.rfc-editor.org/rfc/rfc7763.html#section-6.1) for the Markdown variant `tavola`.
> - **Who:** the project lead, who sends it to IANA.
> - **Decision:** send it when the specification pages work at the project domain (U62). Nothing is sent yet.

**Status:** draft. **Read next:** [packaging §2](../../docs/architecture/packaging.md#2-suffix-media-type-and-system-types), [IANA Markdown variants](https://www.iana.org/assignments/markdown-variants).

## 1. Before you send it

- O15 sets the project domain. Put it in place of each `<domain>`.
- The pages at each reference work. IANA checks each reference when it gets the template.
- Put the contact details in §2. The registry shows them in public.
- The registry is First Come First Served. A full registration needs no expert review.

## 2. Template

| Field | Value |
|---|---|
| Identifier | `tavola` |
| Name | Tavola |
| Description | Tavola is a document format on CommonMark with the GitHub Flavored Markdown extensions. It adds YAML front matter, rich blocks in fenced code and a version line. New files end in `.tavola.md`, and a `.md` file with a version line is also a Tavola file. A conforming Tavola viewer shows each file as a web page or a slide deck. It shows raw HTML as text and runs no content of the file. A file can end with an asset section, an HTML comment that holds base64 assets, such as images and data. A generic Markdown processor gives none of these protections, so it treats the file as untrusted Markdown (RFC 7763). |
| Additional parameters | None |
| Fragment identifiers | An explicit id or a heading slug, then optional directives after `:~:`. A `text` directive selects a quote, and a `tavola-row` directive selects dataset rows. `https://<domain>/spec/1.0/fragment` gives the grammar. |
| References | `https://<domain>/spec/1.0/` |
| Contact information | `<name>`, `<email address>`, for the Tavola specification editor |
| Expiration date | None: a full registration |

The description and fragment rows copy [format §1](../../docs/architecture/format.md#1-the-parse-pipeline), [packaging §2](../../docs/architecture/packaging.md#2-suffix-media-type-and-system-types), [security §8](../../docs/architecture/security.md#8-hidden-content-and-agent-input) and [search and citations §3](../../docs/architecture/search-and-citations.md#3-fragments) at the time of writing. Check the rows against them before you send it.
