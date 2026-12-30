# Phase80 visual repeatability: diagnostic and next A/B test

Current source `7b8b3eaf09dc262ff3538e605e7c3244a37980ab`; existing H16 phase80 package is frozen and remains **visual stability HOLD**. This package is an independent CPU/source/compiler investigation. No new design counts, no Chrome, no GPU/device initialization, no game or branch changes.

## Evidence

- Actual H16 identical candidate buffers produced 29/201 changed pixels on repeat (true Tea Hill source eye / re-aimed inspection). Stock repeat and restored stock were bit-exact, no off-slot bytes, all repeat discrepancies confined to the candidate-change union. Actual nearest CPU front-facing second hit was >24cm; coincident-plane explanation is not supported by those samples.
- An exact face/triangle rejoin of the native pixel-center rays confirms 227/230 repeat pixels first hit generated tag80 relief. These are not all tiny triangles: the re-aimed lens's 200 mapped hits have median screen triangle area 54.5px², p95 83.0px², only 8 below 1px², and median edge distance .434px. 142/200 parent/physical normal dot >.99 (parallel), 29/200 switch source world-axis normal selection, 9/200 shift the 26m procedural lot under actual parent-plane ray projection. Stable changed-control tagged sample is smaller (75 of 300 uniformly sampled changed pixels), so comparisons are exploratory. Forcing the parent-ray plane as material coordinates can shift original floor/bay identity (7 reaim floor mismatches); do not use that method. Parent-normal blend may help seams but is not an adequate repeatability fix on its own.
- **Actual offline compiler evidence:** the pinned Three r187 `WGSLNodeBuilder` with exactly transformed current source graph generated scalar TSL `select(tagged,...)` into an `if (nodeConst78)` (tag varying==80, raw kind==16) enclosing five `fwidth` and five implicit `textureSample` operations. WGSL derivative uniformity diagnostic is explicitly suppressed by Three. This is a strong actionable suspect, not a proven driver cause. Original stock graph already emits many derivative operations in conditional branches and stays stable in the tested frames. Offline graph uses an ordinary native Mesh and no lighting, dummy sign canvas; no claim that generated WGSL is byte-identical to native BatchedMesh/actual PBR capture shader.
- Stock/phase80/targeted uniformFlow fragment graphs: 7,735 / 8,106 / 3,001 lines; 153 / 163 / 87 derivative/implicit-sample operator occurrences. The tag-positive branch specifically falls 10→0 when toggled as below. Code-line/operation counts do not establish GPU execution cost.

## First next GPU A/B test (one-line reversible proposal)

In the **opt-in candidate Vite material only**, change the final phase-tag colour override from

```ts
c = select(tagged, mix(worn(front0.solidWall as V), (front0.solidWall as V).mul(.84), (front0.far as F).mul(.75)), c) as unknown as V;
```

to

```ts
c = select(tagged, mix(worn(front0.solidWall as V), (front0.solidWall as V).mul(.84), (front0.far as F).mul(.75)), c).uniformFlow() as unknown as V;
```

Offline compiler actually emits native WGSL `select`; the 10 operations are no longer nested in a positive tag branch. Do not wrap all global source selects or change ordinary main. This eager-evaluating context can affect evaluation/cost of otherwise untagged materials in the candidate bank, and source graph still contains other conditional derivative operations; **no stability, visual-equivalence or performance claim until actual A/B**.

Use original source eye/re-aimed, unchanged geometry/stock bytes, same fixed lighting/resolution. Capture original vs phase-stock (allow only established ≤1 single-channel noise in reaim, require true source lens exact), candidate first/repeat/repeated 10+ stationary frames, restore, repeat across refill cycles. Same active cells and source camera. Read/verify all actual GPU buffers/retire/restore. Test no-AA first to isolate the proposed fix, then fixed 4x MSAA separately. Fail closed if new stock drift, any repeat mismatch, off-slot write, exact data mismatch or unbounded guard-pixel effects. Compare render cost and draw count on actual hardware later; do not globally force expensive branchless evaluation or MSAA.

## Independent fallback: exact body/relief split

`partition-test.py` independently splits all 32,818 target-cell candidate triangles by constant tag, 3,816 existing tagged relief and 29,002 untagged body. Compact each; zero duplicated vertices, original triangle ordinals and each source attribute reassemble byte-exact. Body uses actual original phase-only material, including exact original Float32 phase, and stock reverts original source geometry. Relief is a **separate mutually exclusive opaque draw bank**, not overlaying/rasterizing the same face twice. Four affected rows; reserve before add; respect same absent/painter/coverage logic; allow absent/empty relief on stock, do not leave stale candidate cells. Test body/relief add, re-add, hidden/zero stock, GPU retirement/refill, and whole-world allocation/draw overhead (Whole's minimum capacity can make this more expensive than raw compact vertex count). No near or collision changes.

`relief-parent-chart.json.gz` is the actual 3,816 compact relief triangles, 11,448 existing physical vertices with exact native geometry/normal/tone/phase and extra parent chart. Parent coordinates are projected from **same existing source UV per physical vertex**, not ray-to-parent reprojection; source phase max error 5.96e-8, world Y delta **0.0m**; parent normals are exact original native bytes normalized. Candidate material `relief-material.mjs` uses source palette/parent chart/stains/lot/3.2m identity, explicit mip levels, analytically bounded distance/foreshortening pixel size, rough solid masonry, zero emission. It is a deliberately simpler proposed procedural material, not visual parity or finished design. Offline generated WGSL is 119 lines with 3 explicit `textureSampleLevel`, no `fwidth`, implicit sample or conditional derivative operations. Only unconditional native PBR roughness normal derivatives remain. Constant Basic test compiles to 53 lines with no derivatives whatsoever. Test Basic relief first to isolate geometry/raster from procedural shading; then derivative-free procedural colour, then parent-normal blending and AA independently. If even Basic repeat fails, investigate batching/raster/overlay ordering rather than widening material changes.

## Reproduction

Use current pinned root, frozen H16 package, exact Three r187. `analyze.py`, `partition-test.py`, `pack-relief-parent-chart.py` expect current workspace package paths. Run `generate-wgsl.mjs` using Node 24 type transforms, existing verified H16 source mirror and Vite config, output directory, exact Three package path. Optional `--uniform-tag` or `--relief-only`. This builds shader source CPU-side with dummy canvas/binding-sharing shim; never initializes GPU. `shader-branch-audit.py` audits emitted direct lexical ancestry, not WGSL dynamic uniformity proof.

No promotion or game integration, no new GLBs or guard counts. Actual H16 candidate visual repeatability remains held.
