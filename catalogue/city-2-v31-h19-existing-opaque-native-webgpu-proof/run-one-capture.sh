#!/usr/bin/env bash
# Run only after explicit root GPU lane assignment. One invocation = one 10-frame sequence.
set -euo pipefail
MODE="${1:-archive}"; case "$MODE" in archive|city) ;; *) echo "Unknown subset" >&2; exit 1;; esac
[[ "${ALLOW_CHROME:-}" == "ROOT_EXPLICIT_GPU_LANE_GRANTED" ]] || { echo "GPU lane not granted; stop before browser launch" >&2; exit 2; }
P="$(cd "$(dirname "$0")" && pwd)"
W="/tmp/nd2-h19-opaque-native-gpu-work"
OUT="$P/$MODE"
mkdir -p "$OUT"
# Do not rerun on existing signed capture artifacts.
[[ ! -e "$OUT/shader-capture-receipt.json" ]] || { echo "Existing capture receipt; stop before overwrite" >&2; exit 3; }
CHROME="/tmp/nd2-chrome-preflight/chrome-headless-shell-linux64/chrome-headless-shell" WIDTH=960 HEIGHT=600 ND2_QUERY="&readback=1&set=$MODE" PATIENCE=240000 node "$P/capture-webgpu.mjs" "$W/dist" "$OUT" >"$OUT/capture.log" 2>&1
python "$P/verify-readbacks.py" "$OUT" >"$OUT/validation.log" 2>&1
python "$P/compose-gpu.py" "$OUT" >"$OUT/composition.log" 2>&1
python "$P/compose-detail.py" "$OUT"
