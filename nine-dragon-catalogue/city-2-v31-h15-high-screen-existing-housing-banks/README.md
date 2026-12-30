# Nine Dragon City V3.1 — Hour 15: existing high-screen terrace, partywall and housing banks

Candidate art handoff, pinned main `43c4aa16b63fff490a1ce5b805fa2e0a1005720e` and packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior committed art `e66b50ebe76eb0f3140e6f002fae9450166ef941`. No new city, no main edits, no runtime integration.

## Exact source inventory
- 61 residual ranked source rows from groups 136, 2593, 1874, 56, 5044, 2084, 2638, 2681, 5049, 2617, 2081, 2124, 503, 2657, 2109 and 2096, sorted by actual screen evidence in prior 46-lens residual register. All exact full native mesh SHA and complete physical signatures rejoined at fresh pin. Whole-owner gate holds 5 stable owners with 25 actual fragments because not all native fragments were ranked/admissible. No partial source-gate owner substitution.
- 56 native rows / 51 stable source pieces admitted; 224 exact upright native stock surfaces. Current full/desktop FAR/phone FAR matches 168 / 168 with stock top/bottom triangles untouched. 3173.772 m² original top face area (nominal source faces).
- 48/51 exact worker stable owners, 154 fronts, 1792 existing apertures, 1587 hung fixtures, 78 walk bays; current register joins 1741 original closed address identities including 1741 novel vs prior guard union. These are protected identities, not new windows.
- Strict stock masks retain phase64–80 nominal and actual raw/clipped worker aperture rectangle union, projected stair/passage walk and hung fixture extents, fixture state/lamp colors. Missing worker data cannot authorize geometry.

## Models / exact placement data
- 12 fully watertight closed six-face source-owner GLBs; 4,232 triangles summed across these distinct exports. Complete representative owner per file; no detached panes or counted single faces. Each representative has full stock upper/lower native planes. Independent prior GLB audit checked 208 H10–H14 exports with zero binary or normalized geometry overlap. The medium-home spine is an exact split-owner placement fit, not an extra counted GLB.
- 53 native rows mapped / 48 stable owners, of which 45 native rows / 44 stable owners have actual inward geometry, 4 stable owners material-only, and 3 admitted stable owners completely stock. Geometry source-fit arrays are the primary integration data, not a direct scene swap.
- 102 native upright faces changed with 347 tapered rectilinear shallow inset pockets covering 1297.220 nominal square metres. 8,608 final upright triangles vs 448 stock, adds 8,160. Only inward cladding; no expanding envelope, new windows, silhouette change or standalone skyline. Profiles are planar rectangular rings with consistent depth and no diagonal fold.
- 1,453,890 protected original texture proxy samples bit-exact and 507,841 opaque-only edited samples.
- 7 geometry holds (7 screen failures, 0 Float32, 0 precautionary siblings), restored to exact source plane; 28 aligned edge faces conformed without adding positions/UV/depth, 66 triangles added by conformance. All final 8,608 world Float32 projected triangles positive; min projected double area 0.00697414186 m². Holds are explicit and material remains guarded.

## Matched view validation
Matched actual fixed native camera and explicitly isolated/re-aimed source-group comparisons; exact source eye, stock camera gates and source/candidate same framing, software z-buffered base geometry, simplified stock palette/window/lamp proxy. No gameplay, live GPU shader, atmosphere, dressing or animated scene claims. All final protected geometry, lamp RGB and off-target RGB samples exactly unchanged. A separate labelled orthographic contact sheet renders all actual 12 exported/source GLB pairs with consistent per-pair framing and source textures, not source-lens gameplay.

| Source lens | Stock target pixels | RGB change ≥8 | Geometry samples | Protected exact |
|---|---:|---:|---:|---:|
| harbour/dive-4500ms | 3,038 | 261 | 37 | 2,485 |
| archive/dive-9000ms | 4,461 | 555 | 183 | 3,186 |
| zone/goodnight-bridge | 4,132 | 200 | 192 | 2,673 |
| zone/hanging-village | 1,980 | 38 | 72 | 1,450 |
| inspection/residual-136 | 60,712 | 21,995 | 1,280 | 34,760 |
| inspection/residual-1874 | 74,803 | 3,777 | 7,469 | 56,641 |
| inspection/residual-2593 | 68,218 | 5,329 | 4,601 | 41,554 |
| inspection/residual-2617 | 42,078 | 3,549 | 1,600 | 30,446 |
| inspection/residual-2681 | 58,557 | 681 | 3,590 | 42,664 |
| zone/low-bridge | 13,498 | 3,813 | 717 | 8,513 |
| golden/whole-city | 4,129 | 522 | 94 | 2,811 |
| harbour/wide-3000ms | 6,038 | 549 | 438 | 4,150 |

The nearest existing housing should continue rendering unchanged in the live system. Whole-city changes are modest in pixel coverage. Models and exact guarded source tables are handoff assets, not proof of actual GPU integration or game performance.

## Reproduction
Use the exact main pin and packed release, native dependency paths `CITY2_THREE_DIR` / `CITY2_NODE_MODULES`, Node transform-types, Python numpy/scipy/PIL and C++17.
```sh
node --experimental-transform-types "$P/rejoin.mjs" "$MAIN" "$CITY" "$P/prior-residual-queue.json.gz" "$P/source-owner-queue-all.json.gz" "$P/current-rejoin-receipt.json"
node --experimental-transform-types "$P/whole-owner-gate.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/extract.mjs" "$MAIN" "$CITY" "$P" "$W" "$P/source-owner-queue.json.gz" "$P/lenses.json" faces
node --experimental-transform-types "$P/worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/source-owner-queue.json.gz"
node --experimental-transform-types "$P/phone-corner-check.mjs" "$MAIN" "$CITY" "$P"
python "$P/register-reconcile.py" "$P" CURRENT_H15_REGISTER H14_CUMULATIVE_COVERAGE
python "$P/build.py" "$P" "$W" "$P"
python "$P/retriangulate.py" "$P" "$W"
c++ -O3 -std=c++17 "$P/raster-in-place.cpp" -o "$W/raster"
# initial screen and world Float32 holds included in final-hold-face-ids.json
python "$P/finalize.py" "$P" "$W" "$P/final-hold-face-ids.json"
python "$P/stitch-collinear.py" "$P" "$W"
python "$P/validate.py" "$P" "$W"
python "$P/coverage.py" "$P" "$W"
python "$P/world-float-check.py" "$P"
python "$P/write-holds.py" "$P" "$W"
node --experimental-transform-types "$P/whole-owner-source.mjs" "$MAIN" "$CITY" "$P"
python "$P/export-whole-owners.py" "$P" "$W"
python "$P/validate-whole-owners.py" "$P"
ND2_CONTEXT_LENSES='zone/low-bridge zone/goodnight-bridge zone/hanging-village golden/whole-city inspection/residual-136 inspection/residual-2593 inspection/residual-1874 inspection/residual-2681 inspection/residual-2617 harbour/wide-3000ms harbour/dive-4500ms archive/dive-9000ms' bash "$P/preview.sh" "$P" "$W" "$MAIN" "$CITY"
python "$P/compose-bank-review.py" "$P" "$W"
python "$P/model-contact-sheet.py" "$P" "$W"
python "$P/final-package.py" "$P"
```
Keep stock source box identity, original paint, aperture/lamp and continuous phase coordinates in all future integration. Do not enable candidate relief in near/collision, phone, card-covered or skyline modes. The actual renderer must independently validate timing, memory, shading, transitions and dynamic screen identity.
