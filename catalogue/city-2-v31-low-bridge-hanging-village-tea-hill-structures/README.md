# Nine Dragon v3.1 — Low Bridge columns, Hanging Village and Tea Hill transfer structures

Eleven distinct architectural candidate models fitted to **37 actual existing source owners** in groups 212, 136, 1668, 279, 300, 6 and 297. No new standalone buildings, invented room interiors, fake windows or tiny independent set-dressing props. The work gives the actual bare distant-city supporting piers, closed structural shell banks, large tile transfer platforms and long girders a visual construction language: chamfered necks, substantial collar belts, stepped caps and understructures, folded sealed girder webs and long compression flanges. Existing functional stock top/deck footprints, original lower boundaries, near render, collision, source window address data and main are unchanged. These models are optional uninstalled FAR art candidates, not live game integration or demonstrated runtime performance.

## Exact current source & owner admission

* Current source pin `e6e76aec36c285e6da5d4933d765d9896be32165`, native packaged city SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
* 39 prior H13 exact ready-opaque residual owner rows from the 46-lens queue rejoin current native stock stable piece/group + cell + whole physical OBB + exact raw original native mesh position/normal/index/paint key. Source selection emits 41 actual native rows because group 212 owners 1257 and 1263 each emit an additional sibling not in the ranked queue. Both entire split owners and all four native rows are held. Final 37 chosen whole owners emit 37 exact rows; zero prior candidate/hold coverage. All 37 desktop+phone FAR originally, no near/time/inside/hull/was/static skyline hold.
* Three selected group1668 source pieces are actual native `kind=shell, shape=homes, surface3/paint19` but currently emit sealed opaque native boxes, not worker aperture fronts. Their replacements stay fully closed and opaque, no additional window or glazing claimed. The two surface22/paint38 source truss-kind boxes (group279 and 300) also remain opaque, rather than guessing missing open lattice geometry. Both use actual stock model definitions, not arbitrary invented cutouts.
* Current stock worker register independently validated no worker-front or closed-address matches across the 37 admitted targets. 111 full/desktop/phone current native source local corner, packed normal, and paint checks. Original source close/roof/collision geometry not changed.
* 34,004 candidate triangles vs444 stock across exact 37 placements, and 10,568 actual representative triangles across 11 GLBs. Original 1,861.158146 m² top footprint held exactly; maximum Float32 OBB overrun ~0.0102mm. 742.007966m² nominal original lower plane becomes raised/sloped closed soffit relief across platform models, **not** new openings or changes to collision. All original lower corners retained (max world-local numerical mismatch 0.011mm), and original top exact. Other non-soffit models retain full source lower plane.
* 75 independent decoded model side cross-sections also pass one-simple-closed-loop tests (all structural side bands and above the raised soffit grid). All 11 models pass independent welded manifold edges, positive signed volume, actual GLTFLoader import with Three 0.187, full original top projection, orientation/normals/area, no duplicate or degenerate triangles. All geometry is one connected sealed render shell, not collision mesh or production GPU proof.

## Distinct model families

| Model | Existing full source geometry |
|---|---|
| 01 Low Bridge pier flared capital | Three ~20m primary tower supports; tapered middle, corner relief and stepped crown/foot. |
| 02 Lower bay deep concrete pier | Two 22.8m lower structural columns, longer inset fields and high/low compression collar. |
| 03 Hanging Village paired column | Eight actual 14.9–15.35m large square supports, chamfered waist and symmetric cap/foot return. |
| 04 Tea Hill slender fluted column | Six actual ~18m narrow support piers with long fluted shafts and lighter double collar profile. |
| 05 Low Bridge tile transfer square | Four existing 1m high broad transfer platforms, orthogonal inward coffered soffit and folded edge. |
| 06 Long housing deck soffit | Three ~15m deep housing/tile decks, coarse transverse underside beam bands and stepped apron. |
| 07 Short gallery molded edge | Two existing short gallery deck/counter surfaces, narrow folded rim and paired support ribs. |
| 08 Steel shell raked inset field | Three 22.8m tall original worker-free opaque paint19 shell homes, standing-seam closed skin and wide vertical inset fields. |
| 09 Low Bridge short raked girder | Actual 28.872 × 2.8 × 5m source girder box, broad raked sealed shear web, original compression flanges. |
| 10 Tea Hill long shear girder | Actual 50.981 × 5 × 8m source girder box, two zones of folded sealed web panels plus continuous middle tie band. |
| 11 Painted transfer box folded flange | Four existing 12.8–18.6m painted metal transfer boxes, broad built-up splices and opposing stacked inset flange bands. |

Model designs are distinct actual geometry, not merely material/tint or variants of one source box. Source-fitted actual GLBs are centered model-local, from exact currently emitted native OBB; `placements.json.gz` provides stable current owner identity, source coordinate and raw native mesh hash, actual source paint, exact source fit and dynamic whole-owner stream mask. `candidate-scene.json.gz` is geometry inspection handoff (world source coordinates and simplified CPU palette). `held-native-rows.json.gz` records both entire split-owner holds. `soffit-fit-validation.json` independently verifies actual world-space candidate lower corner/top/source volume.

## Matched actual source-camera inspection

Seven exact source camera poses (zone/low-bridge, golden/masks, golden/own-window, golden/tea-hill, archive/wide-2000ms, zone/hanging-village, golden/whole-city) and five explicit source-eye/hero-held inspection re-aims with narrowed field of view are recreated over exact current Cells.make geometry and original conservative desktop near/card/skyline cover gates. A whole candidate owner is held whenever near or covered. Before/after are matched native CPU depth diagnostic renders using simplified palette and directional light; **no live game shader, game dressing, integrated gameplay, collision or performance claim**. Model boards separately compare actual representative meshes at exact same isolated camera pose. Pixel changes remain within target-owner union; off-target context unchanged. Actual source Low Bridge pose shows 6,358 changed RGB pixels and 212 existing-depth reveals. Other exact pose changes: archive-wide 324, masks 2,069, own-window 1,625, Tea Hill 1,088, whole-city 19, Hanging Village 647. Re-aimed inspection views show 7,544/8,097/3,712/11,543/4,576 changed pixels; zero off-target pixels in all 12 comparisons. The changes are targeted structural refinements, **not** a claim the entire city is remastered.

## Reproduce

Node 24 transform-types, exact dependencies three 0.187.0, meshoptimizer 1.1.1, rapier3d-compat 0.21.0. Set `CITY2_THREE_DIR`, `CITY2_NODE_MODULES` and use exact pinned source.
```sh
node --experimental-transform-types extract.mjs MAIN_PIN CITY_GZ H13_QUEUE_JSON_GZ PUB/source-native.json.gz H13_46_LENS_SOURCE_RECEIPT
python build.py PUB WORK CURRENT_WORKER_REGISTER PRIOR_ART_CATALOGUE
node --experimental-transform-types independent-source-guard.mjs MAIN_PIN CITY_GZ PUB/placements.json.gz PUB/native-tier-corners.json
python verify-geometry.py PUB
python verify-cross-sections.py PUB
node validate-loader.mjs PUB
python provenance-validation.py PUB H14_WORKER_REGISTER H13_WORKER_REGISTER H13_REVIEW
python verify-soffit-fit.py PUB
g++ -std=c++17 -O3 raster.cpp -o WORK/raster
node --experimental-transform-types render-native.mjs MAIN_PIN CITY_GZ PUB WORK PUB/source-routes.json
python compose.py PUB WORK
```
