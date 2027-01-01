# H17 harbour preflight — actual existing opposite-bank city material remaster (private review)

**No new models, no new buildings, no gameplay installation.** This clean isolated source-native preflight changes only selected existing lot material. It is prepared for the H17 art cycle, not counted as H16. Initial source pin 7b8b3eaf09dc262ff3538e605e7c3244a37980ab; 19 stock source/module/data dependencies and the recorded camera CSV also hash-match independently advanced main 277924144dd9a50c8352784c549e3568bcce08f9. The pinned checkout remains clean. H17 must rejoin the latest source before publishing or proposing integration.

## Target

Existing oppositeBank() in src/look/light/harbour.ts, not the playable housing/worker-window pipeline. Top ten ground-static source lots in each actual H16 desktop ranked silver/above and silver/south camera: 20 distinct real source lot indices, positions, heights, source seed, orientation, pier and shadow banks rejoined to H16 exact extracted geometry. Earlier CPU approximate visible coverage was 32,478 and 66,447 pixels respectively. Actual WebGPU mask coverage is 32,468 and 66,437. All 7,104 original instanced parts, 8 stock triangles each (56,832 total native bank triangles), all actual stock source order, geometry, original roof and top geometry, original per-lot seeds/locations, orientation, painter culling, lighting identity, and actual native shadow banks remain identical. No extra geometry or increased pane size. No new housing, GLB, or windows counted.

## Visual treatment

One opt-in desktop material variant with a 28,416-byte additional one-scalar per-instance mask. Broad architecture rhythm (4–6 original floor modules, derivative-filtered facade bands, existing bay cheeks, podium and roof-crown finish) and broad existing roof material/edge treatment before original source window/terminal/ferry emissions and haze. Original floor/window grid, panes, occupancy, window emission, seeds and geometry untouched. Source-derived office/balcony/shaft variation is intact; this is a material-only architectural hierarchy and not standalone skyline. It is a useful local candidate but not a complete PS5 quality city, no global performance proof. The current mask is opt-in, desktop only, and the pilot's harness validates ALL native source instance data before use; any future production adapter must fail closed when exact source owner signatures shift rather than relying on stale integer indices. Phone remains original stock.

## Actual native WebGPU proof

The original unmodified source oppositeBank() stock material and a separate isolated variant were both evaluated against the same exact H16 source register. 398,448 actual GPU geometry/normal/index/five original instance bank bytes match exactly stock vs candidate, including source positions, sizes, yaw, seeds, shadows and every existing native roof/part. No source mutation. Current source modules compiled unmodified except for the explicit isolated candidate twin. The shader candidate zero-strength no-op matches separate original stock pixel-bit-exact.

36 actual software-WebGPU 960×600 images total (18 isolated native bank; 18 contextual native bank + source mountain terrain + static source sky dome/harbour). Two exact recorded gameplay camera eye/target/FOVs from docs/night/silver/views.csv thirteenth: above at 14:00 and south at noon, dry source time inputs; fixed tide 0. Tiny same-eye +0.008 rad yaw inspection is separately identified. Source lighting values use exact original dry day interpolation and sun hour functions. No full game, no playable foreground, no clouds, no dynamic eye/grain/glow/temporal/lens pipeline. Isolated native bank uses fixed ACES exposure 1 and constant stock skyline background. Contextual uses actual original mountains() terrain (122,882 triangles), dome() (12 triangles), harbour() water, source daylight sky equations without clouds/night, and exact extracted stock darkGrade with fixed -1.5 stop eye. Both contextual render modes keep same stock environment.

| Native capture | Exact active mask pixels | RGB-changed | ≥8/255 | Off-mask |
|---|---:|---:|---:|---:|
| Isolated Above | 32,468 | 32,341 | 2,891 | 0 |
| Isolated South | 66,437 | 66,253 | 19,250 | 0 |
| Isolated Above tiny yaw | 32,418 | 32,279 | 2,938 | 0 |
| Context Above | 32,468 | 32,324 | 15,457 | 1 pixel, 1/255 |
| Context South | 66,437 | 66,270 | 34,727 | 0 |
| Context Above tiny yaw | 32,418 | 32,278 | 15,446 | 2 pixels, 1/255 |

The mask is a separate actual GPU diagnostic channel on the same native source geometry/order, not an inferred bounding box. Both exact lenses' stock repeats, candidate repeats, zero-strength vs independent original stock, and restored stock are bit-exact in both variants. Tiny yaw restored is also bit-exact. Isolated image changes outside native target mask are zero. Context output grade can cause one-LSB neighboring edge changes on one/two pixels; every such pixel is adjacent to the actual target mask, none outside one-pixel dilation and none materially changed off mask. No hardware FPS claim. Original native geometry is proven unchanged; candidate work increases shader math and one selector attribute, not source model count. Shippability depends on fresh source identity, native runtime and performance tests.

Best actual labeled comparison photos:
- matched-context-above.jpg and matched-context-south.jpg: exact original recorded source eye, raw panel images and matching city strips.
- matched-context-details.jpg: actual original before/after source crops ×2 for legibility.

Raw stock/candidate/no-op/repeats/restored/masks and actual GPU receipts are included. The contextual images use true native source mountains and harbour, not imagegen, painted background, synthetic placeholder geometry, or complete gameplay.

## Reproduction

1. Use H16 audit existing-opposite-bank-instanced-source.json.gz and ranked-visible-lots.csv, exact current main source blobs. build-selection.py creates selected source owner and camera receipt and verified native module mirror in an isolated working area; adjust local checkout directory paths and revalidate latest pin.
2. Candidate mirror source is generated using build-candidate.py from the unmodified source harbour.ts, producing only harbour-macro.ts. macro-only.diff is the complete change. Existing source module verification records actual Git blob IDs.
3. Build isolated stock/optional variant preview (index.html, preview.mjs, vite.config.mjs) from original mirror + candidate, and keep config.json and stock-source.json.gz in the Vite public directory. Use original game Three dependencies, Chrome software WebGPU and capture.mjs. Context preview variant includes original mountains/range/relay/gap/profile/base64/dome modules from exact source receipt plus the exact pure darkGrade source excerpt. No TSL/source changes to stock. Build context/preview.mjs separately; keep raw captures and source modules in context/.
4. Verify and compose current captures with verify-and-compose.py. Requires exact stock-repeat/no-op/restoration and exact candidate repeat, complete original GPU attribute parity, and identical selected target mask. Context grade allows only one-LSB pixels at immediate target boundary with none beyond one pixel; no synthetic results. If source pin or arrays differ, fail closed.

Next: test larger representative cohorts and meaningful scene-scale facade color/material hierarchy, not an indiscriminate global unit or geometry multiplier. Keep original source objects and draw order, measure phone separately. Do not mistake a reversible isolated material study for game integration.
