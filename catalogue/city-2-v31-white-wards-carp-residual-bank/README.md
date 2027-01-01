# City 2 V3.1 – White Wards residual façade bank from Golden Carp, hour 12

**Six distinct complete, closed GLB candidates**, fitted to actual existing group 4931 source owners. This is the *next residual set*, not duplication of the earlier spiral review, new skyline massing or standalone buildings. Main pin `3770d6fb25b4782e8dafec6c715f1bead824e91c`, native city release `878defec`, release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior verified art `5a796906cf29f43c5c089a894a79af011ff0dcf8`, `nine-dragon-catalogue/city-2-v31-hour11-review/ranked-remaining-33-lens-owners.json.gz`.

## Exact current source scope
- 155 previously uncovered stable row identities (155 unique pieces) match current native physical cell, center, OBB, rotation, paint, native mesh hash, row and current piece index exactly; zero source drift or prior mapped/held overlap. 41 previous explicit source placement ledgers rechecked with zero overlap. The prior lens rank sampled 53,242 clear FAR samples on these owners (rank visibility, not number of candidate changed pixels).
- 620 stock upright faces across 155 existing owners, 9 source cells. All 155 owners matched stock full `Cells.make` arrays in both desktop and phone FAR admissions: **310** complete position, normal, paint and relative-index matches. 3,110.133 m² original stock upper walking surface and all original upper/lower triangles unchanged. Near, collision, roof, owner identity, and egress remain stock.
- 145 of 145 expected worker-facing owners exactly matched current packed CityFronts and Passages. 336 worker fronts, 2,706 raw and clipped bays; 1,547 actual aperture guards including **1,540 closed window/balcony addresses** and seven open holes, 782 fixture records, 12 walk bays. All actual transformed physical guards unioned with the native nominal aperture, washing, pipe, hood, fixture and bounce rectangles. **1,318,776 guarded texels identical to stock**. No windows remastered or new windows created; stock addresses and lamps preserved.
- 155 actual opaque material-proxy/geometry candidates, including 131 unique owners with genuine geometry and 24 material-only owners. Faces without matching source worker planes (244 faces) remain stock. Eight screen-sensitive geometry faces reverted entirely to the original source plane. 51 exact collinear rim edge cases conformed without new positions/depths/UVs.
- Final 283 geometry faces, **582 inward recess pockets spanning 2,171.710 m²**, 16,316 final candidate upright triangles vs 1,240 stock (+15,076). Changed opaque material proxy surface ~6,188.125 m² (overlap with geometry; not additive). All candidate surfaces inside source OBB with exactly the four original physical native corners and no perimeter subdivisions.

## Complete models

| GLB | Actual source purpose | Triangles |
| --- | --- | ---: |
| 01 cambered deck edge | Existing hanging deck's cambered two-step drainage ribbon and inner return | 404 |
| 02 pier chevron web | Existing broad opaque pier with angled deep web and chevron load relief | 92 |
| 03 partywall long flute | Existing thin phase80 wall: split asymmetrical vertical channel and return | 108 |
| 04 upper terrace spandrel | Existing broad tall phase80 terrace face, stepped six-sided cross-rib inset | 180 |
| 05 lower plinth courses | Existing shorter phase80 banks with staggered opaque drainage course rebates | 252 |
| 06 house bay lozenge | Existing phase64–79 occupied homes, chamfered guard-gap lozenge field | 252 |

Each actual GLB is a *complete representative source owner*, not a floating front, separate prop or recolor. All six independently validated, 1,288 total triangles, unique binary and normalized geometry hashes, welded edge incidence two/Euler two, finite unit aligned normals, complete upper/lower stock faces and source fit vertex positions. Per-owner meshes world-axis centered around the source center: do not apply source rotation twice. Native exact varied fit arrays for all 155 selected owners are separate from the six marketed designs.

## Source camera regression
- `01-golden-carp-existing-banks.jpg`: prior authored Golden Carp route camera replayed against current actual native Cells geometry; 42,734 stock first-hit target pixels. **6,622 changed frame RGB samples** ≥8/255, 4,749 physical inward samples, 29,033 protected RGB/geometry/lamp samples bit-exact. Actual change 1.15% of entire 960×600 frame.
- `01-tea-hill-existing-banks.jpg`: matched prior authored Tea Hill camera replayed at current source geometry; 9,590 target stock pixels. **1,561 changed RGB samples**, 623 physical inward samples, 6,839 original protected samples bit-exact; 0.27% of entire frame.
- `03-existing-residual-4931-matched.jpg`: same authored Golden Carp camera, exact group isolated without unrelated city. **10,788 changed RGB**, 7,916 actual physical geometry samples, 47,124 protected original screen samples bit-exact. High-resolution 2,400px matched full and source-detail layout.

The two optional model QA boards, `04-ward-model-families-01.jpg` and `04-ward-model-families-02.jpg`, show all six actual complete stock versus candidate source owner meshes in matched isolated 960×540 CPU Cycles cameras at 60 samples. These are FAR model prototypes with simplified paint, not close-up production assets.

All three *final* CPU source comparisons pass zero aperture/geometry/RGB/lamp guard differences. These are current-model/simplified stock paint and light proxies; not screenshots from a live GPU or gameplay, no actor, dynamic dressing, weather, actual procedural shader or post-process. Changes in curved bank are deliberately modest from afar, do not cover the giant plain towers behind it. Existing PS5/art quality is NOT certified; verify on a game-capable renderer before promotion.

## Native handoff
Geometry remains an opt-in candidate only. No changes to main, game renderer, stock placement, near, worker, upper walking surfaces, collision or egress. Match whole owner identity, current exact physical source, and native hash before installation. Preserve current dynamic near/FAR, cover, phone tier and district rules. Reconstruct actual original continuous no/across and world source-plane normal/position for original native shader household/phase and lamp identity, not rounded byte coordinates. Geometry normal affects physical relief lighting only. The native-coordinate receipt contains an unpadded storage lower bound, not runtime capacity/performance. Use exact current source and recheck full cell byte validation after main changes.

### Reproduction
Run from pinned source with accurate release blob, Node24, Three0.187.0/Rapier0.21.0/meshoptimizer1.1.1, Python/PIL/NumPy/SciPy; optional Blender model studio.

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
node --experimental-transform-types whole-owner-source.mjs MAIN_PIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
ND2_CONTEXT_LENSES='zone/golden-carp golden/tea-hill inspection/residual-4931' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
# optional same-camera model pairs:
blender -b -t 2 --python render-model-pairs.py -- PUBLISH WORK
python compose-model-pairs.py PUBLISH WORK
```
