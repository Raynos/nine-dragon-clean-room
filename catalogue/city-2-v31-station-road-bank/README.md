# Station Road / existing south-east 5062 bank

**Current source:** main `5d502e81f370f7e6b195d766661a28ebf1cf45f9`. Packed city release `878defec`, SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Existing group bank, not an imaginary skyline, installed city modification or gameplay image. Camera eye comes from the authored station-road route mark, re-aimed at the center of the actual group; the shot direction is not the original authored direction. Native source cell geometry, FrontSide triangle projection and approximate source paint/window lighting are used. No GPU or dynamic dressers available.

![Wide native source camera](01-5062-station-road-native-lens.jpg)

![Higher-density native source portrait inspection](02-5062-station-road-native-detail.jpg)

## Exact source coverage

The 810 raw group rows (672 stock desktop FAR) all matched current source signature: cell, source row, active piece index, actual center and half extents, rotation, paint and cut-original data. Of the stock FAR+phone set, 1,110 candidate initial faces were extracted across 348 pieces, with actual combined cell corner arrays verified. Final selected 966 vertical faces across 276 distinct stable source pieces. The remainder includes sloped stair guard bars, tiny endcaps and held stock fragments, not a claim of remastering every fragment. The 74 actual selected phase/home and paint80 return owners all match current CityFronts, with 219 matching fronts, 957 current clipped worker bays, 512 closed clipped apertures; actual raw and clipped holes, fixtures, walks and passage cuts are preserved alongside nominal source-painted aperture guards.

## Five genuine architectural systems (5 GLBs, not instances or LOD count)

| Family | Existing source faces | Relief faces | Recess pockets | Relief area |
| --- | ---: | ---: | ---: | ---: |
| 01 bronze balcony guard cassette, shallow folded safety panel | 138 | 138 | 138 | 155.85 m² |
| 02 cast core pilaster, long concave shear rib | 448 | 264 | 296 | 1,254.69 m² |
| 03 transfer slab cornice, stepped recessed drip lip | 84 | 76 | 76 | 215.50 m² |
| 04 phase-coded apartment ashlar coffer, inset two-level shoulder and central slope | 232 | 60 | 94 | 286.43 m² |
| 05 paint80 service return, canted lower spandrel | 64 | 42 | 209 | 565.32 m² |
| **Total** | **966** | **580** | **813** | **2,477.80 m²** |

5,883.33 m² opaque material field (overlaps relief; not additive). Stock source floor and window phase preserved, no new lights or imaginary balcony windows. Four corners of each edited face remain byte-identical to native cell-local coordinates. Constrained Earcut topology + shared hole rims reduces 45,170 initial strip triangles to 18,938, +17,006 over exact stock 1,932 planes. 366,598 unpadded geometry bytes delta; an additional 86,992 bytes if source float2 UV is stored per vertex. Not actual GPU allocation. Every depth displacement inward and inside actual source OBB. No roof, near, physics, traversal, door, worker aperture, household or gameplay changes.

Independent validation checks all 966 source signatures, 7,728 source corner comparisons, 20,269 independent continuous pocket/guard rectangle comparisons, 12,230 inward triangles, 294,972 exact protected proxy texels, all GLB buffers/triangles/normals/embedded review texture and exemplar hashes. 371,296 continuous triangle/guard tests in constrained build. Five different profile topologies; five SHA-unique actual face GLBs. The full source-fitted mesh arrays are the integration handoff, not a substitute asset pack. Before mounting, reconstruct continuous source UV from original plane and phase, preserve original source normals for household/paint identity, introduce the new geometric normal for shading only, and test actual far admission, native TSL window protection, Whole capacity and real graphics performance.

## FrontSide matched comparison

Source playable station-road eye [181.3378709417951, 252.509484998911, 27.214683350466416], look at [236,292,174], vertical FOV44; 19 actual source frustum cells and 188,445 stock triangles. The 960×600 wide view gives 12,518 visible target source pixels / 254 owner faces; 5,699 changed ≥8/255 (0.989% full frame), 2,864 same-owner geometry changes; 6,489 protected source first hits RGB byte-exact. A new 800×1200 portrait source-eye inspection preserves the vertical FOV, narrows horizontal crop and has 50,025 visible source target pixels / 261 owner faces; 22,888 changed RGB ≥8/255 (2.384% frame), 11,829 same-owner geometry samples; 25,832 protected samples RGB byte exact. All five designs have verified geometry hits in both views. No protected geometry or lamp mismatch; zero significant out-of-owner changes. Candidate holds zero because both views pass the guard. The screen comparisons are source-native CPU geometry and stock paint/window diagnostic, not live gameplay, GPU materials, atmosphere, stylized camera render or game-ready proof.

## Reproduction

Use Node 24 transform types and actual current source checkout, original packed city, Three.js 0.187 and native Rapier/meshoptimizer. Python numpy/scipy/Pillow. Candidate archive includes exact source input queue. Original source camera reaim poses in `reaim-lenses.json`; current source camera receipts show pose, W/H and frustum. Scripts use temporary `work`; no raw raster buffers published.

```sh
export CITY2_THREE_DIR=/path/to/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/group5062-source-queue.json.gz PUBLISH/reaim-lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/group5062-source-queue.json.gz
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK UNUSED_PREVIOUS_RANK
python retriangulate.py PUBLISH WORK
ND2_W=960 ND2_H=600 node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/group5062-source-queue.json.gz PUBLISH/reaim-lenses.json camera zone/station-road/5062-reaim
python append-candidate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
WORK/raster WORK/scene.bin WORK/stock.bin 960 600 181.3378709417951 252.509484998911 27.214683350466416 236 292 174 44
ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 960 600 181.3378709417951 252.509484998911 27.214683350466416 236 292 174 44
python shade.py PUBLISH WORK
# For portrait rerun exact source-eye scene raster at 800x1200 and replace WORK/camera.json with supplied portrait camera receipt, then:
python shade-portrait.py PUBLISH WORK
python finalize.py PUBLISH WORK WORK/bad-geometry-ids.json
python validate.py PUBLISH WORK
```

Final mesh, source coordinate handoff, exact current source receipts/hashes, worker guard archive and both software visibility proof receipts are included. Candidate only, no renderer feature flag or installation yet.
