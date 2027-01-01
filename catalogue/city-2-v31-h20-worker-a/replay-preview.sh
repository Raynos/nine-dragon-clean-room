#!/bin/bash
# Replay current exactly source-pinned stock geometry/raster if retained from the initial native capture.
# Rebuild source if cache unavailable; validate each byte address before any candidate trial.
set -euo pipefail
P=$1; W=$2; MAIN=$3; CITY=$4; CACHE=$5
export OPENBLAS_NUM_THREADS=1
for lens in ${ND2_CONTEXT_LENSES:?specify contextual and isolated source lenses}; do
 tag=${lens##*/}; mode=scene; [[ "$lens" == inspection/* ]] && mode=bank
 if [ "$mode" = bank ];then export ND2_W=1440 ND2_H=900;else export ND2_W=1280 ND2_H=800;fi
 D="$CACHE/$tag"
 rm -f "$W"/{scene,stock,trial}.bin "$P/source-lens-receipt.json"
 if [ -f "$D/receipt.json" ];then
    cp "$D/camera.json" "$W/camera.json"
    gzip -dc "$D/scene-stock.bin.gz" >"$W/scene.bin"
    gzip -dc "$D/stock.bin.gz" >"$W/stock.bin"
    python - "$D" "$W" <<'PY'
from pathlib import Path
import hashlib,json,sys
D,W=map(Path,sys.argv[1:3]);ref=json.load(open(D/'receipt.json'))
for file,key,bkey in [('scene.bin','sceneStockSHA256','sceneStockBytes'),('stock.bin','stockRasterSHA256','stockRasterBytes')]:
 p=W/file;assert p.stat().st_size==ref[bkey] and hashlib.sha256(p.read_bytes()).hexdigest()==ref[key],file
assert json.load(open(W/'camera.json'))['nativeInfo']['source']=='854c5ef61bb0f3c9c8b8d782481c63d98c72c081'
PY
    echo "Native stock cache hash verified for $lens"
 else
    node --max-old-space-size=1200 --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" "$mode" "$lens" > "$W/replay-extract-$tag.log"
 fi
 cp "$W/camera.json" "$P/current-$tag-camera.json"
 args=$(python - "$W" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
 )
 if [ ! -f "$W/stock.bin" ];then
  "$W/raster" "$W/scene.bin" "$W/stock.bin" $args
 fi
 python "$P/append-candidate.py" "$P" "$W"
 ND2_RASTER_TRIAL_LIST="$W/geometry-ids.txt" "$W/raster" "$W/scene.bin" "$W/trial.bin" $args
 if [ "$mode" = bank ];then
   rm -f "$W/bad-bank-geometry-ids.json"
   python "$P/bank-review.py" "$P" "$W" || true
   cp "$W/bad-bank-geometry-ids.json" "$W/final-bad-context-$tag.json"
 else
   rm -f "$W/bad-geometry-ids.json" "$P/$tag-receipt.json" "$P/01-$tag-existing-banks.jpg"
   python "$P/shade.py" "$P" "$W" || true
   cp "$W/bad-geometry-ids.json" "$W/final-bad-context-$tag.json"
   if [ -f "$P/source-lens-receipt.json" ];then mv "$P/source-lens-receipt.json" "$P/$tag-receipt.json";fi
 fi
 rm -f "$W"/{scene,stock,trial}.bin
done
