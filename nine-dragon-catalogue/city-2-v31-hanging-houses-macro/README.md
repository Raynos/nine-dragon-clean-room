# Hanging Houses macro facade · source group 2648

**Five candidate models and optional separate material-only proof.** Existing Nine Dragon City 2 tower only; no skyline addition, no gameplay/collision change, not installed or GPU-tested. This pass rejects the previous subpixel trim strategy. The actual authored Carp-on-cables and Hanging Houses fixed lenses see this built housing shell from another front. Native source coarse triangles plus CPU nominal aperture proxy are used in the matched screenshots; they are not live dressed gameplay.

## Exact source location and scope

- Main pin `b0ec1b3684f5fe68a23bcb1af2be871777c82794`.
- Original piece **21891**, active post-undress index **21745**, group **2648**, native source row **260594**, cell **1,5,0**, seed **122**, center **(-177.598, 349.25, -224.796)**, half-extents *(5.4, 24.25, 5.75)*, yaw -80.404°. This is one existing 10.8m × 48.5m × 11.5m housing tower, not a proxy or new building. Stock packed geometry is 12 triangles.
- Actual 4 worker fronts, 272 native bays, 197 closed window/balcony addresses (195 non-walk), 201 actual holes, 204 nominal painted apertures. All preserved; all source 289 cuts, 334 current native approaches/sills untouched. SHA256 of packed city release and front archive, active geometry hash, 620 exact dependency blobs in source-receipt.json.
- Source photo context is the native packed geometry extracted from current Cells, not the other side of the game pipeline (no complete district painters, atlas shader, lighting, crowds or effects).

## Five different solid architectural models

The geometry is grouped into five coherent elevation bands, fit only to the intersection of blank opaque actual front and nominal painted fields. Min fitted field 0.8m × 0.8m; maximal rectangles with actual mask and source neighbor SAT checks, rather than individual small window trim. All render-only shallow relief at 0.105–0.42m outward from the original source plane, never added navigation or physics. Profile shapes are independent of palette and model dimensions.

| Native Shape/GLB | Fitted fields | Wall footprint m² | Added triangles |
|---|---:|---:|---:|
| Charred stone plinth with battered courses | 10 | 70.11 | 440 |
| Alternating clay rain-screen wedges | 20 | 85.33 | 1,680 |
| Pleated oxidized service-wall folds | 17 | 105.73 | 1,292 |
| Twin oblique mineral chevron wedges | 15 | 70.02 | 420 |
| Stepped roofward blind-field termination | 7 | 54.34 | 280 |
| **Total** | **69** | **385.53** | **4,112** |

Fitted rectangle footprint includes the module's bounding rectangle, not installed shader coverage or new usable floor area. It is **17.82%** of the original 2163.1m² vertical envelope; no broad painted facade is being claimed as a unique new building. Per-face results include 117.92m² x+, 121.29m² x-, 114.82m² z+ and 31.50m² z-. Blocks at the bottom of each elevation band can be invisible at the actual source lenses due foreground occlusion.

## Native fit and interchange checks

- Source exact fronts rebuilt from pinned archive and native `Passages.bays`, original 59,506 pieces / 59,236 post-undress active pieces; 1,853 nearby native row OBBs. Exact stock phase and geometry byte hash rechecked; far and phone candidate source row admitted. Max archive-corner disagreement 0.0000153m. Actual worker openings/fixtures, nominal apertures and neighboring source OBBs protected.
- 363 proposals (including reservation/shallower retries), 69 accepted, 294 rejected by native neighboring OBB SAT, 30,677 actual worker mask checks, 43,923 nominal-mask checks, 4,151 SAT axes. 69/69 native approach projections passed. Source row helper refuses all 483 intentionally wrong mount identities; per-cell world transform max deviation 0.00001221m.
- Five unique native Y-up GLB geometry designs (not variants or color swaps), all parsed using Three GLTFLoader. Native built Shape has 8,094 vertices / 4,112 triangles, no degenerate or reversed triangles and max model rectangle overrun 1.91e-7m. Independent exact accepted-record fit recheck validates 6,822 current worker masks, 8,349 nominal masks, 568 candidate pair guard checks, 5 nearby source OBB SAT checks, normalized geometry uniqueness, and all material alpha guards. Additional per-cell Shape arrays and uint16 indices total 348,432 unpadded bytes, not runtime-admitted GPU storage. The 20B/vertex + 4B/index compact far-slot formula would be 211,224 unpadded bytes before reservation/alignment; no native Whole capacity harness run for this candidate. A downstream integration must reserve exact cells/draw lifecycle, ensure near workers preserve current geometry, and run live matched device captures.
- CPU nominal masks are not the actual GPU derivative/anti-aliased mask. Only conservative source-worker and CPU mask preservation is certified. Model materials in GLBs are source-native Shape scan/tint semantic approximations; not a copy of the native atlas shader.

## Actual fixed source camera visual evidence

Both current source-authored `tools/media/shots/golden.js` camera lenses unchanged in this pin. Exact candidate triangle vertex bounds project all outward-facing frame-intersecting models above 1.5px shortest dimension at 1440×900, versus the previous micro trim mostly <1.5px. Median per-family minimum screen edge substantially improved (see screen-bounds-receipt.json).

Full context first-hit tests using Blender BVH: source frustum-selected native coarse Cells including identical surrounding stock triangles, exact camera eye/target/FOV, no re-aim. Candidate triangle must be first by >5mm against stock geometry. These are reference CPU rays, not a claim of in-game visible pixel count or draw admission.

| Authored camera | Stock coarse triangles | 1440×900 first-hit rays | 160×100 first-hit rays | Exposed model families |
|---|---:|---:|---:|---:|
| golden/carp-on-cables | 276,515 | 3,656 | 48 | 4 |
| golden/hanging-houses | 362,305 | 1,177 | 18 | 3 |

The original opaque tower is visibly plain compared with near detailed housing native context. Candidate broad fields make a larger change to the internal facade shape/material read at distance (original stock roofline and placement preserved) than small trim, although the safe-blank constraint produces patchy fragments and this **is not yet a cohesive whole-city visual solution**. The plinth is foreground-occluded in both of these authored lenses; it remains usable at other views only after native and game test. In-game materials, masks, timing, LOD blend and FPS must still be established.

## Separate masked material-layer experiment

Optional CPU-baked four RGBA fields for this exact existing tower. It applies muted continuous macro color and broad 0.48m band shading only to opaque safe wall, blending 0.25m into the protected area on its *outside*. A 24 texels/m grid guards the union of actual worker windows/walk bays/fixtures, nominal apertures/fixtures, outer edges and below-floor 3.05m. Nonzero-alpha material area is **657.59m²**, 0 protected nonzero-alpha texels in four faces. This overlaps the 385.53m² model footprint, **do not add those numbers** as unique surface coverage. The Carp-on-cables coarse triangle source lens has 2,340 further visible nonzero-alpha material first-hit samples after excluding geometric relief and foreground (1,393 alpha-equivalent samples), and 21 at 160×100 thumbnail (12 alpha-equivalent). The geometry itself has 3,656 direct candidate-first rays. This is separately measured and neither statistic is actual game rendering. Layer is not a sixth model, not a production texture shader; source wall/house paint and lighting still require GPU verification. The optional third panel uses the exact same coarse native scene and mask protection, no altered window positions, no game shader or source modification.

## Reproduce

Use the pinned read-only source plus exact release file and current independent native approach register. Set CITY2_THREE_DIR and CITY2_RAPIER_FILE to compatible local packages. Node 24 experimental type transform, Python/NumPy/Pillow/SciPy, Blender 4.3.2. 
```
node --experimental-transform-types extract.mjs PIN PACKED CURRENT_SILLS source-native.json.gz
python fit.py source-native.json.gz .
node --experimental-transform-types validate.mjs PIN PACKED source-native.json.gz candidate-mounts.json.gz .
python export_glb.py .
node validate-loader.mjs .
node --experimental-transform-types verify-mounted.mjs PIN .
python project.py . PIN route-lenses.json
node --experimental-transform-types extract-wide.mjs PIN PACKED route-lenses.json . WORK golden/carp-on-cables
blender -b -t 3 --python render-wide.py -- WORK
blender -b -t 1 --python visibility.py -- WORK .
python compose.py WORK . carp
# repeat extract/render/visibility for golden/hanging-houses, name receipts separately
blender -b -t 2 --python render.py -- source-native.json.gz placements.json.gz native-candidate-scene.json.gz WORK_DETAIL
python compose.py WORK_DETAIL . detail
python material_fields.py .
python independent-check.py .
blender -b -t 1 --python material-visibility.py -- WORK . carp
blender -b -t 2 --python render-material.py -- WORK .
python compose.py WORK . material
```
The wide shots are 1024×640 each, 32 samples, exact fixed source lens; the labelled enlarged crop does not change that lens. Detail is a separate 900×1100 native local source inspection, 48 samples, actual source eye re-aimed and zoomed to tower center, not original game FOV. The render-receipts and source manifests record actual source and scene limits. No source game/collision files have been changed.
