# Nine Dragon City 2 • native far housing wall clarity study

**Candidate only. Default OFF. No GLBs, no geometry/layout, collision, window-address, household-light, sky-bank, cloud or dome changes. No new buildings.** Main source pinned at `5d502e81f370f7e6b195d766661a28ebf1cf45f9`. Apply only for an opt-in review; this has not been installed or device-rendered.

## Diagnosis and integration

Current `pages/city/day.ts:85-103` mixes every native wall's reflected light and emitted light with an atmospheric layer, with extinction dependent on source height and range. For a low-mid city view, the same building geometry can be washed out before film grading. This test asks whether attenuating only the **reflected wall contrast** improves readability while retaining the city's mood. It is not a full architecture remaster and cannot create material relief where the geometry has none.

- `src/zone/city/open.ts:80-84` constructs the actual `Day` and passes the original `cityWalls` material to `Day.look`; Drawing uses it for near and far cells (including the packed Whole path, `src/page/draw.ts:101,122,132,141`). Its packed attribute comes directly from `toGeometry` (`src/page/draw.ts:49-56`).
- `pages/city/look.ts:43-62` removes the high corner bit from the kind attribute and identifies housing phases 64–79 plus the back paint. The hydrated stock mesh census confirms every packed tone is 0–80. The candidate targets only known 64–80 vertical original material fragments, >90 m from the camera, with the surface strictly within the light volume and camera inside it. Up to 90 m, the whole source graph and results are unmodified. Horizontal housing roofs, other native surfaces, and separate material instances remain stock.
- `pages/city/day.ts` is the only source patch. Existing scene setup, clock, weather, `pages/city/clouds.ts`, `pages/city/dome.ts`, `pages/city/harbour-light.ts`, `src/look/light/harbour.ts`, street light volume and window shader remain untouched.
- `?v31WallClarity=moderate` reduces local extinction density down to 0.84 of stock, and `?v31WallClarity=strong` down to 0.72. The effect ramps smoothly 90–180 m. The absence of the flag or an invalid value produces the original TSL graph, rather than a disabled runtime branch. The actual material instance (not just a coincidentally similar attribute) selects the candidate.
- **Not approved to combine with hour 7 carrier aliases.** The guard intentionally excludes unknown tones, including 96–111. If both the New Tower carrier and this study advance, adapt this gate using the shared decoded original housing phase from the carrier patch and repeat all stock/off, protected, near, and live checks. This branch was tested independently against current stock source without any earlier art overlay.

## Preserve the emissive channel

Write source lighting input as reflected material `R` plus emissive output `E`, and atmospheric radiance as `A`. Stock `T = mix(pass,sqrt(pass),burns)`. The candidate preserves that stock term, and adds only `(R-A)*delta`, where `delta = (trialPass-pass)*(1-burns)`. Therefore candidate radiance is exactly `A*(1-T-delta)+R*(T+delta)+E*T` in real arithmetic: both emissive term and source burn coefficient are unchanged. Delta <= `1-T` so the material and air coefficients stay nonnegative. The full-burning branch has zero delta. The generated offline native shader uses the already-computed stock `EmissiveColor`, not a second emissive shader or any new window seeds.

This proves pregrade contribution preservation, **not whole-pixel equality of a mixed reflected/emissive window**, and not equality after the real game's adaptive exposure, bloom, temporal AA, etc. The CPU comparisons use one fixed stock-frame exposure for both arms.

## Actual source potential coverage, not installation

Source release SHA256 `7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c`. Native hydration includes 289 cuts, 3,123 standing roof entries, 330 cells, and 59,236 active city-piece records after undress. Stock register from current pin: 8,857 housing structure IDs, 186,708 closed source window/balcony address census, 44,493 faces, 289 cuts, and 181 cards. These are historical/source counts, not models installed by this candidate.

Direct stock `Cells.solid`/ `Cells.make` census (`native-tone-census-receipt.json`):

| Measure | Full cell/native near | Native FAR desktop | Native FAR phone |
|---|---:|---:|---:|
| Source cell fragments of all paints | 339,794 | 99,892 | 67,179 |
| Known housing/back paint fragments | 15,190 | 13,930 | 13,930 |
| Distinct stock painted stable IDs | 13,527 | 13,527 | 13,527 |
| Direct register housing IDs with known native paint | 8,511 | 8,511 | 8,511 |
| Of those, housing phase owners | 8,500 | 8,500 | 8,500 |
| Vertical packed corners eligible by tone/normal alone | 243,040 | 222,880 | 222,880 |
| Horizontal housing/back packed corners excluded | 121,520 | 111,440 | 111,440 |

The remaining 346 registered structures do not directly join this active native tone path. The 5,016 other stable owners include other native back paint panels and structures; do not count them as new housing structures. The 13,930 far fragments include clipping/fragment repeats, not distinct buildings or designs. The material candidate has no per-address light, geometry or runtime placement changes. Every figure above is source eligibility before camera range and evolving painter/district ownership; **0 installed or GPU-tested and 0 new models**.

## Matched visual diagnostics

Eight source geometry cameras, each evening and noon, 16 total CPU frames and 8,376,320 sampled pixels. 637,378 housing wall pixels pass the range/material/within test; 603,056 change RGB under strong and 596,874 under moderate. 5,233,116 near source samples are exactly unchanged in the fixed-exposure CPU raster. Non-housing, background and full-burning pixels are also unchanged. Matched cameras: current authored Hanging Village / Mill Roofs / Golden Mills / West Market, plus a controlled phone geometry repeat. Three additional actual **published game camera-trace** samples from `docs/night/galleries/controls.csv` are recreated with its rounded eye, quaternion (including roll), fov and hero position; `trace-lenses.json` records exact original row and Git blob. They do not claim to align with the adjacent archive stills, and the noon trial uses the alternate fixed lighting hour, not the original trace's time. Touch geometry uses native phone thinner-piece cutoff and a portrait raster, not physical-iPhone performance.

| Source pose, day | Candidate wall pixels | Strong changed RGB | Stock mean transmission | Strong mean absolute changed-pixel RGB-channel delta |
|---|---:|---:|---:|---:|
| v08 recorded wide +4s, evening (row 66) | 141,174 (24.51% frame) | 139,605 (24.24%) | 0.460 | 5.19 |
| v08 recorded wide +4s, noon | 141,174 | 141,165 | 0.690 | 11.29 |
| Hanging Village evening | 46,295 | 42,125 | 0.535 | 3.98 |
| Hanging Village noon | 46,295 | 44,736 | 0.741 | 12.15 |
| Mill Roofs evening | 21,205 | 20,569 | 0.632 | 2.31 |
| Golden Mills evening | 32,764 | 30,628 | 0.692 | 1.87 |
| West Market low/near control evening | 11,350 | 940 | 0.816 | 0.35 |
| v08 recorded touch +14s evening | 38,833 | 38,283 | 0.368 | 3.30 |

Image scope: **native stock triangle CPU projection / source baked light grid, not gameplay**. Every raster uses original stock geometry and real source Day textures: `128×128×128 RGBA` light, `128×128×128 RG` sunlight and `32×32×32 RGBA` streets, extracted from the actual Day object, with exact hashes. CPU samples these textures and the source hour haze equations. Lambert surface/ambient light, derivative footprints, facade material noise and glass interior terms are approximate; sky background is a flat directional proxy; dynamic painter/district occlusion, offshore geometry, clouds, shadow pass, movement, real exposure/bloom/AA are absent. Geometric FrontSide culling is used, correcting misleading double-sided terrain. Scope and held limitations are printed on every image.

**Judgment:** Strong adds a modest, measured contrast/readability improvement in the broad recorded vista and noon; dusk changes are subtler. The big plain gray structural surfaces that do not use housing paint are intentionally unaffected. This is a useful reversible atmospheric candidate, not a substitute for real facade massing, openings, terrace roofs, or large infrastructure art. Recommend keeping both flags opt-in until actual game-capable matched recordings measure this with the current clouds/dome and real lighting, test near/LOD transitions and evaluate visual direction. No stock default promotion.

## Validation

Offline actual Three 0.187 TSL/WGSL codegen through real `Day.look`, with the original cityWalls material, original light nodes and a second standard material that has no tone attribute. Desktop and phone. **Raw vertex and fragment bytes match stock on default/invalid mode, and unrelated material matches for both active modes.** Native fragment 294,562 B stock, 295,375 B moderate (+813 B), 295,360 B strong (+798 B); vertex 3,222→3,402 B. 84 textureSample calls /74 derivative calls unchanged; exponent call count 2→3; no geometry or GPU buffer growth. This is code generation only, not device shader compilation, draw timing, shadow-pass or actual gameplay rendering.

The independent Float32 stress test checks 250,000 seeded cases per hour/mode (1M total), covering exterior, horizontal, nonhousing, unknown alias, near, and burning controls. Maximum arithmetic reassociation error 1.43e-6; transmission weights nonnegative, near and excluded (including aliases) and full burn outputs exact. `verify.py` confirms the patch applies cleanly and all 648 unique referenced source path hashes correspond to the pinned Git tree; recorded trace source row/hash is also independently checked. Full source census confirms no stock tone above 80, so the added unknown-alias hold does not change any previously sampled stock eligible pixels.

## Reproduce

Requires the source checkout pinned above and original packed city release, Node 24 with transform-types, compatible Three 0.187/Rapier/meshoptimizer deps, C++17, Python 3, NumPy and Pillow. `P` is this package directory, `MAIN` pinned checkout, `CITY` packed release above, `REGISTER` current source housing-blocks.json.gz from the companion full register, `WORK` disposable scratch. Set `CITY2_THREE_DIR` and `CITY2_NODE_MODULES` to compatible dependency dirs. Unset unrelated art overlay env vars.

```sh
mkdir -p "$WORK/overlay"
python "$P/make-patch.py" "$MAIN" "$WORK/overlay"
git -C "$MAIN" apply --check "$P/v31-wall-clarity.patch"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/baseline-shader.json"
node --experimental-transform-types "$P/shader.mjs" "$MAIN" "$P/candidate-shader.json" "$WORK/overlay"
node --experimental-transform-types "$P/light-data.mjs" "$MAIN" "$CITY" "$WORK"
node --experimental-transform-types "$P/census.mjs" "$MAIN" "$CITY" "$REGISTER" "$P/native-tone-census-receipt.json"
g++ -std=c++17 -O3 "$P/raster-owners.cpp" -o "$WORK/raster-owners"
node --experimental-transform-types "$P/raster-owners.mjs" "$MAIN" "$CITY" "$P/route-lenses.json" "$WORK"
node --experimental-transform-types "$P/trace-lenses.mjs" "$MAIN" "$P/trace-lenses.json"
TRACE_ONLY=1 node --experimental-transform-types "$P/raster-owners.mjs" "$MAIN" "$CITY" "$P/trace-lenses.json" "$WORK"
python "$P/test-math.py"
python "$P/verify.py" "$MAIN"
```

The raster pipeline streams actual scene meshes through a process pipe, generates one temporary depth/normal/owner raster at a time and discards it after the comparison. The selected JPEGs are published; the receipt contains all 16 CPU frames. Actual stock geometry, textures and source camera history remain in their original repositories/releases.
