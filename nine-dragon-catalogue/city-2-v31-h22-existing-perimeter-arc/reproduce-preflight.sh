#!/bin/bash
# CPU-only exact source reproduction. Inputs must match source pin and frozen root rank/register.
set -euo pipefail
P=$(realpath "$1");WORK=$(realpath -m "$2");MAIN=$(realpath "$3");ROOT=$(realpath "$4")
CITY="$ROOT/cache/city.gz";mkdir -p "$WORK"
test "$(git -C "$MAIN" rev-parse HEAD)" = 854c5ef61bb0f3c9c8b8d782481c63d98c72c081
: "${CITY2_THREE_DIR:?}" "${CITY2_NODE_MODULES:?}"
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$WORK" "$P/source-owner-queue.json.gz" "$P/lenses.json"
node --experimental-transform-types "$P/worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/source-owner-queue.json.gz"
python "$P/reconcile-register.py" "$P" "$ROOT/register"
python "$P/arc-guard-functions.py" "$P" "$ROOT/publish"
python "$P/build-arc-topology.py" "$P" "$WORK"
python "$P/stitch-arc-topology.py" "$P" "$WORK"
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$P/placements.json.gz" "$P"
python "$P/pack-housing-phase.py" "$P" "$P"
python "$P/check-vertical-phase.py" "$P"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-capture-contexts.py" "$P" "$ROOT"
g++ -O3 -std=c++17 "$P/raster-native-screen-guards.cpp" -o "$WORK/raster"
# Review the preliminary protected samples, hold complete offending exact source faces globally,
# re-pack and reraster. Do not overwrite frozen original candidate evidence.
# Runtime-screen hold script: python apply-screen-holds.py P RAW_PLACEMENTS EFFECTIVE_PLACEMENTS RECEIPT...
