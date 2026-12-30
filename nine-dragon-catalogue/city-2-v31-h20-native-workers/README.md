# H20 current-source H19 existing housing worker / native FAR integration feasibility

Current exact source `854c5ef61bb0f3c9c8b8d782481c63d98c72c081`, packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Inputs are two frozen H19 worker A+B packages, 78 original selected rows and 61 physical housing owners before native runtime whole-owner hold. **Zero new GLB designs or distinct model families**; no new city placements, no installed gameplay, no main modification. This is the opt-in actual current native renderer feasibility path for previously built existing housing architecture.

## Current physical source fit, apertures, native phase

- 56 original exact current whole unsplit desktop+phone FAR owner boxes admitted (from 61 physical source owners). Five physical owner candidates 45125,3416,3428,3436,20654 remain entirely stock for this adapter (4–6 original native fragments). 28 original source cells, 158 actual fitted upright faces, 655 inward pockets, 70,852 replacement vertices / 23,736 replacement triangles including retained stock native faces. Exact original source piece ID+cell+face, immutable current position/half extents/paint/native mesh SHA and eligibility flags validated; only current rejoined native row/nth/piece index used. Source bounds, top/bottom, near/collision/navigation remain stock.
- Actual fresh current packed CityFronts/Passages re-derived for every admitted current owner: all 221 full guard front records equal previous raw/clipped aperture/fixture/walk/cut-band data except row ordinal (no stale ordinal reliance). 2,700 raw/clipped bays, 2,080 actual holes, 1,787 fixtures, 104 walk slots, no cut bands among admitted subset. Every admitted owner nameOf/keyOf exact direct dressed source center maps uniquely across all current native city pieces.
- 2,013 exact original **protected closed address identities** reconciled to all 22 fresh current register shards and directly rederived unique current runtime source owner+aperture. 1,826 raw register source owner+aperture exact; remaining 187 belong to original owner22429 with absent raw register owner list, never a conflicting owner; exact direct unique current runtime CityFronts/Passages owner and aperture independently verified. See direct-guard-rejoin-receipt.json, current-worker-front-receipt.json and actual current worker guards. These are protected existing closed window/door-balcony address identities, not remodeled window models or newly installed addresses.
- 2,821,506 actual native relief-triangle/guard checks with no overlap. 1,086,976 phase barycentric samples, maximum Float32 phase error 2.31e-7; rounded stock-byte interpolation would misaddress 184,285 source bay samples. Native real-valued phase and original parent normal preserve stock surface semantics; source kind64..75 only in this subset, while adapter still preserves distinct kind80 3.2m backwall path if applicable. Measured physical inward depth and original signed Int8 parent normal exact on 57,402 generated kind16 vertices; max physical depth 0.2750004m; independent packing error <1.50e-8m. 1,513,779 strict actual vertical storey arithmetic samples zero mismatch with exact native source phase. Wrong raw kind16 phase would misaddress 1,224,516 samples. AO is bounded only-on-generated-tag depth material proxy, not raytraced occlusion.

## New runtime-only source-screen guard hold

Additional independent CPU first-hit native screen validation uses actual current selected source stock/candidate mesh bytes, world Float32 geometry, exact same source lenses and context. The initial H20 runtime pilot produced 10 protected world-position/first-hit moves at six exact source faces on the Whole City authored lens. On all other lenses there were zero. Rather than relaxing guards, globally reverted those six entire source faces to original native stock for this optional H20 runtime pilot, holding 61 prior physical pockets; H19 frozen input assets/GLBs remain untouched. All 56 admitted physical owners still retain other guarded relief. Final reraster of the exact final stock/candidate source subset: 33,516 / 3,453 / 6,470 / 36,913 protected source first-hit samples across the four current source lenses (80,352 total), and 900,274 combined off-target stock first-hit samples. Zero protected sampled world-position/owner/normal moves and zero off-target moves; maximum guarded world-position arithmetic delta 4.96e-5m at 0.0001m world-position tolerance and 0.001 normal tolerance, exact face identity. This is CPU first-hit pixel-center geometry evidence, not real shader/texture/4×MSAA first-hit equivalence or complete gameplay. Exact source face holds and original+effective SHA identity are in runtime-screen-holds-receipt.json, preliminary-native-screen-guard-receipt.json, final native-screen-guard-receipt.json and native-screen-guard-raw-hashes.json (large temporary raster arrays omitted but reproducible).

## Actual native CPU proof

Actual current Cells.make/toGeometry/Whole native stock+optional arrays. All 56 admitted owners across 28 candidate cells reserve maximum before insertion. Validation: 357 candidate masked replacement rows, 86,478 unrelated stock box slices, 891,864 original land vertices, 252 mask checks byte exact. Same-cell replace, remove/re-add/restore, unrelated slots and near source arrays exact, stale source and bad phase/depth fail closed. Actual CPU Whole stock native allocation 78,638,664 → 88,923,048 bytes (+10,284,384 B, +13.078%), ordinary 302 cells allocate no optional phase/parent/depth attributes. This is measured native CPU allocation, not full actual game GPU memory/performance.

Additional actual current source FarView controller lifecycle with **single native FarView** (all:true, seen:null) and two disjoint actual native Whole banks: all 330 existing source cells filled in 165 ticks (native two cell/frame budget), shown/made330 missing0. Every one of 28 candidate cells passed actual FarView near handoff, immediate remove/refill, dirty keep then refill, exact full native bank restores and ordinary stock lifecycle. External gone/cover/painter input masks simulated; no full gameplay scene or player physics/visibility claim. See farview-lifecycle-receipt.json and runtime-integration-notes.md for implementation callsite and full source integration acceptance requirements.

## Reproducibility

```sh
export CITY2_NODE_MODULES=/path/to/node_modules CITY2_THREE_DIR=/path/to/node_modules/three OPENBLAS_NUM_THREADS=1
python "$P/merge-source-packs.py" "$MERGED" "$H19_A" "$H19_B"
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$MERGED/placements.json.gz" "$P"
mkdir -p "$EFFECTIVE"; cp -a "$MERGED/." "$EFFECTIVE/"
python "$P/apply-runtime-screen-holds.py" "$P" "$MERGED" "$EFFECTIVE" "$P/preliminary-native-screen-guard-receipt.json"
python "$P/pack-housing-phase.py" "$P" "$EFFECTIVE"
python "$P/check-vertical-phase.py" "$P"
node --experimental-transform-types "$P/rederive-current-worker-guards.mjs" "$MAIN" "$CITY" "$P" "$P/current-housing-source.json.gz"
python "$P/guard-join.py" "$P" "$EFFECTIVE" "$CURRENT_REGISTER"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
node --experimental-transform-types "$P/test-farview-lifecycle.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-gpu-data.py" "$P" "$EFFECTIVE"
node --experimental-transform-types "$P/derive-fresh-native-lenses.mjs" "$MAIN" "$CITY" "$P"
python "$P/rejoin-current-ranks.py" "$P" "$EFFECTIVE" "$H20_CURRENT_RANKS"
python "$P/verify-current-root-rank.py" "$P" "$ROOT_CURRENT_RANK_REJOIN"
python "$P/select-cameras.py" "$P" "$EFFECTIVE" "$H20_CURRENT_RANKS" "$H19_A"
node --experimental-transform-types "$P/extract-phase-preview.mjs" "$MAIN" "$CITY" "$P/housing-gpu-selected.json.gz" "$P" "$P/fresh-authored-cameras.json" "$P/camera-selection.json"
g++ -std=c++17 -O3 "$P/raster-native-screen-guards.cpp" -o "$RASTER"
python "$P/raster-native-screen-guards.py" "$P" "$EFFECTIVE" "$PRIVATE_RASTER_TMP" "$RASTER"
```

GPU selected exact existing source subset: 28 earlier physical owners in 12 candidate cells plus six independently selected unchanged current FAR context cells. Actual source stock 115,205→126,069 replacement triangles overall after the six runtime-only source-screen face holds. Current authoritative source rank rejoin using exact physical current owner/center/half/paint, not stale row: selected current clear FAR wall observations 3,807/4,414 whole-city, 2,236/2,236 square-from-above, 2,249/2,311 own-window and 1,227/1,227 mask-yard; zero source score differences relative prior after current exact split holds. Independently joined all 56 exact current source native mesh/transform/flags, actual nth and pieceIndex to root 68-lens current remapped ledger and all four current route observations; exact independent source rejoin and full current ledger route values agree. These are physical rank observations, not selected-subset live visibility. Four actual current source-eye lenses: whole-city original fixed eye, same eye tighter reaim inspection of original tall groups1891/1893/1896/1899 (10.98°), square-from-above original fixed eye, and same eye tighter original group476/481 inspection (21.50°). Current source fixed eyes/aims and context-ranking own-window source route re-solve exact to prior captured source poses. Two reaims intentionally not real gameplay camera aim.

Current Vite compile exact 37 loaded actual source modules plus manifest/lock and both stock font files (41/41 Git blobs). Private source mirror and opt-in shader patch, original source wall shader retained. No uniformFlow alternative. Prewarm only actual stock-depth material used by the capture, avoiding unnecessary extra stock material graph compile. No full game.

For actual GPU capture use private Vite workspace with exact pinned source files/stock fonts and dependency tree, copies index.html, preview.mjs, vite.config.mjs. Run build then copy whole-preview-data.json.gz into dist. The parameters below use real 4× MSAA software WebGPU:
```sh
CHROME=/path/to/chrome-headless-shell WIDTH=960 HEIGHT=600 LENSES=4 ND2_QUERY='&readback=1&aa=1' node "$P/capture-webgpu.mjs" ./dist "$P"
python "$P/validate-gpu.py"
python "$P/check-depth-screen-mask.py" "$P"
python "$P/check-owner-screen-mask.py" "$P"
```

## Actual native WebGPU verification — 1/4 accepted strict visual lenses

28 actual matched 960×600 frames across 4 exact current source-eye lenses. Actual current native Whole/Joined/Indexed/BatchedMesh and original cityWalls plus opted-in source phase/relief/depth material, 4× actual MSAA hardware pipeline under software WebGPU, simplified illumination. 9,809,928 actual GPU bytes initially uploaded exactly and CPU arrays retired. 3,571,547 expected GPU bytes changed; zero actual byte disagreements and zero writes outside independently expected reserved ranges, exact restored GPU bytes. Frame repeat/stock restore checked per lens. Source renderer contextual FAR subset, NOT gameplay or full city. Existing guard-held physical changes remain bounded.

| Current source-eye lens | Candidate vs stock ≥8/255 | Depth-only ≥8 | Original vs optional stock max | Repeat/restore |
|---|---:|---:|---:|---|
| Whole City same-eye reaim towers1891/1893/1896/1899 | 8 | 2 | 1 | exact |
| Whole City authored fixed source | 67 | 31 | 3 | held |
| Square from Above authored fixed source | 464 | 244 | 3 | held |
| Square from Above same-eye reaim groups476/481 | 2,431 | 1,382 | 1 | exact |

Lens 0 raw diagnostic only: Actual change below H20 meaningful view threshold (100 significant pixels); no photo presented.
Lens 1 raw diagnostic only: Strict pixel repeat or restoration failed although exact GPU native-array proof passed; no result photo presented.
Lens 2 raw diagnostic only: Strict pixel repeat or restoration failed although exact GPU native-array proof passed; no result photo presented.

Actual candidate-versus-stock and depth-only spatial containment audited via conservative 2px dilated projected union of actual current original/replacement native physical-owner and measured-depth-tag geometry respectively. Hidden/occluded geometry enlarges support; CPU first-hit current native screen guard proof is separately established across the final four source subset lenses above. Not a complete actual shader first-hit full-game window guarantee. Per-lens outside-owner significant changes: [0, 0, 0, 0]; per-lens outside-depth significant changes: [0, 0, 0, 0].

Latest observed source 854c5ef61bb0f3c9c8b8d782481c63d98c72c081: 680/680 exact loaded native CPU/FarView/worker/camera/compiled GPU modules/assets Git paths identical to pinned source. Source or lighting/gameplay paths outside the actual subset are not covered. No new model families, no gameplay installation. See gpu-validation.json, depth-screen-mask-receipt.json, owner-screen-mask-receipt.json, shader-capture-receipt.json.gz and accepted labeled source renderer JPGs.
