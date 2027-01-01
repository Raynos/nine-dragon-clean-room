# Nine Dragon City 2 — source-native visual diagnosis after resume

Source pin: `9354cb494088c0af2cf7a01f7832feefa5a6b6a3`, exact public packed city release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Parent art ref db2e3e5e0e4ae3f110cf191c37b67f2146d75729. No gameplay, collision, main, or art branch changes by this harness.

## What is actually gray?

- Current `pages/city/facade.ts:89–112`: at increasing projected pixel footprint (comment ~200 to 500 m), native far form deliberately replaces per-window color with a 26 m lot color up to 84%, while grouped lamps and horizontal building divisions carry the silhouette. Restoring detail beyond the projected footprint creates noise; coarse existing building color and façade rhythm must survive the footprint filter.
- Current `pages/city/look.ts`: far and near use native procedural material; the near callback is omitted for this diagnostic. Flat simple geometry is only part of the distant appearance.
- Current `pages/city/day.ts:88–109`: actual atmosphere uses packed original 4 m volumetric light cells, open-sky data, sunward scatter, distance/height haze and window luminance. Distant haze changes the colors and depth separation that a neutral studio diagnostic cannot capture.
- Current `src/look/dark.ts`: film intentionally targets dark pictures with little strong color, uses auto exposure, color grade, glow, grain, desktop temporal AA+ambient occlusion and phone FXAA/MSAA. Therefore a simplified hemispheric ACES subset is useful to prove material guard invariants but not a visual equivalent of the game.
- Current `src/zone/city/district.ts:125` streams district looks at NEAR90/FAR130m; original native source geometry below per-district detailed looks remains an important distant fallback. Current `src/look/towers/mesh.ts` scenic tower bank is a separate 12-triangle per block path. This harness only renders original source Cells/Whole FAR geometry, not every authored district's replacement look.
- Exact current-vs-H22 compare: 49 commits, 203 changed-file results. Of H22 extraction's 663 documented source dependencies only Dragon Gate card changed (tea shelf mark schema). Source cityWalls, source façade, Cells native array creation and Whole renderer are byte-identical. The current original atmosphere changed in `pages/city/day.ts`, `src/zone/city/open.ts` and `src/look/light/harbour.ts`, adding a new optional source-painted rooftop yard atlas for the far waterfront; that texture is a source feature, not a new standalone city asset.

## Exact source cameras and geometry
Fresh source-authored normal-FOV eyes reconstructed from source media scripts, original source SpringCamera and stock local collision where relevant; no invented or widened framing. Conservative current source FAR mesh cells in frustum, near cells and candidate cover/skyline base geometry excluded. Explicitly not actual district dressing or live game state. Source triangle counts (not assets):

| full authored camera | native FAR cells | native source triangles |
|---|---:|---:|
| Tea Hill | 108 | 413,710 |
| Train Bridge | 107 | 448,510 |
| Golden Carp | 49 | 186,910 |
| Whole City | 327 | 1,424,395 |

Source light cells: 128×128×128, 12,582,912 raw bytes, exact SHA256 9f6a2a5a9b1187757b8730bd1c5a17db8e745b4d16e07c5bbd114df2586b4ffd, 10,621 baked lamps; 38 original stair lamp records and 38 original water stretches independently source-derived, not a new design count.

## Methods
The source-native harness builds original cityWalls and original Whole/Joined geometry from exact public source; GPU OR CPU diagnostics must be labeled separately. It has two intentionally separate visual paths: the previous fixed H22 lighting control (simplified hemisphere+sun, fixed ACES) and actual original source Day look (packed lighting, atmosphere, original hour, Dark postprocess, source water and stair lamps, source roof atlas where compressed format is supported). Source Day remains a native source subset, not actual live game: no district replacement actors, near props, dynamic game state, full geometry or hardware benchmark.

Original source Day is not a deterministic per-pixel proof pipeline due to exposure, grain, temporal accumulation, reflection, dynamic water. A matched source-Day experiment may hold stock exposure and reset grain phase using supported source Dark controls, but source postprocessing is still distinct from peer strict fixed single-sample guard proof. Do not treat visual differences between lighting profiles as model edits. No candidate is integrated into main.
