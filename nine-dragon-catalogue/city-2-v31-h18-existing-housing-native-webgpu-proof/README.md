# H18 existing-city H17 worker geometry / native wall runtime feasibility

Current source pin `deeb975c680333613f30cfe6c0f2aa09d0b401b5`, unchanged packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Opt-in, no source tree/main mutation, no integrated gameplay. The input designs are the frozen H17 highscreen, group1060, and secondary worker packages; **zero new model families or GLBs** (previously counted). This package tests how to actually consume those models as original city geometry, not adding city placements.

## Current source fit and CPU proof

- Three H17 inputs, 81 exact source rows; 71 have guarded physical relief. Of these, 65 match the current exact whole desktop+phone FAR owner and admit geometry. Six whole-owner split rows, original owners 20726, 20708, 20722, 20712, 22508, 22510, remain stock (5–8 native fragments). The changed Dragon Gate porch carve causes global native row drift, so prior row ordinals are **not** reused. Exact immutable original piece ID + cell + face is joined against actual current position, half-extents, paint and original native mesh hash. Original native current row/nth remains the lookup used at runtime. Do not mix old row ordinals with current source.
- 65 admitted native owners in 24 source cells, 189 actual fitted upright faces and 997 pre-existing worker pockets: 84,258 replacement vertices, 28,220 replacement triangles incl retained untouched native faces. 3,193 independently rejoined original exact closed window identities in fresh H18 source register; these are protected addresses, not new windows. 244 worker fronts, 3,267 protected source holes, 3,236 fixtures and 108 walk slots. 4,389,730 relief triangle/guard checks with no overlap. 1,628,160 actual phase barycentric samples; maximum Float32 error 2.22e-7. Rounded-byte interpolation changes 291,270 source-bay samples. 
- Actual physical inward depth and exact original source parent normal on 64,374 generated kind16 vertices; maximum depth 0.205001m and packed depth error <7.45e-9m. 1,801,698 strict actual vertical-phase source samples zero storey mismatch; phase80 backwall uses 3.2m, phase64–79 housing uses 3m and offset, not the raw concrete-kind16 phase rule. Depth AO is bounded material proxy only on generated kind16 relief, not ray-traced or physically simulated ambient occlusion. Original source window phase, raw stock paint bytes, top/bottom, near, collision, nav remain unchanged.
- Actual native current `Cells.make`, `toGeometry`, `Whole.add` and native Three geometry: all 24 candidate cells allocate before insertion. 413 masked replacement row insertions, 55,330 unrelated stock box slices, 588,552 stock land vertices and 216 mask checks, byte-exact add, same-cell replace, removal/re-add, all unrelated slots, repeat and restore. Optional-paint absence for fully masked native cells is explicitly equal/zero-phase, not synthesized nonstock paint. Stale source and malformed phase/depth fail closed. 306 ordinary stock cells remain without any optional attributes. Actual CPU Whole buffer allocation 78,638,664 → 86,762,112 bytes (+8,123,448 B, +10.33%). This is native CPU allocation, not full GPU/gameplay performance.

For real integration, preserve existing FAR predicate (district admission/cover, gone, painter takes), never double-render same admitted cell, allocate maximum before first add, retain near/collision/nav unchanged, fail closed on stale exact source. No install in gameplay included; another agent must evaluate on real hardware.

## Reproduction (source-pinned)

```sh
export CITY2_NODE_MODULES=/path/to/node_modules CITY2_THREE_DIR=/path/to/node_modules/three OPENBLAS_NUM_THREADS=1
python "$P/merge-source-packs.py" "$MERGED" "$H17_HIGHSCREEN" "$H17_1060" "$H17_SECONDARY"
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$MERGED/placements.json.gz" "$P"
python "$P/pack-housing-phase.py" "$P" "$MERGED"
python "$P/check-vertical-phase.py" "$P"
python "$P/guard-join.py" "$P" "$MERGED" "$CURRENT_REGISTER"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-gpu-data.py" "$P" "$MERGED"
node --experimental-transform-types "$P/derive-fresh-native-lenses.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-cameras.py" "$P" "$MERGED" "$CURRENT_RANKS" "$H17_HIGHSCREEN/current-residual-2595-camera.json" "$H17_1060/current-residual-1060-camera.json"
node --experimental-transform-types "$P/extract-phase-preview.mjs" "$MAIN" "$CITY" "$P/housing-gpu-selected.json.gz" "$P" "$P/fresh-authored-cameras.json" "$P/camera-selection.json"
```

For GPU workspace, copy index.html, preview.mjs, vite.config.mjs into a private workspace; create source mirror from exact current Git blobs (37 imported modules plus package and pnpm lock), symlink the independently available dependency tree as node_modules, run Vite build, place whole-preview-data.json.gz into dist. Current source module receipts 39/39 exact. The shader patch is opt-in via build-time private source copy only; no uniformFlow alternative. This selected subset is 51 actual owners in 10 candidate cells (all admitted group2595 and group1060 source cells, four additional high-ranked cells), plus six independently selected unchanged current FAR context cells from the current exact authored source stock rank. Still Pool eye re-solved using current native SpringCamera + local Physics; fixed Whole City eye confirmed from current tools/media/shots/golden.js. Both reaimed lenses preserve the exact current source eye and prior H17 inspection target and FOV, intentionally **not** authored gameplay aim.

```sh
CHROME=/path/to/chrome-headless-shell WIDTH=960 HEIGHT=600 LENSES=4 ND2_QUERY='&readback=1&aa=1' node "$P/capture-webgpu.mjs" ./dist "$P"
python "$P/validate-gpu.py"
python "$P/check-depth-screen-mask.py" "$P"
```

## Actual native WebGPU verification

28 actual 960×600 frames across four exact source-eye lenses. Real native Whole/Joined/Indexed/BatchedMesh and current original cityWalls shader, 4× MSAA pipeline, original native current source geometry with opt-in tagged source phase and bounded measured-depth darkening, simplified private illumination. 7,287,384 actual GPU bytes uploaded exactly then CPU copies retired. 3,351,470 bytes changed as expected; all candidate writes match exact readback with zero off-target bytes, GPU restore exact. All four stock and candidate repeats and restored stock images are pixel-bit-exact. Original shader vs optional stock differs only max1 channel (14,6,19, and 1 pixels). None of these are full-game/gameplay screenshots. All changes are comparatively subtle at city-scale, even though individual existing source bank improvements are substantial in close isolated geometry diagnostics.

| Current native source eye / aim | ≥8/255 changed pixels | Depth-only ≥8/255 | Repeat and restore |
|---|---:|---:|---|
| Still Pool source eye, re-aimed group 2595 | 706 | 74 | exact |
| Still Pool authored route | 198 | 10 | exact |
| Whole City source eye, re-aimed group1060 | 2,086 | 1,207 | exact |
| Whole City authored | 249 | 90 | exact |

Independent conservative projection of actual generated depth-tagged triangles with measured depth >0.015m verifies zero significant (≥8) changed pixels beyond 2-pixel-dilated possible tagged geometry screen union on all four lenses. This includes hidden triangles, so is not a first-hit window-pixel proof. Actual original closed window address protection is independently established with source geometry/guard/phase checks above.

Actual 37 compiled source modules + manifest and lockfile, plus both fonts, all match exact current Git source (41/41). Independent fresh 706a8146cb90c036de362ae186ae4f91ec9ceb5d source parity: 671/671 unique loaded native CPU/GPU source and asset blob paths unchanged relative to exact current deeb pinned source. No need to recapture for this actor-only commit.

See `gpu-validation.json`, `depth-screen-mask-receipt.json`, `shader-capture-receipt.json.gz`, and four labeled actual source-render comparison JPEGs (0–3). Raw capture PNGs retained, with SHA256 in full lossless receipt.
