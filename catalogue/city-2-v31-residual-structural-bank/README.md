# Existing City 2 v3.1 — residual structural bank

**Five distinct FAR model designs**, not new buildings, not alternate recolors or LODs. These are candidate visual overlays on six existing stable source pieces (seven cell fragments). Source current main `f34a16eb06df1f15f7fbcc147aa062fb73ea94d8`; actual production packed city SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.

|Model|Source group & stable piece IDs|Actual geometry|
|--|--|--|
|01 shallow paired lattice|143 / 552|40.479m broad shallow span; stacked paired diagonal bays, center stringer, upper/lower deck|
|02 K diagonal compression|131 / 497|53.842m long span; alternating K principal compression and tension ties, connecting midpoint rails|
|03 double-storey cross lattice|22 / 290|40m by 8m existing crossing, two-tier diagonals and transverse lower/midspan bracing; joined source-cell fragments|
|04 ribbed floor plate|1951 / 18028 and 18070|15.5m stock floor plates; exact flat continuous upper surface and deep coffer ribs contained inside underside envelope (one design, two fits)|
|05 stepped sheet steel shell|443 / 3103|9.5×9.2×9.5m original paint-19 opaque steel shell; blind standing seams, two steel load belts, full opaque core and corners. No new door or glazing. Existing assigned slab 3102 remains stock.|

The old exact ranked queue is retained as proof of no duplication. Current main shifted active indices/native rows by 18–19 after source edits. Physical identity is rejoined by stable piece, group, cell, OBB, normalized rotation, paint, and native mesh SHA, not old row number. Each new placement stores current and old identifiers. Full `Cells.make` local emitted stock corners agree with the raw native `joinMesh` vertices exactly (including outer-cell squeeze). All seven admitted placements are native FAR and phone FAR enabled; no native cut, hull, inside or possible skyline/covered source condition in the ranked observations. Group22's horizontal-only conditional sibling shares the whole source piece. It is admitted as part of the same clipped model and preserves every top-face corner and original upper area, avoiding an open-half/opaque-half seam.

- 12,515 formerly uncovered sample pixels across the 14 source views (prior ranking, not unique pixels or installation).
- 7,836 candidate placement triangles versus 84 stock native proxy triangles (not 7,836 new designs).
- 1,124.027m² stock upper face area and 1,124.026611m² candidate upper face area (float precision); max top corner error effectively zero, max source OBB overrun 0.0122mm due Float32.
- Current 22 decoded worker view-register shards scanned for all target stable IDs; zero window-view or control owners match. Recheck on a new main before deployment.
- No changed collision, gameplay, roof top, address, near geometry or source layout. No actual live renderer integration.
- All GLBs independently decoded and checked for finite coordinates, degenerate indices, unit normals, exact top area and stock envelope. Different canonical normalized triangle hashes. Physical member prisms overlap inside joints; not a single manifold collision proxy.
- Paint38 was source-authored lattice; stock CPU raster renders opaque proxy boxes because it lacks actual lattice shader. Only those lattice owners have open structural webs; paint18/19 are opaque. Model changes may look different with original procedural shaders, and mobile performance is not verified.

## Integration

These files are art references. Do not substitute blindly into all cells. Use `placements.json.gz` to rejoin current source signature and hold the *whole* source owner across all cell fragments if any near cell, skyline, district coverage or material/phone admission condition fails. FAR render model is a replacement for the raw far draw only. Never edit the cell solids, transit way, near district assets or physics. Existing roof/deck top is unmodified. Preserve native tint at runtime and any original light/phase data. `candidate-scene.json.gz` provides fitted world-coordinate triangle arrays for each placement in ledger order, with family tags and linear colors. Per-GLB local representative size is exact for the specified representative piece; use fitted scene records for repeated piece sizes rather than scaling an unverified model blindly.

## Visual evidence

Three same recorded source poses (archive wide 2.037s, harbour wide 2.979s, harbour dive 4.511s) compare actual native current source geometry under fixed CPU directional/palette lighting and same camera roll. Only target rows change under conservative per-camera admission; context and all other geometry unchanged. Two additional explicitly re-aimed inspection lenses retain the recorded eye to enlarge the structural intervention. Model-board loads the actual GLBs and pairs with exact original local proxy dimensions. These are diagnostic CPU model renders, not live game screenshots. Pixel changes and camera guards are in `raster-receipt.json` and `route-proof.json`.

## Reproduction

Use Node24 and Three/Rapier installed as in main; provide absolute `CITY2_THREE_DIR` and `CITY2_NODE_MODULES`. From this package:
```sh
mkdir -p work
# Copy published prior queue json.gz from city-2-v31-uncovered-14-lens-queue.
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ work/source-native.json.gz work/source-receipt.json
python build.py . work
python verify.py . CURRENT_REGISTER PRIOR_CATALOGUE
g++ -O3 -std=c++17 raster.cpp -o work/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ "$PWD" "$PWD/work" "$PWD/lenses.json"
python compose.py . work
```
