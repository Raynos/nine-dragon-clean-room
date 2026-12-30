# Group 894 — existing outer-city / Sparrow–Bird Market terraces, hour 13 / City 2 V3.1

Seven distinct, complete, source-fitted closed GLB designs for the actual existing far-city housing/backwall architecture. No new skyline building or stand-alone decorative props. Current source pin `31efbefbd4b70bad48fa5f8c984d63ebd2ba676f`; packed release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`; prior H12 exact uncovered 33-source-lens queue published in art commit `5d3dfdac4bd357aeb488c5346558bc48ca65bff9`. The current source group 894 catalogue contains 126 total existing housing blocks and 955 stock window/balcony views: 42 Sparrow Town, 14 Bird Market, 20 Lampless Lane, 3 Drowned Market and 47 unassigned housing identities. This is a partial exact source-fit worker-conditional cohort; opaque structural residuals are handled separately.

## Source checks and coverage

- Exactly 117 prior residual **conditional worker guard** source rows with 117 distinct stable pieces independently rejoined current physical cell/center/extents/rotation, original phase and exact native mesh hash; no row/index drift. All 117 whole-source active FAR owners have no extra unmatched source fragment. 51 prior exact placement arrays checked with no stable source/cell/native mesh signature overlap.
- 468 exact original upright faces, original upper and lower geometry unchanged. All 117 owners independently checked against the actual complete current `Cells.make` desktop and phone positions, packed normals, paint and owner-relative indices: 234 exact full byte-array matches across 4 cell/tier meshes. 2,296.635 m² actual original upper area retained.
- All 117 worker owners match 420 captured actual current packed fronts. 645 original aperture guards, including 617 closed window/balcony register address identities independently matched to all 22 current register shards and zero prior guard overlap; 28 other apertures, 465 hanging fixtures and 47 walk bays. The remaining non-worker-represented 48 vertical faces stay stock. Actual original phase64/66/68/70/80 and stock window, lamp, bounce, fixture and walk guards remain source.
- 111 owners have a masked opaque material or geometry candidate, 88 have actual geometry and six remain entirely stock. Final geometry has 219 inward relief faces, 481 pockets, covering 1,305.527 m². 924,324 protected stock material texels exactly unchanged; 9,799 independently projected pocket guard rectangle checks; 9,468 inward triangles verified. Two high-resolution source screen-sensitive faces reverted exact original stock plane. The 31 faces with collinear bridge T junctions were conformed with 70 net splits and no changed positions. Final upright geometry 13,290 triangles versus 936 stock: +12,354. Render-only geometry estimates, not live GPU performance.

## Seven complete representative model families

| Model | Fit on actual source |
|---|---|
| 01-outer-terrace-low-spined-backwall | Source paint80 lower tier, faceted asymmetric vertical spine |
| 02-outer-terrace-upper-buttress | Source paint80 upper tier, nested folded buttress chambers |
| 03-outer-top-deep-diamond-spandrel | Top phase64 shell, stepped diamond web spandrels |
| 04-outer-lower-raked-transverse-band | Lower/middle phase64 homes, raked transverse coffer pockets |
| 05-outer-phase68-double-bay-cassette | Phase68 homes, paired offset folded chambers |
| 06-outer-phase66-offset-drain-chamber | Phase66 homes, recessed nested drain chambers |
| 07-outer-phase70-octagonal-pier | Phase70 homes, beveled octagonal recessed pier fields |

Each of seven GLBs represents one complete exact original source owner, 1,350 total exported triangles, six embedded material primitives per file; complete actual fitted shape on all four upright original faces and exact top and bottom triangles. All binary and normalized topology hashes distinct, source fit positions independently exact, finite unit normals with positive winding, no degenerates, closed welded manifold edge incidence two and Euler characteristic two. Source-centered world-axis geometry and original source identities supplied. No game or main changes.

## Matched source image evidence

Current native source context on the exact existing authored golden/whole-city camera, plus an isolated complete existing group-894 bank from the same original authored source eye re-aimed toward [198,88,221] at narrower 12° FOV. The latter intentionally omits unrelated city geometry, and neither image depicts live gameplay. Actual geometry, original CPU-proxy phase and worker protected masks are the same camera and stock comparison; game GPU procedural materials, active district dressing, motion and collision are not portrayed. Matched isolated complete GLB model pairs use the same source dimensions, camera and CPU lighting.

- Exact authored whole-city: 641 RGB samples changed ≥8/255, 262 actual inward depth samples, 3,776 protected original samples bit-exact, and 1,018,263 outside-target-union original positions/RGB bit-exact. Actual target area 5,737 pixels; deliberately modest 0.063% of 1,024,000 total pixels, not a citywide visual improvement claim.
- Isolated same-eye source-bank detail: 10,440 changed RGB samples, 6,822 actual inward depth samples, 69,673 protected original samples bit-exact, and 1,192,977 outside-target-union original positions/RGB bit-exact.

Both final native CPU comparisons use exactly the same final two source geometry screen holds, zero mismatches outside the target union, and zero protected original geometry/RGB/lamp mismatches. The source RGB changes are modeled opaque-face fields; the 617 original closed address identities remain guarded, not remastered.

## Reproduction and handoff

Use the pinned current repo, release file, Node24 / Three0.187.0 / Rapier0.21.0 / meshoptimizer1.1.1, Python Numpy/SciPy/Pillow and optional Blender for model-pair proof. Original native phase64/66/68/70/80, pitch, tint, source plane face normal and source household identity must be reconstructed analytically from original face UV and stock endpoints. Do not round inserted vertices' continuous source no/across into Uint8. Visual-only candidate; all near/collision and original source horizontal faces remain original. Whole-owner cell/card/skyline admission and renderer capacity must be independently tested before any production install.

```sh
export CITY2_THREE_DIR=/path/to/deps/node_modules/three
export CITY2_NODE_MODULES=/path/to/deps/node_modules
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types whole-source-gate.mjs MAIN_PIN CITY.GZ PUBLISH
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
python register-reconcile.py PUBLISH H13_REGISTER H12_CANDIDATE_NATIVE_COVERAGE
python prior-overlap.py PUBLISH WORKSPACE_ROOT
node --experimental-transform-types whole-owner-source.mjs MAIN_PIN CITY.GZ PUBLISH
python export-whole-owners.py PUBLISH WORK
python validate-whole-owners.py PUBLISH
ND2_CONTEXT_LENSES='golden/whole-city inspection/residual-894' bash preview.sh PUBLISH WORK MAIN_PIN CITY.GZ
python compose-bank-review.py PUBLISH WORK
blender -b -t 2 --python render-model-pairs.py -- PUBLISH WORK
python compose-model-pairs.py PUBLISH WORK
```

Seven actual models, 111 mapped existing owner IDs, 88 actual geometry owner IDs, 617 original closed-address guards; not 111 unique models or 617 remodelled windows.
