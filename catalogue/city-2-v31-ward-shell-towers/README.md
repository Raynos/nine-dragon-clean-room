# Nine Dragon City 2 — west ward tower relief families

Source pin: 1b237f686e71caf396917d14fcdac81e65257424 and native packed city release 878defec (SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c). Existing city only. Native source CPU diagnostic and model candidates, **not** installed game, live render, or reconstructed gameplay screenshot.

![Five current source tower details, stock and candidate](04-ward-tower-matched-details.jpg)

![Actual archived source dive camera, CPU current source](01-ward-tower-dive.jpg)

## Actual current source fit

Five real existing groups 2651, 2653, 2654, 2655, 2642; stock geometry contains five phase-68 residential shells and their five existing concrete slabs. All ten exact current FAR+phone source owners reconcile with the supplied current native queue by cell, row, active piece index, stable ID, OBB, rotation, paint and cut-original signature. Exact stock cell position/normal/paint checks on four current Cells. All 40 vertical source faces mapped; no stock upper or lower horizontal surfaces changed, no layout, near, cut, collision or traversal change. Earlier 31 hour placement ledgers available on this workspace contained none of these 10 stable source IDs. 657 unique pinned source dependency Git blob hashes verified; 601 working-tree bytes independently matched. Previous eight-lens clear FAR sample opportunities for these groups totaled 28,510; this is a prioritization diagnostic, not installed coverage.

Actual original (not rounded cell-fragment) active source owner centers recover all five worker owners and 20 exact current CityFronts from current worker archive. 1,393 actual clipped/raw bays, 1,152 actual holes, 1,125 closed apertures, 1,258 fixture keys and 45 walk bays. Every recess is restricted to the exact physical union clearance of source phase-correct nominal window/fixture masks and real worker raw/clipped hole and fixture/cut rectangle guards. Original household/phase, balcony, door, and lamp identity remain unchanged. Masked material remains stock for protected pixels. The represented aperture counts are identities audited, not newly modeled or installed windows.

## Five distinct geometry designs, with actual source ownership

| Family | Source group | Faces | Final geometry faces | Pockets | Pocket area |
|---|---:|---:|---:|---:|---:|
| Deep-fluted terracotta pilaster — chamfered split vertical channel |2651|8|6|22|153.16 m²|
| Stepped copper sill spandrel — two asymmetric horizontal relief shelves |2653|8|6|22|94.01 m²|
| Octagonal limestone ashlar — recessed eight-facet coffer and chamfer rim |2654|8|7|31|208.19 m²|
| Chevron braced panel — three-point interior V fold |2655|8|8|40|241.58 m²|
| Double-well ceramic base — raised interior divider and two offset recesses |2642|8|8|40|275.24 m²|
| **Total** | **5** | **40** | **35** | **155** | **972.18 m²** |

Five distinct GLBs are actual representative shell surfaces, not five recolors of the same model. Full source-mapped fitted geometry arrays cover all mapped faces. 3,186.07 m² opaque material field, overlaps relief; do not sum. 4,168 final outward triangles vs 80 stock; +4,088 net. Geometry lower-bound 88,025 added unpadded bytes, optional analytic float2 source coordinate 17,528 bytes, not actual measured GPU storage. Five geometry-sensitive faces globally held (9,11,17,19,31), leaving original plane while opaque-only material remains masked. Two initial near-collinear outer-plane triangles (faces 8,9) repaired by small deterministic strictly inward pocket shrink and retriangulation; face 9 subsequently held after a source-camera protected first-hit delta. Face 8 retained after all local/world tests.

Independent final checks: 4,168 finite Float32 world nondegenerate triangles, 320 source corner world/local byte comparisons, 63,306 exact physical pocket vs guard rectangle separations, 3,172 inward triangles bounded by their own recess rectangle, 352,755 guard texels exactly equal. Embedded GLB parser verified five binary hashes, exact representative geometry/UVs, normals, source dimensions and texture source. No renderer integration.

## Three same-source CPU camera comparisons

* Historical actual archive dive at 8,982.61558 ms (52° FOV, exact prior eye/quat/up including roll); current-pinned stock native depth geometry. **Not** a live game capture at that time.
* Current authored Mill Roofs mill-roofs/rise source settled camera from current root camera probe; exact prior and current eye/target/FOV match.
* Actual existing group-only model inspection from the archived eye, upright recentered target at [-230,311.5,65], 34.5° FOV. All ten native stock boxes, 120 stock triangles; surrounding city deliberately omitted and explicitly labeled. Both arms preserve true native positioning, scale, silhouettes, windows, roof tops. This isn't a synthetic new tower.

| Current-source view | Stock target pixels | Significant RGB changed ≥8/255 | Recess first-hit | Protected RGB exact |
|---|---:|---:|---:|---:|
| Archive dive, 960×600 | 22,957 | 5,554 | 1,045 | 17,175 |
| Mill Roofs, 960×600 | 5,355 | 867 | 115 | 4,156 |
| Group-only model inspection, 1280×800 | 108,059 | 28,042 | 6,845 | 79,065 |

All five families have visible geometric first hits in the isolated *current existing source* inspection (399 / 412 / 845 / 2,115 / 3,074 respectively). Context views deliberately hold unsafe source faces, and only three of five profiles contribute visible geometry in the full archived-flight context. Their remaining safe candidate surfaces exist in stock-native other views; do not claim every geometry family appears in every camera. Current conservative original-owner whole-piece admission: no near cell, 130 m open-card possible cover, or skyline cover across the ten selected owners at tested poses. Protected RGB, source face and position, and lamp checks pass exactly, no unrelated first-hit changes. Source cameras and native FrontSide geometry only; shader/light is approximate proxy, no district dressers, animated city dressing, moving train, weather, native rock shader or GPU. Gray cliff/structure mass in source CPU diagnostic is not evidence of blank actual gameplay materials.

## Reproduce

Use pinned source checkout and exact compressed release, Node24 transform-types, Three 0.187, native Rapier and meshoptimizer, C++17, Python NumPy/SciPy/Pillow. Work in separate scratch copy of package with empty work directory; input source paths are arguments.

    export CITY2_THREE_DIR=/path/to/three
    export CITY2_NODE_MODULES=/path/to/node_modules
    mkdir -p work
    node --experimental-transform-types publish/extract.mjs MAIN_PIN CITY.GZ publish work publish/ward-tower-source-queue.json.gz publish/lenses.json faces
    node --experimental-transform-types publish/worker-guards.mjs MAIN_PIN CITY.GZ publish publish/ward-tower-source-queue.json.gz
    python publish/build.py publish work UNUSED
    python publish/retriangulate.py publish work
    python publish/repair-world-collinearity.py publish
    python publish/retriangulate.py publish work
    cp publish/final-screen-holds.json work/held.json
    c++ -O3 -std=c++17 publish/raster-in-place.cpp -o work/raster
    bash publish/run-camera.sh MAIN_PIN CITY.GZ archive/dive-9000ms 01-ward-tower-dive 600 960 0
    bash publish/run-camera.sh MAIN_PIN CITY.GZ zone/mill-roofs 02-ward-tower-mill 600 960 0
    bash publish/run-camera.sh MAIN_PIN CITY.GZ inspection/ward-tower-bank 03-ward-tower-isolated 800 1280 1
    python publish/finalize.py publish work publish/final-screen-holds.json
    python publish/validate.py publish work

Only future native opt-in far mounting should consume fitted faces with exact original cell-local identity and continuous original face phase coordinates (not rounded per vertex). Preserve original source plane normal/position for household and glass addressing; new face normal only affects relief physical light. No default install. Real GPU rendering, native far/near switches, budget measurements and matched live game inspection still needed.
