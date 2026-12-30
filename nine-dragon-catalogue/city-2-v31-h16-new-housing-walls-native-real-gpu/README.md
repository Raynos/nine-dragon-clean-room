# H16 current native mixed housing/backwall source-cell pilot (opt-in, not installed)

Pinned Nine Dragon City source `7b8b3eaf09dc262ff3538e605e7c3244a37980ab`; packed release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Source model geometry comes **only** from the three final H16 Mask Yard 445, Coffin Row 4972 and Still Pool/Mask Yard/other worker packages. Their frozen placements, source queues and guard files are individually hashed in `merged-source-receipt.json`. This runtime-feasibility experiment adds **zero distinct GLB designs** to the worker model count.

## Source fit, addresses and physical depth

- 66 exact current, whole unsplit, desktop/phone admitted native FAR owners (54 native phase80 backwalls, two phase68 houses, eight phase72 and two phase71), 17 candidate cells, 152 actual fitted faces, 680 pockets, 55,024 vertices / 18,504 replacement triangles including untouched native box faces. Whole source group distribution: 445 (23), 4972 (15), 627 (15), 2596 (11), 2076 (1), 2094 (1). The remaining fitted owner 39370 is split into five native fragments and is held for this whole-owner adapter. Split/missing source and screen-held faces fall back to their native stock arrays; no geometry admitted from provisional source fits.
- 1,629 existing closed addresses independently reconciled exactly to fresh current register. 164 worker fronts, 1,655 actual apertures, 1,107 fixtures and 37 walk slots are the corresponding native source records. These are original protected addresses, not new windows or installed houses. 1,286,650 actual relief-triangle/guard checks; all mutually disjoint.
- Actual Float32 horizontal source phase on 1,122,304 barycentric checks, maximum error 1.163e-7; rounded-byte alternative changes 192,919 source bay samples. Original vertical phase for bare backwalls is 3.2 m, versus 3 m housing with kind-dependent offset. Independent world-Y Float32 arithmetic: 1,184,256 samples, 1,180,926 safely away from integer boundaries, zero storey mismatches; the incorrect raw concrete kind16 formula misaddresses 872,336 samples on relief.
- Physically measured inward relief-depth attribute, not an arbitrary material ID. Generated 40,896 tagged relief vertices have original exact stock parent-normal bytes; 0.210 m maximum candidate depth, independent plane-distance packing error under 7.5e-9 m. All untouched/stock/coplanar source vertices have zero optional depth and parent tag. Native top/bottom arrays retained with their original native paint bytes. Opt-in depth AO experiment uses a smooth, bounded solid-wall darkening proxy (not ray-traced occlusion), from a 1× multiplier at 0.015 m to 0.73× at 0.32 m. The measured depth never reaches the lower bound. Only generated tagged kind16 surfaces may receive it; original wall windows and stock surfaces do not.
- Current native source stock arrays were independently extracted from current Cells before the final camera hold step, then exact final source owner, nth, piece index, position/half/identity rotation/paint/hash rejoined. The final frozen topology itself is packed and validated, not the provisional topology. `stage-final-source.py` documents that rejoin; `extract-housing-current.mjs` can freshly reproduce directly from merged final placements.

## Actual current native CPU integration checks

Current actual `Cells.make`, `toGeometry`, `Whole.add` and native Three geometry, with true source stock and target arrays: all 17 candidate cells reserve their larger capacity before insertion, native stock/plain bank unchanged. Exact positions, indices, Int8 normals, original paint, Float32 phase/relief/depth, and signed normalized parent normals verified through add, same-cell replace, remove/re-add, all unrelated slot holds, repeat and restore. 381 masked replacement row insertions and 50,552 unrelated stock box slices byte exact; top, near and land unchanged. Stale source pin, changed local source vertex, malformed phase/depth all fail closed. No change to collision, navigation, game state or near path.

Actual source Whole allocation proof (not a GPU production performance measurement): current stock 78,636,792 bytes; split stock+candidate 84,491,784 bytes, +5,854,992 B (+7.45%). 313 ordinary source cells remain unmodified and have none of the four extra attributes. 17 candidate cells reserve separate native capacities; each optional attribute allocates 1,143,412 B. Maximum additional dedicated cell draw groups bounded at 17, actual full-game draw/timing not evaluated. No duplicate source cell rendered in stock bank.

This adapter is opt-in only. For game integration, preserve actual source FAR predicate (existing covers, district admission, painter takes and gone flags), ensure no admitted cell is also in the stock FAR bank, reserve maximum capacity before first add, fail closed on stale current source signatures, preserve original material for ordinary stock cells and preserve near/collision/navigation. No integration or main change is included.

## Reproduction (current pinned source)

```sh
export CITY2_NODE_MODULES=/path/to/node_modules CITY2_THREE_DIR=/path/to/node_modules/three
export OPENBLAS_NUM_THREADS=1
python "$P/merge-source-packs.py" "$MERGED" "$H16_MASK445" "$H16_COFFIN4972" "$H16_STILLPOOL"
node --experimental-transform-types "$P/extract-housing-current.mjs" "$MAIN" "$CITY" "$MERGED/placements.json.gz" "$P"
python "$P/pack-housing-phase.py" "$P" "$MERGED"
python "$P/check-vertical-phase.py" "$P"
python "$P/guard-join.py" "$P" "$MERGED" "$CURRENT_REGISTER"
node --experimental-transform-types "$P/test-native-phase.mjs" "$MAIN" "$CITY" "$P"
python "$P/select-gpu-data.py" "$P" "$MERGED"
python "$P/select-cameras.py" "$P" "$MERGED" "$ARCHIVED_NATIVE_RANK_DIR"
node --experimental-transform-types "$P/extract-phase-preview.mjs" "$MAIN" "$CITY" "$P/housing-gpu-selected.json.gz" "$P" "$P/fresh-authored-cameras.json" "$P/camera-selection.json"
```

The selected actual WebGPU source evidence bounds the candidate bank to the ten highest admitted source cells (55 exact source owners), plus six independently selected unchanged source FAR context cells, for a feasible software WebGPU trial. This is a deliberate subset, not a claim all 66 GPU-visible. Three source route lenses are exact current source camera receipts (Mask Yard, Coffin Row, Still Pool); each matches the earlier native route solution bit-exact. The additional inspection lens preserves the Mask Yard source eye, re-aiming at the highest-ranked admitted exact owner (30718). All source geometry is current, source layout unchanged.

For the GPU proof, copy the preview files (`index.html`, `preview.mjs`, `vite.config.mjs`) into a private writable Vite workspace; link an independently verified exact source mirror as `source` and dependency tree as `node_modules`. Build with `node node_modules/vite/bin/vite.js build --config vite.config.mjs`, copy `whole-preview-data.json.gz` into dist, and verify all actual compiled source Git blobs and package manifest/lockfile against the pinned current commit. The shader patch is Vite compile-time opt-in only; source tree is unchanged. Then invoke the capture harness with `CHROME=/path/to/chrome-headless-shell WIDTH=960 HEIGHT=600 LENSES=4 ND2_QUERY='&readback=1&aa=1' node "$P/capture-webgpu.mjs" ./dist "$P"`, followed by `python "$P/validate-gpu.py"`. 

## Actual WebGPU result: three strict visual passes; Coffin eye held

Current original compiler source: 37 actual loaded source modules plus package manifest and lockfile all independently match the pinned Git blobs (39/39). Actual SwiftShader WebGPU, native Whole/Joined/Indexed/BatchedMesh, real 4× MSAA pipeline, original native city wall shader and opt-in source material patch, simplified private illumination. 28 actual 960 × 600 frames across four current source route/inspection lenses. All 6,803,424 actual candidate-bank GPU bytes uploaded exactly and CPU copies retired; 3,202,535 changed expected GPU bytes, zero actual disagreement or writes outside independently expected reserved target ranges. Every GPU restore exact, every stock restored frame pixel-bit-exact. The full gameplay renderer/world is not installed or tested.

| Source lens | Candidate vs stock ≥8/255 | depth-only vs geometry-only ≥8/255 | Strict repeat |
|---|---:|---:|---|
| Mask Yard original authored eye/aim | 4,078 | 2,564 | Pass |
| Mask Yard same eye, re-aimed at owner 30718 | 10,967 | 7,333 | Pass |
| Coffin Row authored eye/aim | 2,000 | 1,567 | **Held** (1 candidate repeat pixel max7; 2 stock repeat pixels max6; optional stock vs original max7) |
| Still Pool authored eye/aim | 885 | 556 | Pass |

Three accepted visual evidence boards use matched crops from the actual source renderer; the Coffin frame remains raw diagnostic only, not a strict pass. In the accepted three views the opt-in stock vs original shader has only 20/25/11 changed pixels, all exactly max1. Candidate and stock repeats exact on those views. The effects are bounded, visible architectural-depth improvements on this selected current-source subset, not whole-district remaster or gameplay proof.

Independent conservative projection of actual source generated relief triangles with measurable depth above 0.015 m verifies the optional AO A/B color changes do not spread outside a 2-pixel-dilated possible tagged-geometry screen union on all three strict-pass cameras. Coffin had two beyond-support pixels, both below significant threshold (max7), zero ≥8 on all lenses. The union includes hidden triangles, so this is containment evidence, not an actual first-hit protected-window pixel guarantee. Current exact closed-address guard protection is separately established by source-fit geometry checks and the worker native CPU source-camera sampling. Full live shader/game integration requires additional real hardware and actual gameplay visual checks, retaining source bank fallback.

See `gpu-validation.json`, `depth-screen-mask-receipt.json`, `shader-capture-receipt.json.gz` (lossless full receipt), `whole-preview-data-receipt.json`, `0-source-wall-actual-webgpu.jpg`, `1-source-wall-actual-webgpu.jpg` and `3-source-wall-actual-webgpu.jpg`. All raw PNGs are retained with SHA-256 captured receipts.
