#!/usr/bin/env bash
set -euo pipefail
[[ ${ALLOW_CHROME:-} == ROOT_EXPLICIT_GPU_LANE_GRANTED ]] || { echo 'Explicit root GPU lane grant required'; exit 2; }
here=$(cd "$(dirname "$0")" && pwd);cd "$here"
hour=${1:-noon};out=${2:-"$here/$hour-proof"}
[[ $hour == noon || $hour == evening ]] || { echo 'Use source noon or evening'; exit 2; }
mkdir -p "$out"
export CHROME=${CHROME:-/tmp/nd2-chrome/chrome-headless-shell-linux64/chrome-headless-shell}
export WIDTH=${WIDTH:-1280} HEIGHT=${HEIGHT:-800}
scale=$((WIDTH/640))
export ND2_QUERY=${ND2_QUERY:-"&lens=golden-tea-hill-context&fixedScale=$scale&light=source-day&matched=1&tier=phone&hour=$hour&linear=1"}
export ND2_TAGS=${ND2_TAGS:-'[["stock","stock-a"],["stock","stock-b"],["clarity-noop","noop"],["clarity-a","moderate"],["clarity-b","strong"],["clarity-b","strong-repeat"],["stock","restored"],["clarity-audit","audit"],["stock","restored-after-audit"]]'}
export PATIENCE=${PATIENCE:-150000}
: "${ND2_DEADLINE_UTC_MS:?deadline required}"
node "$here/capture.mjs" "$here/dist" "$out" 2>&1 | tee "$out/day-capture.log"
python "$here/validate-native-day.py" "$out"
python "$here/make-clarity-board.py" "$out" "$out/actual-source-day-clarity.jpg"
