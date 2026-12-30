# White Wards – existing spiral architecture, hour 11 / City 2 V3.1

**Six distinct complete, closed GLBs** fit real game source geometry (not new towers or standalone skyline). Pinned main `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`, native city release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior exact residual ranking and verified art: `d1aac27845bc2ae3e56907731877351ca0425def` / `nine-dragon-catalogue/city-2-v31-hour10-review`. No changes to main, live renderer, gameplay, near, collision or original horizontal surfaces.

## Source coverage

* 165 actual residual group 4931 rows in the prior 21-camera queue (22,755 clear FAR first-hit samples). One non-box arch and ten previously material-only candidate owners are **held excluded**, never overwritten. All 154 remaining rows (21,141 previously visible FAR samples, not claimed changed pixels) independently rejoined the current stock stable piece identity, full physical cell, OBB, rotation, paint and exact native mesh hash. No current row/index moves in this batch; never use a historical row number alone. 33 prior exact geometry placement manifest arrays were checked with **zero source stable-piece/cell/native mesh signature overlaps**.
* 154 stock owners x 4 upright faces = 616 current native faces. All 154 stock pieces checked against the actual combined current `Cells.make` on desktop and phone: **308 complete position, normal, paint and owner-relative index byte-array matches**, including the two original horizontal faces per owner and 6,548.826 m² stock upper surface. Boundary/collision/near/roof and worker aperture identities preserved.
* 144 existing owners have meaningful opaque proxy or geometric changes; 133 have actual geometry, ten held entirely stock by unmatched worker. 450 final geometry faces; 1,168 independent inward recesses covering **5,599.037 m²**; 9,089.669 m² changed opaque material-proxy footprint (overlaps recess area, not an extra area count); 548,945 protected material texels exactly stock.
* Current packed CityFronts + native Passages masks: **38 of 48** expected housing/backwall owners matched, 112 actual worker fronts, 397 stock aperture guards incl. **386 closed window/balcony addresses**, 193 fixture records, 15 walk bay guards. Unmatched faces stay stock; no new openings or change in window identity. Nominal stock phase and current physical worker aperture/fixture/bay union both reserved.
* Two initial geometry face samples vetoed in actual source frame (faces 315 and 337); reverted to exact original source plane. Further complete closed-model QA found collinear planar bridges along aligned disjoint pocket rims: conformed 226 source faces through 1,144 net triangle splits (and mathematically zero-area UV bridge triangles removed), using **existing source-fit vertices only**. All 616 fitted face meshes now have internal edges incidence two and exactly four original outer stock edges; actual geometry positions/depths/UVs preserved, all guard triangles and exact source corners reverified. Final 26,942 candidate upright triangles vs 1,232 stock (+25,710); top/bottom remain stock. These are model geometry and storage lower bound, not measured game GPU performance.

## Actual six whole-owner designs

| Actual geometry system | Source face scope | Purpose |
| --- | ---: | --- |
| 01 Spiral arc transfer rim | 204 | Segmented deep tapered coffer pockets on existing helical transfer slab vertical edges. |
| 02 Wing landing drain nose | 20 | Distinct short stepped drainage-nose pockets on actual smaller wing slabs. |
| 03 Ward segment pilaster | 192 | Existing narrow tall support faces, faceted three-node structural spine. |
| 04 Ward return buttress | 8 | Existing broad returns, nested folded chamber and retained cheeks. |
| 05 Ward blindback rhythm | 92 | Actual guarded phase80 walls, asymmetric nested twin folds. |
| 06 Ward phase octagonal spandrel | 100 | Existing phase-correct homes, true eight-sided deep chamfered spandrels within safe opaque guard gaps. |

Each published GLB is a **complete representative original source owner**, with all four fitted upright faces and both exact stock horizontal faces, not one floating flat facade file. Six independently decoded GLBs: 1,552 exported triangles total, all unique binary and normalized topology hashes, welded manifold incidence two and Euler characteristic two, finite unit normals with positive face winding, exact original upper and lower triangles. Per-owner mesh coordinates world-axis centered around the specified source center; do not double-apply source rotation. Actual exact varied fits for all 154 rows supplied as separate placement ledger (not 154 marketed models or remastered windows). The initial single-face exemplars were QA intermediates only, not separately published models.

## Fresh matched current source review

* `01-spiral-down-existing-banks.jpg`: exact authored golden/spiral-down source eye and pose, current stock base meshes vs candidate. **2,070** frame RGB samples changed ≥8/255; 1,107 actual physical inward geometry samples; 1,997 original protected samples bit-exact. 169 target faces visible; top surfaces are deliberately unchanged. Full-context visible change modest (0.359% of the entire 960×600 frame).
* `03-existing-residual-4931-matched.jpg`: same actual authored source eye re-aimed toward exact 4931 spiral target bank, unrelated city omitted. **7,264** RGB samples changed; 3,903 actual inward geometry samples; 7,810 protected bit-exact. Same stock and candidate camera and native group positions.
* `01-wide-4000ms-existing-banks.jpg`: actual previous archive camera trace replayed current native geometry. 105 changed RGB /161 physical geometry /98 protected samples exact.
* Model family boards `04-ward-model-families-01.jpg` and `04-ward-model-families-02.jpg`: before vs after six actual closed source owner GLBs, isolated same orthographic CPU Cycles model camera and lighting (40 samples). These render actual current geometry and material proxy, not a concept image or gameplay frame.

All three final matched native model/CPU comparisons passed **zero** protected geometry, RGB or lamp mismatches. Native source comparison intentionally excludes live dynamic dressing, actual GPU procedural material/lighting, gameplay, actors, post-processing, and runtime admission; these are exact current source model comparisons only. The huge untouched horizontal walking surfaces dominate the down-spiral view, explaining modest frame-wide visual delta; do not claim wholesale remaster. A separate carefully tested far-only material pass for those actual horizontal surfaces might be worthwhile, preserving collidable walk plane and native near texture.

## Handoff/reproduction

Actual full stock source geometry and matched exact placements, primitive hash receipts, guarded source data, source coordinate reconstruction instructions and all code included. Do not enable by default. Use exact current source admission (stable identity/cell/full physical source/hash; dynamic whole-owner cover/near/phone/FAR gate), retain all original near, collision, worker front and roof surfaces. New facade interior points need analytic original source phase/no/across coordinates and original source-plane normal; never integer-quantize new vertices to incorrect household address.

From pinned repository with release blob and Node24/Three0.187.0/Rapier0.21.0/meshoptimizer1.1.1, Python Numpy/SciPy/Pillow and optional Blender:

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
# final held IDs from source camera regression tests:
python finalize.py PUBLISH WORK PUBLISH/final-hold-face-ids.json
python stitch-collinear.py PUBLISH WORK
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
node --experimental-transform-types whole-owner-source.mjs MAIN_PIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
ND2_CONTEXT_LENSES='golden/spiral-down inspection/residual-4931 archive/wide-4000ms' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
blender -b -t 2 --python render-model-pairs.py -- PUBLISH WORK
python compose-model-pairs.py PUBLISH WORK
```

The guard-safe actual geometry and CPU evidence remain candidate handoff; no default installation or game GPU QA. Any future current source pin change requires source physical/hash and full cell-byte revalidation before integration.
