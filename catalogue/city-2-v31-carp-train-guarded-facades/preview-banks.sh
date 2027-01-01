#!/bin/bash
set -euo pipefail
P=$1; W=$2; MAIN=$3; CITY=$4
export ND2_W=1200 ND2_H=750 OPENBLAS_NUM_THREADS=1
for group in ${ND2_BANK_GROUPS:-185 2148 2658}; do
 lens="inspection/residual-$group"
 node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" bank "$lens" > "$W/extract-$group.log"
 cp "$W/camera.json" "$P/current-bank-$group-camera.json"
 args=$(python - "$W" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
)
 "$W/raster" "$W/scene.bin" "$W/stock.bin" $args
 python "$P/append-candidate.py" "$P" "$W"
 ND2_RASTER_TRIAL_LIST="$W/geometry-ids.txt" "$W/raster" "$W/scene.bin" "$W/trial.bin" $args
 python "$P/bank-review.py" "$P" "$W" || true
 cp "$W/bad-bank-geometry-ids.json" "$W/bad-bank-$group.json"
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
done
