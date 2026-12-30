#!/usr/bin/env bash
set -euo pipefail
main="$1";release="$2";camera="$3";name="$4";height="${5:-600}";width="${6:-960}";iso="${7:-0}"
root="$(pwd)"
export ND2_H="$height" ND2_W="$width" ND2_ISOLATED="$iso"
node --experimental-transform-types publish/extract.mjs "$main" "$release" publish work publish/ward-tower-source-queue.json.gz publish/lenses.json camera "$camera" >"work/$name-camera.log" 2>&1
python publish/append-candidate.py publish work
for i in 1 2 3 4 5; do
 python - <<'PY'
import json
from pathlib import Path
p=Path('work');held=set(json.load(open(p/'held.json')))
q=p/'geometry-ids.txt';q.write_text('\n'.join(x for x in q.read_text().splitlines() if int(x) not in held)+'\n')
PY
 python publish/render-native.py >"work/$name-raster.log" 2>&1
 if python publish/shade.py publish work > "work/$name-shade.log" 2>&1; then
  cp publish/source-lens-receipt.json "publish/$name-receipt.json"
  cp work/camera.json "publish/$name-camera.json"
  cp publish/01-flight-tower-native-lens.jpg "publish/$name.jpg"
  rm -f work/scene.bin work/stock.bin work/trial.bin
  cat "work/$name-shade.log";exit 0
 fi
 cat "work/$name-shade.log"
 python - <<'PY'
import json
from pathlib import Path
p=Path('work');a=set(json.load(open(p/'held.json')));b=set(json.load(open(p/'bad-geometry-ids.json')))
assert b-a,'No new hold could repair exact protected pixels'
(p/'held.json').write_text(json.dumps(sorted(a|b)))
PY
done
rm -f work/scene.bin work/stock.bin work/trial.bin
exit 1
