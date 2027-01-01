# Nine Dragon v3.1 — Drowned Market existing opaque concrete and tile-bank relief

Six source-fitted replacement **visual candidates**, not new buildings, game installation, gameplay screenshots or performance certification. The targets are the already-shipped group 627 concrete support tiers and tile platforms. These native opaque structures contribute to the flat gray block impression at cross-district distance; the models shape their vertical sides into broad structural recesses, bearing shoulders and continuous layered fascias, not ornamental tiny props. All original top and bottom planes and source envelopes are preserved exactly. Existing near rendering, collision, route traversal, original tile roofs, genuine apartment window addresses, and main are unchanged.

## Provenance and scope

* Current source pin `3770d6fb25b4782e8dafec6c715f1bead824e91c`; exact packed city SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
* The prior public Hour 11 residual 33-lens queue contains 92 ready opaque group 627 native rows. The 91 box owners (91 source fragments) are exactly rejoined; one nonrectangular arch is explicitly held, alongside the worker/horizontal-conditional remainder. These selected owners have zero previous candidate or held coverage, and no stock worker fronts or closed window addresses. No apartment windows are claimed remastered.
* Whole source identity = stable piece/group + cell + raw OBB + native mesh position/normal/index/paint byte hash. Current numerical row and piece index are not assumed stable. All 91 fit rows are current, exact queue joins. Source palette tint and paint classes 16 (concrete) / 18 (tile) retained in the fit, no speculative windows. Current 22 worker address data shards and front data validated independently against previous pinned inventory.
* 273 actual Cells.make source checks (91 owners × full, desktop FAR and phone FAR) preserve exact source local corner, paint and packed normal bytes independent of geometry construction. All admitted owners are current desktop/phone visible, no near/hull/inside/time/skyline flags. Dynamic whole-owner gating to stock near cells and active card dress covers is demonstrated in CPU comparisons; game runtime adapter is not installed.
* 45,328 triangles of modeled FAR visual shells replacing 1,092 stock triangles across all 91 exact source owners; representative six independent GLB topologies sum 2,752 triangles. This is a bounded art-candidate batch for downstream optimization/integration, **not** a verified runtime cost or PS5 frame-rate claim. 5,941.406886 m² of actual original top area retained, sub-centimeter float error, max candidate envelope overrun ~0.011 mm due to Float32.
* Each file is a single connected welded, oriented, manifold shell, independently decoded GLB with validated exact top and base coverage, unit geometric normals, positive triangles, no duplicates, positive signed volume and zero open/nonmanifold edges. Three 0.187.0 GLTFLoader verifies all six GLBs.

## Six distinct designs

| Design | Meaning |
|---|---|
| 01 Tile platform deep coffer | Massive 9.119 × 5.5 × 22.2 m original tile platform with repeating broad recessed fascia passages, molded upper edge, uninterrupted deck. |
| 02 Upper concrete corbel | Broad stepped bearing shoulders, recessed continuous sealed panels and original top and base corners, on original upper concrete tier. |
| 03 Intermediate raked cassette | Distinct two-zone folded raked spandrel cassette and continuous middle collar on existing mid-tier concrete solids. |
| 04 Low tier fluted pilaster | Lower banks' asymmetrical narrow recess fields and dividing pilasters on closed mass. |
| 05 Thin tile edge fold | Original 0.5 m high tiled walkway slab, formed tapered fascia rim without changing the walking surface. |
| 06 Narrow pedestal return | Existing narrow 2.8 × 5.5 × 6.65 m concrete pedestal with double belt courses and inset stepped vertical face. |

`representatives.json` describes exact model dimensions and source owner assignment, actual geometry SHA256, triangle counts and design family. `placements.json.gz` records the 91 existing source fits (one whole source solid per row), current cell/run IDs, coordinate frames, exact bounding data, source mesh hashes, paint, whole-owner source camera guard and per-placement triangle counts. `candidate-scene.json.gz` contains exact source world-space Float32-derived candidate geometry and linear CPU palette colors as an inspection handoff. Render materials are a simplified cast/tile mat color treatment, not a replacement for the original game shader.

## Matched camera and model proof

Source-authored actual camera positions from `golden/masks`, `golden/square-from-above`, `golden/whole-city`, plus unchanged-eye re-aimed/narrowed inspections for the group. Images are exact same-projection stock/candidate **native source CPU depth comparisons** with original stream/cover gate, not polished in-game captures: native context geometry plus stock-palette directional light approximation, no live renderer, no dress integration. Source target-only changed-pixel masks verify against the union of admitted source ownership. Model boards separately show the representative GLBs at identical isolated inspection pose.

`native-tier-corners.json`, `geometry-independent.json`, `provenance-validation.json`, `loader-receipt.json`, `raster-receipt.json` document independent tests. Existing stock near geometry, actual collision and worker fronts must remain unchanged in downstream integration; do not replace with these visual render meshes.

## Reproduce

Use Node 24 with transform-types, exact three 0.187.0, meshoptimizer 1.1.1, rapier3d-compat 0.21.0 dependencies (`CITY2_THREE_DIR`, `CITY2_NODE_MODULES`). Source pin is required. Run from any directory using absolute paths:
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
