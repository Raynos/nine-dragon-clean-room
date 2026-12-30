# Existing high-coverage City 2 tower, shell and transfer banks — V3.1 H13

**Source pin:** `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f`. Packed city `878defec`, SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. These are current existing-city visual geometry candidates, not invented standalone skyline buildings, small props, gameplay screenshots or a production renderer change. Exact source camera declarations from H12 remained byte-identical in current main.

## Ten actual complete, independently validated GLBs

| Model | Existing owner bank | Real geometry |
|---|---|---|
| 01 mask tower split reed | 180 thin 78.8 m source housing wall | Deep asymmetric dual vertical slot with reinforced stock perimeter |
| 02 mask tower coped deck | 180 original 0.9 m transfer slab | Triple-folded recessed drip edge, continuous unchanged top |
| 03 square crown splayed supports | 471 24.6 m source housing | Stepped triangular opaque pier fields with offset heel |
| 05 station tower stepped rebates | 307 three existing 61.867 m housing owners | Three-depth staircase rebate, opaque backing and intact roof |
| 06 own-window sill cassette | 2104 phase71 existing housing | Splayed octagonal inset within actual guarded opaque skin |
| 07 whole-city broad-backed buttress | 1 existing 31 m-high stepped housing bank | Layered recessed cross-fold fields between stock apertures and broad structural piers |
| 08 own-window standing lap shell | 2122 actual paint19 9.6 × 6.5 × 6.1 m existing closed steel shell | Offset rectangular lapped inset with broad center weld-like rib |
| 09 tea hill faceted lintel bank | 2644 35.3 m existing housing shell | Paired tapered trapezoidal inset lintel fields |
| 10 tea hill tall pier bank | 2646 existing 45.3 m housing shell | Double shoulder, asymmetrical tall central spine |
| 11 tea hill stone plinth coursing | 2644/2646 original 2.21 m opaque pedestals | Two nested structural courses, unchanged top/base plane |

All ten are complete six-face closed source models; actual original top and bottom native triangles unchanged in each, opaque material preview only, not replacement of native game lighting. Each independent welded mesh is manifold Euler 2 with unit normals, nondegenerate positive triangles, source-fitted geometry exact and unique binary/normalized mesh identities. 5,868 representative triangles, not ten variations of a generic recolor model.

## Current source admission and aperture protections

* H12 exact residual selected 29 current rank rows. Two 19508 source fragments and one 3424 fragment held entirely (3424's actual full owner spans 6 native fragments, not one). No partial source owner substitution. 27 initial exact current rejoined rows, after whole-owner gate **26 stable owners /26 rows** exact current physical OBB+native hash, no row/index drift; 35,206 prior clear FAR wall samples nominated. No prior mapped/held overlap. Source candidate bank map includes nonqualified untouched neighbors for accurate guard testing.
* All **78 full/desktop FAR/phone FAR native cell corner, normal and paint checks** match current actual combined native arrays; 104 upright source faces. Existing top/bottom and near/collision/traversal remain stock.
* Final 23 owners have actual inward relief, 3 source owners 153/154/155 entirely held (no current proven raw/clipped worker face). 20 screen-sensitive candidate faces reverted to untouched source plane after initial matched camera checks. 68 retained relief faces, 441 inward recess pockets, 2,328.712 m² actual pocket footprint; **+14,024** upright triangles, 14,232 final vs 208 stock. No silhouette expansion, no new gaps, no worker aperture relocation. Source owner 3424 held as complete six-fragment owner, not counted as one of ten models.
* Original 19 worker-owned stable IDs and 72 fronts; 4,014 native raw and clipped bays, 3,297 holes. **3,265 exact stock closed aperture identities** all independently rejoined current 22 worker register shards within 0.055 mm. 3,218 fixtures, 43 walk bays guarded. 2,680,749 protected texels exactly stock, 221,272 independent pocket/guard rectangle separation tests. Guards are original stock window identities, not windows remodeled. Original phase, openings, passages, balcony and suspended fixture union preserved.
* Constrained topology retains four native source corners per face, removes mathematically zero-area UV bridge artifacts, inserts no perimeter vertices. Conformity pass splits 118 collinear interior triangle edges across 30 initial faces without adding/moving any original coordinate, UV or relief depth; retained final topology after screen holds exact closed owner validation. H13 `native-coordinate-handoff.json` describes original continuous shader phase reconstruction requirement and geometry byte cost lower bound.

## Visual evidence, not gameplay

Current native source geometry depth-raster pairs use identical before/after camera, actual authored fixed source shots and prior recorded control eye rows at original FOV, original near/far/cell/card admission. Context: Golden Masks, Own Window, Square From Above, Whole City, Harbour Wide 6000ms. Separate isolated source-group comparison frames use exact authored/recorded source eyes re-aimed only toward original source group, explicitly labelled (unrelated city context omitted). Simplified CPU stock-palette / phase-correct aperture and lighting proxy, not live GPU, weather, Dressed city, NPCs or current frame time. All final published pairs require zero original protected geometry/RGB/lamp mismatch and identical frozen candidate ledger.

## Reproduction

Use pinned current main and same packed city release, exact Three 0.187 and Rapier/meshoptimizer deps under Node24 transform-types and Python NumPy/SciPy/Pillow. Set CITY2_THREE_DIR and CITY2_NODE_MODULES. Whole-owner proof from exact H12 remaining 33-lens queue is included.
```sh
node --experimental-transform-types rejoin.mjs MAIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types independent-native-tiers.mjs MAIN CITY.GZ PUBLISH/source-owner-queue.json.gz PUBLISH/native-tier-corners.json
python register-join.py PUBLISH CURRENT_WORKER_REGISTER
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
cp PUBLISH/fit-receipt.json WORK/fit-before-conform.json
python stitch-collinear.py PUBLISH WORK
cp WORK/fit-before-conform.json PUBLISH/fit-receipt.json
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
ND2_BANK_GROUPS='180 307 1 2644+2646 471 2104 2122' bash preview-banks.sh PUBLISH WORK MAIN CITY.GZ
ND2_CONTEXT_LENSES='golden/masks golden/own-window golden/square-from-above golden/whole-city harbour/wide-6000ms' bash preview-context.sh PUBLISH WORK MAIN CITY.GZ
# Union all bad-bank and bad-context face IDs. No unverified candidate promotion.
printf '[6,14,20,22,26,32,34,47,53,55,57,61,68,70,71,96,97,99,100,103]\n' > WORK/final-holds.json
python finalize.py PUBLISH WORK WORK/final-holds.json
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
node --experimental-transform-types whole-owner-source.mjs MAIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
# Re-run both final previews and ensure every original protected sample is unchanged.
python compose-bank-review.py PUBLISH WORK
python model-board.py PUBLISH WORK
```
No changes applied to main, stock collision or actual native worker renderer. Runtime opt-in verification is a separate handoff.
