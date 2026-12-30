# Riverside quay structure kit — V3.1 architectural far-tier trial

**Five new native procedural architecture model families, not new buildings, and not gameplay changes.** The target is the west quay’s original houses and arcade, the approximately 54 m frontage at y=64, beneath the existing cliff district. The purpose is to make the existing geometry read as authored architecture from across the river rather than an uninterrupted pale block. Do not add any skyline. Current main was read directly at `1ff66fe307719e5b73676a0d892389c37bbbfe28` with the exact released city file SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Source IDs changed between earlier main and this version; the manifest is freshly extracted, not inherited IDs.

## Scope and model families

| New design | Native source fragments | Intervention |
|---|---:|---|
| 1. Flood-stained pier, stepped shaft and ceramic capital | 9 | Replace the stock render-only rectangular pier form with layered stone geometry, within its original oriented bounding volume. |
| 2. Rusticated arch springer | 14 | Preserve the exact existing jamb rows, arch hulls and opening geometry; replace only the original solid jamb box visuals. |
| 3. Sandstone roof-edge and ceramic shadow course | 7 | Dress the existing flat roof slab silhouettes, within the original source slab dimensions. |
| 4. Upper quay house window trim | 14 | Stock housing surfaces stay intact, including the original window shader. Add slender frame surrounds, sill and floor bands at the existing native opening positions when clear of nearby solids. |
| 5. Tall abutment level courses & pilasters | 6 | Stock façade shader remains, and no new windows are invented. Add clearance-verified structural courses on existing massive wall rows. |

The source rows are in `placements.json` with world centre, half dimensions, quaternion, packed owner, cell, source paint and `was` (unfragmented source box when supplied). `source-receipt.json` pins the current source blobs and terrain; `rows.json.gz` contains 1,538 local packed rows including original vault hulls and 7,696 actual terrain triangles. Current source files are `src/districts/riverside/card.ts`, `quay.ts`, `where.ts`; `card.covers` is deliberately untouched. The adjacent Potter shade and Well wash pilots, playable routes, all doors, water, bridge forms and the original collision and source-window semantics are unchanged by this art package.

**52 was the discarded initial study count, 50 is the final source-grounded fragment count.** 30 non-window stock render boxes (360 triangles in the plain box mesh) are substituted by the first three far designs; 20 original housing rows receive supplemental render-only trim. The 5 designs produce 10 representative metre-sized GLBs (close/far); 100 exact source-row/tier native meshes are included as generated geometry variants, not 100 unique authored catalogue assets. All 50 rows pass. Far variants total **7,620 triangles**, versus 360 in the 30 *substituted* stock boxes, plus unchanged stock housing geometry. This is a localized candidate, not a global GPU performance certification. No shader, runtime, main or collision changes have been performed. Close exports are reference/detail interchange, not instructions to replace the existing near card.

## Native fit and window preservation

Rows selected with `paint.as >= 64` are housing/back-wall shader surfaces, not necessarily blind walls. For those rows, `src/fronts/plain.ts`'s actual `houseOf`/`frontsOf` and source seed establish the original deterministic openings. Source `was` geometry is used where available (cell fragments do not invent a new seed). Trim rectangles remain outside the existing projected aperture by at least 35 mm, and all added render-only extrusion is ≤75.001 mm. The conservative neighbor OBB SAT guard rejects trim even where an original arch hull only partially occupies its OBB. Independently re-read `verify-fit.py` validated 10,814 projected aperture checks and 33,734 far-neighbor OBB checks, finding zero positive retained intersections. 118 candidate trim rectangles were dropped for aperture proximity and 169 for neighbor clearance; 367 were accepted. Of the 900 source opening footprints examined across selected faces, 120 are within a 22 cm expanded opening envelope of the accepted trim; those are affected original opening references, **not 120 new windows or uniquely integrated models**. This is a geometry-fit receipt, not proof of a live character controller, lighting, windows loaded by the worker or game FPS. No new collision shapes, doors, actors, signs or lights. The native boxes have finite vertices, indexed triangles, nondegenerate triangles, exact local envelope except the accepted thin trim projection, and all 10 representative GLBs reload with Three GLTFLoader.

## Integration notes

`riverside-shells.mjs` uses native engine `Shape` geometry (native scan IDs, no proprietary external assets). `createShell(shape, row, 'far')` draws around source row's original centre in original row's local axes; mount by exact quaternion/world centre from the manifest. `build.mjs` creates exact metre geometry per row; the local GLBs are **only representative interchange**, not all rows with scaling implied. For the first three designs, replace only the existing far visual box at the source row/cell key, preserving all physics and all original archive/district masking. For 4–5 retain the housing stock mesh/shader and original `fronts` lifecycle, adding the supplemental safe trim in a single grouped far visual batch, never per-window draw calls. Respect the existing regional near/far transition and hide supplemental far modules when the dressed district card takes over. Do not override existing region covers, punch apertures, or add collision. Recheck camera/frustum visibility, runtime procedural windows, weather/night, regional LOD hysteresis, phone budget, occlusion and alternate angles before enabling. The native plan's no-world-occlusion form used here is a conservative source-dice reference and not a replacement for live room-aware `Fronts` or the shipped worker. Keep the existing source shader authoritative.

## Evidence

A separately reconstructed *matched native scene* at a fixed across-river camera (`eye=(-31,88,-99)`, `look=(-75,74,-99)`, vertical FOV 44°) uses actual packed local box/hull/land geometry and immutable matched terrain. Both scenes have the same source-derived static window context panels (drawn from the original source's deterministic front plan, not live renderer output) and studio sun/material proxies. The comparison is **not gameplay**, not the full city's shader or the shipped game lighting. Source `windows-context.json.gz` is 2,804 source-dice projected openings for visual context only; none are new catalogue models. The scene does not include live procedural lighting, actors, moving water, active masks or other unextracted game details. The native shape's game scan material is authoritative; exported GLB and scene material are scan-mean PBR proxies. The comparison exists to show profile/relief/color contrast on the shipped city coordinates, not to claim PS5-quality approval.

## Reproduce

Requires source checkout at the pinned current commit, Node 24+, Three pinned repo-compatible dependency, Rapier dependency and the released `.city.gz` from `pages/city/now.json`. `CITY2_THREE_DIR` points directly at the installed `three` package and `CITY2_RAPIER_FILE` at the installed `@dimforge/rapier3d-compat/dist/rapier.mjs`. Set `OUT` to an empty work folder; source checkout is read-only.

```sh
node --experimental-transform-types extract.mjs "$GAME" "$CITY_GZ" "$OUT/rows.json"
node --experimental-transform-types build.mjs   "$GAME" "$CITY_GZ" "$OUT/rows.json"
python export_glb.py "$OUT"
node validate-loader.mjs "$OUT"
blender -b -t 3 --python render.py -- "$OUT"
```

For delivered fit verification only: `python verify-fit.py .` from this package. `native-exact.json.gz` contains all exact source-row variants; `riverside-shells-models.zip` contains 10 representative preview/interchange models; `glb-receipt.json`, `loader-receipt.json`, `fit-receipt.json`, `source-receipt.json`, `placements.json` document the proof. No standalone skyline art and no changes to game main.
