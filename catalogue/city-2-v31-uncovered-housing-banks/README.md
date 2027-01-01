# Existing residual housing and transfer facades — City 2 / V3.1 hour 10

This source-fit package addresses specific as-yet-unserved existing city rows, not new standalone towers. Main source pin: `f34a16eb06df1f15f7fbcc147aa062fb73ea94d8`; city file `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Previous verified art pin `d96f68cb8029ca066bd9860657f8afcc955b9a24` contains the complete 14-lens exact residual ranking. No game changes, installations, collision change or live integration are asserted.

## Actual source and scope

* 59 exact unserved rows selected from prior ranked groups 5043 / 2634 / 2083 / 2698 / 2679; **all 59** physical stock mesh hashes, original stable piece identities and full OBB/cell coordinates rejoined exactly on current main. Every row index moved; active piece indices did not. All prior mapped and prior explicit target-held rows are excluded. Prior source queue excerpt and current canonical rejoin receipts included.
* 236 source faces matched to **combined current native Cells.make** float32 corner, normal and paint arrays. No boundary-squeeze holds were required on these specific rows.
* 57 real source owners with meaningful material and/or geometry changes; 48 geometry owners, 57 material owners; two owners held entirely stock. 33 individual worker domains also held stock because the actual matching worker plane or record was unavailable. 136 inward geometry faces; 287 independent guarded recess pockets, **1,328.61m²** relief footprint; **3,906.42m²** changed opaque material-proxy footprint (these overlap). 377,662 changed material samples; 844,139 protected texture samples remain bit exact.
* 41/43 expected phase/backwall owners matched against current raw and clipped worker CityFronts/Passages (139 actual original fronts; 790 stock closed-window/balcony address identities, 805 aperture guards, 750 hanging-fixture records, and 27 walk bays). Exact worker lookup also recovered 60 bay records for split stable piece 19466.0, which the prior owner-only rank listed with zero views. No new openings, no change of opaque guard union or apartment identity; these are not 790 individually remastered windows.

## Five actual fitted model systems

| Actual geometry system | Source faces | Relief faces | Pockets | Relief m² | Final triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Channelled support (diagonal taper, split structural fold) | 8 | 4 | 16 | 216.86 | 336 |
| Folded transfer sill (offset lip, end chamfers) | 56 | 56 | 56 | 136.69 | 1,568 |
| Double-web backwall (dual tapered fields, shared diagonal shallow central web) | 64 | 25 | 99 | 289.34 | 2,488 |
| Stepped cassette housebank (nested chamfer, paired inset ridge) | 100 | 47 | 80 | 347.62 | 2,426 |
| Tiered crown housebank (three nested ledges, tapered deep back) | 8 | 4 | 36 | 338.10 | 1,164 |
| **Total** | **236** | **136** | **287** | **1,328.61** | **7,982** |

Five distinct representative GLBs (not five recolors, not five files for one model). Each geometry is bounded inward by the original physical source face, preserves the four original float32 cell-local corner values, and has an exact fit placement ledger to every commissioned source row. Candidate adds 7,510 triangles to the original 472 upright-face triangles; stock top and underside geometry is unchanged. For group2698, material-only due to its tightly packed original worker guard domains; no attempt to invent architecture under protected apertures. The captured group2679 geometry has 36 inward relief pockets. All GLBs parsed independently; no claim of runtime GPU resource, material implementation or game integration.

## Native source comparison / fresh progress photos

* `03-existing-residual-5043-matched.jpg`: 3,042 RGB pixels changed ≥8/255; 3,789 actual depth-shifted source geometry samples; 12,916 original protected screen samples exact.
* `03-existing-residual-2634-matched.jpg`: 2,619 changed; 1,605 geometry; 42,635 protected exact.
* `03-existing-residual-2698+2679-matched.jpg`: 12,879 changed; 19,770 geometry; 128,779 protected exact.
* `01-wide-4000ms-existing-banks.jpg`: full matched recorded camera context (330 changed, 237 geometry, 1,173 protected exact).
* `01-wide-2000ms-existing-banks.jpg`: full matched recorded camera context (227 changed, 224 geometry, 3,131 protected exact).
* `01-dive-9000ms-existing-banks.jpg`: full matched recorded camera context (351 changed, 297 geometry, 1,268 protected exact).

These offline CPU native source renders are intentionally **not gameplay**, and the real full-context improvement is modest at actual distance; the isolated source comparisons show the physical changes more clearly. The isolated inspection uses the previous actual archived camera eye re-aimed toward the exact existing source group. Surrounding city omitted for the isolate, not replaced with synthetic assets; within the group all existing admitted stock geometry and true source placements remain. Full contextual source pair uses existing recorded camera quaternion/roll and native stock near/far cell coverage; however dynamic dressing, actual worker draw meshes, real GPU shading, lighting state, post-processing, scene actors and runtime admission are not represented. Six final source frame pairs had zero protected pixel/color/geometry/light mismatches. Screen-derived hold list is empty. No production sign-off.

## Integration and reproduction

Exact placement and mask ledgers included. At integration select exact current source native signature and hash, original FAR/phone admission and actual camera/card/skyline cover. Never mount to near worker surfaces or default game. Existing source-plane normal and original continuous phase coordinate drive household identity, with physical relief normal used for lighting only. The proxy texture quantization/rounding is not the native procedural TSL shader; use continuous original source coordinate reconstruction detailed in `native-coordinate-handoff.json`. Keep stock near, all source windows/fixtures and roof, collision, traversal; integration/performance/live testing still outstanding.

To reproduce on the pinned release with Node24, Three/Rapier and Python/Numpy/SciPy/Pillow, use shared environment paths for `CITY2_THREE_DIR` and `CITY2_NODE_MODULES`:
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
# Final held-geometry list is [] across all six matched render tests, independently verified above.
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY_JSON
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
```

Source audit, independent guard/GLB validation and actual source hash receipts are part of this package. This is a candidate art handoff awaiting opt-in native renderer validation; main is untouched.
