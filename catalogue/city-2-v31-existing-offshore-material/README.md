# V3.1 offshore existing architecture contrast pilot

Current main source `5d502e81f370f7e6b195d766661a28ebf1cf45f9`. Packed native city release `878defec`, SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. **An existing renderer material candidate, not new skyline buildings, not native playable housing, not an installed game change. Zero new GLBs and zero new designs counted.**

## Why this separate pass

The existing background field in `src/look/light/harbour.ts:166–282` already has seeded tower streets, estate wings, coastal factories, roof plant rooms, real parallax and an animated harbour. It deliberately puts its inherited projection on the far depth plane, after native city geometry. Treating that field as ordinary playable housing leads to the wrong fix. On the authored Hanging Village source camera, the entire offshore bank covers just **4,730/576,000 pixels (0.82%)** after the native mask; the Mill Roofs source camera exposes **42,542 (7.39%)**. Native housing/major concrete banks remain more important to the whole scene, particularly Hanging Village. This is one narrow additional material treatment of existing offshore rows.

The stock source itself builds the exact same 10-triangle units in both profiles. At desktop there are 6,242 stock instances (3,573 eligible existing architectural parts); phone has 3,164 (1,796 eligible). These are actual source rows, **not new models, separate apartments, or part of the native 8,857 housing-block census**. Stock instance attribute bytes, index order, seeded positions, dimensions, vertex count, depth-write policy, frustum settings and render order are unchanged for every arm. No new textures, mesh buffers, draw calls, collision, terrain, shoreline, terminals, moving ferries, quay signals, hills, waves or lighting schedule.

## Reversible renderer trial

`v31-offshore-art.patch` applies to the exact source file (verified `git apply --check` on pinned main, not applied to public main). Pass:

- no flag/unknown flag: stock graph byte-identical in normalized WGSL;
- `?v31OffshoreArt=quiet`: macro opaque substrate shaping only at .65 strength;
- `?v31OffshoreArt=strong`: full substrate shaping and a narrow atmospheric exchange for that opaque portion alone.

The stock derivative footprint is reused, so 20.4 m tenement and 30.6 m office transfer rhythm fades as the footprint grows. Darker service shaft fields, retained illuminated cheeks/edge frames, podium/crown hierarchy provide a coarse architectural read without changing the period, phase, position or seed of individual windows. Scope is `pier=-1`, part -1 or 0, non-plant, non-roof and existing height >20 m (smooth strength to 48 m). The glazing portion is still stock `mix`; glass color, stock glazing and emissive/household/signal layers have exactly the same graph.

The strong arm exchanges air only for the opaque material contribution while preserving the stock `through=exp(-dist/3420)` for glass and emissions. At 2.2 km stock transmission is 0.5256; strong raw opaque transmission is 0.6199, weighted further by the actual eligible mask and non-glass fraction. No global fog edit. At fully glazed samples the candidate correction is algebraically exactly zero. Bright lights are not turned up. All protected/excluded source types have zero admission overlap.

## Current source camera evidence

All views are CPU software diagnostics at 960×600, not game screenshots. Exact actual stock instance attributes came from invoking the game's real `oppositeBank` function. FrontFace instances were projected at fixed tide/clock 0 with inherited stock order (not distance resorted and no far clipping after forced depth). Native opaque masks use current post-undress `Cells` including source cut/roof/land geometry, actual stock requested near-cell map, desktop/phone `showsFar` thresholds, and FrontSide winding. This conservative mask does not reproduce live room admission, district dressing, particle/transparent cutouts, native shaders or fog. No supported GPU or in-game capture. Context geometry is intentionally neutral, sky is a fixed gradient, protected non-architecture offshore components would be neutral; actual terrain/sky/scene grading and screen derivatives are not claimed. CPU local derivatives analytically extend the stock planar face; no GPU quad sampling.

| Source lens | Device | Native occluders | Visible offshore pixels | Eligible material samples | Eligible visible source instances | Strong evening changed | Strong noon changed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Hanging Village | desktop | 444,932 | 4,730 | 4,263 | 44 | 3,929 | 3,997 |
| Mill Roofs | desktop | 343,426 | 42,542 | 37,560 | 202 | 35,693 | 36,338 |
| Hanging Village | phone threshold and stock phone bank | 444,882 | 4,525 | 4,259 | 32 | 3,935 | 4,002 |
| Mill Roofs | phone threshold and stock phone bank | 343,425 | 35,244 | 32,783 | 110 | 31,380 | 31,791 |

All other CPU frame pixels are bit-exact between arms: 571,737 / 538,440 on desktop, 571,741 / 543,217 on phone. Independent delta algebra checks maximum absolute error <5.1e-16 in the NumPy evaluation, with stock glass and emissive hashes tracked separately. No fully glazed samples occur on these distant source views; a separate algebra control confirms zero correction for full glazing. Stock `fwidth(uv)` retained, no added derivative operations. Two photo magnifications show the same original camera crop; no fictitious camera, no art-generator image. Noon and evening source uniforms are literal current `pages/city/hours.ts`.

The images are subtle because the far-away skyline only fills a minority of the frame. Strong is a worthwhile optional comparison, not a production recommendation until rendered in the real game and checked against the original hills/atmosphere. Native close façades remain untouched. Do not promote solely because the pixel delta counts are high.

## Validation and reproduction

- `baseline-shader.json` and `candidate-shader.json`: six exact loaded source Git blob hashes, actual draw attributes and flags, normalized WGSL hashes from Three revision 187's offline node builder. Four stock device/depth setups and 16 candidate modes (default/unknown/quiet/strong), default and unknown exact to stock including full attribute hashes. Stock fragment 18,308 bytes, quiet +1,120, strong +1,522; vertex shader byte length unchanged, node constant names normalized for hashing where present. Zero texture samples and two derivative calls in all harbour fragment graphs. No GPU compilation.
- `native-receipt.json`: current source 624 Git blob dependencies, actual city release and four source geometry projections. 330 cells, 289 cuts, 3,123 standing roofs and 59,236 active post-undress city pieces.
- `source-view-receipt.json`: 8 color/owner/mask receipts, source camera IDs, exact counts and protected sets.
- `verification.json`: actual source row admission proof (6,242 desktop, 3,164 phone), protected classes with zero overlap, geometry/material default identity, source-view scope invariants, convex attenuation math.

Rebuild locally from the exact main checkout, stock packed city asset, stock Three 0.187 and project dependencies. In this package directory:

```bash
mkdir -p ../raw ../overlay
export CITY2_THREE_DIR=/path/to/node_modules/three
export CITY2_NODE_MODULES=/path/to/node_modules
python make-patch.py /path/to/current-main ../overlay
git -C /path/to/current-main apply --check "$PWD/v31-offshore-art.patch"
node --experimental-transform-types shader.mjs /path/to/current-main ../raw
node --experimental-transform-types shader.mjs /path/to/current-main ../raw ../overlay
g++ -std=c++17 -O3 raster-owners.cpp -o ../raw/raster-owners
# raster-native expects native-mask.py in the sibling publish directory.
node --experimental-transform-types raster-native.mjs /path/to/current-main /path/to/city.gz route-lenses.json ../raw
OPENBLAS_NUM_THREADS=1 python bank-probe.py ../raw
python verify.py ../raw
```

Raster uses a pipe to avoid temporary native scene matrices; large raw rasters are compressed only while computing the receipts.
