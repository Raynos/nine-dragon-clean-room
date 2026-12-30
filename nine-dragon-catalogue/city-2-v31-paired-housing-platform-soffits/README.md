# Nine Dragon v3.1 — existing two housing banks, deck fascia and sculpted soffits

Eight distinct source-fitted replacement art models covering the existing paired platform banks at group 894 (43 native whole box owners) and 1273 (54). These are authored city platforms, not standalone buildings or hypothetical windows. Stock facade proxy is often a flat 0.8m high rectangular strip spanning an entire housing bay; the proposal gives it an actual folded architectural rim and **closed three-dimensional recessed soffit** with heavy cast support ribs, not tiny decorative props or a material recolor. Exact existing platform upper footprint and outer underside boundary are preserved. All pre-existing near meshes, collision, actual worker apertures, walkability and runtime shader behavior remain untouched. These are visual candidates for integration review, not installed gameplay or verified GPU/PS5 production performance.

## Authoritative source

* Current source pin `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f`, packed city release SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
* 97/97 exact H12 residual 33-lens source-ready opaque rows rejoin current stable piece/group + native cell + physical OBB + raw native position/normal/paint/index mesh hash. All are intact emitted full source boxes; no prior selected/held owners, no worker-conditional or horizontal-conditional rows.
* All stock selected owners admit desktop and phone FAR, no near/inside/hull/time/static-skyline hold. Current 22 native worker address shards and actual face register independently verified exact to H12; zero closed worker address and zero worker-front overlap across all 97 owners. So **no** window-address remaster count claimed.
* 291 independent actual full/desktop/phone Cells.make local-corner and packed normal/paint checks. Model construction uses exact emitted native coordinates; authored slab dimensions do not override native source top raises. Existing near and physics geometry are never replaced by these candidates.
* 72,182 candidate triangles vs1,164 current stock triangles across 97 placements; 5,702 actual representative triangles. 7,143.93045 m² original source top plane retained; max geometric bound Float32 overrun 0.00783mm. Per-placement independent world-space fit proves all lower source corners retained (max error 0.0105mm). 5,675.2057 m² nominal original lower-plane area is now raised/sloped relief, **not** newly opened floor or holes. Full lower projection remained sealed; source roof top exact in every model. All eight GLBs validated in actual Three 0.187 GLTFLoader and independent binary welded-manifold edge tests, unit normals, positive winding, nonzero triangles, full top projection, original lower perimeter corners, positive signed volume, no duplicates. This is a bounded art-candidate set not a certified live renderer memory, frame-time or device performance budget.

## Eight distinct geometry designs

| Model | Real native owner dimensions and design |
|---|---|
| 01 Long tiled platform coffered soffit | Fourteen broad ~15m deep platforms, folded outer cornice and orthogonal underside coffer grid. |
| 02 Deep platform folded beam | Twenty-one deepest intermediate ~9m decks, coarse transverse soffit beam strips and multi-step closed fascia. |
| 03 Mid platform twin bridge rib | Fourteen ~8.4m decks; paired continuous underside support ribs and recessed stepped fascia. |
| 04 Shallow platform sawtooth bolster | Fourteen shallower ~7.7m platforms with taper returns, alternating angled soffit bays. |
| 05 Upper balcony plank cornice | Fourteen ~7m platforms with broad longitudinal underside fields and sloped drip lip. |
| 06 Thick lower transfer deck | Ten genuine 1.31m high structural transfer deck slabs; broad bearing shoulders and orthogonal deep underside pockets. |
| 07 Short gallery edge hem | Nine short ~5m gallery slabs with compact stepped rim and large underside ribs; native tile/concrete/metal paint preserved. |
| 08 Tall concrete return wall | One existing 3.33 ×9.2 ×0.83m concrete return wall, sealed double collar and long vertical inset; exact full top/base. |

The assigned groups share a coherent model language, not inconsistent color-only aesthetic variants. Classification uses source depth/height rather than tint. All eight GLBs are one connected watertight mesh topology, with underside heightfield joined to the actual lower perimeter along exactly matching edge segmentation (no T-junctions).

`representatives.json` records actual exact model dimensions, geometry SHA256 and family assignment. `placements.json.gz` records actual source world OBB, paint, stable identity, native mesh hashes, candidate trivariate offsets, exact preserved top area, full-source gate and candidate triangles. `candidate-scene.json.gz` carries source-world-space candidate geometry with simplified linear colors. `soffit-fit-validation.json` independently checks original world-space lower-corner/top area/closed volume.

## Matched camera and geometry proof

Five actual authored source camera poses, plus four explicitly labeled inspection re-aims from unchanged actual source eyes/heroes, use native current stock Cells.make geometry and original near/card/skyline conservative cover logic. Candidate/stock photographs are matched CPU depth comparisons with stock-palette directional approximation, **not** live game screenshots, game dress, shader integration or collision modifications. Context is identical and all changed pixels remain within the admitted existing target owner masks. Of the five unre-aimed source poses, whole-city shows 810 changed RGB pixels; one square pose shows assigned stock visibility but zero change above the 8-RGB threshold, and three poses have zero visible assigned pixels. The re-aimed inspections show more legible detail (1,897 / 220 / 5,009 / 4,159 changed pixels), not gameplay. Model boards also show actual GLBs and original proxies from precisely matched model-scale oblique *underneath* pose, clearly labeled as isolated geometry.

## Reproduction

Node 24 transform-types with exact three 0.187.0, meshoptimizer 1.1.1, rapier3d-compat 0.21.0; `CITY2_THREE_DIR`, `CITY2_NODE_MODULES`, exact pinned source required.
```sh
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H12_QUEUE_JSON_GZ PUB/source-native.json.gz H12_33_LENS_SOURCE_RECEIPT
python build.py PUB WORK CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ PUB/placements.json.gz PUB/native-tier-corners.json
python verify-geometry.py PUB
node validate-loader.mjs PUB
python provenance-validation.py PUB H13_WORKER_REGISTER H12_WORKER_REGISTER H12_REVIEW
python verify-soffit-fit.py PUB
g++ -std=c++17 -O3 raster.cpp -o WORK/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ PUB WORK PUB/source-routes.json
python compose.py PUB WORK
```
