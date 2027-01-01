#!/bin/bash
set -euo pipefail
root="$1"; zip="$2"; shift 2; P=publish; W=work
queue="$P/group2643-2674-2692-2682-source-queue.json.gz"
# current exact archived native context and group-only inspection poses. One scene buffer at any time.
if (( $# == 0 )); then set -- archive/dive-9000ms archive/wide-2000ms inspection/2643 inspection/2674 inspection/2692 inspection/2682; fi
for name in "$@"; do
 id=${name##*/}
 if [[ "$name" == inspection/* ]]; then mode=isolated; shots="$P/isolated-inspection-lenses.json"; else mode=camera; shots="$P/archive-trace-lenses.json"; fi
 node --experimental-transform-types "$P/extract.mjs" "$root" "$zip" "$P" "$W" "$queue" "$shots" "$mode" "$name" > "$W/camera-$id.log" 2>&1
 python "$P/append-candidate.py" "$P" "$W"
 python "$P/render-native.py" > "$W/raster-$id.log" 2>&1
 rm -f "$W/bad-geometry-ids.json"
 python "$P/shade.py" "$P" "$W" > "$W/shade-$id.log" 2>&1 || true
 test -f "$W/bad-geometry-ids.json" || { cat "$W/shade-$id.log"; exit 1; }
 cp "$W/bad-geometry-ids.json" "$W/bad-$id.json"
 cp "$W/camera.json" "$P/current-$id-camera.json"
 if [[ "$(cat "$W/bad-geometry-ids.json")" == '[]' ]]; then
  if [[ "$mode" == isolated ]]; then mv "$P/01-four-towers-native-lens.jpg" "$W/inspection-$id.jpg"; else mv "$P/01-four-towers-native-lens.jpg" "$P/01-four-towers-$id-native-lens.jpg"; fi
  cp "$P/source-lens-receipt.json" "$P/$id-receipt.json"
 fi
 tail -5 "$W/shade-$id.log"
 rm -f "$W/scene.bin" "$W/stock.bin" "$W/trial.bin"
 # Per-view failed guards added to global hold union for all subsequent tests.
 python - "$W" "$id" <<'PY'
import pathlib,json,sys
p=pathlib.Path(sys.argv[1]);q=p/'global-holds.json';hold=set(json.load(open(q))) if q.exists() else set();hold.update(json.load(open(p/f'bad-{sys.argv[2]}.json')));q.write_text(json.dumps(sorted(hold))+'\n')
PY
done
