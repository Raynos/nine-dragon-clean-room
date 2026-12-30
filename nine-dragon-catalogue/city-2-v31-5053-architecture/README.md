# Nine Dragon City 2 V3.1 / existing Hum Street stacked spine, group 5053

Art-only candidate for **actual packed source group 5053**, pinned to main `b0ec1b3684f5fe68a23bcb1af2be871777c82794`. This is not a new skyline building, and none of these files edits the game, player collision, layout, near/far ownership or runtime. Packed public city release SHA-256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`.

## What really improved

Five **different normalized geometric systems**, fitted rather than recoloured, within actual source rows. All underlying stock geometry owners remain unchanged:

| design system | exact fitted source rows | far triangles | near triangles |
|---|---:|---:|---:|
| Recessed shear web, 17–20m tall | 26 | 1,560 | 1,976 |
| Battered podium | 3 | 132 | 156 |
| Transfer deck wedge soffit | 38 | 1,368 | 1,672 |
| Repeated chamfered gallery slab | 39 | 1,404 | 1,716 |
| Splayed entrance apron | 2 | 72 | 88 |
| Total | 108 | 4,536 | 5,608 |

Stock 1,296 triangles. Candidate additional far triangles +3,240, across seven existing cells, max +1,008 in one cell. 10 GLBs are paired near/far exports of the five model systems, **not 10 designs**. Conservative deindexed GLB upper bound for future native 20B-vertex/4B-index reservations is 259,200 bytes extra; this is **not** a measured Whole slot or mobile-frame budget. Source identity (stable piece after undress + row + cell + center/half + rotation + paint + stock mesh hash) independently revalidated. All 216 local meshes are watertight, positive signed volume, within original OBB and have identical full bearing top plane. Current aperture owner pieces, cuts, walked doors/shop openings, inside and hull fragments excluded. No candidates extend into stock exterior air, so no newly occupied approach volume or aperture footprint. No runtime/physics integration.

## Important directly visible intervention

The earlier 36×22 native broad-wall scout had **six positive rays on four pieces**, all blind-backs (48223, 48224, 48225, 48231). It did not prove direct visibility of any of 108 new geometric candidates nor the 124 homes. The current pinned **golden/train-bridge** camera is [70,290,60] → [0,270,-120], vertical FOV54, 1.6 aspect. Rebuilt 113 source-frustum packed cells, stock 498,214 triangles. Six prior samples independently re-hit the exact stable row and piece at 165–181m to within 1.8cm of original sample position. See `route-proof.json`. This is stock near/far packed geometry with exact camera, not live admission/shadows or dressed geometry.

**Separate material-only** macro band/tone trial on the 34 existing paint-80 structural back rows and 136 actual vertical faces, including those four observed rows. Deep blue-green continuous side piers, 1.5–4m contrasting cross-bands and amber mineral panels aligned to the existing 19.333m transfer tiers. No new wall geometry, windows, aperture masks, physical openings or lamp addresses. 2,338,044 conservative nominal/registered aperture-mask texels identical; 2,675,460 opaque texels changed in the CPU proof. 533 worker-mask footprint matches, not unique apartments. Protected mask uses source `thrown` nominal + registered apertures, not a production TSL derivative shader parity proof. Keep the same native source household owner, never apply this as a global paint80 recolor. Actual integration needs an exact row/face admission channel and protected mask parity in renderer, near handoff, day/night, dirty cell and demolition tests. `opaque-band-tone.ts` is standalone CPU recipe, not installed shader.

## Current source census

Original group 746 source pieces, 124 original 'homes' shape blocks, 453 archived face records and **1,050 distinct current closed-window/balcony address records** after actual Passages clipping. Independent current archive replay matched all 1,050 prior exact address keys, stable owner, kind, local dimensions, source light and curtain values. They are neither apartment units nor new 3D models. The selected 108 stock replacement rows own zero archived fronts and zero cut/door/shop openings. The other visible city geometry is unchanged.

## Reproduce

Set CITY2_THREE_DIR and CITY2_NODE_MODULES to existing pinned Three/Rapier dependencies. From this folder with source checkout at pin, released city.gz and prior verified register/scout:
```
node --experimental-transform-types extract.mjs MAIN city.gz native-stock.json.gz source-receipt.json
python build.py native-stock.json.gz . PRIOR_REGISTER
node --experimental-transform-types mask-extract.mjs MAIN city.gz PRIOR_WALLS_JSON_GZ blindback-mask-addresses.json.gz
node validate-loader.mjs .
node --experimental-transform-types verify-current.mjs MAIN city.gz . PRIOR_WALLS_JSON_GZ
node --experimental-transform-types verify-register.mjs MAIN city.gz PRIOR_REGISTER .
python capacity.py .
python mass-material-render.py . WORK
node --experimental-transform-types extract-route.mjs MAIN city.gz . WORK PRIOR_WALLS_JSON_GZ
blender -b -P render.py -- WORK . PRIOR_REGISTER 960 local --published-light-proxy
blender -b -P render.py -- WORK . PRIOR_REGISTER 1280 route --published-light-proxy
```
Model review screenshots are **offline source model geometry**, matched camera and light, palette and window-proxy shading, not actual game. Full route uses native frustum and fixed source lens but not district covering overlays, game actor props, lighting/weather, or real shader. Close model crop is re-aimed at actual group, no visibility proof. Prior review helper used household side rather than light for the approximate unchanged review-only home aperture tint; the register/placement metadata now uses verified actual light. To reproduce original comparison's tint pass `--published-light-proxy`; omit for corrected proxy. The actual paint-80 mask treatment used native shader-side nominal lights and preserved CPU footprint masks identically. No changed production images or gameplay.

Current exact ray positions map to five changed opaque RGB texels and one protected unchanged texel in these CPU atlases; see sample-material-receipt.json. The full source view still covers only six prior coarse rays out of 792, so this exact group is a reusable proof rather than dominant city-wide skyline improvement. The 19.333m broad bands are significantly wider than old 0.2m trim. atlas-map.json and both preview atlases are supplied for the exact source-face inspection. The material trial is not an additional GLB/design count.

**Next highest value at this actual fixed lens:** the central tower region (full 1280×800 model-frame rectangle x552–755, y170–442) is NOT group5053. Exact current packed source ray sampling: 108 rays, 100 first hits, **89** on White Wards group4931, 9 on near bridge group283, 1 group187 and 1 group0. The dense screen sample is more useful than area-only rankings. See next-pillar-target.json for exact source row, stable owner, point, normal, cell, dimensions and source material. The current source-native palette proxy shows the group as blank grey because it omits the renderer's facade shading; the actual historical repo frame docs/media/golden/train-bridge-d.jpg (verified unchanged blob 5c6912c0f4c3abb5854352146f9ab0dab3fe6acf) already has lit windows/emission. Historical capture is not fresh. Future White Wards work must target broad visible material structure, preserve existing emission/address detail and verify the actual game, not simply replace grey proxy coloration.
