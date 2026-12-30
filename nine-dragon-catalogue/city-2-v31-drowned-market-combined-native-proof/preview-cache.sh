#!/bin/bash
set -euo pipefail
P=$1 W=$2 MAIN=$3 CITY=$4 WP=$5 OP=$6 WW=$7
export OPENBLAS_NUM_THREADS=1
mkdir -p "$W/cache"
for lens in ${ND2_CONTEXT_LENSES:-golden/square-from-above golden/masks inspection/residual-627};do
 tag=${lens##*/};mode=scene
 if [ "$lens" = "inspection/residual-627" ];then mode=bank;export ND2_W=1500 ND2_H=938;else export ND2_W=1280 ND2_H=800;fi
 if [ ! -f "$W/cache/$tag-base.bin" ] || [ ! -f "$W/cache/$tag-stock.bin" ];then
  node --experimental-transform-types "$P/extract-combined.mjs" "$MAIN" "$CITY" "$P" "$W" "$WP" "$OP" "$P/lenses.json" "$mode" "$lens"
  cp "$W/scene.bin" "$W/cache/$tag-base.bin"
  cp "$W/camera.json" "$W/cache/$tag-camera.json"
  args=$(python - "$W" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
)
  "$W/raster" "$W/scene.bin" "$W/cache/$tag-stock.bin" $args
 else
  cp "$W/cache/$tag-base.bin" "$W/scene.bin"
  python - "$P" "$W" "$tag" <<'PY'
from pathlib import Path
import json,sys
P,W=map(Path,sys.argv[1:3]);tag=sys.argv[3]
c=json.load(open(W/'cache'/(tag+'-camera.json')))
c['explicitHeldIDs']=json.load(open(P/'combined-holds.json'))['ids']
(W/'camera.json').write_text(json.dumps(c,indent=2)+'\n')
PY
  args=$(python - "$W" <<'PY'
import json,sys
from pathlib import Path
c=json.loads((Path(sys.argv[1])/'camera.json').read_text())
print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
)
 fi
 cp "$W/camera.json" "$P/$tag-camera.json"
 # stock IDs and original geometry remain identical regardless explicit candidate hold list.
 ln "$W/cache/$tag-stock.bin" "$W/stock.bin"
 python "$P/append-combined.py" "$P" "$W" "$WP" "$OP"
 ND2_RASTER_TRIAL_LIST="$W/geometry-ids.txt" "$W/raster" "$W/scene.bin" "$W/trial.bin" $args
 rm -f "$W/bad-ids.json"
 python "$P/shade-combined.py" "$P" "$W" "$WP" "$OP" "$WW" || true
 test -f "$W/bad-ids.json"
 cp "$W/bad-ids.json" "$W/$tag-bad-ids.json"
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
done
