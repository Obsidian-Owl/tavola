# Research: plain tools and YAML

> **Summary**
> - **What:** the method choices of the SL-06 harness, each with its reason and the options it rejects.
> - **Who:** the session that runs EXP-02 and EXP-18, and the reviewer of the plan.
> - **Decision:** render GitHub through its API, read visible text in Chromium, and compare YAML values as typed JSON.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options rejected |
|---|---|---|---|
| GitHub | The contents API with the media type `application/vnd.github.html` renders each sample file on the harness branch | It gives the HTML of the file view, with its heading anchors | The `/markdown` endpoint: a comment box, not a file view |
| GitLab | The project lead's signed-in browser renders each file in a private project | The GitLab Markdown API needs a sign-in since GitLab 15.3, and the cloud gets HTTP 429 | A GitLab renderer in the container: not the site |
| VS Code, Obsidian | The session drives the real apps on the project lead's computer, one app at a time, with the lead's approval | Both are desktop apps, and only the real apps prove pins §11 | The VS Code markdown-it set-up alone: Obsidian has no stand-in |
| Visible text | Playwright reads `innerText` and the accessibility tree of each rendered page | FR-002 counts both text and accessible names | A search of the HTML: a comment node is in the HTML but not shown |
| Comment probe | Each id comment holds a unique id, and the asset section holds base64. A probe is the id, or any 16 characters of base64. | A probe shows a leak with no false match on prose | The `<!--` text alone: an escaping tool can drop it |
| Readers | js-yaml `load`, PyYAML `safe_load`, go-yaml `Unmarshal` into `any` | FR-008: the default safe load of each tool | The full loaders: not what a plain tool does |
| Typed JSON | Each reader prints values with a type tag for dates and times, such as `{"$timestamp": "2026-12-11"}` | A date object must not equal a string | Plain JSON: it turns a date back into a string |
| go-yaml | v4.0.0 of `go.yaml.in/yaml`, the module of the YAML organisation | The old `gopkg.in/yaml.v3` path no longer gets releases | goccy/go-yaml: a fuzz reference of engineering F3, not the EXP-18 tool |
| Results | One JSON line for each check: the tool, its version, the view, the input, the verdict and the evidence | One model for both halves | A file for each tool: harder to compare |
| Versions | Each npm and PyPI version is at least 7 days old on 26 December 2026. The Go module go.yaml.in/yaml/v4 v4.0.0 came out on 4 November 2026. | The release age rule of [pins §13](../../docs/architecture/pins.md#13-release-rules) | The newest versions: markdown-it 15.2.1 is 3 days old |
