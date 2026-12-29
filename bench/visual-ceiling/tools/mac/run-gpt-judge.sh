#!/usr/bin/env bash
# EXP-23: the GPT judge (FR-011, FR-012). Each packet folder holds exemplar.png and <L>-desktop.png
# and <L>-phone.png for each build. Run from the clone of the harness branch:
#   git pull && bash bench/visual-ceiling/tools/mac/run-gpt-judge.sh <packets-folder>
# Uses the signed-in codex CLI (subscription). Read-only sandbox: the judge only reads images.
# Flags checked against codex-cli 0.180.0. key.json files are never attached.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
BENCH="$ROOT/bench/visual-ceiling"
PACKETS="${1:?packets folder}"
OUT="$BENCH/judging/results/gpt"
EFFORT="${CODEX_EFFORT:-high}"
mkdir -p "$OUT"
codex login status >/dev/null 2>&1 || { echo "codex is not signed in: run 'codex login' first"; exit 1; }
for dir in "$PACKETS"/*/; do
  run="$(basename "$dir")"
  [ -s "$OUT/$run.json" ] && { echo "skip $run"; continue; }
  # Copy only the images to a fresh folder, so the judge can never read key.json.
  work="$(mktemp -d)"; cp "$dir"/exemplar.png "$dir"/[A-J]-desktop.png "$dir"/[A-J]-phone.png "$work"/
  imgs=("$work/exemplar.png")
  for f in "$work"/[A-J]-desktop.png; do imgs+=("$f" "${f%-desktop.png}-phone.png"); done
  prompt="$(cat "$BENCH/prompts/judge.md")"
  n=$(( (${#imgs[@]} - 1) / 2 ))
  [ "$n" = 5 ] && prompt="$(cat "$BENCH/prompts/judge-x.md")"
  echo "judge $run ($n builds)"
  codex exec --sandbox read-only --effort "$EFFORT" --skip-git-repo-check -C "$work" \
    -o "$OUT/$run.txt" "$(printf '%s\n\nThe first attached image is the exemplar. Then, for each build in letter order, its desktop image (light and dark side by side, six clip frames along the bottom) and its phone image (light and dark). Answer with the JSON object only.' "$prompt")" \
    -i "${imgs[@]}" </dev/null >"$OUT/$run.log" 2>&1 || { echo "FAILED: $run. See $OUT/$run.log"; exit 1; }
  rm -rf "$work"
  python3 -c "import json,re,sys;t=open(sys.argv[1]).read();m=re.search(r'\{.*\}',t,re.S);json.loads(m.group(0));open(sys.argv[2],'w').write(m.group(0))" "$OUT/$run.txt" "$OUT/$run.json" || { echo "FAILED: $run gave no JSON. See $OUT/$run.txt"; exit 1; }
done
cd "$ROOT" && git add "$OUT" && git commit -m "test(bench): add the GPT judge runs" && git push
