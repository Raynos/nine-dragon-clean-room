# Nine Dragon City 2 / V3.1: existing radial crown 2571

Current game main pin `1b237f686e71caf396917d14fcdac81e65257424`, packed city release 878defec, actual existing group **2571**. Current exact source cell/row/active ID/stable ID/center/half/quaternion/paint/cut verified. No standalone building, no changed placement, collision, near geometry, native roof or glass. All 133 native pieces are existing source geometry; 127 receive candidates on opaque vertical faces, six are held entirely stock. The stock 3 large glass shells account for 3,889 of the prior 7,135 clear samples. The 2 paint80 worker shells hold all actual 43 closed address views, 54 clipped hole records, 23 hung fixtures, 17 walk bays across 8 fronts. The top paint18 roof lid is also entirely held. Candidate count = 5 distinct fitted GLBs, not 127 new model files.

## Five actual structural profiles
| Profile | Fit source rows | Outward faces | Inward pockets | Fit area |
|---|---:|---:|---:|---:|
| Deep base pier cassette: wide recessed tapered shaft and central spine |9|36|204|3,157.73 m²|
| Collar support keystone: paired recessed chamfer panels with original collar left |32|128|256|1,086.34 m²|
| Radial transfer fascia: broad stepped trapezoid belt in the existing stacked radial slab faces |64|64|64|889.19 m²|
| Folded tin eaves: slim asymmetric hem relief in each existing metal fascia slab |16|16|16|117.58 m²|
| Service core buttress: recessed inset diamond shield in existing utility/core boxes |6|24|24|672.55 m²|
| Total |127|268|564|5,923.39 m²|

All 268 vertical faces receive genuine inward-only geometry; approximate opaque material field 8,154.74 m² overlapping relief area (not additive). 13,288 candidate outward triangles vs 536 stock, +12,752. Independent validation reports 2,144 exact native world/local corner comparisons, 9,368 inward triangles, no screen geometry holds. Original stock cell-local four corners and all top/bottom faces are unchanged, no protrusion outside stock OBB and no aperture closures. Radial slab/fascia trials select only outward radial edges. Existing core and support faces use retained perimeter corners. All 127 fit owner IDs unique; all six held native owner mesh hashes explicitly verified. No default runtime change.

Reconstructed current worker register matches the two stock paint80 held wall owners; no selected opaque target matches a worker front. Thus selected per-face proxy guard count is intentionally zero (entire worker owners excluded), **not** a claim of remastered glazing. Separate source raster held-mask tests verify exact full native pixel field equality for every originally visible unselected tone25 glass, tone80 worker shell and tone18 roof. Context count includes other native source objects of the same tones; isolated count covers only this tower.

## Genuine source CPU evidence
- `01-wide-2000ms-radial-crown.jpg`: prior recorded actual game camera eye/quat/up at ~2s wide trace, current-pinned native geometry FrontSide CPU diagnostic, not an archived frame match or gameplay. Actual 427,234 source triangles in context and 88 cells. 1,853 fitted stock target first-hit pixels, 1,222 changed RGB >=8/255 and 1,379 same-source-face depth changes. 9,759 prior visible glass tone samples, 22,393 stock worker-shell and 63,711 existing roof tone samples preserve all native raster fields exactly. Main full-scene improvement remains visually subtle in this particular far trace (0.212% of frame).
- `02-existing-radial-crown-isolated.jpg`: actual complete native FAR group2571 with all 133 original pieces (1,596 stock triangles), same archive eye re-aimed for inspection. Original surrounding city omitted, not a standalone created tower. 53,074 selected stock first hits, 26,994 significant RGB changes, 38,275 same-face depth changes. 55,155 glass, 3,793 worker-shell, and 662 roof tone first-hit samples exact. All selected row candidates pass whole-piece current near/possible-cover and static-skyline gate on the supplied lenses. Glass uses a shared stock officePane display approximation with source 3.8m storey, 1.6m frame grid and hashed lit-office pattern (not production officeRoom or GPU). No actual game lighting or installation claim.

Glass/worker/roof geometry is not modified. Preserve original source face continuous coordinates (source plane reconstructed) and stock neighbor boundaries, use actual current FAR admission before mounting. Do not let outward relief normal alter source lot/household ID. The GLBs are example fitted representative native face geometries, not full tower replacements by themselves; placement arrays are the candidate source-mapped handoff. No claim of GPU cost or current gameplay signoff.

## Repro
Use pinned main source and exact packed city SHA listed in receipts. Node24, Three, SciPy, numpy, PIL and Rapier import roots. `whole-group-native.json.gz` contains exact stock mesh hashes and native source top/bottom position records. Reproduction files remain in package, no large raw raster buffers or copied city release.

```sh
export CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/all-owner-queue.json.gz
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
printf '[]' > WORK/holds.json
python finalize.py PUBLISH WORK WORK/holds.json
python validate.py PUBLISH WORK
node --experimental-transform-types verify-source.mjs MAIN_PIN CITY.GZ PUBLISH
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
python reproduce-view.py PUBLISH WORK MAIN_PIN CITY.GZ bank inspection/full-2571 840 1000
python reproduce-view.py PUBLISH WORK MAIN_PIN CITY.GZ scene archive/wide-2000ms 960 600
```
