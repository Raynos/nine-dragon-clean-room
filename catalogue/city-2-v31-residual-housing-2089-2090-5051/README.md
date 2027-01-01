# Existing 2089 / 2090 / 5051 — guarded housing and structural face systems / V3.1 H11

Five independently fitted GLB designs for exact **existing** city source rows. Main source pin `c4c9b91e473a8082a45cc3c315e0d6e098f93ec0`, packed city release `878defec` SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Prior verified art pin `d1aac27845bc2ae3e56907731877351ca0425def`, H10 21-lens exact residual queue. Native source mesh candidates only; no runtime insertion, gameplay/roof/near or collision changes.

## Current exact source scope and checks

- 28 ranked residual source rows in three groups. Two horizontal-only conditional rows (5051 existing IDs 46836 and 46824) deliberately held outside the facade commission; see `horizontal-hold-receipt.json`.
- 26 actual native residual rows selected; 26/26 rejoined exact native mesh hashes, stable piece ID + cell + physical OBB + rotation + paint; no nth-only matching. All 26 are desktop/phone admitted with at least one current clear camera in source checks. No overlap with prior H10 cumulative exact, physical-legacy or held rows (independently checked against published H10 coverage).
- Whole native `Cells.make` desktop and phone coordinates, normals and paint were checked byte-for-byte, with **52 exact owner/tier checks**, across all four upright source faces of all 26 owners. All candidate outer perimeter corners remain exact stock cell local bytes. No new silhouette footprint, no collision change.
- Real packed worker `CityFronts` and current `Passages` recover 16/16 expected guarded owners, 48 actual fronts, 528 raw/clipped bays, 315 aperture guard records, **298 stock closed window/balcony address identities**, 321 fixtures and 25 walk bays. Protect each actual raw/clipped hole, fixture, walk or balcony, all nominal painted household/window positions and light fields. These are preserved, not 298 new or remastered windows.
- 104 mapped vertical source faces: 25 owners have actual opaque material changes and 24 have actual geometry; one held entirely stock. Sixteen unknown worker domains held stock per face; four additional faces held exact stock geometry after screen sample checks (IDs 13,65,69,97); stock opaque masked material remains. **68** geometry faces, **224** guarded inward relief pockets, **660.55 m²** relief footprint, 5,414 additional triangles versus 208 stock outward triangles; current final total 5,622 outward triangles. 331,594 protected native texture-proxy texels byte-exact. 180,349 changed opaque texels, all outside union mask. The historical raw stock source remains unchanged.

## Five distinct source-fit systems

| Model | Intended existing source | Geometry |
| --- | --- | --- |
| Faceted raked stanchion | 5051 opaque stanchion | Three stepped asymmetrical recessed rings and preserved original vertical edge |
| Vee drainage fascia | 5051 thin existing transfer slab edge | Single bevel and paired longitudinal asymmetric V-groove points |
| Dogleg buttress web | 5051 paint80 guarded backwalls | Two chamfered contours with kinked deep web |
| Canted apse cassettes | 5051 phase-aware existing homes | Rotated interior diamond with shallow center bracing |
| Gabled spandrel cassettes | 2089 + 2090 exact paired homes | Four asymmetrical tapered planes around offset apex |

The five GLBs are actual representative exact-fit mesh faces with embedded opaque stock-aware material proxy textures (not a single mesh repeated or recolored). All fitted world and cell-local meshes are present in the placement ledger. Independent geometry code verifies correct GLB structure, source bounds, finite unit normals and indices; all **5/5 binary and scale-normalized topology hashes distinct**, zero degenerate triangles, and no normalized overlap against 129 H7–10 GLBs. The mesh SHA and per-face source association are retained. See `02-five-source-fitted-models-houses.jpg` for same-angle representative actual source face comparisons.

## Fresh source / model comparisons

- `03-existing-residual-2089+2090-matched.jpg`: matched actual housing groups, archive wide4000ms eye re-aimed; 22,167 RGB changed ≥8/255, 19,413 depth-shifted geometry samples, 56,426 protected screen samples exact.
- `03-existing-residual-5051-matched.jpg`: actual existing tall housing bank and supports, re-aimed archived eye; 2,556 RGB changed, 1,997 geometry samples, 9,654 protected exact.
- `01-wide-4000ms-existing-banks.jpg`: current full native context at exact recorded camera, 849 RGB changed, 703 geometry, 2,221 protected exact.
- `01-dive-9000ms-existing-banks.jpg`: current full native context, 191 RGB changed, 116 geometry, 561 protected exact.
- `02-five-source-fitted-models-houses.jpg`: representative five stock/fitted surfaces at identical face-relative camera and lighting.

All four final matched native-source comparisons had zero protected z-buffer/color/lamp mismatches. Earlier screen test found four sensitive IDs, now held back; no protected delta accepted. These offline CPU source geometry renders with simplified material/light are not actual gameplay or an installed visual update. Full context improvement modest at distance; closer isolated source images indicate physical relief. Real renderer shading, dressed district layers, camera admission, performance and GPU validation remain outstanding.

## Handoff and reproducibility

At runtime select the exact current physical source signature, stable source ID and actual mesh hash. Do not reuse row numbers across main changes. Use the independently verified 52 actual cell owner/tier checks and current source per-lens card/near gates. Preserve original household source coordinate and normal for phase/light and stock window identity; reconstructed UV and geometric normal for relief lighting only. Roof, underside and near unchanged. Do not mount over actual procedural workers. CPU material proxy is for visual review only, not an exact TSL shader or proof of performance.

Reproduce with Node24, Three/Rapier/Meshoptimizer and Python/Numpy/SciPy/Pillow, set `CITY2_THREE_DIR` and `CITY2_NODE_MODULES`:
```sh
node --experimental-transform-types rejoin.mjs MAIN_PIN CITY.GZ prior-residual-queue.json.gz source-owner-queue.json.gz current-rejoin-receipt.json
node --experimental-transform-types extract.mjs MAIN_PIN CITY.GZ PUBLISH WORK PUBLISH/source-owner-queue.json.gz PUBLISH/lenses.json faces
node --experimental-transform-types worker-guards.mjs MAIN_PIN CITY.GZ PUBLISH PUBLISH/source-owner-queue.json.gz
node --experimental-transform-types boundary-check.mjs MAIN_PIN CITY.GZ PUBLISH
OPENBLAS_NUM_THREADS=1 python build.py PUBLISH WORK PUBLISH
OPENBLAS_NUM_THREADS=1 python retriangulate.py PUBLISH WORK
c++ -O3 -std=c++17 raster-in-place.cpp -o WORK/raster
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES="archive/wide-4000ms archive/dive-9000ms" bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
# Screen tests originally yielded holds [13,65,69,97]; do not accept protected deltas.
python finalize.py PUBLISH WORK FINAL_HOLD_ARRAY_JSON
bash preview-banks.sh PUBLISH WORK MAIN_PIN CITY.GZ
ND2_CONTEXT_LENSES="archive/wide-4000ms archive/dive-9000ms" bash preview-context.sh PUBLISH WORK MAIN_PIN CITY.GZ
python validate.py PUBLISH WORK
python coverage.py PUBLISH WORK
python compose-bank-review.py PUBLISH WORK
python gallery.py PUBLISH WORK
```
Independent receipts include source hashes, actual native source apertures, placement/mesh validation, and current exact rank nonduplication. This candidate pack awaits opt-in engine validation, not a promotion or production game change.
