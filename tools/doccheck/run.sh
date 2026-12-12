#!/usr/bin/env bash
# Run every documentation check. Usage: tools/doccheck/run.sh (from the repository root).
set -u
here="$(cd "$(dirname "$0")" && pwd)"
root="$(cd "$here/../.." && pwd)"
cd "$root"
status=0
echo "== Structure: links, header blocks, budgets"
python3 -I "$here/docs_check.py" "$root" || status=1
echo "== Ids, experiment milestones and decision titles"
python3 -I "$here/id_check.py" "$root" | tail -n 40; [ "${PIPESTATUS[0]}" -eq 0 ] || status=1
echo "== Rule ids against docs/spec/rules.md"
python3 -I "$here/rule_check.py" "$root" | tail -n 15; [ "${PIPESTATUS[0]}" -eq 0 ] || status=1
echo "== Mermaid: parse, accTitle and accDescr"
# First run: npm ci installs the pinned mermaid and playwright. Then run
# "npx playwright install chromium" in this folder, or set DOCCHECK_CHROMIUM.
{ [ -d "$here/node_modules/mermaid" ] && [ -d "$here/node_modules/playwright" ]; } || (cd "$here" && npm ci --silent)
mapfile -t files < <(git ls-files --cached --others --exclude-standard '*.md')
node "$here/mermaid_check.js" "${files[@]}" | tail -n 20; [ "${PIPESTATUS[0]}" -eq 0 ] || status=1
echo "== STE (advisory) for layers L0 to L3"
mapfile -t prose < <(ls AGENTS.md README.md docs/README.md docs/STANDARD.md docs/REVIEW-STANDARD.md docs/glossary.md docs/architecture/*.md docs/factory/*.md docs/spec/*.md 2>/dev/null)
python3 -I "$here/ste_check.py" --max-examples 3 "${prose[@]}" \
  | grep -E '^===|sentences >|paragraphs/|-ing forms|^    top:|passive voice|^    L' || true
exit $status
