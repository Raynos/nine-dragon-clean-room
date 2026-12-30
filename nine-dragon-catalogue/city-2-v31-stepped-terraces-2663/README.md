# Nine Dragon V3.1 — existing stepped terrace bank 2663

Pinned current main: `1b237f686e71caf396917d14fcdac81e65257424`, source release 878defec (verified SHA-256 in native source receipt). **Art candidate only.** No installed gameplay, physics, close look, collision, roofs, source footprints, new skyline or speculative standalone buildings. All visual evidence is offline native CPU comparison, not live game.

Group 2663 is an actual tall stepped residential bank on the city rim. Earlier recorded-camera source audit identifies 4,973 clean distant wall samples across 32 visible owner keys. This candidate fits **44 exact current native FAR + phone stock rows / 44 stable piece IDs**, retaining all existing footprints. Source queue identity uses cell, row, active piece index, stable ID, exact rotation, center, half extents, paint, cut and admission.

## Five original source-fitted models

| Genuine geometry profile | Actual vertical faces | Final relief faces | Recess pockets | Relief m² |
|---|---:|---:|---:|---:|
| Stepped anchor plinth (beveled load panel) | 6 | 6 | 6 | 198.97 |
| Narrow blind service pilaster (broad flat-bottom U channel) | 18 | 18 | 18 | 144.98 |
| Canted horizontal slab drip edge (two-point asymmetric trough) | 32 | 32 | 32 | 133.02 |
| Tall living-shell opaque court shoulders (central apex coffer) | 14 | 7 | 17 | 48.92 |
| Splayed opaque upper-shell cheek (two skew bevel rings with center) | 18 | 12 | 19 | 40.52 |
| **Total** | **88** | **75** | **92** | **566.41** |

Five actual source-fit exemplar GLBs; fitted full face geometry supplied as constrained native placements. +2,034 outward triangles, 1,216.95 m² opaque material proxy tested separately (overlaps relief, not additive). Each distinct GLB uses actual native source-face dimensions, separate genuine geometry profile, and texture-proxy guards; no counting repeated placements or recolors as models.

**Critical outer-city guard**: `Cells.make()` squeezes some outside-cell vertices after `joinMesh()`. Exact per-box raw local vertices are not sufficient: actual full stock cell mesh positions, normal and paint bytes were compared at each source owner index. 16 upright faces have changed stock corners from this squeeze and were held unchanged. Source-facing upright faces with unchanged four native local corners only were admitted. The isolated whole bank is extracted from the exact stock Cells.make slices including squeezed/held faces, not unconstrained per-box reconstruction.

**Window/worker guard**: all 44 source pieces audited against actual current packed CityFronts and Passages. 16 housing phase owners matched 64 worker fronts, 616 clip/raw bays, 425 hole records, **414 closed window/balcony identities**, 279 hung fixtures and 18 walk bays. All 32 selected housing exterior faces match actual projected worker fronts; continuous exact raw / clipped hole, fixture, walk bay and nominal native phase bounce union protected. 111,204 protected texture-proxy texels byte identical. Independently constrained physical recess rectangles avoid all actual/nominal guards; no alteration to household identity. Four source-camera-sensitive faces (IDs24/25/34/76) retained exact original stock plane, including the first tall phase64 profiles; the tall coffer family was fitted to other genuinely tall actual source shells to avoid padding or false model count. Each new constrained outer face retains the exact four local corners, no outer edge subdivision. Preserve original normal/position/lot and coordinate endpoints in any future integration, use analytic continuous fractional source coordinate (not rounded uint8 vertex coord).

## Matched native review

Current stock Cells geometry, actual prior recorded eye/quaternion/roll. Software FrontSide matched A/B native source projection at 960×600; not an exact archived gameplay frame. No dynamic dressing, district covers, weather, near-worker replacement or GPU/post-processing claim. Candidate eligibility additionally filters source near cells at the actual camera, and only appends admitted source faces. Original recorded source audit showed no potential covers/near hits on the group 2663 target observations.

| Lens | Stock target visible | RGB changed ≥ 8/255 | Inward geometry samples | Protected pixels byte exact |
|---|---:|---:|---:|---:|
| Recorded archive/wide-4000ms | 3,563 | 1,434 | 789 | 1,599 |
| Recorded archive/dive-9000ms | 2,126 | 813 | 412 | 1,023 |
| Isolated entire actual bank, same wide eye reaimed (720×900) |148,482|58,943|40,282|68,926|

All final guarded screen geometry, lamp and RGB comparisons exact, no substantial changes outside target-owner union. Original stock held geometry left untouched. Isolated proof shows whole existing source bank, not invented structure; surrounding city omitted intentionally to inspect source fitted bank. Physical slab top/floor, collisions, resident address seeds and source positions unchanged. Three fresh comparison images, with best legibility in `03-whole-existing-terrace-bank-2663.jpg`.

## Reproduce

Set `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` to the current Three source and required dependencies and pin current source. Actual binary city release must match source SHA in native.mjs. From any working directory, use absolute paths P (publish) W (temporary work) PIN, CITY. Use source pinned package scripts with arguments:

```sh
node --experimental-transform-types "$P/extract.mjs" "$PIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" faces
node --experimental-transform-types "$P/worker-guards.mjs" "$PIN" "$CITY" "$P" "$P/source-owner-queue.json.gz"
python "$P/build.py" "$P" "$W" "$P"
python "$P/retriangulate.py" "$P" "$W"
python "$P/finalize.py" "$P" "$W" "$P/final-holds.json"
python "$P/validate.py" "$P" "$W"
c++ -O3 -std=c++17 "$P/raster-in-place.cpp" -o "$W/raster"
# For each recorded lens (actual source eye/quat/up supplied), regenerate native geometry:
node --experimental-transform-types "$P/extract.mjs" "$PIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" scene archive/wide-4000ms
python "$P/append-candidate.py" "$P" "$W"
python "$P/render.py" "$P" "$W"
python "$P/shade.py" "$P" "$W"
# For actual group-only model review:
ND2_W=720 ND2_H=900 node --experimental-transform-types "$P/extract.mjs" "$PIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" bank inspection/bank-2663
python "$P/append-candidate.py" "$P" "$W"
python "$P/render.py" "$P" "$W"
python "$P/bank-review.py" "$P" "$W"
python "$P/compose-bank-review.py" "$P" "$W"
```

Do not deploy until actual current renderer validates renderer admission, performance, phase/address identity and live frame quality; the CPU material proxy isn't production TSL shading. All source provenance and raw/actual protected geometry verification receipts in this package.
