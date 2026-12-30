#!/bin/bash
# Separate actual-source-eye inspection replay. Its receipts cannot overwrite the broader source bank proof.
set -euo pipefail
P=$1 W=$2 MAIN=$3 CITY=$4
z="$W/zoom-final"; zp="$z/proof"; zw="$z/render";mkdir -p "$zp" "$zw"
for f in hooks.mjs native.mjs extract.mjs append-candidate.py shade.py bank-review.py compose-bank-review.py source-owner-queue.json.gz native-faces.json.gz placements.json.gz lenses.json;do ln -f "$P/$f" "$zp/$f";done
for f in "$W"/face-*.npz;do ln -f "$f" "$zw/$(basename "$f")";done
export OPENBLAS_NUM_THREADS=1 ND2_W=1440 ND2_H=900
node --experimental-transform-types "$zp/extract.mjs" "$MAIN" "$CITY" "$zp" "$zw" "$zp/source-owner-queue.json.gz" "$zp/lenses.json" bank inspection/zoom-5053 > "$z/extract.log"
args=$(python - "$zw" <<'PY'
import sys,json
from pathlib import Path
c=json.load(open(Path(sys.argv[1])/'camera.json'));print(*[c['W'],c['H'],*c['eye'],*c['at'],c['fov'],*c['up']])
PY
)
"$W/raster" "$zw/scene.bin" "$zw/stock.bin" $args
python "$zp/append-candidate.py" "$zp" "$zw"
ND2_RASTER_TRIAL_LIST="$zw/geometry-ids.txt" "$W/raster" "$zw/scene.bin" "$zw/trial.bin" $args
python "$zp/bank-review.py" "$zp" "$zw"
sed 's/EXISTING LOW BRIDGE 5053 \/ EXISTING TIERED HOUSING/LOW BRIDGE 5053 \/ SAME-EYE 16-DEGREE MIDDLE-TIER DETAIL/' "$P/compose-bank-review.py" > "$z/compose-zoom.py"
python "$z/compose-zoom.py" "$zp" "$zw"
cp "$zw/camera.json" "$P/current-zoom-5053-camera.json"
cp "$zp/isolated-5053-receipt.json" "$P/isolated-zoom-5053-receipt.json"
cp "$zp/03-existing-residual-5053-matched.jpg" "$P/03-existing-middle-tier-5053-zoom-matched.jpg"
rm -f "$zw/scene.bin" "$zw/stock.bin" "$zw/trial.bin"
