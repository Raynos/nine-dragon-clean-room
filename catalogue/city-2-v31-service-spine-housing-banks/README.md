# Existing 140 service spine and 2637 housing bank — City 2 / V3.1 hour11 extra

Three distinct native source-fit candidate model designs from original city geometry, not additional buildings. Current main `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`, packed stock release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Three exact residual rows selected from art `d1aac27845bc2ae3e56907731877351ca0425def` 21-lens work order; all three current physical/native hash rejoined, zero current row drift. No overlap with prior exact or physical-only or held source rows, or first Hour11 Carp group package.

| Model system | Exact source owner | Stock scale | Final relief faces | Recess pockets | Inward m² | Candidate triangles |
|---|---|---|---:|---:|---:|---:|
| Chevron-rib service spine, offset inward triangular structural fields | group140 piece548 |150.683m tall|4|118|478.08|3,048|
| Hooded drip fascia, tapered original deck edge | group140 piece549 |0.9m tall|4|4|33.76|88|
| Diamond-lantern cassette with inset faceted center, original window grid held | group2637 piece21784 |35.7m tall|4|32|116.47|828|
| **Total** |3 native rows /3 stable IDs||**12**|**154**|**628.31**|**3,964**|

Three independently parsed GLBs are actual representative source-fitted geometry systems, not recolors or labels. Full source placement geometry ledger includes all twelve original vertical face sets; native stock corner, normal and paint arrays verified against actual combined current `Cells.make` (including outer-boundary squeeze). Exact four original face-local corners preserved; all recesses lie inward of source OBB, never increase silhouette. Actual roof/top/underside, near geometry, traversal/collision and window positions unchanged. Native FAR/phone and card/near/skyline gates retained. No screen/worker/owner holds necessary within these particular admitted rows; no blanket application to other existing owners.

Two actual worker-owned stable IDs matched eight exact current native fronts, **646 stock closed window/balcony identities** (all 646 independently joined the 22 current register shards), 724 stock hanging fixture records, seven walk bays, one actual cut band. Original worker and nominal phase aperture guard union, fixtures, closed lamp texture samples and original window identities retained. Guarding 646 windows is not individual window remodeling. 159,608 independent exact pocket-to-guard-rectangle separation tests, 354,125 protected texels bit identical, 171,413 proxy opaque texels changed; changed opaque surface 2,164.41m² (overlaps physical relief). Candidate geometry 3,964 upright face triangles vs original 24 (+3,940), no production performance claim.

## Fresh matched native model comparisons

* `03-existing-residual-140-matched.jpg`: real existing 150.7m tall spine/transfer-deck geometry from exact ranked source eye re-aimed toward the original group; 6,924 significantly changed RGB pixels ≥8/255, 3,832 actual depth-shifted geometry samples, 25,168 protected exact.
* `03-existing-residual-2637-matched.jpg`: real 2637 housing bank from actual Golden Train Bridge eye re-aimed toward group; 10,591 changed / 9,385 depth-shifted / 88,990 protected exact.
* `01-train-bridge-existing-banks.jpg`: exact authored Golden Train Bridge source lens in stock native frustum; 349 changed /262 depth /2,055 protected exact.
* `01-dive-4500ms-existing-banks.jpg`: exact archived Harbour Dive 4500ms source lens, 177 changed /91 depth /474 protected exact.
* `02-three-model-systems-spine-housing.jpg`: actual final representative source-plane geometry detail inspection at matched arbitrary oblique cameras. Not gameplay.

All four exact matched source view pairs have zero protected pixel RGB/depth/lamp mismatches. Isolated views omit unrelated city; wider visual effects modest, and actual stock GPU renderer, native shader, dynamic districts, lighting/weather, actors, near worker display meshes and game state not rendered here. These are CPU source/model proofs only; actual city FAR integration not performed, no gameplay or collision changes.

## Reproduction

Use exact current source/packed release with Node 24, Three/Rapier, Python/NumPy/SciPy/Pillow. Set `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` to matching locally installed deps. Exact source read and identity receipts included. 
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python register-join.py PUBLISH CURRENT_WORKER_REGISTER
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES='golden/train-bridge harbour/dive-4500ms' bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
printf '[]\n' > WORK/final-holds.json
python finalize.py PUBLISH WORK WORK/final-holds.json
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
python model-board.py PUBLISH WORK
```
Final frozen placement ledger decompressed bytes exactly match the rendered candidate ledger; no geometry changes after the screen gates. Keep original continuous procedural phase coordinate, source-plane normal and identity for native aperture placement; physical relief normal only lighting. The representative GLB textures are offline proxies. For installation, require opt-in current live GPU verification and performance, not default substitution; preserve stock near roof/passage/collision/phone admission and original identities.
