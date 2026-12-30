#!/bin/bash
set -euo pipefail
P=$1;W=$2;MAIN=$3;CITY=$4
export ND2_W=1600 ND2_H=1000 OPENBLAS_NUM_THREADS=1
for group in 128 5060; do
 lens="inspection/detail-$group"
 node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" bank "$lens" > "$W/extract-detail-$group.log"
 cp "$W/camera.json" "$P/current-detail-$group-camera.json"
 args=$(python - "$W" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text());print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
)
 "$W/raster" "$W/scene.bin" "$W/stock.bin" $args
 python "$P/append-candidate.py" "$P" "$W"
 ND2_RASTER_TRIAL_LIST="$W/geometry-ids.txt" "$W/raster" "$W/scene.bin" "$W/trial.bin" $args
 python "$P/detail-review.py" "$P" "$W" || true
 cp "$W/bad-detail-geometry-ids.json" "$W/bad-detail-$group.json"
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
done
