# V3.1 — existing group2668 floor-plate bank and base-bearing remaster

**Status:** Four distinct, source-fitted visual asset models repeated only across verified physical owner positions. Native source CPU geometry evidence, not live gameplay or installed game changes. No new skyline, building, residential aperture or collision pieces.

The actual group2668 contains a repeated stack of native thin steel `kind=slab` source floor plates and one thick paint-16 opaque base structure. Top100 residual audit found 37 novel exact ready-opaque-vertical source rows (1,472 clear far source-owner samples). The candidate models replace no real worker apertures and do not expand the original source OBB. Each original piece stays where it currently is, and original placement sizes and rotations are retained. The first two distinct plate designs correspond to real source thickness families (0.5m, 0.6m), while the narrower internally-positioned plates have their own geometric structural tray profile. The 4.1m source base mass is a separate closed-bearing design. This is not a collection of recolours or a separate model count per placed floor plate.

Current source pin `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`, release bytes SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Original authoritative H10 residual queue: `ranked-remaining-21-lens-owners.json.gz`. Source rejoin by stable source ID/cell/OBB/native mesh bytes, not prior nth. All 37 source pieces/rows present at current pin. Source kind/mat/shape/paint and original rotation recorded in extraction and placements.

| Representative GLB | Actual owner coverage | Novel topology |
|---|---:|---|
| 01-rolled-outer-plate.glb | 16 existing 0.5m exterior-line plates | Continuous full native top, closed plate core, rolled/bevelled edge fascia and paired longitudinal lower roll channels with exposed transverse bearing shoes. |
| 02-deep-tee-outer-plate.glb | 10 existing 0.6m exterior-line plates | Continuous top, deeper layered hat fascia and stepped lower panel, transverse deep tee stiffeners and discrete splice seats. |
| 03-closed-inner-service-tray.glb | 10 existing narrower inner-line plates | Continuous top and closed tray backing, folded square perimeter, triple longitudinal channels and paired underside seats. Geometry regenerates for actual 0.5/0.6m thicknesses. |
| 04-coursed-base-bearing.glb | 1 existing 4.1m-tall large opaque base mass | Continuous original full upper and lower planes, sealed concrete core, corner bearing piers, recessed broad courses and full-height vertical structural ribs. No apertures invented. |

**Geometry evidence.** 4 distinct GLBs, 37 exact existing stable IDs / 37 native source rows; 10,100 fitted visual triangles vs 444 native proxy triangles (+9,656). Actual original full upper planes preserved for all pieces: 3,409.175838 m² source area vs 3,409.175781 m² candidate; max top corner error 0; candidate OBB overrun <0.000013m from float32. Opaque source mass side projection remains closed. Three thin slab profiles deliberately sculpt original underside/edge surfaces inside source envelope, never through the deck top. They are visual shells with overlapping physically connected members, not collision meshes or certified structural designs. No material-only or repeated instance counted as separate design.

**Guards and validation.**
* All 37 source mesh hashes and physical identities rejoined current pinned exact geometry; 49 prior placement ledgers (including previous hour11 transfer package) recursively checked for stable owner overlap, zero found. Exclude every nonqueued source and all earlier mapped/held source owners.
* Current 22 stock address register shards independently scanned for **any** worker front, even those without closed views. Zero intersections. No real window/door addressed geometry in any remaster here.
* 111 independent native full/desktop FAR/phone FAR emitted local position, packed normal and paint-byte checks, all exact. Whole stable owners include all source fragments. FAR/phone admission, inside/hull/time/skyline and per-context near-cell/card cover guards preserved. Source roof/walkable collision/near geometry unchanged; release as opt-in visual art only. 
* All four binary GLBs independently decoded and loaded in Three 0.187 native GLTFLoader, geometry finite, valid indices, nonzero triangle area, correct winding and unit normals. Actual normalized topology distinct, no duplicate oriented triangle geometry. Independent 600×160 projection raster proves all 96,000 native top samples covered in all four models, opaque base bottom also exact. Existing thin plate relief remains beneath sealed upper surface.

**Matched comparisons.** Three authors' native source route/camera poses (Station Road, Mills and Lantern Terrace) re-solved at current c4c9b91 collision, not copied stale H10 directions. Current marks, feet, native SpringCamera eye, direction, FOV and local stock collision counts recorded; each current camera eye matched H10 exactly. Two additional matched inspection views use the exact current Station Road source eye/hero, deliberately re-aimed to the existing 2668 bank with narrower FOV, explicitly labelled as inspection. All comparisons use source stock native near/FAR cell geometry with conservative same source masking and approximate stock-palette lighting. Original stock and proposed appearance are rendered from exactly matched cameras, not concept art. Isolated representative model boards intentionally use matching model-scale cameras, not gameplay. See raster receipt for actual visible pixels and off-target checks. 

**Reproduction.**
```sh
export CITY2_THREE_DIR=/deps/node_modules/three CITY2_NODE_MODULES=/deps/node_modules
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H10_QUEUE_JSON_GZ source-native.json.gz H10_21_LENS_SOURCE_RECEIPT
python build.py . RECOVERY CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ placements.json.gz native-tier-corners.json
python verify-geometry.py .
node validate-loader.mjs .
node --experimental-transform-types resolve-route-lenses.mjs MAIN_PIN CITY_GZ .
python check-provenance.py . MAIN_PIN PRIOR_ART_CATALOGUE CURRENT_WORKER_REGISTER H10_QUEUE_JSON_GZ H10_ROOT WORKSPACE_ROOT
g++ -std=c++17 -O3 raster.cpp -o RECOVERY/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ . RECOVERY source-routes-with-reaim.json
python compose.py . RECOVERY
```
Representatives are model-local at origin. Use fit receipts and build regeneration script for each source exact dimension/orientation; do not simply scale arbitrary geometry or install into near/collision. `candidate-scene.json.gz` contains actual fitted source world geometry for all 37 rows. These are candidate assets for downstream engine review; no actual live frame rate, visual shader or installed game comparison certified.
