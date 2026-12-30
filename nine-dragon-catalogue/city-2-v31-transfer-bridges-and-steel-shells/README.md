# V3.1 — residual existing transfer decks, lattice and closed steel shells

**Status:** Five distinct source-fitted visual art models, ready for integration review. No changes to the game, collision, stock near geometry, actual source window data, runtime shaders, or main. The photographed results are matched native-source CPU comparisons and isolated representative model comparisons, not live gameplay. In particular no new towers, houses or standalone skyline objects were invented.

## Authoritative source and exact candidates

* Current source pin: `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`.
* Current packed city release SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
* H10 `ranked-remaining-21-lens-owners.json.gz` commissioned only exact ready-opaque-vertical rows. Eight stable existing owners (nine native fragments) selected. Verified current source by stable owner ID + source group + cell + exact whole physical OBB + native mesh byte hash; nth numbers are recorded only **after** successful rejoin.
* Five red structural girders from groups2/3 are not all distinct models; three geometrically distinct engineering profiles are applied across the five existing girders. The group127 owner is an actual `kind=truss`, `mat=lattice` native source, so legitimate open triangle web instead of its box proxy. The two group2123 owners are closed native steel shells, **not** windows or new apartment blocks. One spans two source cells; both exact pieces of it are included.
* Earlier worker-conditional group3 IDs 192 and 186 are excluded; no replacement. Source owner rows with previous prior geometry or target holds excluded. All current selected rows passed original FAR, phone, no inside/hull, no time, far-source skyline and native geometry guards. Whole-owner suppression retained in contextual renders if any fragment belongs to near cell or qualified card cover. Candidate source geometry integration must use this same check and source-revalidation at the then-current revision.

## Five geometry models (representatives)
 
| GLB | Existing source owners | Representative physical dimensions | Topology |
|---|---|---|---|
| 01-folded-shallow-transfer.glb | group3 198, group2 183 | 18.6 × 2.1 × 4.2 m | Sealed central steel mass, broad trapezoid flange relief and compression stiffeners; separately regenerated for the actual 3.6m-deep sibling. |
| 02-shear-key-welded-box.glb | group3 199, 200 | 18.6 × 2.6 × 2.6 m | Solid opaque box web, center tie, alternating compression chevrons, raised gusset seats and bearing ends. |
| 03-stepped-splice-transfer.glb | group2 182 | 18.6 × 2.6 × 3.6 m | Closed deep transfer, continuous stepped upper/lower flange bands, built-up splice plates and double-row recessed steel panels. |
| 04-warren-hanger-lattice.glb | group127 491 | 41.542 × 4.2 × 5 m | Actual open lattice with paired Warren triangles, secondary hangers, continuous deck, lower splice blocks and transverse frame ties. |
| 05-standing-seam-shell.glb | group2123 19513, 19514 | 9.6 × 6.5 × 6.1 m | Opaque standing-seam steel housing shell, full corner returns, three-dimensional continuous seam rails and source-sized original full roof/floor planes. |

All three opaque beam models retain the full original upper and lower footprint; all opaque sources maintain solid backed sides and **zero** projected through-opening area. Truss maintains exact full source top deck and its independently measured 57% open side projection as intentional actual lattice. All 5 geometry families use physically distinct polygon topology, not just colour/material/LOD variants. Exact actual fragment positions/indices/colors in `candidate-scene.json.gz` and per-fragment orientation/fit receipts in `placements.json.gz`. Exported representative GLB node is model-local, centred at (0,0,0). Use `build.py` to reproduce full-scale exact native owner variants; do not blindly scale non-proportional source versions. Candidate construction uses closed convex members with physically overlapping connections, not a watertight Boolean-union collision hull. Adjacent layered exterior seam surfaces intentionally offset slightly to reduce coplanar depth fighting. 

## Independent checks and evidence

* All 9 assigned exact queue rows matched current physical signatures and native mesh hashes; **8** distinct stable owner IDs across **9** native source rows, no duplicate matches. Zero previous owner overlap across 48 locally available prior placement ledgers (including five H10 ledgers).
* All 22 current packed stock worker register shard hashes checked, **zero** intersections with any worker front (including fronts with no closed window views). No new aperture invented, removed or recoloured. This is address-safe structure art; no claim of remastered apartment windows.
* On full, desktop FAR and phone FAR source cell meshes, all 27 native emitted fragment local-corner, packed normal and paint checks byte-exact; no inferred boundary squeeze. Each actual fragment's maximum candidate OBB overrun below 0.00001m (float conversion), real upper face corners exact and top-area float error less than 0.001m². 633.59 m² actual stock upper plane preserved across the selected owner fragments.
* All five GLBs independently decoded from binary and imported via Three 0.187 native GLTFLoader; finite source geometry, valid index range, positive nondegenerate triangles, unit normal and positive winding, exact full representative top projection. No same-oriented coincident duplicate triangles. Binary hashes and normalized geometry hashes distinct. For exact results see `geometry-independent.json` and `loader-receipt.json`.
* Four matched exact source context cameras: three actual archival recorded eye/quaternion/up/FOV rows freshly verified against current git-tracked control CSVs, and one exact source-authored fixed golden/bridges shot verified against current `tools/media/shots/golden.js`. Native source geometry CPU depth images use the original source cell/near/far/card conditions and stock-palette approximate lighting. Two further inspection cameras retain the exact source eye and near-stream hero, deliberately narrow FOV and re-aim only to actual source owners at distance; both explicitly labelled. No actual game shader, city dressing or real runtime renderer claimed. Comparison screenshots use exactly the same eye, FOV and projection on both sides; matched detail crop isolates the existing source pieces. Source model boards use identical isolated model-scale illustrative camera before/after; native source geometry, not game views.
* `raster-receipt.json` logs the six source-context comparisons (four original, two re-aimed from exact source eyes). All changed pixels confined to the admitted target-owner union. Source masks and CPU rendering illustrate appearance candidates only, not proof of integration or frame-rate performance.

## Reproduction with current pinned game and previous public art

Run from directory containing this package. `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` point to exact dependencies three 0.187.0, meshoptimizer 1.1.1 and @dimforge/rapier3d-compat 0.21.0; Node 24 transform-types used. For current source, restore all TS files in fresh sparse checkout or exact tracked-file fallback in hooks loads missing tracked modules from pinned Git object only. The H10 ranked-owner queue and H10 21-lens source receipt are the authoritative inputs; prior register and current main-specific worker register must be present. 
```sh
export CITY2_THREE_DIR=/deps/node_modules/three CITY2_NODE_MODULES=/deps/node_modules
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H10_QUEUE_JSON_GZ source-native.json.gz H10_21_LENS_SOURCE_RECEIPT
python build.py . RECOVERY CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ placements.json.gz native-tier-corners.json
python verify-geometry.py .
node validate-loader.mjs .
python check-provenance.py . MAIN_PIN PRIOR_ART_CATALOGUE CURRENT_WORKER_REGISTER H10_QUEUE_JSON_GZ H10_ROOT WORKSPACE_ROOT
g++ -std=c++17 -O3 raster.cpp -o RECOVERY/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ . RECOVERY source-routes-with-reaim.json
python compose.py . RECOVERY
```
Keep the original authored game layout, all worker addresses, stock physics/collision and near assets untouched. These are uninstalled candidates for distant visual replacement under source rejoin and whole-owner guard, not production performance certification.
