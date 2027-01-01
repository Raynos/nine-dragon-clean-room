#!/bin/bash
# Current-pin stock source geometry extracted once per historical source lens.
# Reuse exact stock scene and stock raster for final held/conformed candidate A/B.
set -euo pipefail
P=$(realpath "$1"); W=$(realpath "$2"); M=$(realpath "$3"); CITY=$(realpath "$4"); CACHED=$5; PART=$6
mkdir -p "$CACHED"
export OPENBLAS_NUM_THREADS=1
for lens in ${ND2_CONTEXT_LENSES:-zone/still-pool zone/low-bridge golden/tea-hill harbour/wide-3000ms archive/dive-9000ms inspection/residual-2595 inspection/residual-2647}; do
 tag=${lens##*/}; mode=scene; [[ "$lens" == inspection/* ]] && mode=bank
 D="$CACHED/$tag"; mkdir -p "$D"
 # All material arrays are immutable between initial and globally held geometry variants.
 for f in "$W"/face-*.npz; do ln -sf "$f" "$D/$(basename "$f")"; done
 if [ "$PART" = initial ];then
   if [ "$mode" = bank ];then export ND2_W=1280 ND2_H=800;else export ND2_W=960 ND2_H=600;fi
   node --experimental-transform-types "$P/extract.mjs" "$M" "$CITY" "$P" "$D" "$P/source-owner-queue.json.gz" "$P/lenses.json" "$mode" "$lens" > "$W/extract-$tag.log"
   cp "$D/camera.json" "$P/current-$tag-camera.json"
   mv "$D/scene.bin" "$D/scene-stock.bin"
   args=$(python - "$D" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
 )
   "$W/raster" "$D/scene-stock.bin" "$D/stock.bin" $args
 elif [ "$PART" = final ];then
   (cd "$D"; sha256sum -c stock-reference.sha256)
   args=$(python - "$D" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
 )
 else echo "Unknown mode: $PART" >&2;exit 1;fi
 cp "$D/scene-stock.bin" "$D/scene.bin"
 python "$P/append-candidate.py" "$P" "$D"
 ND2_RASTER_TRIAL_LIST="$D/geometry-ids.txt" "$W/raster" "$D/scene.bin" "$D/trial.bin" $args
 if [ "$mode" = bank ];then
   if [ "$PART" = final ];then python "$P/bank-review.py" "$P" "$D"; else python "$P/bank-review.py" "$P" "$D" || true;fi
   cp "$D/bad-bank-geometry-ids.json" "$W/$PART-bad-context-$tag.json"
   if [ "$PART" = final ];then cp "$D"/isolated-${tag##*-}-*.png "$W/";fi
 else
   rm -f "$P/source-lens-receipt.json"
   if [ "$PART" = final ];then python "$P/shade.py" "$P" "$D";else python "$P/shade.py" "$P" "$D" || true;fi
   cp "$D/bad-geometry-ids.json" "$W/$PART-bad-context-$tag.json"
   if [ -f "$P/source-lens-receipt.json" ];then mv "$P/source-lens-receipt.json" "$P/$tag-receipt.json";fi
 fi
 rm -f "$D/scene.bin" "$D/trial.bin"
done
