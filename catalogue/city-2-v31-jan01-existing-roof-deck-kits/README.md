# Existing-city roof / terrace remaster — current-source candidate

**Not installed. Not a gameplay screenshot or a PS5-quality certification.** All tests use current public main `9354cb494088c0af2cf7a01f7832feefa5a6b6a3` and exact packed release SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.

## A — Broad existing FAR roof and fascia bank candidate

Actual source audit: existing runtime reconstruction with `builtCity`, `undress`, `hollows`, 289 room cuts, 3,123 standing roof records (4,283 raw), 330 original cells, 59,239 active source pieces. All loaded 671 source blobs verified against exact public pinned Git tree; zero mismatches. Candidate is intentionally limited to current whole exact source code18/19 original caps and side fascia; previous selected/held IDs were excluded (8,756 holds). No altered geometry, topology, collision, walk surfaces, near cells, underside, door/window aperture or new skyline. Source face register 44,493 rows; selected material owner source-piece intersection zero.

Native CPU triangles projected into nine actual authored current source cameras; no dynamic district dressing, conservatively tested card occlusion, CPU approximation of materials/lighting. Of 3,324 eligible native whole original owners, 1,057 appear in selected exact first-hit masks in these sampled distant camera views (physical original cap area 50,241.176603 m²; not screen area). Shader candidate uses low-frequency weatherproofing and standing-seam roof bands, meter-scale drained slab bays, muted roof oxide / mineral shades, fascia coping and weathering seams. Modification of opaque roof/side color only, range feather 62–102m, no coverage in stock source near cells.

Nine original views (960×600 each) show 33,551 selected pixels modified; 31,191 changed significantly (max-channel RGB ≥8). **Zero changed pixels outside selected first-hit masks**. Best significant-pixel counts: Spiral Down 8,185; Tea Hill 5,167; Train Bridge 3,984; Square from Above 3,618; Carp on Cables 3,604; Whole City 3,548; Edge 2,814. Mills 267; Hanging Houses 4. Scope does not mean the entire roof area or all source owner instances are simultaneously visible. Whole city improvement remains subtle at full FOV; Spiral Down is strongest. `results/golden-*-matched.jpg` and crops are honest same-source camera **CPU proxy**, not actual source-renderer screenshots. `roof-material-proof.json` keeps exact original eligible selected rows, per-lens masks/counts and byte hashes; `all-receipts.json` records exact original native geometry hashes per cell.

## B — Ten source-fitted medium-distance roof architecture candidate families

Ten original actual standing-row structures with visible FAR first-hit proof in these authored source views: stair head, awning canopy, complete garden bank, arbour/pergola, loft/utility hut, cooling plant bank, hipped roof light, service pipe bank, sign gantry, parapet bank. Original source records remain intact. **10 distinct new complete GLBs, 10 canonical fitted original source row tuples, 321 closed components, 10,672 triangles total**. Original canonical native coarse representation 576 triangles (candidate ≈18.5× coarse budget); corresponding source-detailed near topology 19,792 triangles (candidate ≈46% fewer). These are complete row candidates for opt-in medium-screen-size tests, not 321 new assets, no arbitrary repeated placements, no full-city installation, no guarantee of rendering savings; the roof-light alternative is heavier than its detailed near model. All ten individually fit within the union of original source coarse and actual detailed near AABB with zero overhang; near rendering, walkable area and collision remain original.

Independent binary GLB parser verifies normalized distinct geometry and binary hashes, no repeated-index or zero-area triangles; zero overlap against H22's 70-model comparison cohort. Blender independently imported all ten exported binary models, exact triangle counts and source-axis local bounds <1e-5m. Matched Cycles CPU isolated local QA images are in `model-renders`; not gameplay/context and not the core city-scale remaster. Individual candidates retain their original row transform; do not substitute to another row without fitting/testing.

## C — Actual source WebGPU harness (build-only, no GPU capture yet)

`gpu/roof-block.txt` is an opt-in source-specific TSL patch after the stock `cityWalls` base material, with extra aligned Float32 original source face tags. Shader default unchanged; no near material branch changes. It uses exact source owner/face roles, original stock native geometry and position/normal/index/paint/coord arrays, and quantized real source roof size. `work/prepare-gpu.mjs` reconstructs current original source and verifies exact hashes against independently extracted native CPU source. Frustum scopes for Spiral Down (57 original cells, 300,433 source tris, 75 selected scope owners) and Tea Hill (111 original cells, 445,818 source tris, 583 selected scope owners), no coverage outside exact FAR curtain. Actual source module compile with Vite completed. Do not infer GPU quality or parity from compile. Explicit GPU lane authorization is required by capture script. It will test stock A/B, no-op, candidate A/B, restored default, audit A/B, original source actual GPU attributes and pre-tone hashes. Hold any off-target difference or control failure; do not integrate globally.

## Reproduce

Requires Node supporting `registerHooks`, public main exact checkout including dependencies and the exact packed release, C++ compiler, Python 3 (numpy, scipy, Pillow), optional Blender CPU and authorized WebGPU Chromium. From this folder use absolute `SOURCE` and `RELEASE_GZ` paths.

```sh
g++ -O3 -std=c++17 work/raster.cpp -o work/raster
node work/extract.mjs "$SOURCE" "$RELEASE_GZ" results/
python work/render_roofs.py
# The exact original source model-row selection is already frozen in results/roof-model-queue.json.
node work/roof-source-models.mjs "$SOURCE" "$RELEASE_GZ" model-source/
python work/build_roof_models.py
python work/verify-models.py .
blender -b -t 4 --python work/render_models_blender.py
python work/model_boards.py
# Optional source-GPU input arrays:
node work/prepare-gpu.mjs "$SOURCE" "$RELEASE_GZ" gpu/data/
ln -s "$SOURCE" gpu/source
ln -s "$SOURCE/node_modules" gpu/node_modules
cd gpu
./node_modules/.bin/vite build
cp data/*.json.gz dist/
```

The large CPU visibility raw arrays and GPU source arrays are regeneratable, not part of this candidate pack. CPU raw hashes/lengths are recorded. Compilation and all unmodified source material are not a claim of completed rendering. See `results/source-verification.json` and `gpu/data/gpu-input-receipt.json` for exact hashes. Package is intended for art-branch handoff only; no game main file is changed.
