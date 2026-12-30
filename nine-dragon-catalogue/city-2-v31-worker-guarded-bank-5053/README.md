# V3.1 / Existing housing-bank 5053 residual exterior fits

**Five new source-fit geometry families, not live-game installations.** These are fitted art candidates for already present exterior body faces, on the existing narrow tower near the Hum Stair area. Preserve all city layout, floor heights, silhouettes, playable rooms, stock roofs, collision and stock near-worker geometry.

## Source and prior work

- Current main pin `f34a16eb06df1f15f7fbcc147aa062fb73ea94d8`, city release `878defec`, SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
- Prior art head `d96f68cb8029ca066bd9860657f8afcc955b9a24`. Exact published `city-2-v31-uncovered-14-lens-queue` selected 14 uncovered 5053 owners, 9,849 historical clear FAR samples (9,806 wall). Prior 5053 structural-body commission is excluded. The residual queue has no selected prior geometry, material, or target-held owner. Independent recursive scan of 39 prior placement manifests found zero overlapping piece IDs.
- Rejoined all 14 stable piece IDs to current native source cell boxes by identical cell/center/half/rot/paint/was and exact single-box native mesh SHA; current active piece index unchanged and current nth row is 18 earlier than historical rank index. All four stock local corners for all 56 upright faces compare directly to current combined `Cells.make` far-cell position, normal and paint arrays. Current source cover gates recalculated using five relevant prior far-camera poses; at integration re-evaluate runtime near/phone/card/hull/skyline visibility, never replace the near painted or worker mesh.
- Worker register: 13/14 source owners have packed fronts, 39 fronts, 375 raw/clipped bays, 221 actual holes including 215 closed addresses, 142 fixtures, 10 walk bays. Unknown face guard records, including all faces of one missing worker owner, retain original stock geometry AND stock material. Fully guard 17 faces. Remaining 39 faces have source masks, 21 receive actual inward relief.

## Distinct design families

| Geometry design | Mapped faces | Relief faces | Safe pockets | Pocket m² |
|---|---:|---:|---:|---:|
| Raked storey band: three nested bevel terraces, back-facing horizontal sill |12|6|30|51.04|
| Service pier crown: double shoulder, offset central internal ridge |20|7|12|81.73|
| Terminal drainage bay: asymmetric tapered return and triangular drain seat |12|4|14|48.79|
| Two-storey folded shell pier: single bevel and asymmetric interior tetra-fan |8|2|2|12.81|
| Six-storey spandrel fins: nested terraces, stepped internal ridge and fan |4|2|3|10.61|
| **Total** | **56** | **21** | **61** | **204.99** |

Five independent GLB representatives from five actual existing faces. Canonical normalized triangle topology hashes unique (not recolors, LODs or instances). Candidate source arrays use constrained outer-plane triangulation with exactly four unchanged stock cell-local perimeter corners and inward-facing recess rims, without added edge points. No outward vertices beyond the source OBB. Candidate total 1,894 triangles vs 112 stock vertical triangles (+1,782 candidate triangles); no top, deck, collision, gameplay or default game changed.

Source nominal windows/balcony/shutter/pipe/washing/cooler/lamp-bounce masks + actual packed raw and clipped worker aperture, fixture and walk bays are geometrically excluded with conservative margins. Inward depth max 0.23 m, independently bounded by source thickness. 287,793 protected texels unchanged; 70,034 changed opaque texels on 846.46 m² (weighting each face's real area; overlaps pocket area). Guard tests: 448 stock corner byte comparisons, 4,468 independent exact pocket/guard rectangle separation tests, 1,432 inward triangles independently checked. Actual integer paint coordinate cannot encode inserted fractional vertex UV: reconstruct source phase and no/across analytically from original face endpoints and original source plane, hold physical relief normal separate for lighting only. Do not invent new apertures or change per-address identity.

## Photos / native model proof

All screenshots here are **offline actual-source CPU projection with a source-window/material/light proxy**, never gameplay or final production shading. Both arms share native stock geometry, camera, exposure, source identity and stock worker guard masks. Actual game GPU, dynamic dressing, live sky/weather, near and district substitutions, shadow map and performance not certified. This isolated native model QA is intended to demonstrate the geometric wall architecture; the contextual far shot is subtle.

| Matched camera | Significant RGB changed ≥8/255 | Inward depth pixels | Protected exact pixels |
|---|---:|---:|---:|
| Earlier game archive recorded wide-2000ms source pose, current actual coarse city |346|112|1,760|
| Actual previous archive eye re-aimed toward full existing group, unrelated city omitted |3,811|1,299|22,414|
| Authored train bridge eye re-aimed at existing mid-bank detail |17,206|6,874|60,864|

Photos:
- `01-wide-2000ms-existing-banks.jpg` real prior recorded camera pose vs same current coarse source.
- `01-reaimed-existing-group-5053-existing-banks.jpg` entire isolated bank with surrounding actual stock group geometry (unrelated city omitted).
- `01-detail-middle-group-5053-existing-banks.jpg` tighter re-aimed same train-bridge eye, native geometry detail.
- `02-five-source-fitted-models-5053.jpg` actual representative matched stock and fitted face renders, fixed neutral model-light setup, all five distinct profile systems.

Zero significant or bit-level RGB changes in protected screen pixels, zero guard geometry/lamp mismatches, no screen-hold veto needed across these three tested camera pairs. Changes outside all stock/trial source-target pixels are zero. Doors and gameplay unchanged. This is candidate art for eventual opt-in FAR installation only. Preserve all no-worker held faces and per-camera visibility gating.

## Reproduce

Place exact previous residual queue and current main / verified city.gz; the provided queue is already the frozen 5053 subset. Set `CITY2_THREE_DIR`, `CITY2_NODE_MODULES` to correct Three, Rapier and Meshoptimizer from the current main dependencies.

```sh
mkdir -p scratch
export OPENBLAS_NUM_THREADS=1
node --experimental-transform-types extract.mjs MAIN CITY.GZ . scratch source-owner-queue.json.gz lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN CITY.GZ . source-owner-queue.json.gz
python build.py . scratch .
python retriangulate.py . scratch
c++ -O3 -std=c++17 raster-in-place.cpp -o scratch/raster
# For each lens extract scene/bank:
# archive/wide-2000ms: mode scene
# inspection/reaimed-existing-group-5053: mode bank
# inspection/detail-middle-group-5053: mode bank
# node --experimental-transform-types extract.mjs MAIN CITY.GZ . scratch source-owner-queue.json.gz lenses.json MODE LENS
# python append-candidate.py . scratch
# scratch/raster scratch/scene.bin scratch/stock.bin W H ex ey ez tx ty tz fov upx upy upz
# ND2_RASTER_TRIAL_LIST=scratch/geometry-ids.txt scratch/raster scratch/scene.bin scratch/trial.bin W H ex ey ez tx ty tz fov upx upy upz
# python shade.py . scratch
# No screen holds were required in this tested camera set; freeze using empty array.
echo '[]' > scratch/final-holds.json
python finalize.py . scratch scratch/final-holds.json
python validate.py . scratch
python gallery.py . scratch
```
