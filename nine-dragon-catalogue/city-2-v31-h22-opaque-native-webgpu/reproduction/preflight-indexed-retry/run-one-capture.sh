#!/usr/bin/env bash
# Explicit root GPU lane only. One mode = ten native shader frames, four independent source mask frames, final restored stock control.
set -euo pipefail
MODE="${1:-service}"; case "$MODE" in service|tower) ;; *) echo "Unknown subset" >&2; exit 1;; esac
[[ "${ALLOW_CHROME:-}" == "ROOT_EXPLICIT_GPU_LANE_GRANTED" ]] || { echo "GPU lane not granted; stop before browser launch" >&2; exit 2; }
P="$(cd "$(dirname "$0")" && pwd)"
W="/tmp/nd2-h22-opaque-native-gpu-indexed-retry-work"
OUT="$P/../publish/$MODE-indexed-retry"
mkdir -p "$OUT"
[[ ! -e "$OUT/shader-capture-receipt.json" ]] || { echo "Existing capture receipt; stop before overwrite" >&2; exit 3; }
cp "$W/compiled-source-module-revalidation-$MODE.json" "$OUT/compiled-source-module-revalidation.json"
CHROME="/tmp/nd2-chrome-preflight/chrome-headless-shell-linux64/chrome-headless-shell" WIDTH=960 HEIGHT=600 ND2_QUERY="&readback=1&set=$MODE" PATIENCE=240000 node "$P/capture-webgpu.mjs" "$W/dist" "$OUT" >"$OUT/capture.log" 2>&1
python "$P/verify-readbacks.py" "$OUT" >"$OUT/validation.log" 2>&1
python "$P/compose-gpu.py" "$OUT" >"$OUT/composition.log" 2>&1
python "$P/compose-detail.py" "$OUT"
