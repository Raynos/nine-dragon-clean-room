# Existing terrace and apartment banks — City 2 V3.1 Hour 11

Pinned game main `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`; actual native city release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior verified art `d1aac27845bc2ae3e56907731877351ca0425def`, exact H10 residual source queue. **These are source-fitted candidate GLBs and inward face replacement geometry, not installed in the game.** No new buildings or real openings. No changes to game main, gameplay, collision, traversal, stock near coverage, or horizontal roofs/undersides.

## Exact source fit and geometric output

31 exact previously uncovered native rows selected from source groups 5059, 2675, 1965 and 2683. One horizontal-only source row in 2675 remains stock; no prior candidate/hold overlap. All 31 current source signatures uniquely matched exact stable IDs, native cell/center/half extents/rotation/paint and reconstructed stock mesh SHA, with no nth/index drift at this pin. 124 full desktop **and phone** native upright source faces / 30 stable original source pieces across seven cells, exact stock local corners, normals and paint verified using full `Cells.make`. There were no whole-row boundary-squeeze holds. 28 physical source fragments (27 stable place IDs) received actual geometry; 29 fragments received geometry and/or proxy material; 2 entirely held.

| Genuine model topology | Mapped source faces | Relief faces | Independent inset pockets | Inset footprint m² | Candidate triangles |
|---|---:|---:|---:|---:|---:|
| Finned cantilever edge (double bevel, folded horizontal channel) | 24 | 16 | 42 | 491.79 | 1,056 |
| Deep drip transfer edge (three shallow steps into an offset throat) | 20 | 20 | 20 | 48.38 | 680 |
| Faceted tenement pier (intersecting angular axial flutes) | 52 | 22 | 102 | 297.78 | 2,540 |
| Banded western housing pilaster (nested tapered steps with a shallow folded center) | 20 | 11 | 20 | 67.93 | 720 |
| Bevelled east tower spandrel (diamond shoulder and deep inset) | 8 | 6 | 33 | 106.16 | 874 |
| **Total** | **124** | **75** | **217** | **1,012.04** | **5,870** |

Five **actual independently parsed representative GLBs**, not five color variations; exact placement meshes for every corresponding fit in `placements.json.gz`. 618 representative GLB triangles, five different binary and normalized geometry hashes, no repeated-index/degenerate triangles, valid unit normals/winding; no normalized topology duplicate against 286 previously hashed review models. Actual source replacement adds 5,622 triangles versus 248 vertical stock triangles. First-pass screen trial found subpixel protected first-hit geometry changes on two 2675 faces (IDs 113 and 115), so they are exact stock geometry in the frozen candidate. The rest of the outer profile stays exactly within existing source extent.

## Exact address and guard preservation

Current native CityFronts/Passages worker archive independently re-executed (621 pinned source dependencies) and cross-joined to all 22 current private-view register shards. 17 of 19 expected phase/paint80 workers matched, 51 actual fronts, 617 hole guards, 572 fixtures, 36 walk bays. All **595 existing closed window/balcony identities matched exact current address geometry**, all 595 were absent from the H10 cumulative closed-guard set; 22 additional nonclosed apertures remain guarded. None of these are new/replaced window models. 25 individual source faces without a matching worker plane remain stock. Every inward triangle stays within original physical rectangle and continuous union of phase-correct nominal and actual worker opening, bounce, shutter, hood, pipe, cut, walk and hung fixture bounds. 571,529 exact protected proxy texture samples remain unchanged; 274,008 actual changed opaque samples correspond to 2,776.17 m² changed opaque proxy footprint (possibly overlapping relief footprint). All near, stock roof, collision and window/room identity remain authoritative.

## Proof and limitations

Same-camera, same stock native geometry CPU software raster before/after. Isolated source inspection re-aims a real recorded archive eye to the exact source group while preserving all original admitted group geometry; unrelated city omitted. Full native source context uses the original recorded camera quaternion/roll, stock geometry and conservative original runtime near/card/skyline guard flags. This is **not gameplay**, does not use native live GPU materials, dynamics, lighting or dressed districts. The full-context aesthetic delta can be modest; isolated matched groups give a clearer view of actual geometry. Native shader phase and original source plane retained for proposed integration; do not quantize newly inserted vertices into uint8 phase coordinates. Preserve exact source native keys, original roof/floor, openings, fixture identity, collision and near geometry. Before use, verify live engine admission and performance on actual GPU host.

### Final matched camera results
All seven final A/B source frames passed. Pixel counts below are per frame; they are not distinct physical addresses or screen gains in live gameplay.

| Actual lens / exact group | Significant RGB changes ≥8/255 | Physical depth-shift samples | Protected bits exact |
|---|---:|---:|---:|
| inspection/residual-5059 | 3,254 | 2,947 | 12,152 |
| inspection/residual-1965 | 8,595 | 8,747 | 75,768 |
| inspection/residual-2675 | 5,139 | 0 | 37,455 |
| inspection/residual-2683 | 615 | 3,261 | 60,824 |
| archive/wide-2000ms | 580 | 362 | 3,405 |
| harbour/wide-1500ms | 194 | 107 | 2,272 |
| harbour/wide-6000ms | 115 | 63 | 953 |


2675's source inspection camera only sees material after two unsafe camera-tested façade sides were held; the retained geometry is on the other admitted source sides. The world-framed difference is modest, so the isolated 1965 bank shot is the most informative physical improvement comparison. All images are newly generated using the final frozen candidate and are not older progress photos.

## Reproduction (pinned source and exact city release)
Node24 transform-types, compatible Three.js/Rapier/meshoptimizer, Python NumPy/SciPy/Pillow and C++17. Set `CITY2_THREE_DIR`, `CITY2_NODE_MODULES` to shared installed dependency paths:
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types phone-boundary.mjs MAIN_PIN CITY.GZ PUBLISH/native-faces.json.gz PUBLISH/phone-boundary-receipt.json
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES='archive/wide-2000ms harbour/wide-1500ms harbour/wide-6000ms' bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
# Aggregate actual initial screen failure IDs: [113,115].
printf '[113,115]' > WORK/held.json
python finalize.py PUBLISH WORK WORK/held.json
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
# Re-run both preview commands on frozen candidate, then compose:
python compose-bank-review.py PUBLISH WORK
python register-reconcile.py PUBLISH CURRENT_REGISTER H10_CUMULATIVE_COVERAGE_JSON_GZ
python verify-glbs.py REPOSITORY_WORKSPACE_ROOT
```

The final fit, register guard, source, independent GLB validation, phone boundary, native placement, and matched image receipts are included. This art handoff is cleanly isolated on the art branch, awaiting an actual live integration test.
