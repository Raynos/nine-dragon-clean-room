# Nine Dragon v3.1 — existing girder web, tile deck edges and tall concrete piers

Six independent source-fitted replacement model designs, not new structures or gameplay integration. Targets are 41 existing whole native boxes from high-view residual groups 306, 895 and 5061 (not previously mapped or held). Group 306 is a single substantially visible original 24.741 × 5 × 8 m opaque girder, and groups 895/5061 contain actual broad decks and very tall structural piers visible across several source lenses. All original top/base planes, stock envelopes, window addresses, near geometry, collision and game layout are preserved. Existing worker-conditional owners and unrelated groups, including 189, 1675, 894 and group 627, are excluded.

## Source proof

* Source pin `3770d6fb25b4782e8dafec6c715f1bead824e91c`; packed city SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
* All 41 H11 residual native rows rejoin exact physical source OBB, paint, current native position/normal/paint/index byte hash and stable piece/group/cell ID. Numeric nth is recorded after rejoin. Every owner has one whole native row. Some authored slab boxes are raised 1 cm in game geometry generation; candidate uses exact emitted native OBB, not raw authored top.
* All selected current owners have desktop+phone FAR admission, no worker ownership, hull, inside, time, near-only or static skyline cover. H12 actual worker register validates zero matches for all worker fronts and closed addresses; all 22 view shards and actual face-register are exact to H11. No window count uplift claimed.
* 123 full/desktop/phone Cells.make checks retained exact local corner, paint and packed normal bytes, independent of candidate mesh implementation. 22,984 candidate triangles vs 492 stock across 41 owners; 3,564 representative triangles. 1,177.85928 m² actual native top footprint maintained, 0.008 mm max Float32 envelope overrun. All six GLBs independently verified welded closed manifold edges, positive volume, exact top and bottom projections, unit normals, valid winding/index, no zero-area or duplicate triangles, distinct Sha256 topology and native Three 0.187 GLTFLoader. Integration/performance certification is not claimed.

## Distinct source-bound model designs

| Model | Scope (existing owners) |
|---|---|
| 01 Long girder raked shear web | Group 306, original source kind=truss and surface22/paint38 girder, stock geometry is a sealed box. This visual treatment stays opaque, creates raked steel-web recesses and full flange boundaries, **not** a speculative open lattice. |
| 02 Tile roof hat cornice | Three existing long-depth group 895 tiled decks with broadly folded apron and upper cornice. |
| 03 Short deck bolster shelf | Ten existing thin group 895/5061 concrete/tiled deck lips; closed three-stage formed rim and intact top plane. |
| 04 Tall pier banded rustication | Sixteen existing ~20 m tall concrete piers in group 5061 with wide repeated axial compression bands and recessed bearing fields. |
| 05 Slim pier necked collar | Eight existing ~17 m tall secondary concrete piers in group 5061 with distinct long necked shaft, double collar and tapered axial fields. |
| 06 Ground return haunched plinth | Three existing shorter broad concrete footing/return solids with broad taper, bearing shoulder and closed upper plane. |

`representatives.json` and `placements.json.gz` include actual dimensions, native owner geometry hashes, position and coordinate frame, exact current source paint, candidate triangle/vertex offsets, exact fit checks and camera guard. A small inward-only relief preserves original source envelope and silhouette caps. `candidate-scene.json.gz` is an exact per-placement world-space coordinate reconstruction, visual-only, with approximate CPU palette colors. The game uses its own actual materials; this package is not a replacement for game shaders.

## Native source camera comparisons

Authored source `golden/masks`, `golden/square-from-above`, `golden/whole-city`, `zone/station-road`, and three explicitly re-aimed/narrowed inspections retain exact source eye and stream hero. Matched source CPU depth comparisons use original native stream-near conditions and conservative district/skyline cover gate; candidate or stock owner swap is held per whole original owner. No live game render, shader, dress or collisions changed. Before and after share exact pose, FOV/scale and simplified source-palette lighting. All image differences are inside actual admitted target-owner mask union. Isolated GLB boards are separately labeled. The topology alone is not a production runtime budget certification.

Reproduce using Node 24 transform-types, exact three 0.187.0, meshoptimizer 1.1.1 and rapier3d-compat 0.21.0. Use `CITY2_THREE_DIR`, `CITY2_NODE_MODULES`, and the exact source pin.
```sh
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H11_QUEUE_JSON_GZ PUB/source-native.json.gz H11_33_LENS_SOURCE_RECEIPT
python build.py PUB WORK CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ PUB/placements.json.gz PUB/native-tier-corners.json
python verify-geometry.py PUB
node validate-loader.mjs PUB
python provenance-validation.py PUB CURRENT_WORKER_REGISTER H11_WORKER_REGISTER H11_REVIEW
g++ -std=c++17 -O3 raster.cpp -o WORK/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ PUB WORK PUB/source-routes.json
python compose.py PUB WORK
```
