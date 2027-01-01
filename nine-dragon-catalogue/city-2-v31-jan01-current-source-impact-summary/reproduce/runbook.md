# Rerun from exact public source

Start with public main pin 9354cb494088c0af2cf7a01f7832feefa5a6b6a3 and public art db2e3e5e0e4ae3f110cf191c37b67f2146d75729, prior package path nine-dragon-catalogue/city-2-v31-h22-current-source-audit. Confirm recursive source tree SHA and truncated:false. Download the original city file specified by pages/city/now.json, verify SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Install Three.js pinned project dependency. All code reads source only.

Example (AUDIT isolated writable, SRC extracted exact source, CITY packed release; no repo edits):

    cd "$AUDIT"
    mkdir -p current/{cache,register,ledger,expanded-ledger,fresh-12} publish
    cp /path/to/reproduce/*.{mjs,cpp,py} current/
    # current-tree.json at AUDIT, prior/ contains the exact H22 published files.
    export CITY2_THREE_DIR="$SRC/node_modules/three"
    node --experimental-transform-types current/current-native-ledger.mjs "$SRC" "$CITY" prior/targets.json current/ledger
    node --experimental-transform-types current/front-register.mjs "$SRC" current-tree.json current/cache current/register "$SRC" "$CITY"
    node --experimental-transform-types current/ranked-unowned.mjs "$SRC" "$CITY" prior/68-lens-current-rejoin/current-native-ranked-rows.json.gz current/ledger
    g++ -O3 -std=c++20 current/raster-owners.cpp -o current/raster-owners
    node --experimental-transform-types current/fresh-camera-rank.mjs "$SRC" "$CITY" prior/68-lens-current-rejoin/source-receipt.json current/fresh-12
    # Expanded target stable-IDs are exact current source first hits plus historical audit IDs.
    python - <<'PY'
    import glob,json
    ids=set(map(str,json.load(open('prior/targets.json'))))
    for f in glob.glob('current/fresh-12/*-rank.json'):
     d=json.load(open(f))
     ids|={str(x['piece']) for x in d['rows'] if x['piece'] is not None and not (x['possibleCover'] or x['staticSkyline'])}
    json.dump(sorted(ids),open('current/expanded-targets.json','w'))
    PY
    node --experimental-transform-types current/current-native-ledger.mjs "$SRC" "$CITY" current/expanded-targets.json current/expanded-ledger
    # recovered-h23/ contains exact public source queue, coverage receipt, guard address keys.
    python current/reconcile-and-rank.py "$AUDIT"

Source byte verification uses public commit Git blob SHA for every loaded native source path. The source tar does not need Git metadata. Source stock silhouette raster uses back-face culling, perspective-correct world hit, near clipping, normal and paint tags, original seen/near source masks. It preserves raw source context and marks potential district covers held rather than simulating all district meshes. No actual gameplay screenshot claim.
