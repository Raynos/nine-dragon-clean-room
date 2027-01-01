#!/bin/bash
# FUTURE ONLY after explicit GPU lane release; no GPU launched during H23 preflight.
set -euo pipefail
P=$(realpath "$1");F=$(realpath "$2");WORK=$(realpath "$3");MAIN=$(realpath "$4");OUT=$(realpath -m "$5");L=$6;SCALE=${7:-2}
: "${CHROME:?actual software GPU Chrome binary}"
: "${ND2_DEADLINE_UTC_MS:?root coordinated lane hard deadline}"
mkdir -p "$OUT"
python "$P/prepare-fixed-gpu-input.py" "$P" "$F" "$WORK/vite/dist" "$MAIN" "$L" "$SCALE" >"$OUT/fixed-input-config.log"
cp "$WORK/vite/dist/fixed-config.json" "$OUT/fixed-config.json"
read -r WW HH <<< "$(python - "$OUT/fixed-config.json" <<'PY'
import json,sys;print(*json.load(open(sys.argv[1]))['rawSize'])
PY
)"
set +e
WIDTH=$WW HEIGHT=$HH PATIENCE=${PATIENCE:-90000} ND2_QUERY="&fixedScale=$SCALE" node "$P/capture-fixed-webgpu.mjs" "$WORK/vite/dist" "$OUT" >"$OUT/capture.log" 2>&1
rc=$?
set -e
if [ -f "$OUT/shader-capture-receipt.json" ] || [ -f "$OUT/shader-capture-incremental.json" ]; then
 python "$P/validate-fixed-ring.py" "$L" "$SCALE" "$OUT" >"$OUT/validation.log"
fi
if [ "$rc" -ne 0 ];then echo 'HOLD capture incomplete; original partial raw evidence retained';exit "$rc";fi
python - "$OUT/gpu-validation.json" <<'PY'
import json,sys
r=json.load(open(sys.argv[1]));assert r['strictThisFixedSourcePolicyPass'],'HOLD strict fixed sample source proof failed; do not promote or relax thresholds'
print('PASS this independent fixed single-sample source subset only; H22 hardware MSAA hold unchanged')
PY
