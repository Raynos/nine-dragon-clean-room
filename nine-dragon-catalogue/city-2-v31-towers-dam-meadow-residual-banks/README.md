# Existing housing towers 294/303 and Dam Meadow 2636 — City 2 V3.1 H12

**Source**: main pinned to `3770d6fb25b4782e8dafec6c715f1bead824e91c`, packed release `878defec` SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. These are **existing** city owner replacements for art integration review. Not new buildings, random catalogue placeholders, standalone skyline, live gameplay, or shipped improvements.

## Eight distinct full source model families

| Model | Existing source type | Geometry profile |
|---|---|---|
| 01 terrace tower reed stack | group 294, paint80, 61.867 m high | Long offset folded vertical channel, paired tapered shoulder rail relief |
| 02 market tower raked spandrel | group 303, paint80, 61.867 m high | Raked asymmetric paired triangular opaque field with diagonal ridge |
| 03 meadow low sill bands | group 2636, paint64 | Sloped low sill bands, asymmetric cheek close and stitch bevel |
| 04 meadow shouldered cassette | group 2636, paint66 | Four-sided diamond pocket with relief around actual window stock |
| 05 meadow folded bearing shell | group 2636, paint68 | Paired diagonal folded opaque ridge, authentic phase-specific aperture guard |
| 06 tower edge double step | group 294/303, 0.91 m stock slab edge | Nested double-step hood/fascia, top deck unaffected |
| 07 meadow terrace drip edge | group 2636, 0.5–0.6 m stock plates | Tapered shallow drip nose and continuous source top plane |
| 08 meadow closed foundation recess | group 2636, 4.1 m stock foundation | Deep stepped diamond-bearing panels, retained closed opaque mass |

Each geometry family is represented by an entire original fitted owner mesh; full current native top and bottom triangles held, all four exact outward face corner bytes retained; constrained, bounded inward relief triangles, no silhouette increase. Local GLB placement center recorded, source-specific fit ledger per native face included. Eight complete closed model GLBs, 2,706 representative triangles. A 30-triangle conformity pass split already-existing collinear edges without moving positions, depths or UVs; repaired seven faces; all internal edge incidences are exactly two. Distinct topology, not recolor variants. The runtime handoff must reproduce original source continuous shader phase, reconstructed original face coordinate, source plane normal, and household/window identity. Never round new source coordinates to native uint8 paint index or substitute this offline texture as the live shader.

## Exact source proof and current address safety

* 41 exact residual owner rows nominated by H11 committed 33-lens work order rejoined 41/41 by stable source piece ID, cell, exact physical OBB, native hash; zero current row/index drift. No prior mapped or held rows reused.
* 41 stable owners, 164 upright source faces. All 123 full, desktop FAR and phone FAR native corner/normal/paint tier comparisons match current actual combined Cells.make bytes. Whole owner use qualified far/phone, not near, hull, interior, skyline or displaced source. All original near, roof, floor, collision and traversal remain stock.
* Final: 37 owners have new actual relief geometry, 3 only opaque material, 1 entirely held stock. `owner-disposition.json` distinguishes those exact identities. 126 relieved faces; **266 guarded inward pockets**, **1546.952 m²** relief footprint, **+6180** upright triangles above 328 stock (6508 final). 3 candidate faces failed isolated native sample equality and were explicitly returned to exact stock plane before all final rerenders.
* 19 actual worker-owned stable IDs, 52 original current packed native worker fronts. **1,239 stock closed aperture identities** all independently rejoined current 22 worker register shards within 0.055mm; 1,044 fixture guards, 17 original walking bays, no changed window IDs; guarding is not remodeling all windows. Original raw/clipped fixture rectangles, phase-correct nominal shutters, pipe/hood/wash/balcony/bounce and worker hole union conserved. 819,585 exact protected texels; 85,823 independent final pocket-vs-guard rectangle checks. No new aperture or changed lamp state invented.
* All geometry fits original OBB and exact native corner positions; each representative GLB independently decoded for finite vertices, positive nondegenerate triangles, winding, unit normals, exact stock top/base, exact geometric edge weld/incidence and distinct normalized geometry.

## Matched native source evidence

Actual current native source cells rendered in CPU at same exact camera before and after; current source camera declarations, relevant source cell/cut/worker files remained git-identical from the previous complete authored 33-lens replay. Three contextual camera pairs: `golden/square-from-above`, `golden/masks`, `golden/edge-of-the-city`. Three narrower inspection pairs use original source lens eyes re-aimed toward these groups, isolated original native group geometry including untouched stock neighbors; other city context omitted. All final rerendered with stock protected RGB, depth and light mask equality; photos labeled **native CPU** and **not gameplay**. Offline proxy uses native original geometric source and source paint/nominal phase inferred from current packed source; live game GPU shader, dressed districts, weather, dynamic states, FPS and production integration not claimed.

## Reproduction

Use pinned current main, packed release, exact Three 0.187 / Rapier / meshoptimizer deps with Node24 transform-types. Set CITY2_THREE_DIR and CITY2_NODE_MODULES accordingly. The `prior-residual-queue.json.gz` is exact selected subset from previous committed 33-lens audit. Scripts included:
```sh
node --experimental-transform-types rejoin.mjs MAIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types independent-native-tiers.mjs MAIN CITY.GZ PUBLISH/source-owner-queue.json.gz PUBLISH/native-tier-corners.json
python register-join.py PUBLISH CURRENT_WORKER_REGISTER
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
ND2_BANK_GROUPS='294 303 2636' bash preview-banks.sh PUBLISH WORK MAIN CITY.GZ
ND2_CONTEXT_LENSES='golden/square-from-above golden/masks golden/edge-of-the-city' bash preview-context.sh PUBLISH WORK MAIN CITY.GZ
# union failed protected face IDs [0,2,11] across every initial view, then re-render every lens.
printf '[0,2,11]\n' > WORK/final-holds.json
python finalize.py PUBLISH WORK WORK/final-holds.json
python stitch-collinear.py PUBLISH WORK
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
# rerun both preview commands, require empty hold lists
python compose-bank-review.py PUBLISH WORK
python model-board.py PUBLISH WORK
node --experimental-transform-types whole-owner-source.mjs MAIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
```
A runtime opt-in current actual renderer verification is still necessary before mounting candidate surfaces in the existing city.
