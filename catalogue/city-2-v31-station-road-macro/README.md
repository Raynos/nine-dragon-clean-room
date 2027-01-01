# Station Road vista: existing block 2670 / macro façade registers
**Art-only candidate. No game source, layout, physics, egress or live renderer changes.**

## Why this block
The current source-derived zone/station-road camera is a native SpringCamera settled at the authored station-road/road mark with actual local stock collision; unchanged source eye (181.33787094, 252.509485, 27.21468335), source look-at (195.34237627, 249.72602298, 41.21918868), vertical FOV52°. It sees the original group 2670 housing shell 22427 on 19 coarse stock first-hit rays at 128m+ range. Unlike hour 4's subpixel trim, this candidate restores wide, five-zone architectural rhythm to existing housing while accounting for both actual and nominal painted windows.

Pinned main b0ec1b3684f5fe68a23bcb1af2be871777c82794, packed release SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Source stable piece 22427, active post-undress index 22277, row 261126, cell 7,4,6. World center (230.3,270.55,152.505), source size 10.8×41.1×11.5m, yaw 97.126°, paint phase seed208. Native source retains the full far stock box and separately its near cut-room derivative. Never append to the near derivative: identity requires stock far source row, exact center/half, archive face and seed. Existing near geometry, openings and lower 3.15m cut level remain untouched.

## Five actual models
20 macro face-register assemblies (5 zones ×4 exact original faces), partitioned into **272 separate aperture-clear subpanels**; not 272 distinct models. The five GLBs each encode the full representative face/zone partition of their corresponding design rather than merely an isolated generic profile, with native geometry/scan-mean materials.

| Unique geometry | Retained source-fitted subpanels | Native tris over the full target |
|---|---:|---:|
| Sandstone, battered stone podium | 66 | 1,056 |
| Indigo chamfered pilaster field | 75 | 1,500 |
| Folded terracotta transfer storey | 44 | 1,056 |
| Layered ivory cast concrete field | 52 | 1,752 |
| Deep-green stepped crown register | 35 | 1,260 |
| Total | 272 | 6,624 |

The native trial has 12,342 vertices, 6,624 triangles; 533,424 unpadded native Shape attribute/index bytes in one cell. 461.714 m² of opaque relief rectangles fitted across the existing 1,833.06 m² four-face envelope (25.19%). This is actual fitted wall area, *not* visible pixel coverage. At the uncropped 1280×800 source lens the five outward main-face aggregate bounding rectangles are 68–89px wide and 28–91px tall; 101 outward screen-overlapping subpanels have median 5.007px minimum span, zero below 1.5px. Actual occlusion can further reduce visibility.

## Source safety
Native unpack + undress + hollows + cuts + roofs + land executed on pinned code and real release; 59,236 active source pieces, 289 current room cuts, 334 native approach sills. Four real archive face phases checked against stock native mesh positions and paint indices (corner deviation 0.0000208m, matching seed208). Original source stock box geometry hash independently matched. Candidate lower floor begins strictly above 3.15m from original base. Actual worker cut-adjusted 225 bays include 200 holes, 199 closed window/balcony views; 216 nominal stock aperture proxies, 3 real room cut bands held. Exact CPU rectangle partition subtracts all actual worker and nominal masks, clips fixture/walk/room openings and overhangs; 29,250 near mask comparisons, 44,165 nominal mask comparisons, 493 neighboring native OBB candidates incl. near cut fragments, 3,563 SAT axes; 93 fits rejected due to neighbor geometry. 272 native Passages projected sill checks all accepted. Original box stays in place; all positive relief extents ≤0.26m and no added colliders. Actual candidate geometry normals/indices validated, no degenerate or reversed triangles; native source coordinate mount checked, 3,808 negative mutation tests reject wrong identity parameters. Maximum world-coordinate float rounding error <0.015mm. All five GLBs parsed independently by Three GLTFLoader. This is native CPU geometry validation, not game integration.

## Large visible color fields: cheaper far alternative
The actual matched native raycaster stock and candidate arrays reproduce 19 original shell first hits at 36×22 (6 candidate hits). At 144×90, within projected screen rectangle, 310 rays first hit the original exact housing shell and **84** hit candidate relief before stock (all 5 families, 40 distinct subpanels). Zero candidate rays win over non-host surface. Direct geometry comparison, not GPU masking/lighting or pixel statistics. Cells/CellStream coarse admission is native; full game district cover/actors/decorative dressing omitted. Target cell far, not near, under actual camera stream wanted().

The same exact tested opaque masks can be represented by one native planar quad per subpanel at 9mm relief: **544 triangles**, 1,088 vertices, 46,784 native Shape bytes, 91.8% fewer triangles. Native packed 20-byte vertex / 4-byte index hypothetical payload: full 326,328 bytes, planar 28,288 bytes; not tested Whole allocation/reservation. The planar version has 79 versus 84 same-lens first-hit samples, all five fields, zero candidate over non-host. Full geometry and planar are alternatives, not ten designs. Because most distant meaning here is color/large forms rather than millimetre geometry, use the planar version at true far distances and higher-relief version only where screen scale justifies it; validate masked runtime shader or near/far material continuity before installation. Do not apply full geometry to all ~8,857 existing housing blocks.

01-station-road-native-lens.jpg: identical current source camera frames with exact native 18-frustum-cell, 213,782-triangle stock geometry, source palette approximation, stock nominal window mask proxy and exact new candidate geometry. Deterministic C++ CPU depth raster at 2× supersampling, both true viewport and identical pixel crop. Palette approximation and atmospheric proxy only, not actual game lighting, game texture or screenshot. 24,274 relief and 23,182 planar winning supersamples. The comparison demonstrates visible zone color changes on the actual existing shell; surrounding source palette-only boxes are not an artistic remake or a live scene capture.

## Reproduce
Node24+ experimental TS transforms, native Three and Rapier libraries, Python+numpy+Pillow, C++ compiler, optional Blender. Use pinned read-only source and same packed release; prior sills input only for provenance, current native approaches rebuilt.

    export CITY2_THREE_DIR=/path/to/node_modules/three
    export CITY2_RAPIER_FILE=/path/to/rapier.mjs
    node --experimental-transform-types extract.mjs PIN PACKED SILL_REPORT source-native.json.gz
    python fit.py source-native.json.gz .
    node --experimental-transform-types validate.mjs PIN PACKED source-native.json.gz candidate-mounts.json.gz .
    python export_glb.py .
    node validate-loader.mjs .
    node --experimental-transform-types verify-mounted.mjs PIN .
    node --experimental-transform-types planar-trial.mjs PIN .
    node --experimental-transform-types extract-route.mjs PIN PACKED SILL_REPORT route-lenses.json WORK source-native.json.gz native-candidate-scene.json.gz
    cp WORK/route-render-manifest.json .
    python measure.py .
    python raster.py . WORK
    node ray-proof.mjs WORK .
    node ray-proof.mjs WORK . planar
    python compose-raster.py WORK .
    blender -b -t 3 --python render-route.py -- WORK source-native.json.gz
    blender -b -t 2 --python close.py -- source-native.json.gz placements.json.gz native-candidate-scene.json.gz WORK
    python compose.py WORK .

Native loader hooks preserve source imports, expanding the Vite card glob for Node-only tests. No edits in main or game source. Source blob dependency IDs are in source-receipt.json. This package's runtime-like mount is uninstalled art geometry: caller must independently reserve capacity, handle existing far/near lifecycle, honor stock render-owner/room masks, verify native game camera comparisons and phone performance before enabling. Do not treat the offline proof as finished graphics.
