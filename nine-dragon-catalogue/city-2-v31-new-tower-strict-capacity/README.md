# New Tower strict far capacity — native integration pilot

**Scope:** existing New Tower (group 2700); no new buildings, no new asset designs, no room additions. Five cached structural designs from hour 3 are now exercised against the current renderer's actual far-cell capacity. Default off. This package is an art-branch handoff, not production integration.

## Current source proof

- Main: `f6f01b61ee46d57aac18016778f1f1360eb7de68`. Packed release sha256: `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.
- Native unpack, undress, hollows, 289 room cuts, 3,123 standing roofs, land and Cells: 330 source cells; 59,236 active city pieces.
- Only **178 strict nominal paint-clear** segments from hour 3 are emitted, matched to 136 unique stable original source row IDs in 17 cells. The remaining **640 conditional** segments are held; no unreviewed near row is globally appended. The 11 paint/front/cut/district archive source paths are byte-identical by Git object ID between hour 3 and current main; every source card hash remains unchanged.
- Candidate row identity requires exact source cell / ordinal, near-only tag, center, half-size, rotation, source paint kind and tint, and absence of borrowed collision/story/room ownership. A single mismatch disables the entire affected cell. Maximum float32 envelope overrun 0.003204 mm. Existing geometry is byte-for-byte prefix of candidate geometry.
- Geometry is generated using native Shape, then packed directly into the actual Cells position, signed normals, paint and index representation. Palette is source nearest linear RGB; all new surfaces use concrete render kind16 (including deliberately nonemissive slit design). No new emitted lighting or scripted gameplay.

## Capacity proof

| Metric | Desktop | Phone |
|---|---:|---:|
| Strict source segments | 178 | 178 |
| Affected cells | 17 | 17 |
| Emitted vertices | 7,000 | 3,560 |
| Emitted indices | 8,910 | 5,340 |
| Emitted triangles | 2,970 | 1,780 |
| Whole stock reservation, vertices | 3,076,749 | 2,291,637 |
| Whole candidate reservation, vertices | 3,083,749 | 2,295,197 |
| Whole stock reservation, indices | 4,275,453 | 3,097,785 |
| Whole candidate reservation, indices | 4,284,363 | 3,103,125 |
| Stock / candidate Whole bytes | 78,636,792 / 78,812,432 | 58,223,880 / 58,316,440 |
| Additional reserved bytes | **175,640** | **92,560** |
| Native CPU submitted reserved indices at Terrace eye stock / candidate | 2,653,962 / 2,662,872 | 1,972,734 / 1,978,074 |
| Native CPU submitted draw spans stock / candidate | 31 / 31 | 31 / 31 |
| OFF stock cell / capacity / Whole comparisons | 330/330 identical | 330/330 identical |

These are actual source-native vertex/index arrays and reserved draw spans, not estimates from design primitives. Runtime frame time, GPU memory driver overhead, shader appearance and gameplay performance remain unverified.

The stock allocation negative control refuses the expanded geometry in cell 6,5,5 (actual 22 strict segments). Native Whole.add succeeds only after preallocating the exact necessary capacities when constructed; no Whole source changes, no late allocation. After native CPU buffer retirement, the actual native update route was exercised with a **mock** WebGPU queue. For the selected clear test row 82676, dirty hold preserves the old visible data until replacement is ready, near loading hides the far cell, dirty rebuild while near stays hidden, far return exposes exactly one representation, demolition hides/filter-removes immediately and later rebuilds. Actual reserved index spans and padded bytes appear in the receipt. The tested stock-empty candidate slot count is zero on this release; a separate positive synthetic slot proves that an initially empty-but-reserved slot can accept geometry after retirement (104-byte write). The physical list hashes remain identical across the entire test; no physical simulation is claimed.

## Integration

`stream.patch` is a source-native default-off patch against the named current main (git apply --check verified). Copy `tower-far.ts` and `strict-data.ts` into `src/zone/city/` of a disposable checkout, apply the patch there, and opt in with `?towerStrictFar=1`. The candidate module is dynamically imported only on opt-in. CityGround reserves added capacity before Whole construction, then appends strict geometry using its existing far callback and the existing gone/bare/painted predicate. Near geometry, collision, room geometry, source map, and stock stream lifecycle are not replaced. The full patched source `stream-pilot.ts` exists only to execute against the unmodified pin and reproduce the CPU test. No source files are changed in the shared checkout.

## Reproduce

Inputs: exact main checkout (including named native source/baked paths and prior Git object IDs), the current 878defec packed city release, hour 3 `restoration-mounts.json.gz` and Node 24 with `--experimental-transform-types`, Three r187, meshoptimizer and Rapier compat installed. From this package:

```sh
export CITY2_THREE_DIR=/path/to/node_modules/three
export CITY2_NODE_MODULES=/path/to/node_modules
node --experimental-transform-types build-strict.mjs /current/main /release/city.gz /hour3/restoration-mounts.json.gz .
node --experimental-transform-types validate-capacity.mjs /current/main /release/city.gz .
node --experimental-transform-types extract-render.mjs /current/main /release/city.gz /hour3/restoration-mounts.json.gz /existing/writable/render-dir
blender -b -t 3 --python render.py -- /existing/writable/render-dir
python compose.py /existing/writable/render-dir .
```

The hooks supply repository-relative TS imports and known Vite card expansion to Node; the source render objects and native CPU batching remain original. The loaded source dependency object IDs are in `strict-receipt.json` and `capacity-receipt.json`. All 330 OFF comparisons and native lifecycle assertions passed.

## Visual evidence and limitations

`01-new-tower-strict-capacity.jpg` shows the existing packed far tower and its strict candidate at the same source Terrace eye (240.4, 425.1, -17.7), re-aimed toward the tower (120,353,140). It is an isolated offline CPU geometry inspection, not a screenshot of the city or its native renderer. Stock near roof context and CPU window projection are identical in both arms; strict candidate triangles come from the exact emitted arrays. The lower source ledges/footing are visibly recovered, with a few roof/cornice pieces. This is conservative, not a comprehensive visual remaster. The 640 held segments, native façade continuity, far-to-near appearance, actual current WebGPU performance and representative live cross-district captures remain required before default promotion.
