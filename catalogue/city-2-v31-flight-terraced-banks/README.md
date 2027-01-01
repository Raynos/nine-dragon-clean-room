# Nine Dragon City 2 / V3.1 — existing terraced banks 2640 + 2665

**Current main source pin:** `5d502e81f370f7e6b195d766661a28ebf1cf45f9`; packed city release 878defec SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Native stock cell extraction from the built, undressed and room-cut city, not a hand-made skyline. All models are candidate geometry for existing source fragments: no mounting, main branch modifications, collision, walks, near geometry, roofs, gameplay, or GPU claims.

## Real scope

The previous source owner queue showed both banks in `golden/train-bridge` (2,908 + 2,515 broad prior samples; earlier double-sided diagnostic, not the current front-side count). The current stock extraction matches **170 of 170 exact source owners**: 67 in group 2640, 103 in 2665. It independently joins active piece index, stable source ID, cell, native row, exact center, half extents, rotation, paint and cut state. All are admitted by current desktop and phone far rules, no cut/hull/inside/near-only owners. The 340 authored-eye-facing vertical surfaces are actual `Cells.make` geometry from 170 existing source fragments: 63 housing boxes / 126 far faces, 44 concrete boxes / 88 far faces, 63 real thin inter-storey slab boxes / 126 far faces. Every source fragment retains its original position and footprint.

Five genuinely different physical relief designs, not recolors or repeated instance counts:

| Existing source use | Relief | Fitted faces | Retained geometry faces | Pockets | Pocket area |
|---|---|---:|---:|---:|---:|
| West bank housing | Ribbed ceramic tenement, long recessed vertical spine with two inner ridge cheeks | 50 | 29 | 43 | 163.23 m² |
| East bank housing | Folded terracotta spandrel, diagonal plate folding between original household apertures | 76 | 30 | 36 | 135.46 m² |
| Concrete service shell | Nested ashlar coffer, concentric recessed shoulder and deep center | 66 | 66 | 105 | 559.25 m² |
| Base and foundation wall | Sloping cast-concrete return, canted crown then recessed lower chamfer | 22 | 22 | 22 | 672.35 m² |
| Original slab edge | Continuous horizontal terrace drip groove in the actual 0.5–0.6 m slab side | 126 | 126 | 126 | 450.34 m² |
| **Total** | **5 distinct GLB representatives + exact source-fit placements** | **340** | **273** | **332** | **1,980.64 m²** |

The opaque material study applies aged ceramic, terracotta, slate and neutral cast concrete to **3,920.87 m²** approximate opaque face field; this overlaps the geometry area and must not be added to it. Candidate geometry: 7,876 total triangles vs 680 stock, **+7,196 triangles / +154,885 nominal unpadded bytes**; analytic source float2 if stored per inserted vertex adds 37,592 bytes. No measured GPU cost. The constrained outer-plane technique reduces the original 20,228 triangle draft by 61%, keeps stock four cell-space corners byte-identical and has no extra outer-edge vertices. Each relief is entirely inward and restores continuous original per-window paint coordinate in the placement data.

## Source identity and window protection

Native current CityFronts + Passages matched 63 housing owners with 223 fronts, 1,186 raw/clipped bay records, 758 holes, 717 closed source view addresses, 512 attachments and 54 walk bays (these are archive counts on all source fronts, not unique models or remastered installed windows). Selected surfaces match 111 worker fronts; source projected guards include 376 actual hole-address identities, 235 fixture identities and 51 walk bays. Fifteen candidate house faces without exact worker alignment retain stock geometry. Native phase (64–79), nominal window seeds, coolers, shutters, balconies, pipes, washing and window bounce are protected. Paint16 and paint18 upright faces have opaque stock shaders; preserve slab top/bottom and any actual worker matches. Slot identities and closed guards remain source-exact. The proof uses a stock-color/procedural CPU proxy, not a claim of visual equivalence to the TSL production shader.

`independent-validation.json` proves 2,720 source world/local corner comparisons, 7,876 final triangles, 5,222 inward triangles, 2,366 independent physical guard rectangle separations and **336,411 protected proxy texels exactly unchanged**. All five GLBs have valid embedded texture and flattened geometric normals, and match the exact native source-fit representative arrays. Original geometry on other faces stays unchanged; guard-safe pockets use the real source plane and source normal basis, not a newly invented normal-derived household identity.

## Camera evidence

Three fresh software-z-buffered **FrontSide** stock/candidate comparisons (no rendered game, no clouds/district dressing/live lamps). Actual source Train Bridge eye, near/far selection and grid; the re-aimed lenses use that same eye with narrower FOV, explicitly marked inspection. Source terrain backfaces are culled; the previous outside-camera green wall error is not repeated.

| Camera | Current stock target-pixel count | RGB changed >= 8/255 | same-owner inward geometry | protected screen samples identical |
|---|---:|---:|---:|---:|
| Exact authored Train Bridge 960×600 | 6,852 | 2,933 (0.509% full frame) | 1,339 | 3,585 |
| Same eye, re-aim 2640, 1280×800 | 42,540 | 18,160 (1.773%) | 9,376 | 21,952 |
| Same eye, re-aim 2665, 1280×800 | 64,658 | 28,433 (2.777%) | 13,503 | 33,131 |

All three protected sets RGB bit-identical and geometry/lamp checks clear. No new or changed substantial RGB outside original-and-trial target union. All 273 geometrically admitted candidates remain after these three camera checks. The foundation family is physically source-fit but has zero same-owner inward geometry pixels in the three context lenses; no unsupported visibility claim. `03-inspection-bank-2665.jpg` is the clearest context photo. The actual foreground bridge occludes much of 2640; the masks identify what is being compared rather than claiming all the city changed.

## Reproduction

Use the actual current source pin, the named packed city release, Three 0.187 and Rapier/meshoptimizer import roots. The frozen queue and lenses are supplied. Import hooks load exact source dependencies, tracked in both source and worker receipts.

```sh
export CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
python build.py PUBLISH WORK PUBLISH
python retriangulate.py PUBLISH WORK
# material-receipt.json reports opaque and guard fields calculated by build.py
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
# For each lens: extract in scene mode; ND2_W=960 ND2_H=600 for actual authored lens, 1280x800 for inspection.
# Render stock, append-candidate.py, render trial with ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt.
python shade.py PUBLISH WORK
# Union all bad source geometry IDs from every source camera. The three current context lenses gave [].
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY.json
python validate.py PUBLISH WORK
```

The CPU candidate raster appends only exact native replacements at each original draw location. Do not mount the packed proxy textures as an actual production shader. Renderer needs analytic continuous native source coordinates, original source-plane position and normal for household ownership, exact far/near admission, safe resource allocation + live game GPU proof. `native-coordinate-handoff.json` includes integration constraints and buffer estimate.


## Isolated full-bank native model review (separate from context lenses)

`04-existing-banks-isolated-source-review.jpg` is a parallel actual source **group-only** render. It deliberately omits the actual foreground bridge and unrelated city features to inspect each existing native bank's complete source silhouette, slab spacing and facade fields. Same actual Train Bridge world eye, new narrow target and FOV, original positions and all six original source faces. It is not gameplay, not an in-world screenshot and not a new skyline.

Group 2640 includes its 67 complete original native boxes (804 original scene triangles), group 2665 its 103 complete original native boxes (1,236 original scene triangles). Matched 800×1000 stock/candidate source pairs: **116,222 / 99,468** visibly changed pixels, **68,336 / 51,051** same-owner inward geometry samples, all **101,583 / 124,930** protected pixels exactly unchanged. These counts are model-inspection pixels only, not full-city screen impact. Run extract in bank mode with supplied isolated lenses, same raster procedure, then `bank-review.py` and `compose-bank-review.py`. Both isolated source checks retained the same final geometry, no additional holds.
