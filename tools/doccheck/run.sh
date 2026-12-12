#!/usr/bin/env bash
# Run every documentation check. Usage: tools/doccheck/run.sh (from the repository root).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
cd "$root"
status=0
echo "== Structure: links, header blocks, budgets"
python3 -I "$here/docs_check.py" "$root" || status=1
echo "== Mermaid"
[ -d "$here/node_modules/mermaid" ] || (cd "$here" && npm ci --silent)
mapfile -t files < <(git ls-files --cached --others --exclude-standard '*.md')
node "$here/mermaid_check.js" "${files[@]}" | tail -n 20 || status=1
echo "== STE (advisory) for layers L0 to L2"
mapfile -t prose < <(ls AGENTS.md docs/README.md docs/STANDARD.md docs/architecture/*.md 2>/dev/null)
python3 -I "$here/ste_check.py" --max-examples 3 "${prose[@]}" \
  | grep -E '^===|sentences >|paragraphs/|passive voice' || true
exit $status
