# Station Road — two real existing housing stacks (2668 + 2669)
**Render-only source-bound prototype art handoff. NOT installed game content, NOT gameplay screenshots.** Current source pin `c7cd286cee4e531283634407392ca300b0b25588`; packed release 878defec SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.

The two adjacent rail-side stacked housing clusters sit at x≈234–239, z≈190–242, rising from 250m to 329m. The prior source-area scout selected group2668 (4,113 source-native broad-wall pixels at 960×600 in actual Station Road camera, 18 exposed pieces) and immediate neighboring 2669 (2,816 source pixels,14 pieces). Exact current reconstruction matches every previous hit key (cell, row, stable piece, paint) and replays both clusters' original housing register. 139 original source pieces of which 80 are stock homes (62+18); 50 exact full-far phone-admitted uncut upright native housing rows carry **all 188 original archive façades and 665 distinct closed window/balcony view addresses**. Other original house forms (e.g. stair/storage cores) deliberately held. Group2668 fits 253 assemblies, group2669 71; 28/32 previously area-visible pieces receive candidates, three nonhousing paint-16 structures and one fully obstructed housing row remain untouched.

## Five new, geometric model designs
One unique normalized geometry per design; these are not recolors, variants or mounted instances counted as designs. Native source shells are retained and new solid opaque relief only fits where current exact worker/nominal aperture/fixture keepouts and native neighbor SAT permit it. Distinct construction:
| Model system | Fitted assemblies | Added triangles |
|---|---:|---:|
| Stepped cast corbel |98|4,704|
| Asymmetric keel pilaster |66|2,376|
| Solid pressed diamond coffer |42|1,008|
| Castellated fascia (three big solid shoulder segments) |55|3,300|
| Asymmetric folded cassette |63|3,024|
|**Total**|**324**|**14,412**|

45 active source row owners, 101 fitted façade addresses, **1,303.086m² of cumulative opaque mounting rectangles**, not live projected screen footprint. Every model uses actual Y-up native Shape geometry and representative GLB has been loaded in Three GLTFLoader, 5 verified distinct topology/normalized geometry hashes. All original stock geometry and collision remain identical; 29,160 candidate native vertices, maximum surface projection 0.50m, 1,252,872 unpadded Shape attribute/index bytes across actual cells. This is a separate candidate allocation estimate (not a native production Whole/far reserve, no frame-time claim). Exact 188 stock archive-to-native face phases/seed match; max archive corner deviation 0.0000276m. Native Passages: 324/324 approach checks clear, exactly 3 worker-cut/modified fronts held. 2,268 wrong identity/tier/face/from-source negative mounts rejected. Independently reproduced all 665 current closed window addresses, stock native row IDs and 8,884 rectangle-to-stock mask/fixture/peer checks with zero contact. No new model inserted on a door/window or fixture. Candidate families are opaque solids; don't invent new windows, collision, traversal, residents or detached skyline.

## Matched actual source lens evidence
The current author shot is `zone/station-road`, source route spot `station-road/road`: current native SpringCamera stock collision settled at [181.33787094,252.509485,27.21468335] looking toward [195.34237627,249.72602298,41.21918868] at unchanged vertical FOV52. Rebuilt exact actual `Cells.make` geometry, stock current native `CellStream` near membership and far outside, entire wide/re-aimed frustum union (19 cells, 447,780 vertices and 216,444 source triangles). Terrain included; source palette and identical nominal aperture proxies both matched arms. No district live dressing, runtime camera state, genuine shader, dynamic lighting, game fog or production GPU claim.

- Coarse full-frame projected-bound check: 84 front-facing fit rectangles in the actual native source lens; 80 ≥4px minimum span at 1440×900. Family medians 5.84–9.68px; not prior microtrim. Native local OBB sample only, not visible pixel proof.
- Matched 2× CPU depth raster at exact authored wide frame (1280×800 after downsampling): candidate triangles nearest at 7,258/4,096,000 supersamples, equivalent **1,814.5 pixels, 0.177% full frame**. Five families registered in actual first-nearest depth. Same actual source eye, re-aimed 26° inspection: 26,584 samples equivalent to 6,646 pixels, 0.649% whole frame. The two groups are only the upper-right distant strip of Station Road; a lot of the surrounding source city is still larger/closer, so not a whole-city visual fix.

### Separate optional opaque-only pigment trial
A **separate non-model** CPU tone visualization across 185 original façade plane addresses, with global 9m large architectural color courses and shadow-like pigment edges, only on guarded opaque complements. 3,062.742m² palette field out of 9,088.765m² accepted stock wall area, 188,627 original mask/fixture checks; worker fixture-containing bays fully held for this extra mask, 3 cut-modified faces held, zero protected overlaps. Here the 7,448 planar shade rectangles are strictly CPU tessellation intermediates; not additional native model designs, geometry cost, or integration. Exact nearest-depth source lens: extra tone-visible 1,889.5 pixel equivalents plus 1,814.5 geometry equivalents; 3,362.5 pixels equivalent changed RGB by >12/255 (0.328%). Re-aimed inspection: 5,871.5 tone plus 6,646 geometry equivalents, 1.098% frame changed by >12/255. The broad color bands improve read over the entire protected target area, but remain a small portion of the real full frame. A production material implementation must preserve original stock shader paint/emission/window/fixture layer and actual current owner identity; this image cannot certify the GPU shader nor justify live promotion.

### Images
- `01-groups2668-2669-wide-comparison.jpg`: exact authored source camera stock vs matched fitted geometry, uncropped.
- `02-groups2668-2669-inspection-comparison.jpg`: same eye, re-aimed 26° native stock vs fitted candidate, not authored FOV.
- `03-station-wide-geometry-plus-tone.jpg`: exact wide source camera miniature reference, magnified matching crop and three arms; geometry and separate optional tone layer.
- `04-station-inspection-geometry-plus-tone.jpg`: identical two comparison layers at same source eye re-aimed inspection. All images explicitly offline, never gameplay.

## Reproduce
Use exact read-only pinned source and packed release above. Current register from parent source audit; both source group memberships matched by exact source stable IDs. Node TS transform, compatible Three/Rapier via CITY2_THREE_DIR and CITY2_RAPIER_FILE; Python/NumPy/Pillow; C++ compiler. Source receipt lists actual loaded stock dependencies.
```
node --experimental-transform-types extract.mjs PIN PACKED SILLS source-native.json.gz HOUSING_REGISTER
python fit.py source-native.json.gz .
node --experimental-transform-types validate.mjs PIN PACKED source-native.json.gz candidate-mounts.json.gz .
python export_glb.py .
node validate-loader.mjs .
node --experimental-transform-types verify-mounted.mjs PIN .
python project.py .
python review.py . CURRENT_REGISTER PRIOR_AREA_RANK.json
node --experimental-transform-types extract-route.mjs PIN PACKED SILLS WORK route-lenses.json
python raster-input.py WORK .
g++ -O3 -std=c++17 raster.cpp -o WORK/raster
WORK/raster WORK
python compose.py WORK .
python opaque-tone.py WORK .
WORK/raster WORK tone
python compose-tone.py WORK .
```
No game source touched. Current candidate source rows must be rechecked on subsequent pins; no live art promotion until current far-only reservation, mask/near retirement, phone lifecycle and visual/runtime QA pass.
