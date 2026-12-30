#!/bin/bash
set -euo pipefail
P=$1; W=$2; MAIN=$3; CITY=$4
export OPENBLAS_NUM_THREADS=1
for lens in ${ND2_CONTEXT_LENSES:-golden/whole-city golden/tea-hill golden/own-window golden/bridges zone/low-bridge golden/masks golden/from-the-temple}; do
 tag=${lens##*/}
 mode=scene; if [[ "$lens" == inspection/* ]];then mode=bank;fi
 if [ "$mode" = bank ];then export ND2_W=1440 ND2_H=900;else export ND2_W=1280 ND2_H=800;fi
 node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" "$mode" "$lens" > "$W/extract-$tag.log"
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
 if [ "$mode" = bank ];then
   python "$P/bank-review.py" "$P" "$W" || true
   cp "$W/bad-bank-geometry-ids.json" "$W/bad-context-$tag.json"
 else
   python "$P/shade.py" "$P" "$W" || true
   cp "$W/bad-geometry-ids.json" "$W/bad-context-$tag.json"
   if [ -f "$P/source-lens-receipt.json" ];then mv "$P/source-lens-receipt.json" "$P/$tag-receipt.json";fi
 fi
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
done
