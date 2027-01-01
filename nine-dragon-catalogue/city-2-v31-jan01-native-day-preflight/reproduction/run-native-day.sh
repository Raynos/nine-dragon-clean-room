#!/usr/bin/env bash
set -euo pipefail
[[ ${ALLOW_CHROME:-} == ROOT_EXPLICIT_GPU_LANE_GRANTED ]] || { echo 'Explicit root GPU lane grant required'; exit 2; }
here=$(cd "$(dirname "$0")" && pwd)
cd "$here"
lens=${1:-golden-tea-hill-retaining}
out=${2:-"$here/day-proof"}
mkdir -p "$out"
export CHROME=${CHROME:-/tmp/nd2-chrome/chrome-headless-shell-linux64/chrome-headless-shell}
export WIDTH=${WIDTH:-640} HEIGHT=${HEIGHT:-400}
export ND2_QUERY=${ND2_QUERY:-"&lens=$lens&fixedScale=1&light=source-day&matched=1&tier=phone"}
export ND2_TAGS=${ND2_TAGS:-'[["stock","stock-a"],["stock","stock-b"],["retaining-a","candidate-a"],["retaining-a","candidate-b"],["stock","restored"]]'}
export PATIENCE=${PATIENCE:-150000}
: "${ND2_DEADLINE_UTC_MS:?deadline required}"
exec node "$here/capture.mjs" "$here/dist" "$out" 2>&1 | tee "$out/day-capture.log"
