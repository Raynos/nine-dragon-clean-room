# Existing city banks 128 / 5060 — V3.1 hour 11
Source main pin `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`; actual native city release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior verified art `d1aac27845bc2ae3e56907731877351ca0425def`. This is a reversible candidate art handoff for existing world geometry, not new standalone skyline structures, game installation, or live GPU rendering proof.

## Exact fit and scope

* All 30 previously uncovered stable source rows (group 128 3; group 5060 27) independently rejoined on current source by native world cell, stable piece ID, exact physical OBB/quaternion/paint and exact native mesh bytes SHA256. No prior mapped or held source row reused; row and active piece indices unchanged for these identities on main c4c9b91. Exact residual queue excerpt, current rejoin receipts and model placements are included.
* All 120 original upright face records independently matched the true combined native desktop Cells.make cell-local corner, normal and paint arrays. Separate full-combined phone FAR checks passed all 30 source rows. 30 owners materially treated, 24 actual geometry owners, 58 geometric relief faces, 177 independent bounded recess pockets **944.720 m²** and **3,495.365 m²** changed opaque proxy area (overlapping measures). Geometry adds 4,266 triangles to the original 240 upright face triangles. No new bulk, outward overhang, missing aperture, roof/underside/near change, collision change, or default renderer admission.
* 20/20 expected worker owners matched actual current CityFronts and Passages, 58 worker fronts, 998 raw and clipped native bay rows, 716 original holes, 681 fixture records and 13 walk bays. Independently matched every one of **708** real closed window/balcony addresses (605 windows, 103 balconies) by native worker ID, ordinal, row/col/seed and exact rounded opening dimensions to current 22 register shards. These are preserved original addresses, **not 708 newly modeled windows**. Eight other aperture kinds also guarded. 22 unknown or unqualified face records preserve stock geometry/material, and two source lens-sensitive faces are held stock geometry (two protected samples at first isolate, one at extra HD inspection; final guard replay zero).
* Five genuinely different representative GLBs, no variants or recolors; independent raw GLB decode and normalized geometric topology hash all different. No topology overlaps among the 33 previous H10 exports. The larger complete face-placement geometry is supplied separately in `placements.json.gz`; each GLB demonstrates the strongest source-fitted representative of one architecture profile. The actual source placement list includes every commissioned piece, not just a representative.

| System | Original upright faces | Relief faces | Pockets | Recess footprint (m²) | Final tris |
| --- | ---: | ---: | ---: | ---: | ---: |
| 01 tapered loadbearing pier — asymmetric folded spine, three locked facets |20|10|40|451.80|920|
| 02 ribbed drip edge — slim corrugated sill, two offset ledges |20|16|16|33.95|488|
| 03 altitude backwall lattice — enormous existing 71m tall support/shell pieces, two nested web shoulders |8|6|44|238.96|1,156|
| 04 stacked spandrel cassette — guarded backwall, two diagonally braced pockets and retained horizontal rail |56|22|68|199.01|1,586|
| 05 splayed window bank — triple chamfer rim and asymmetrical splayed hood, original housing phase |16|4|9|21.00|356|
| **Total**|120|58|177|**944.72**|**4,506**|

## Matched native geometry evidence
All PNG-derived JPEG comparisons are offline CPU raster/model comparisons of the **original source placement geometry and candidate matched at the same camera**, not game screenshots. Isolated group comparison omits other city groups and uses a re-aim of the real source eye, preserving actual source sizes and current world position. Full city context uses original recorded/authored source cameras, native near/far/cell gating and worker aperture texture proxy. No live renderer, GPU lighting, dynamic dressing/actors/weather or real performance proof. Changes at actual wide-game distance are intentionally modest on these exact owner groups; actual whole-bank isolates show details more clearly. Do not confuse rendered baseline proxy with actual game visual.

* `03-existing-residual-128-matched.jpg`: 7,139 changed RGB pixels ≥8/255, 1,084 inward geometry samples; 25,911 protected pixels exact.
* `03-existing-residual-5060-matched.jpg`: 3,778 changed RGB pixels, 4,389 actual geometry samples; 11,335 protected exact.
* `01-bridges-existing-banks.jpg`: actual golden/bridges source lens; 241 RGB changes, 81 depth changes, 1,449 protected exact.
* `01-wide-2000ms-existing-banks.jpg`: actual recorded wide eye; 311 RGB changes, 280 depth, 843 protected exact.
* `01-wide-4000ms-existing-banks.jpg`: actual recorded wide eye; 50 RGB changes, 23 depth, 414 protected exact.

Strict independent QA validates 960 byte-exact corner comparisons, 25,154 continuous guard rectangle nonintersection checks, 584,131 bit-exact protected stock proxy texels and 3,230 inward triangles, exact UV coverage/winding/OBB constraints, five complete embedded GLB binary/index/UV/normal/image checks. A held face has exact original geometry instead of merely masking its resulting screen pixels. Material and light textures are source-phase preserving CPU approximation. Entire mip/coordinate rendering behavior must still be tested in game.

## Integration and reproduction
Select exact source signature, not historical native row alone; lock stable source piece/group, cell-local world origin, native SHA256, actual FAR/THIN_PHONE and camera/card/skyline gates. Preserve near, worker windows, original roof tops, collision/walk/navigation. Use continuous original source position and phase coordinate for native renderer material identity, independent physical relief face normal solely for actual lighting. See `native-coordinate-handoff.json` and fit receipts. No default installation is recommended without live native GPU validation.

Node 24 transform-types, Three 0.187, Rapier and Meshoptimizer deps from source environment; Python NumPy/SciPy/Pillow; C++17 raster. Read environment inputs by absolute verified pinned source paths and release SHA. Preserve `source-owner-queue.json.gz` and lens list.
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types phone-boundary.mjs MAIN_PIN CITY.GZ PUBLISH
python address-rejoin.py PUBLISH CURRENT_NATIVE_REGISTER_DIR
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES="golden/bridges archive/wide-2000ms archive/wide-4000ms" bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
# Final source screen guard holds [0,2] including HD detail; re-test exact stock faces.
echo '[0,2]' > WORK/final-holds.json
python finalize.py PUBLISH WORK WORK/final-holds.json
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES="golden/bridges archive/wide-2000ms archive/wide-4000ms" bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
```
High-resolution detail replays follow (128 visible lower face material-only due two explicit geometry holds). Every photo in final handoff uses the final frozen guard-preserving geometry. Main untouched. 

`04-native-detail-128-matched.jpg`: true high-resolution narrowed inspection of lower source section, 85,939 opaque RGB changes, zero visible geometry shifts because both lower camera-sensitive faces are held stock, 183,223 protected pixels exact.
`04-native-detail-5060-matched.jpg`: true high-resolution narrowed inspection of original multi-storey source stack, **29,041** RGB changed, **35,095** actual depth changes and 81,574 exact protected stock pixels. Both use 1600×1000 native raster pairs, same eye per group, not enlargements of earlier low-resolution screenshot. Reproduce after final holds with `bash preview-details.sh PUBLISH WORK MAIN_PIN CITY.GZ` followed by `python compose-detail-review.py PUBLISH WORK`. All seven final source pairs have zero protected geometry/RGB/lamp failures.
