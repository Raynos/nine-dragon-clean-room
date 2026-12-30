# Existing Nine Dragon legacy crossing: bridge girders and support columns
**Exact source:** main 977ced6e4e7b61dfa7da2e5b0990efd216524ace, 878defec packed city, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Art handoff only. No game files or layout edits. No live GPU or integration claim.

This is an existing city crossing with existing steel diagonals (63.96 m each), piers (17.8–22.48 m segments), steel transfer heads and footing blocks. The original geometry and paint identity come from native `Cells.solid` and `joinMesh`, after the stock game loading: undress, land, bodies and cuts, and standing roofs. Groups 8, 9 and 184 are visible infrastructure near and beyond the actual authored Golden Train Bridge camera. Groups 17 and 18 are existing lattice trusses: **not** converted to solid geometry. Their six fragments have stock paint 38 using a procedural lattice mask; all six are held untouched. The comparison's software stock material proxy doesn't model lattice alpha cutouts, so it is not literal visual evidence of the live game's truss appearance.

| Genuine design family | Actual existing fragments | Description |
|---|---:|---|
| Inclined box-beam splice web | 4 | Broad repeated recessed steel web, solid asymmetric panel creases and welded splice edges across stock long inclined bars. |
| Longitudinal fluted concrete pier | 6 | Recessed double channels following full height, substantial continuous integral pilasters. |
| Transverse transfer head | 8 | Deep solid broad tapered shoulder and single bevel web where existing crossheads connect. |
| Segmental concrete viaduct column | 6 | Board-cast stacked broad inset fields, strong massing rhythm at far distance. |
| Stepped foundation plinth | 4 | Broad solid stepped skirt and tapered inset side faces around existing footing blocks. |

Five unique GLBs are verified actual source fragments, centered at stock OBB frame and Y-up. These are five genuinely distinct geometry systems, not recolors, LODs or new freestanding buildings. The exact candidate scene contains all 28 placements. It replaces 336 stock triangles with 10,976 triangles in the offline candidate (10,640 added; ~772,800 added unpadded nominal native Shape bytes), not a production capacity or runtime performance promise.

## Source safety and validation

- 34 extracted fragments for 30 original pieces, 28 emitted exact fits. Original six lattice-bearing fragment rows held, and all current worker window registers scanned. All 22 decoded archive shards match previously measured source byte for byte; groups have zero registered closed views and all candidate faces are opaque concrete or steel (paint 16 or 19).
- Independent validation of every emitted Float32 replacement: all 28 are indexed closed manifold, finite and nondegenerate, with original stock boundary corners exact and all 64 native upward-facing triangle positions exactly preserved. Maximum source OBB overrun 0.0145 mm (native Float32 precision). No changed upward triangle, no widened silhouette, no actual aperture filled.
- Fresh independent source extraction checked exact group, original piece ID, active post-undress piece index, cell, row, paint, world center, half extents, rotation and native byte SHA-256; 28 positive fits, 252 wrong-identity cases rejected. This is the only candidate correspondence permitted.
- GLBs loaded by native Three.js GLTFLoader; each indexed corner normal independently confirmed aligned with geometric triangle orientation, unit length, all indices valid. Rounded normalized geometry SHA256 differs for all five representatives. Exact archive/cell bindings are in placements.json.gz.
- Footprint, physics, door/egress and near behavior are not modified (no runtime patch). For any deployment, substitute only actual admitted far rows and retain stock near; no overlapping candidate/stock draw, check current source exact key, budget and worker, route visibility/day/night, near seam and live FPS. No deployment claim.

## Actual source view evidence

Prior independent 960x600 authored Golden Train Bridge raster sampled 26,473 first-visible broad pixels across 5 source groups; the exact 28 current fitted rows intersect 18,912 previously measured pixels. This is previous source owner coverage, not candidate image change nor a current live admission claim. The input file hash and exact current key correspondence are retained in the route proof. Current source-authored camera eye [70,290,60], at [0,270,-120], 54° lens; second comparison uses the same eye re-aimed at [-30,250,0], 31° for detail (not an authored camera).

The current-native software raster uses the unmodified game's native Cells geometry in a union frustum with stock near/far admission, common palette and Lambert/haze approximation. It does not show actual game postprocessing, dynamic actors, locally dressed districts, procedural surface/lattice masks or lighting. Candidate geometry is substituted on exact source rows only within the offline test; no screenshots claimed live or gameplay. In the current authored 1536×960 lens, 42,776 pixels changed by ≥8/255 (2.90% of all pixels, 50.78% of target-owner union, 0 outside union). Same-eye re-aimed detail changes 107,804 pixels (7.31% of full frame). Footing plinth has zero threshold changes in wide, but 618 in inspection. See `raster-receipt.json` for measured changes. This is a directional art comparison, not proof of runtime appearance.

## Reproduction

Node 24 with TypeScript transformations, exact pinned sparse source and packed city, Three package via CITY2_THREE_DIR and rapier dependencies via CITY2_NODE_MODULES, Python NumPy/Pillow and C++17. Supply P (this package), W (empty writable scratch), GAME (pinned source), RELEASE, REGISTER (current 22 native worker register shards), RANK (packaged prior camera score `prior-camera-coverage.json`). Run:

~~~sh
node --experimental-transform-types "$P/extract.mjs" "$GAME" "$RELEASE" "$P/source-native-infra.json.gz" "$P/source-receipt.json"
python "$P/build-crossing.py" "$P" "$REGISTER" "$W" "$RANK"
python "$P/verify-geometry.py" "$P"
node "$P/validate-loader.mjs" "$P"
node --experimental-transform-types "$P/validate-source-fit.mjs" "$GAME" "$RELEASE" "$P"
node --experimental-transform-types "$P/extract-route.mjs" "$GAME" "$RELEASE" "$P" "$W" "$RANK"
python - "$P" "$W" <<'PY'
import json,gzip,numpy as np,pathlib,sys
P,W=map(pathlib.Path,sys.argv[1:]);f=json.load(gzip.open(P/'placements.json.gz'))
np.asarray([int(r['design'][:2]) for r in f for _ in range(r['stockTriangles'])],np.uint8).tofile(W/'stock-target-tags.bin')
PY
g++ -O3 -std=c++17 "$P/raster.cpp" -o "$W/raster"
"$W/raster" "$W"
python "$P/compose.py" "$P" "$W"
~~~
