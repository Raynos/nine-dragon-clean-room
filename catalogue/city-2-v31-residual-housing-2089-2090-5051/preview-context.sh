#!/bin/bash
set -euo pipefail
P=$1; W=$2; MAIN=$3; CITY=$4
export ND2_W=960 ND2_H=600 OPENBLAS_NUM_THREADS=1
for lens in ${ND2_CONTEXT_LENSES:-archive/wide-4000ms archive/wide-2000ms archive/dive-9000ms}; do
 tag=${lens##*/}
 node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" scene "$lens" > "$W/extract-$tag.log"
 cp "$W/camera.json" "$P/current-$tag-camera.json"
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
 python "$P/shade.py" "$P" "$W" || true
 cp "$W/bad-geometry-ids.json" "$W/bad-context-$tag.json"
 if [ -f "$P/source-lens-receipt.json" ];then mv "$P/source-lens-receipt.json" "$P/$tag-receipt.json";fi
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
done
