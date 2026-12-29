#!/usr/bin/env bash
# EXP-23: Codex builds B2, B4, B6 and B8 at R1 to R4, then three polish rounds each (FR-005, FR-006).
# Run from a plain Terminal on the Mac, in the clone of the harness branch:
#   git pull && bash bench/visual-ceiling/tools/mac/run-codex-builds.sh
# Uses the signed-in codex CLI (subscription). No API key. About 3 to 5 hours.
# Flags checked against codex-cli 0.180.0 (`codex exec --help`): --sandbox workspace-write keeps
# the sandbox on and limits writes to the clone; network is allowed inside it for R4's npm install.
# It stops at the first failed step: nothing is committed or marked done after a failure.
set -euo pipefail
ROOT="$(git rev-parse --show-toplevel)"
BENCH="$ROOT/bench/visual-ceiling"
EFFORT="${CODEX_EFFORT:-high}"
LOG="$BENCH/builds/codex-run.log"
BRIEFS="${BRIEFS:-B2 B4 B6 B8}"
RUNGS="${RUNGS:-R1 R2 R3 R4}"
command -v codex >/dev/null || { echo "codex CLI not found"; exit 1; }
codex login status >/dev/null 2>&1 || { echo "codex is not signed in: run 'codex login' first"; exit 1; }

run_codex() { # $1 = label, $2 = prompt
  echo "$1 $(date -u +%T)" | tee -a "$LOG"
  if ! codex exec --sandbox workspace-write -c sandbox_workspace_write.network_access=true \
      --effort "$EFFORT" -C "$ROOT" "$2" </dev/null >>"$LOG" 2>&1; then
    echo "FAILED: $1. See $LOG. Nothing was committed. Fix the cause, then run the script again: finished builds are skipped." | tee -a "$LOG"
    exit 1
  fi
}

echo "start $(date -u +%FT%TZ) $(codex --version 2>/dev/null) effort $EFFORT" | tee -a "$LOG"
for b in $BRIEFS; do
  brief="$(ls "$BENCH"/briefs/"$b"-*.md)"
  for r in $RUNGS; do
    out="$BENCH/builds/$b/$r"
    [ -f "$out/.polished" ] && { echo "skip $b/$r (done)" | tee -a "$LOG"; continue; }
    mkdir -p "$out"
    run_codex "build $b/$r" "Read $BENCH/prompts/build.md and follow it exactly, with BRIEF=$brief, RUNG=$r and OUT=$out. Write only inside OUT. Never open other folders under $BENCH/builds or $BENCH/needs. For R4 keep node_modules inside OUT and add a .gitignore for it. Do not commit."
    [ -f "$out/notes.md" ] || { echo "FAILED: build $b/$r wrote no notes.md. Nothing was committed." | tee -a "$LOG"; exit 1; }
    for n in 1 2 3; do
      run_codex "polish $n $b/$r" "Read $BENCH/prompts/polish.md and follow it exactly, with BRIEF=$brief and OUT=$out; the rung rules are in $BENCH/prompts/build.md (rung $r). You may take screenshots with any headless browser you have. Write only inside OUT. Do not commit. This is polish round $n of 3."
    done
    touch "$out/.polished"
  done
done
echo "end $(date -u +%FT%TZ)" | tee -a "$LOG"
cd "$ROOT" && git add bench/visual-ceiling/builds && git commit -m "test(bench): add the Codex web builds" && git push
