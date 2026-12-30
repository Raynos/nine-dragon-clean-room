#!/bin/bash
# FUTURE production capture only; no GPU was executed by H22 preflight.
set -u -o pipefail
P=$(realpath "$1"); WORK=$(realpath "$2"); OUT=$(realpath -m "$3")
: "${CHROME:?CHROME required}"
mkdir -p "$OUT"; accepted=0
for id in ${H22_LENSES:-desktop-river desktop-riverside desktop-bridges phone-river}; do
 src="$WORK/final-$id";test -d "$src" || src="$P/replay-inputs/$id";dest="$OUT/$id";mkdir -p "$dest"
 if ! python - "$src/native-screen-guard-receipt.json" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]));assert all(x['protectedChangedFirstHitSamples']==0 and x['offTargetMoveSamples']==0 for x in r['rows'])
PY
 then echo "Held: source CPU screen gate $id" | tee "$dest/HELD.txt";continue;fi
 if ! cp "$src"/{whole-preview-data.json.gz,whole-preview-data-receipt.json,housing-gpu-selected.json.gz,native-screen-guard-receipt.json} "$dest"; then echo 'Held missing source context' >"$dest/HELD.txt";continue;fi
 # One independent short browser session; no shared long software GPU queue.
 cp "$dest/whole-preview-data.json.gz" "$WORK/vite/dist/whole-preview-data.json.gz"
 if ! WIDTH=960 HEIGHT=600 PATIENCE=90000 LENS_IDS=0 ND2_QUERY='&aa=1&readback=1' node "$P/capture-webgpu.mjs" "$WORK/vite/dist" "$dest" > "$dest/capture.log" 2>&1; then echo 'Held capture failure, no accepted frame' >"$dest/HELD.txt";continue;fi
 if ! python "$P/validate-gpu.py" "$dest" || ! python "$P/check-owner-screen-mask.py" "$dest" || ! python "$P/check-depth-screen-mask.py" "$dest"; then echo 'Held strict source frame/owner/depth check error' >"$dest/HELD.txt";continue;fi
 if ! python - "$dest" <<'PY'
import pathlib,sys,json
p=pathlib.Path(sys.argv[1]);a=json.load(open(p/'owner-screen-mask-receipt.json'));b=json.load(open(p/'depth-screen-mask-receipt.json'));g=json.load(open(p/'gpu-validation.json'))
passed=all(x['significantChangedOutsideOwnerScreenUnion']==0 for x in a['rows']) and all(x['significantChangedBeyond2PxProjectedTagSupport']==0 for x in b['rows']) and all('imageFile'in x and not x.get('presentationHeld') for x in g['cases'])
if not passed:
 for x in p.glob('*-source-wall-actual-webgpu.jpg'):x.rename(x.with_name(x.stem+'-HELD'+x.suffix))
assert passed,'hold candidate; actual strict source frame or off-target screen gate failed'
(p/'accepted-actual-source-proof.json').write_text(json.dumps({'accepted':True,'scope':'Actual source subset, not gameplay'},indent=2)+'\n')
PY
 then echo 'Held actual strict source/owner/depth frame gate' > "$dest/HELD.txt";continue;fi
 accepted=$((accepted+1))
done
echo "$accepted independent accepted actual source contexts"
test "$accepted" -gt 0
