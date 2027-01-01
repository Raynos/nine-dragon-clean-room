# Existing City 2 structural banks — H14, 12 full source model systems

**Current native source:** `e6e76aec36c285e6da5d4933d765d9896be32165`; city pack `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Existing city source geometry only, not standalone skyline construction, invented new building massing, small props or live gameplay. All exact previous residual rows from H13's committed 46-lens remaining-owner audit; never reuse earlier geometry or target holds.

## 12 genuine structural GLB designs, 38 existing owner placements

| Model | Actual existing native source owners | Physical design |
|---|---|---|
| 01 Shallow kingpost transfer lattice | group286 2778 | 39.356 × 2.8 × 5.6 m actual native truss; shallow triangular kingpost bays, gusset nodes, cross supports, complete top deck. |
| 02 Deep K-braced transfer truss | group299 2948 | 53.381 × 5 × 8 m actual native truss; alternating deep K compression panels, verticals and cross ties. |
| 03 X-chevron rail lattice | group123 485 | 41.243 × 4.2 × 5 m actual native truss; alternating X wind and opposing chevron fields, complete top deck. |
| 04 Folded closed-steel transfer web | groups4/7 205,252 | Two 18.6 × 2.1 × 4.2 m existing steel transfer girders; closed backing, large transverse web folds, diaphragm rails and flange shoes. |
| 05 Shouldered masonry portal pier | groups4/7 202,204,249,251 | 4 original 17.4 m tall concrete pillars; stepped broad collars, central ribs, full original bearing planes. |
| 06 Tiered square bearing footing | groups4/7 201,203,248 | 3 existing square 6.459m footings; tapered backing fields and large bearing rings. |
| 07 Folded steel lap wall bank | group2125 13 existing repeated source positions | 18.6 × 1.98 × 0.6 m closed steel skins; actual structural seam and physical lap patterns, no new openings. |
| 08 Haunched transfer deck fascia | group1799 17427/17431/17439/17443 | 4 existing 28–31m original spans; strong depth edge lip, tapered haunches, shear-key brackets; original continuous top and underside. |
| 09 Tall collared compression pier | group2576 21206/21203/21209/21202 | Four 42.5 m tall support piers; geometric flutes, asymmetric collar fields and intact stock bearing planes. |
| 10 Short crossfold pier | group2576 21210/21207/21204 | Three 18.5 m piers; twin vertical rails, large diagonal closed buttress panels, stock top/base. |
| 11 Deep platform drip fascia | group2576 21240 | 21 × 0.6 ×18m existing platform, coarse physical fascia return on all edges, whole original deck. |
| 12 Broad tiered bearing base | group2576 21211 | 25 ×3.1 ×27m actual major load-transfer base; three recessed structural courses, original full upper/lower planes. |

Three truss source owners really are native `kind=truss, mat=lattice`; their stock distant opaque boxes are source render proxies, not solid building walls. The candidate replaces their distant visual box shapes with actual structural opening geometry. Independent representative side projections show 53.1%, 56.6%, 54.5% open side respectively. All other models are closed opaque backing with 0% through-open side projection; all nine keep original full bottom projection. All twelve keep original full top coverage, source-specific dimensions and bounded physical envelope, never adding building footprint. Each source-adapted model preserves the exact current original top plane. Closed convex structural members intentionally overlap at load-bearing junctions, not a watertight Boolean-union collision hull. A final 6–18mm inward depth priority separates secondary materials at original outer x/z planes, independently verified different-material exterior coplanar pair overlaps 3,041 to zero across all 12 representative models (90.6726m² pair-overlap sum to zero). Internal member overlaps and whole GPU depth precision remain unproven. Keep original collision. GLB materials are offline PBR preview approximations of actual source palette.

## Current native proof

* H13 residual 46-lens queue groups286,4,21,299,2125,7,13,1799,123,2576; 38 exact ready-opaque-vertical source rows selected and 8 split residual rows held for owner 289/281 until atomic cross-cell admission exists. All 38 source owners complete in current cell mesh ledger, exact stable IDs, source row, physical center/half/rotation/paint and actual native SHA-256 rejoin. Zero current row drift, zero source whole-OBB overrun beyond Float32 round-off, zero original source corner movement, no earlier mapped or held source owner reused.
* 114 independent full / desktop FAR / phone FAR current cell vertex, packed normal and paint byte checks. 38 original source top planes amount to **3,224.864807 m²**, candidate top area 3,224.865546 m² within Float32 round-off, exact original upper corner positions. Near, roof tops, stock collision/traversal, worker opening/fixtures and dynamic district/skyline admission remain stock.
* All 44,493 fresh native packed worker fronts scanned, zero existing worker front intersects these 38 selected opaque/actual lattice owners. Independently joined all 22 fresh H14 closed address register shards, zero original closed aperture intersections. No claim that any individual window was remastered; no new aperture invented.
* 456 original native proxy triangles to **35,112** actual candidate triangles (+34,656), across 38 source placements. Twelve independent representative GLBs parsed for valid indices, positive nondegenerate winding, unit normals, original stock bound containment and same-orientation duplicate triangle absence; actual Three GLTFLoader loads all twelve. Representative geometry hashes and original source exact fit receipts included.

## Reproduction and runtime handoff

The original full source GLBs are model-local, centered at zero; do not arbitrarily scale different source dimensions. Full actual placement geometry in `candidate-scene.json.gz` and `placements.json.gz`; `native-geometry-handoff.json` records exact source-to-vertex/triangle ranges. Runtime geometry mount must rejoin whole native source owner and actual current source mesh hash, preserve original native paint/as/tint and original upper top plane, leave near/collision/worker fronts unchanged, reserve appropriate GPU buffers, and hold any stale or partially admitted row. Default-off until actual current GPU/CPU verification. This package does not mount anything in the game.

Exact current source authored and prior recorded control camera inputs are independently compared with H13. Matched context frames use current native source cells, desktop FAR/near, conservative card/skyline whole-owner admission, original actual stock geometry and source palette approximation. Eleven additional exact source-eye re-aimed frames are explicitly narrowed inspection views, not claimed original native gameplay. No live game shader/weather/actors/performance claim. Independent CPU comparison masks ensure every changed RGB sample confined to admitted source owner union. The original broad Train Bridge lens and re-aim correctly hold covered steel pieces rather than falsely showing geometry. Source photos are omitted whenever no actual significant source sample changes.

Reproduce with pinned source, current packed city, exact Three/Rapier deps, Node24 transform types, Python/NumPy/Pillow and C++17:
```sh
node --experimental-transform-types rejoin.mjs MAIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types whole-owner-admission.mjs MAIN CITY.GZ source-owner-queue.json.gz whole-owner-admission.json
node --experimental-transform-types extract.mjs MAIN CITY.GZ source-owner-queue.json.gz source-native.json.gz H13_46_LENS_SOURCE_RECEIPT
python build.py PUBLISH WORK CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types prove-workers.mjs MAIN CITY.GZ source-native.json.gz worker-front-proof.json
node --experimental-transform-types independent-native-tiers.mjs MAIN CITY.GZ source-owner-queue.json.gz native-tier-corners.json
python verify-geometry.py PUBLISH
node validate-loader.mjs PUBLISH
c++ -O3 -std=c++17 raster.cpp -o WORK/raster
node --experimental-transform-types render-native.mjs MAIN CITY.GZ PUBLISH WORK PUBLISH/final-source-routes.json
python compose.py PUBLISH WORK
```

## Final matched native camera outcome

18 actual source CPU comparison pairs: 15 show significant changes, three correctly show zero changes (native near/card holds or no target visible; no misleading photo emitted). Exact RGB outside the eligible source owner union remained zero in every pair. The two most visibly improved existing bridges are the shallow kingpost transfer, 15,138 changed samples and 5,680 newly revealed background-depth samples, and X-chevron lattice, 13,377 changed and 7,791 revealed. East portal structural support comparison changed 6,029 samples. Newly selected source-eye Archive Steel Lap inspection changed 1,649 samples; existing portal bearing feet 4,266. Sums across viewpoints are not unique world-area measurements. Broad bearing-base source candidate is independently geometric-valid but not currently visible in its selected source view. No live GPU verification in this package.
