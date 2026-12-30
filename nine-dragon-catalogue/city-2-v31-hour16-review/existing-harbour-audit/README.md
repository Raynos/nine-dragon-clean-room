# The existing opposite-bank city is a separate, high-impact remaster lane

Source pin: `7b8b3eaf09dc262ff3538e605e7c3244a37980ab`. The four new upstream actual gameplay photos and recorded camera poses in [main's silver review](https://github.com/Raynos/nine-dragon-clean-room/tree/7b8b3eaf09dc262ff3538e605e7c3244a37980ab/docs/night/silver) distinguish the playable city from the exterior city. Above and south show the already-built opposite bank, not the worker-walled playable housing blocks. Cross and crossNear show playable high-density district geometry (see sibling recorded-view audit).

The actual render call is `pages/city/day.ts:139`, `oppositeBank()` in `src/look/light/harbour.ts`: a single far-plane instanced draw, stock 8 triangles per instance, depthWrite false; same source lots and seeds at each camera, separately generated desktop/phone tiers. This is not a suggestion to add standalone skyline buildings. Source screenshot/camera audit proves that current architecture has two different remaster surfaces and should not treat all windows as one pipeline.

| Actual native opposite bank CPU geometry | Desktop | Phone |
|---|---:|---:|
| Instanced parts (including seawall/ferry/terminal/roof parts) | 7,104 | 3,934 |
| Draw geometry triangles | 56,832 | 31,472 |
| Heuristic ground-level static lots ≥10m | 4,702 | 2,655 |
| Raised static parts | 1,745 | 622 |
| Hip roof parts | 27 | 27 |

These counts are **separate from** the 8,857 actual playable housing IDs and 186,708 closed worker faces/addresses; neither total is a count of new designs. `existing-opposite-bank-instanced-source.json.gz` directly extracts current native geometry and all five instanced attribute banks. 9 exact original source blobs are recorded. No new models in this audit.

## Screen priorities on the actual recorded camera eyes

Actual archived game lens from current main's `views.csv` (1440×900 game review), projected at 960×600 from current exact stock opposite-bank attributes. CPU static regular lot geometry (actual vertex-end flip, hip scale, position, rotation, source index order); dynamic terminals/ferries and live foreground/terrain intentionally omitted. Stock material not simulated; the gold shapes in the diagnostic images strictly show top existing owners, not proposed designs. Far plane painter approximation and true nearest both retained; the former has 9,738 owner disagreements vs nearest in the above desktop lens and 3,979 in the south lens. Thus changing draw order globally is unsafe.

| Recorded lens | Desktop ground-lot painter approx pixels | Distinct visible lots | Phone pixels / lots |
|---|---:|---:|---:|
| Above ridge | 164,339 | 206 | 159,756 / 134 |
| South | 171,030 | 114 | 175,486 / 73 |

The CPU owner ranking stores actual lot index, center, size, yaw/seed, pixel size, and separate tier. A future source pin must rejoin instance attributes instead of assuming stable array indexes. Each candidate must keep source position, footprint, height, existing towers, original roof components and material identity, painter draw-order/culling, and actual scene layout. A stock-only renderer does not establish end-to-end gameplay.

## Highest-value next reversible tests

1. Use actual oppositeBank material (not the playable city shader), identical above/south cameras, real shader, fixed time and exposure. Keep all existing source instance attributes, ordering and parent roof caps. Test stronger large-scale architectural rhythms with representative 10 highest screen-coverage lots each, without new buildings or new lots. Compare stock and no-op to actual GPU render; inspect edges and camera motion for popping.
2. Existing shader already has service shaft, balcony, office, stair, repair, shadow and roof rules; use a derivative-aware macro detail hierarchy with large-scale tone/shaft/roof articulation rather than painting every pane larger. At distance, micro-details average; broad actual tower/street hierarchy must remain legible with the lighting and its surrounding terrain.
3. If geometry is justified, candidate source-owner only, inward relief or silhouette-preserving roof articulation with exact complete old boundary/stock roof checks; preserve seed, world UV, facade phase and source window identities. Keep the phone stock tier until actual GPU timing/culling/stream checks pass. No blanket 7,104-instance geometry multiplication. 
4. Actual day/haze/shadow and night comparisons, same source camera and guard masks, independent render repeats and restored stock. Full-game integration remains unverified; exact source cell renderer tests cannot establish full game fidelity or hardware performance.

Reproduce with `extract-opposite-bank.mjs` (current pinned source and existing Three dependency) and `rank-opposite-bank.py` plus `raster-opposite-bank.cpp`. No gameplay changes, no art models or live renderer claimed.
