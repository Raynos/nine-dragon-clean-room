#!/bin/bash
set -euo pipefail
P=$1; W=$2; tag=$3
D="$W/$tag"
export OPENBLAS_NUM_THREADS=1
rm -f "$D/bad-geometry-ids.json" "$D/pub/source-lens-receipt.json" "$D/pub/"*.jpg
mkdir -p "$D/pub"
ln -sf "$P/native-faces.json.gz" "$P/placements.json.gz" "$D/pub/"
for f in "$W"/face-*.npz; do ln -sf "$f" "$D/"; done
size=$(cat "$D/scene-original-bytes.txt"); truncate -s "$size" "$D/scene.bin"
args=$(python -c 'import json,sys;c=json.load(open(sys.argv[1]));print(*[c["W"],c["H"],*c["eye"],*c["at"],c["fov"],*c["up"]])' "$D/camera.json")
python "$P/append-candidate.py" "$P" "$D"
ND2_RASTER_TRIAL_LIST="$D/geometry-ids.txt" "$W/raster" "$D/scene.bin" "$D/trial.bin" $args
python "$P/shade.py" "$D/pub" "$D" || true
truncate -s "$size" "$D/scene.bin"
rm -f "$D/trial.bin"
test -f "$D/bad-geometry-ids.json"
