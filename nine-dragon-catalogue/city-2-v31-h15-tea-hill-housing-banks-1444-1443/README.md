# H15 / Existing Tea Hill groups 1443 + 1444: rectilinear worker-front remaster

**Source** Nine Dragon City's current main commit `43c4aa16b63fff490a1ce5b805fa2e0a1005720e`; residual queue from preceding H14 art commit `e66b50ebe76eb0f3140e6f002fae9450166ef941`. No new building plots/owners, no runtime installation. Development package for art branch only. The eleven GLBs are complete watertight native-fit example owners (not generic façade panels); placements manifest contains the exact candidate replacement triangles for all mapped existing owners. Existing stock near geometry, top/bottom, collision, aperture, window light and worker phase are retained.

## Audit and actual changes
- 119 exact native residual rows, 119 unique stable source owners (62 group 1443; 57 group 1444); no older complete or partial owner overlaps, no native identity drift. 476 upright source faces, 357 direct full/desktop/phone corner/index comparisons; 1,776.624187 m² unchanged original upper faces.
- 116 actual changed existing source owners: 80 physical relief, 36 material-only. Three fully held owners. 159 physical faces, 319 inward relief pockets, 1,090.248698 m² physical affected source-face area; 9,184 total candidate outward triangles including unchanged faces. 1,884 triangles across the 11 complete GLB examples.
- 400 actual worker fronts, 1,601 clipped/raw bays; 672 apertures (659 closed, 13 other), 502 fixtures and 30 walk guards. All 659 exact closed addresses independently verified against current H15 registry; zero previous closed guard overlap. These are protected original windows, **not** new window models. 1,064,578 protected texels remain byte-identical.
- Geometry follows the source's 8/10/12/14m retaining wall tiers, skinny retaining backs, and actual phase 66/68/70/72 housing rows, not freeform shapes. Nested plane-aligned rectangular rebate rings with planar floors and matched ring depths replace prior triangulated fold aesthetic. Depth bounded .07–.12m, adjusted to original footprint and actual fixture/worker guards. Family 07 phase64 dense remains material-only; it is not counted as physical model.
- Explicit holds 184/379 (world Float32 projected degeneracy), 362 (first source-lens protected RGB mismatch). Conservative rollback then complete rerender. Final world Float32 projected triangle winding strictly positive, min projected double area 0.0053294 m². Conforming stitch repairs 22 faces, adds 53 triangles; no internal T junctions, bounded original four outer edges.
- 11 normalized GLB geometries/binary hashes independently validated, zero duplicates against 208 verified H10–14 models. No claim that 116 placements are 116 unique GLBs.

## Files
- `asset-index.json`: exact model identifiers, geometry and material coverage; each example's native owner and mesh hash.
- `placements.json.gz`: frozen actual source replacement map incl. signed stable owner, original corner/paint/phase address, fractional source-coordinate reconstruction; don't mount rounded UInt8.
- `source-owner-queue*.json.gz`, `prior-residual-queue.json.gz`, `held*.json.gz`, `worker-guards.json.gz`, `guarded-closed-addresses.json.gz`: complete audit and handoff inputs.
- `fit-receipt.json`, `independent-validation.json`, `world-float-receipt.json`, `glb-independent-normalized.json`, `glb-prior-nondup-receipt.json`, `current-register-guard-receipt.json`, `visual-final-receipt.json`: checks and exact hashes.
- Five matched native source CPU views: 3 actual source lenses (golden tea-hill, archive dive + golden whole-city) and 2 isolated exact source groups from same tea-hill source eye, re-aimed. These are offline source-stock CPU diagnostics with approximate materials/lighting; not GPU screenshots, not dressed live city, not gameplay and not proof of production frame-rate. Unrelated pixels and exact original worker guards tested bit-identical before JPEG display encoding.

## Reproduce the frozen visual QA (no production game boot)
Run from a writable working area with current pinned game's native source checkout, its native packed city archive (gzip), installed matching Three.js and native build dependencies, Python/numpy/scipy/Pillow, and Node experimental TS transform support. The frozen source hash and expected camera/guard receipts are included. A clean temporary directory is required. The steps below consume the existing frozen placements rather than refitting them.

```sh
export CITY2_THREE_DIR=/path/to/node_modules/three
export CITY2_NODE_MODULES=/path/to/node_modules
export OPENBLAS_NUM_THREADS=1
# P is this package, W a writable temp directory, MAIN and CITY the pinned input.
mkdir -p "$W"
tar -xzf "$P/source-face-materials.npz.tar.gz" -C "$W"
g++ -O3 -std=c++17 "$P/raster-in-place.cpp" -o "$W/raster"
bash "$P/preview.sh" "$P" "$W" "$MAIN" "$CITY"
python "$P/compose-bank-review.py" "$P" "$W"
python "$P/visual-finalize.py" "$P" "$W"
```

The package's construction chain is `rejoin.mjs` → `whole-owner-gate.mjs` → `extract.mjs` (faces) + `worker-guards.mjs` + `phone-corner-check.mjs` → `build.py` → `retriangulate.py` → `finalize.py` → `stitch-collinear.py` → `validate.py`, `coverage.py`, `world-float-check.py`, `write-holds.py` → `whole-owner-source.mjs` → `export-whole-owners.py` + `validate-whole-owners.py`. Registry and prior fit joins are separately recorded in the supplied audit scripts and receipts.
