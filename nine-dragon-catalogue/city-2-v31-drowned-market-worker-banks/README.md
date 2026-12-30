# Group 627 — Drowned Market-adjacent concentric housing, hour 12 / City 2 V3.1

**Seven distinct complete, closed source-fitted GLB models**, all on actual existing housing/backwall owners in the released city. No new skyline, no replacement buildings, no small props. Current pinned main `3770d6fb25b4782e8dafec6c715f1bead824e91c`; release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`; prior verified art `5a796906cf29f43c5c089a894a79af011ff0dcf8`. Current native register identifies group 627 as 370 housing blocks, 21,483 stock window/balcony views, with 61 housing identities in Drowned Market and 309 unassigned to a named district. This is a partial, exact source-fit candidate batch, not the entire registered tower or a complete district remaster.

## Source, safeguards and design count

- Exactly 119 prior H11 residual **conditional worker** rows (119 distinct stable piece IDs), not the separately assigned opaque structural cohort. All 119 rejoined at current source with exact stable physical cell, center/extents, quaternion, paint and native mesh hash; no current row/index drift. Forty-two prior fit arrays independently checked: zero exact signature overlap. All 33 recorded or source-authored lens gates were considered for source admission; actual protected-pixel regression was executed on three selected views.
- 476 current outward faces, all original cell-local corners exact. All 119 owners compared against the complete actual current `Cells.make` arrays on both desktop and phone: 238 exact position/normal/paint/relative-index byte matches across 18 cell-tier meshes. 3,988.527 m² existing upper stock surface untouched. Near, collision, top/bottom and original layout remain source.
- 244 actual worker-matched faces, 232 unrepresented lateral faces left entirely as stock. 2,510 original aperture guards (2,499 closed window/balcony address identities independently reconciled with the 22-shard current register, zero overlap with prior guarded set, 11 non-closed apertures), 1,477 fixture records and 15 walk bay guards. No new windows or windows replaced. Original native phase and raw + clipped worker/nominal bounce, fixture, balcony and passage union held.
- 119 owners have at least a restricted opaque material proxy update; 106 have actual geometric changes. Final 211 geometry faces contain 716 continuous inward pocket shapes covering 2,490.509 m² (material change independently estimated at 8,875.710 m², overlapping the geometry footprint). 2,115,561 protected material texels are bit-exact. Independent re-projection checks 50,629 pocket-to-guard rectangles and 14,204 inward triangles, exact source box containment, full UV area and outer perimeter. Two screen-sensitive faces reverted to stock plane; the 57 faces with aligned pocket bridge triangulation edges were conformed in place to eliminate T-junctions (156 net triangle splits). Final outward triangles 19,452 vs stock 952: +18,500. Neither geometry bytes nor render performance are live GPU measurements.

## Seven complete model families

| Model | Actual source tier | Distinct geometry |
|---|---|---|
| 01-market-low-return-cassette | Lowest group 627 bank | Nested staggered folded piers with angular center depth |
| 02-market-service-stack-spine | Service tier | Three asymmetric structural nodes inside cast pilaster |
| 03-market-lower-twin-fold | Lower bank | Twin articulated inverse fold chambers and central bridge |
| 04-market-bridge-spandrel-trough | Central tier | Tapered transverse bevel belt and deep horizontal trough |
| 05-market-upper-octagonal-coffer | Upper bank | Eight-sided depth-bevel coffer |
| 06-market-top-drain-chamber | Upper service tier | Pair of nested drainage ledge chambers |
| 07-market-crown-diamond-web | Crown tier | Four-sided stepped polygonal web and raised diamond center |

Each GLB is one actual complete representative source owner: all four upright faces and both exact original horizontal faces, source-centered world-axis coordinates, six embedded material primitives, source identity and center metadata, 2,294 triangles across seven files. The GLB normals are finite, unit and winding-positive, all seven independently parsed with no degenerate triangles, welded manifold incidence two and Euler characteristic two. Exact stock upper and bottom triangles retained. All binary and normalized shape hashes distinct. These are seven actual model designs, 119 source-fit rows, **not** 119 unique models or 2,499 remastered windows.

## Visual evidence (actual current native geometry, not gameplay)

- `01-square-from-above-existing-banks.jpg` exact authored golden/square-from-above source eye and pose: 7,200 frame RGB samples changed ≥8/255; 3,163 genuine inward geometry/depth samples; 31,158 original protected samples bit-exact.
- `01-masks-existing-banks.jpg` exact authored golden/masks source eye: 5,558 changed RGB; 2,810 genuine inward geometry/depth samples; 23,320 original protected samples bit-exact.
- `03-existing-residual-627-matched.jpg` actual square source eye re-aimed toward existing group 627, unrelated city omitted. 29,763 changed RGB; 15,084 genuine inward geometry/depth samples; 143,290 original protected samples bit-exact. Gray horizontal bands are deliberately original in this candidate; separately rostered opaque structural replacements are not mounted here.
- Matched isolated model pairs show the exported closed GLBs before and after using the same source dimensions, CPU model camera and lighting. All textures and lighting are explicit native-source-informed CPU proxies, not the game's WebGPU shader or actual dressing.

Three final source views have zero protected geometry, RGB and lamp mismatches and no changes to unrelated pixels. No claims of gameplay, live shipping quality, near mode, dynamic district dressing, motion or GPU performance. The coverage increase is explicitly real source geometry but rendered with an illustrative material proxy. Live visuals require native adapter and GPU evidence.

## Reproduction and safe handoff

Use pinned source and released city, Node24/Three0.187.0/Rapier0.21.0/meshoptimizer1.1.1, Python Numpy/SciPy/Pillow and Blender for isolated model pairs. Use source-selected physical IDs; do not use a historical row alone. Keep phase64/72/80, original tint, original source plane point and normal for household lookup, source owner, pitch, no/across and lamp identity. Reconstruct continuous source no/across analytically from stock endpoints and candidate original UV rather than rounding newly inserted coordinates to uint8. Physical candidate normal affects lighting only. No default mount; runtime capacity, cell invalidation, owner-level cover and real GPU cost must be tested by integrators before enabling any candidate.

```sh
export CITY2_THREE_DIR=/path/to/deps/node_modules/three
export CITY2_NODE_MODULES=/path/to/deps/node_modules
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types phone-corner-check.mjs MAIN_PIN CITY.GZ PUBLISH
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
python finalize.py PUBLISH WORK PUBLISH/final-hold-face-ids.json
python stitch-collinear.py PUBLISH WORK
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
python register-reconcile.py PUBLISH H12_REGISTER H11_CANDIDATE_NATIVE_COVERAGE
python prior-overlap.py PUBLISH WORKSPACE_ROOT
node --experimental-transform-types whole-owner-source.mjs MAIN_PIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
ND2_CONTEXT_LENSES='golden/square-from-above golden/masks inspection/residual-627' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
blender -b -t 2 --python render-model-pairs.py -- PUBLISH WORK
python compose-model-pairs.py PUBLISH WORK
```

The exact fit ledger, worker source guards, current register address identities, all authored and recorded camera poses, actual source and mask receipts and reusable build scripts are included.
