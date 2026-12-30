# Group 2664 — broad opaque architectural rhythm across existing stacked housing

**Prototype-only art handoff, not gameplay or production integration.** Current main pinned to `b0ec1b3684f5fe68a23bcb1af2be871777c82794` and packed release 878defec SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. The actual group stands at approximately (115, 290, −132), rising from 250 to 329.5m east of the existing rail bridge. It has 109 source pieces, 64 source-classified `homes` blocks, and 104 independently re-read source-front archive faces with 454 distinct closed-view records. The current post-undress active piece index, stable string piece ID, exact row/cell, source OBB, native far tint/seed phase and archive plane were checked. Current 40 source full-far housing owners support all 104 archived faces; the other 24 homes have no eligible full worker face and remain unchanged. One front with actual band treatment was held back. No standalone skyline structure, invented residence, new aperture, displaced box, altered collision, or changed existing layout.

## Five distinct broad model systems

These are original native Shape geometry designs used *only* where actual opaque source masks permit them, rather than geometry or color variants pretending to be different models.

| Family | Fitted assemblies | Added triangles | Design distinction |
|---|---:|---:|---|
| Folded slab shoulder casting | 87 | 2,784 | Large folded concrete cap with contrasted band, angled top and underface |
| Post-tension spine | 44 | 2,464 | Tapered forged spine, recessed longitudinal joint, top and bottom return |
| Louvered blind wall | 36 | 1,728 | Solid enamel wall panel and three projecting clay blades, no false opening |
| Massive spandrel apron | 39 | 1,248 | Articulated slab band with chamfer and stepped lower trough |
| Banded ceramic coffer | 31 | 1,488 | Beveled solid pressed ceramic field and two opaque inlaid bands |
| **Total** | **237** | **9,712** | **Five unique GLBs and native parameterized families** |

40 exact housing rows, 78 fitted faces, 1,133.75 m² cumulative rectangular mounting bounds (not projected or visible area). Native worker/archive and packed nominal masks are held. Source rows include 5,496 nearby stock bounds for SAT rejection. Each accepted candidate fits only in opaque clear rectangles (minimum 0.68m width, 0.59m height and 0.91m² area; actual widths/heights in placements.json.gz). Existing native stock body meshes and private view identities unchanged. 
- 55,535 near worker and 79,255 packed nominal comparisons; 7,029 neighbor possibilities and 76,419 SAT axes; 5,982 proposals rejected prior to native mount. Native Passages 237/237 safe, 1 altered front held. 104 exact archive/native phase checks, worst original plane corner displacement 0.0000267m.
- Native Shape geometry: 18,744 vertices, no reversed/degenerate triangles, all vertices inside the bounded rectangle/depth with maximum model-local numerical excess <0.00000043m; positive visual relief ≤0.50m outside the original facade plane. Render-only, not collider overhang. Each representative GLB imported through installed Three GLTFLoader. Exact active row/seed/tier/face/cell-dependent mounting proof accepts 237 and rejects 1,659 identity/state mutations; maximum world transform rounding deviation 0.0000149m.
- Headless candidate batches: 808,032 bytes of unpadded actual native Shape attributes/indices, max cell 543,648 bytes; existing body boxes unchanged. The separate candidate geometry is **not** allocated or installed in the production GPU Whole/far path. Do not promote until a far-only lifecycle, source-owner masking/retirement, current buffer/phone capacity, transition and actual in-game quality checks go green. Candidate is not a change to the near painter or current game.

## Exact source-camera visibility matters

Pinned `tools/media/shots/golden.js` declares `golden/train-bridge` eye (70, 290, 60), target (0, 270, −120), 54° FOV. The prior route census had nine raw first-hit samples on five exact owner rows (22077, 22103, 22108, 22143, 22145). This batch preserves those rows, all five receive assemblies (57 candidates before native validation); all 237 assemblies pass final validation.
- At the unmodified 1440×900 source camera, 81 front-facing candidate bounds intersect frame; 73 have ≥4px minimum projected bounding span. Family median span 4.44–9.18px. 50 provisionally clear at least one local stock OBB sample, 354/729 rays across the frame-facing modules. These are bounding and local-ray estimates only; not live screen-coverage figures. 
- Matched deterministic native depth raster independently recomputes actual stock geometry and terrain from 116 full union-frustum Cells, 1,078,209 vertices and 508,163 stock triangles. With fixed common source palette/directional light/atmospheric proxy, supersampled at 2560×1600 with perspective near clipping and final nearest-depth ownership, the exact assembled candidate triangles produce 13,750/4,096,000 occupied samples in the authored full view (0.336%, equivalent ~3,438 pixels at 1280×800). All five model families register nearest-depth fragments; mean max-channel difference at their covered samples is 35.7/255. Same source eye, re-aimed 26° visual inspection, 36,868/4,096,000 samples (0.900%, equivalent 9,217px). Of course neither is the real game shader/dressing/mask/residency. This *demonstrates* the foreground bridge dominates the frame, while the target stacked face is a thin right-hand visible strip. The actual giant bridge arch and opaque adjacent structural faces are substantially higher-impact next candidates. Do not present the complete city background as remastered based on these 237 fits. 
- Screens are labeled actual source native *geometry* depth-raster comparisons, with identical source nominal CPU mask proxy apertures of group2664 each arm. `01-group2664-wide-comparison.jpg` is the unmodified golden lens; `02-group2664-inspection-comparison.jpg` is expressly re-aimed to inspect the fitted housing. No terrain replacement, game shader, runtime near layer or actual live rendering claim.

## Reproduction

Use Node with TypeScript experimental transform support, Python/NumPy/Pillow, C++ compiler and read-only pinned current source. Installed compatible Three/Rapier modules via CITY2_THREE_DIR and CITY2_RAPIER_FILE. Use the exact packed release file and previous verified housing-block register; current group membership is recomputed from `piece.shape==='homes'` and compared to that register. Native approach sills are independently rebuilt in extraction and validation.

```
node --experimental-transform-types extract.mjs PIN PACKED PREVIOUS_SILL_REPORT source-native.json.gz PREVIOUS_HOUSING_REGISTER
python fit.py source-native.json.gz .
node --experimental-transform-types validate.mjs PIN PACKED source-native.json.gz candidate-mounts.json.gz .
python export_glb.py .
node validate-loader.mjs .
node --experimental-transform-types verify-mounted.mjs PIN .
python project.py .
node --experimental-transform-types extract-route.mjs PIN PACKED PREVIOUS_SILL_REPORT WORK
python raster-input.py WORK .
g++ -O3 -std=c++17 raster.cpp -o WORK/raster
WORK/raster WORK
python compose.py WORK .
```

Model files contain native source-addressed visual candidate parameters, no mutable stock game source. Do not reuse placements on changed source pins without re-running all safety checks. `render.py` is an optional matched isolated model-render recipe, omitting outside groups; the full Cycles comparison was not completed during this batch. Published photos are only the verified raster comparisons.
