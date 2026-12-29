#!/usr/bin/env bash
# EXP-23: Codex builds B2, B4, B6 and B8 at R1 to R4, then three polish rounds each (FR-005, FR-006).
# Run from a plain Terminal on the Mac, in a clone of the harness branch:
#   bash bench/visual-ceiling/tools/mac/run-codex-builds.sh
# Uses the signed-in codex CLI (subscription). No API key. About 3 to 5 hours.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
BENCH="$ROOT/bench/visual-ceiling"
EFFORT="${CODEX_EFFORT:-high}"
LOG="$BENCH/builds/codex-run.log"
BRIEFS="${BRIEFS:-B2 B4 B6 B8}"
RUNGS="${RUNGS:-R1 R2 R3 R4}"
command -v codex >/dev/null || { echo "codex CLI not found"; exit 1; }
echo "start $(date -u +%FT%TZ) codex $(codex --version 2>/dev/null) effort $EFFORT" | tee -a "$LOG"
for b in $BRIEFS; do
  brief="$(ls "$BENCH"/briefs/"$b"-*.md)"
  for r in $RUNGS; do
    out="$BENCH/builds/$b/$r"
    [ -f "$out/notes.md" ] && [ -f "$out/.polished" ] && { echo "skip $b/$r (done)" | tee -a "$LOG"; continue; }
    mkdir -p "$out"
    base="Read $BENCH/prompts/build.md and follow it exactly, with BRIEF=$brief, RUNG=$r and OUT=$out. Write only inside OUT. Never open other folders under $BENCH/builds or $BENCH/needs. For R4 keep node_modules inside OUT and add a .gitignore for it. Do not commit."
    echo "build $b/$r $(date -u +%T)" | tee -a "$LOG"
    codex exec --full-auto -C "$ROOT" -c model_reasoning_effort="$EFFORT" "$base" >>"$LOG" 2>&1 || echo "build failed $b/$r" | tee -a "$LOG"
    for n in 1 2 3; do
      echo "polish $n $b/$r $(date -u +%T)" | tee -a "$LOG"
      codex exec --full-auto -C "$ROOT" -c model_reasoning_effort="$EFFORT" "Read $BENCH/prompts/polish.md and follow it exactly, with BRIEF=$brief and OUT=$out; the rung rules are in $BENCH/prompts/build.md (rung $r). You may take screenshots with any headless browser you have. Write only inside OUT. Do not commit. This is polish round $n of 3." >>"$LOG" 2>&1 || echo "polish failed $b/$r $n" | tee -a "$LOG"
    done
    touch "$out/.polished"
  done
done
echo "end $(date -u +%FT%TZ)" | tee -a "$LOG"
cd "$ROOT" && git add bench/visual-ceiling/builds && git commit -m "test(bench): add the Codex web builds" && git push
