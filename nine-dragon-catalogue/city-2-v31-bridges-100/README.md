# Golden Bridges / group 100 — existing structural bank
**Source pinned c7cd286cee4e531283634407392ca300b0b25588.** Exact source release 878defec, SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. User's target is the existing Nine Dragon City 2, not a standalone tower. This remasters three already-existing source rows in one cell with coherent facade fields and structural depth. No production/game/collision changes.

Previous 960x600 source-native pixel area ranking assigned 5,063 first-visible pixels to the upper blind-back paint80 owner **stable piece377 row235239 cell2,1,3**. Current source-native replay resolves the same row and two directly related parts: lower piece376 row235238, and existing bearing slab378 row235240. This is a two-part 15.66m-wide, 35.6m-tall facade plus 0.9m existing top slab; the slab roofs are not new structures. Paint80 is a structural wall treatment with stock window pattern; not evidence of newly created apartments.

## Five independent model families
Four different reusable geometric profiles actually fitted to disjoint guard-clear rectangles within the existing wall plane, plus the existing cap re-profile. All 24 wall instances use one of the four independently shaped families; GLB representatives are exact real fits, not abstract sample-only variants.

| Family | Geometry | Exact fits |
|---|---|---:|
| 01 transfer spandrel | Layered horizontal inward ledges and concave shadow courses | 14 |
| 02 shear slot | Tall folded vertical channel with central rib and tapered ends | 2 |
| 03 diamond coffer | Deep diamond-shaped cast concrete cassette and face center | 4 |
| 04 raked masonry | Skewed repeating sloped masonry recess and ridges | 4 |
| 05 stepped bearing shelf | Existing roof slab: three underside bearing steps, entire original top plane intact | 1 existing slab |
| **Total** | **5 geometrically distinct families, 7 GLBs** | **24 fitted modules + cap** |

Four representative GLBs contain exact original-source profile geometry; two full assembly GLBs join those profile meshes back into the source wall face plus original unaffected face spans. The fifth family GLB is the actual existing cap. Representatives and assemblies are not additional unique model counts. The four module GLBs are inward replacement patches, NOT standalone overlays: a downstream runtime must replace only the exact matching native wall section (the coplanar source would otherwise hide the inset). Source cell stock 36 tris -> candidate 2,124 tris (+2,088), 71,776 estimated native added bytes from imported vertex/index counts; no actual Whole allocation/GPU timing proof.

## Strict current source fit and worker mask
- Replayed original Cells with active post-undress native stable ID, exact row, native OBB/rotation and current stock cuts. The three target source rows are all desktop and phone far-admissible in the stock filter. All candidate geometry inside exact original source envelopes; no outward geometry, no new traversal. Near stock remains unchanged.
- Current 22 decompressed worker-address shards are byte-identical to the last batch; all 110 unique closed addresses matched. Direct, separate pinned source-native CityFronts/Passages extraction additionally matched all 8 faces, explicitly guards all 112 actual holes including **two walking doors**, entire 49 actual fixture bays (including their perimeter), and checks actual cut bands. 334 current approach sills were supplied to Passages, and all 289 current cuts retained; no new or moved doors, usable volume, collision or apron paths.
- The mask is a conservative union of nominal source paint window/fixture footprints, actual closed worker aperture extents and the direct actual worker guards. 230,793 protected quantized texels byte-identical in stock/candidate CPU material proxy; 77,731 opaque texels changed. Both source-face and guard hashes recorded per face. Fully guard-clear inset rectangles cover 97.464m²; all 1,312 nonplanar triangles inside their permitted UV box. Independent analytic continuous masks checked 534 actual hole pairs, 270 full walk/fixture bay pairs and 1,324 nominal source paint opening/fixture pairs: zero conflicts. Deepest module max .46m inward, not a new projection outside the original OBB. This is source mask verification, not runtime shader equivalence.
- Sharp concave folds caused 24 corner normals on the lower bank to deviate behind their own triangle; these 24 corners now split onto their existing triangle unit normals. All indexed corners across seven files have positive geometric-normal cosine (minimum .01364); triangle geometry, winding, positions, UVs and textures remain unchanged, hence the triangle-normal CPU raster images are byte-identical. Updated incremental imported vertex/index estimate: 71,776 B. Every final GLB reopened successfully in Blender 4.3.2, finite indices/normals/positions/winding and OBB fit verified independently, all five representative normalized geometric signatures distinct. Embedding textures in prototype GLBs is for interchange/offline model inspection; normal game rendering uses its own source shader. T-junctions along planar section boundaries may need native mesh joining; not certified as watertight physics surfaces.
- Coherent broad muted blue-green mineral structure, warm ochre crown, grouped 7.8m vertical banks and 13.6m level bands; source window/fixture masks override all candidate paint. This is not 110 individual newly modeled windows, and closed-view stock identity and protected source paint remain unchanged.

## Photographic evidence
Source authored fixed golden/bridges camera eye (-55,150,60), at (-40,140,-120), FOV54. Exact current native Cells.make on 93 union-frustum stock cells with original terrain, standing roofs and current source near/far cell selection (source's no-hero eye fallback); directly excludes only the 3 original target rows and reinserts each arm. 594,296 unchanged context triangles, 36 stock /2,124 candidate target triangles. CPU perspective raster at 2440x1520 supersampling, downsized to 1220x760. In the full source lens, upper source piece377 is first visible at 32,442 stock supersamples (~5,020 equivalent at 960x600, previous independent raster 5,063); lower piece376 is cropped out. **8,020 samples change ≥8/255**, 0.216% of full frame; all differences occur in stock/candidate target pixel union. Same-eye detail re-aimed 18° camera: 118,591 samples changed (3.20%); fully visible exact existing silhouette. Both arms share identical lighting and stock context. Source wide shows this target occupies the bottom edge; this alone will not remedy all distant architecture. Other large visible native groups still need work.

Photos are native geometry + source paint approximation, not live gameplay or production shader. The wide photo presents the complete actual lens and accurately enlarges the corresponding crop; detail re-aim is a separate camera inspection at the same source eye, not actual route gameplay.

## Reproduction
Run read-only extraction against exact current pin, current packed 878defec release, current worker register. Set CITY2_THREE_DIR and CITY2_NODE_MODULES. Use the included scripts in order:
- extract.mjs PIN city.gz work/native-stock.json.gz source-receipt.json
- faces.mjs PIN city.gz native-faces.json.gz
- worker-guards.mjs PIN city.gz worker-guards.json.gz
- context.mjs PIN city.gz work
- python build.py . CURRENT_REGISTER work
- python check.py . work
- blender -b --python validate.py -- .
- python project.py . PIN
- python raster.py . work
- blender -b --python render.py -- . work (optional Cycles quality inspection)
- python compose.py . work

Large regenerated stock context geometry, scene arrays and texture PNGs are not duplicated in this art package. Embedded prototype textures are in their GLBs. No game source modifications or installation.

Optional slow Cycles inspection was stopped after the two verified CPU-native images were complete, so no Cycles-render result is claimed. The reproducible Cycles script remains available for downstream inspection.
