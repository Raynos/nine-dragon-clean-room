#!/bin/bash
set -u
ROOT=/tmp/nd2-housing-rebuild
P=$ROOT/proof; W=$ROOT/tex; D="$1"; OUT="$2"
mkdir -p "$OUT"
size=$(stat -c '%s' "$D/scene.bin")
if [ -f "$D/original-size" ]; then size=$(cat "$D/original-size"); truncate -s "$size" "$D/scene.bin"; else echo "$size" > "$D/original-size"; fi
python "$ROOT/tools/append-candidate.py" "$P" "$D" > "$D/append.log"
args=$(python -c 'import json,sys;c=json.load(open(sys.argv[1]));print(*[c["W"],c["H"],*c["eye"],*c["at"],c["fov"]])' "$D/camera.json")
ND2_RASTER_TRIAL_LIST="$D/geometry-ids.txt" "$ROOT/tools/raster" "$D/scene.bin" "$D/trial.bin" $args >"$D/trial.log"
OPENBLAS_NUM_THREADS=1 python "$ROOT/tools/shade.py" "$P" "$D" "$W" "$OUT" >"$D/shade.log" 2>&1
rc=$?
truncate -s "$size" "$D/scene.bin"
echo "$D shade exit $rc" ; tail -4 "$D/shade.log"
exit 0
