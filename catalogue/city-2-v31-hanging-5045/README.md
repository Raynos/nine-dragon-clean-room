# Hanging Houses structural stacks (actual packed group 5045)

**Source pin c7cd286cee4e531283634407392ca300b0b25588**, city release 878defec SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. This is a source-specific art candidate, not a new building and not gameplay integration. No game source or collision was edited.

This group ranked high in the hour-five screen-area scout: 11,131 pixels at >=90m from the exact Golden Hanging Houses camera, across 13 existing source owners. That score is a *camera range* test, not a far-stream residency test. The current source replay confirms **all 24 candidate source pieces are actually in near-stream cells at the authored hero mark**. Do not present this as a direct far-only improvement to that route. It provides reusable architecture and native exact placement guards, and identifies the actual gate required for any future near implementation.

## Models

Five materially and geometrically different relief profiles, not palette swaps, each fitted to the source's existing repeated structural wall columns and 18.75m transfer tiers. Original group 341 source pieces, 783 reconstructed native rows. Native front register has 430 closed private view addresses over 210 face records across group5045. The 24 exact selected rows involve 260 closed addresses across 48 registered fronts (all matched and protected); the remaining source windows are untouched. Actual three observed shell/housing owners remain stock and are not counted as assets.

| Design | Existing fitted source rows | Triangles |
|--|--:|--:|
| Deep terracotta ledger courses, beveled shoulder and stepped horizontal trough |4|2,792|
| Folded teal vertical channel web with asymmetric inward shoulder |4|1,706|
| Faceted stone cassette, middle ridge and beveled pocket |4|3,172|
| Stepped transfer register, tapered across height and dark recurring story bands |4|996|
| Opaque structural shear blade with four inward stepped rings and intact bearing top |8|608|
| **Total** |**24**|**9,274**|

24 GLB files represent exact per-source-row geometry and embedded textures: **five designs, not 24 unique design families**. Native 288 stock triangles replaced by +8,986 candidate triangles (not new physical geometry), if mounted in the far path. Unpadded geometric native memory estimate +215,072 bytes over two existing cell slots; this excludes UV/texture storage, alignment, allocation limits and actual frame timing. Texture-based proxy maps are for QA and artwork reference; they are not production shader parity. All candidate vertices remain within the source OBB; source horizontal planes are intact. There are 150 inward-only pockets, 385.64 m² of opaque patch area, 4,188 nonplanar triangles checked inside guarded rectangles. 743,887 union-protected CPU texels byte-identical, 394,109 opaque texels changed. Native nominal mask uses actual paint-80 face coordinates, source owner, thrown kind/fixture and storey phase; actual worker closed addresses and whole fixture-containing bays (0.15m perimeter) are union guarded. It does not recreate actual in-game GLSL/TSL sampling or household lights. Existing light address, curtain and pane identity must be reused by production integration.

Actual opaque paint16 shear blades have zero registered closed-address owners; relief stays inside the original box and leaves its top intact. Six of 24 far-original owners have cut alternate near fragments. They are safe only as exact far whole-row replacement, **not near replacement**. Same stable row key can denote multiple source geometries; verify center, half, rotation, paint, active piece ID/index, group, no was/hull/inside, native geometry hash, admitted far. Independent current reconstruction accepted 24 exact fits; rejected 21 actual cut siblings, 288 intentional bad identity/geometry cases, and 24 near-gate cases. Blender reimported all GLBs successfully, including embedded textures and original source OBB check.

## Current exact authored camera

From Golden Hanging Houses source shot: eye [-125,360,-60], target [-190,350,-110], vertical FOV54, aspect 1.6. Actual hero mark golden-carp/stop is [-166,372.05,-90.4]. Source native cell frustum: 23 cells, 362,305 triangles. CellStream.wanted at hero mark yields 24/24 target rows near. Strict far candidate gate admits zero. Source district coveredBy on diagnostic uncut rows reports no candidate cover cards; this alone cannot prove the actual dressed game view. Visual inspection *hypothetically* replaces only 18 exact uncut full-OBB rows; six cut-bearing owners and all existing alternate cut siblings remain stock. 10 of the 13 prior visible group rows are source-compatible structural candidates (nine pitch80 plus one solid paint16), other three source shell owners held unchanged. Matched native stock/diagnostic frames preserve identical context, camera and palette proxy. Full-frame target mask about 1.93%; 5,874 RGB pixels changed by ≥8/255 (0.574% of frame), not a large whole-city visual transformation. Re-aimed inspection at 25° with same eye: 5.93% target mask, 17,177 changed (1.68% frame). Neither is in-engine gameplay. Inspection deliberately excludes the cut-bearing rows and doesn't prove near-path installation or hardware performance. Need true near/far admission/handoff, exact source window/fixture shader gating, and live rendering proof before enabling.

## Reproduction

From this folder, use pinned read-only source checkout, exact packed release, current full native address register, existing Three-compatible node_modules:

    CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/node_modules
    node --experimental-transform-types extract.mjs MAIN CITY_GZ WORK/native-stock.json.gz source-receipt.json
    node --experimental-transform-types faces.mjs MAIN CITY_GZ native-faces.json.gz
    python build.py . CURRENT_REGISTER WORK
    blender -b -P validate.py -- .
    node --experimental-transform-types verify-mount.mjs MAIN CITY_GZ .
    node --experimental-transform-types extract-route.mjs MAIN CITY_GZ . WORK
    python render-native.py . WORK
    blender -b -P render-cycles.py -- . WORK

The exact route renderer uses native Cells.make stock filters and excludes only the 18 full-OBB uncut diagnostic rows, no near fragment or other owners. Remaining native geometry is identical in both arms; CPU render uses palette and source window proxy, no animated/staged game scene, district dress, weather or GPU. This package is a source-grounded model study and safe far-only gating candidate, not installed.

**Positive far-exposure cross-check at another actual lens:** the parent hour-six admission-aware raster for current golden/train-bridge (960×600, exact pin) identifies 337 qualifying group5045 stock source pixels across seven rows that are truly far cells, no potential active district or skyline cover. Five of these rows exactly match our already-built native candidates: 44806, 44825, 44826, 44830, 44831, totaling **316 clear stock source pixels** (~0.055% of frame). The two other owners (slab 44858 and shell 45115; 21 pixels) remain unchanged. This is a current source far-admission-positive check, not proof of visible remastered pixels or actual live integration. See train-bridge-far-exposure.json and reproduce from the parent current admission-area per-lens source raster using far-exposure-proof.py. At this extremely small exposure, 5045 isn't a primary full-city distant remaster compared with the larger truly far groups.

The optional Cycles inspection script is supplied for later reproduction, but the render was intentionally stopped before a matched final pair completed to freeze this hourly package. Both published matched images are the verified native CPU raster, not Cycles or gameplay.
