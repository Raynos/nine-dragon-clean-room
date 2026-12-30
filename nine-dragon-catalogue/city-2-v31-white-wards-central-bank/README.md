# White Wards 4931 — existing central ring bank macro art

**Exact current pin:** c7cd286cee4e531283634407392ca300b0b25588; packed release 878defec SHA-256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Actual source group only. These are art candidates, not installed gameplay or console performance claims. No collision, room, aperture, housing footprint, map, or main changes.

![Current fixed-lens native CPU stock/relief comparison](01-white-wards-native-wide.jpg)

## Source scope and why it matters

The historical actual train-bridge game screenshot contains a lit central tower behind the large crossing arch, not a blank gray tower. The stock pane pattern and illumination identity are therefore retained, not replaced with invented illuminated windows. Current packed source extraction selects **142 existing outward radial paint-80 wall faces** (142 stable source pieces, nine contiguous angular sectors, source heights approximately 220–351m), covering **9,295.96 m²** original native vertical wall area. Selection is far desktop and phone eligible and excludes stock near cells for this view. All 46 distinct prior coarse source-ray row keys and 89/108 previous region rays re-hit exact current source geometry. Independent current 960×600 source broad owner pixel rank matches 118 row keys and 42,023 of White Wards' 60,287 source broad visible pixels (69.7% group scope), zero conservative cover risk. Those are source-owner exposure counts, not changed or installed pixels.

## Five genuine broad architectural geometry systems

Each profile has a true inward slope and relief, not a recolored box. Representative GLBs are actual fitted outward face meshes centered at their original source owner center. placements.json.gz includes per-face source identities, mesh hashes, world vertices/UV/triangles, union guard checks and geometry/mask evidence. Remaining native box geometry stays untouched.

| System | Candidate source faces | Faces with geometry relief | Opaque inward pockets | Safe pocket area |
|---|---:|---:|---:|---:|
| 01 radial deep spine — beveled shear channel with deep jamb |18|15|23|106.98 m²|
| 02 transfer course — stepped horizontal cast course |18|10|23|89.76 m²|
| 03 coffered stone field — tapered ashlar crest |18|8|13|74.00 m²|
| 04 folded ceramic cassette — asymmetric folded panel |45|33|50|210.82 m²|
| 05 upper canted cap — shallow upper-to-lower slope |43|21|34|122.68 m²|
| **Total** | **142** | **87** | **143** | **604.24 m²** |

55 faces have opaque material candidates only; retain their original native geometry, including two exact source owner faces whose edge pixels lost initial route validation (piece IDs 35414 and 34821). 87 geometry replacement faces only, 7,296 added triangles (far candidates). 173,092 B estimated incremental native geometry storage over nine cells, not Whole/actual GPU capacity proof. 3,398 nonplanar triangles entirely inside mask-cleared rectangles; zero outside original oriented source envelope. No added aperture or occupancy assertion. Five normalized independent representative geometry hashes differ, all GLBs passed Blender 4.3.2 re-import and indexed normal/degenerate checks. Source lighting/texture approximation embedded in GLBs is for review only; production must preserve authoritative native paint coordinate and lighting arrays rather than substitute baked lamps.

## Exact source masks and camera evidence

1,787 actual archive stock closed addresses across 284 registered owner faces on these 142 source pieces, 875 matched to selected outward faces. Opposite registered faces and noneligible geometry unchanged. Union nominal native Thrown aperture, balcony, shutter, pipe, washing/cooler mask + matched worker aperture/fixture/walk mask. If any fixture name or walk flag exists in a worker bay, reserve whole bay plus 0.15m perimeter. Source behind.lit/hue retained in paired CPU proxy; worker actual light index 18 and curtain index 19 retained for proof. All 22 current register shards byte-identical to earlier generated register. **1,168,434 protected texels bit-exact**, 497,826 opaque texels changed over 2,776.90 m² approximate opaque footprint (overlaps relief; do not add). Native shader derivatives not replicated; art remains off by default and separately gated.

Exact authored golden/train-bridge camera, eye [70,290,60], target [0,270,-120], FOV 54°. 113 source-native frustum cells, 498,214 stock triangles. Matched software z-buffer replace only 87 verified outward faces. Original target first visible **74,591 pixels**, 118 outward faces. **23,451 of 1,024,000 pixels (2.2901%)** changed by >=8/255; 5,265 same-owner first-hit geometry displacement pixels across all five families. **All 50,957 protected stock pixels byte-identical RGB**, source receiver geometry and lamp values unchanged. Two initial edge failures held native face before repeat. 217 opaque edge/occlusion transition pixels (inward only). Non-target pixels unrelated to changed geometry have zero substantial RGB change. Exact same source lens and crop, not gameplay. Dynamic district dressing, GPU lighting, weather, postprocess, train actors, phase/handoff/crossfade absent. Historical source game screenshot had lit windows and must not be confused with software proxies.

## Reproduction

Set CITY2_THREE_DIR and CITY2_NODE_MODULES to compatible current dependency locations. Exact pinned source, packed release, current native register, previous region ray file. Source archive blob and 631 exact native source dependency hashes in source-receipt.json, address rows in native-faces.json.gz.

```sh
node --experimental-transform-types extract.mjs GAME_PIN CITY.GZ PUBLISH WORK PRIOR_NEXT_PILLAR.json
python build.py PUBLISH CURRENT_REGISTER WORK
python append-candidate.py PUBLISH WORK
c++ -O3 -std=c++17 raster.cpp -o WORK/raster
WORK/raster WORK/scene.bin WORK/stock.bin 1280 800 70 290 60 0 270 -120 54
ND2_RASTER_TRIAL_LIST=WORK/geometry-ids.txt WORK/raster WORK/scene.bin WORK/trial.bin 1280 800 70 290 60 0 270 -120 54
OPENBLAS_NUM_THREADS=1 python shade.py PUBLISH WORK
python validate.py PUBLISH
blender -b -t 2 -P validate-blender.py -- PUBLISH
```

Append once after fresh extraction. Raw render buffers intentionally excluded from publication. Integrator must independently prove exact far/near native handoff, live shader mask and Whole capacity, then compare same-build stock/candidate camera/lighting/dynamic state. Avoid globally applying to other paint80 owners.

### Native shader/geometry handoff guard
Packed native paint coordinates are bytes interpolated across the original quad. New subdivided relief vertices can have fractional values; rounding them to bytes would move the old window pattern. native-coordinate-handoff.json gives the exact per-owner original face plane, tangent, source coordinate span and owner byte. Reconstruct the original coordinate analytically in float (or equivalent continuous vertex attribute) using position projected onto original tangent, invariant under inward normal displacement. Do not claim a compatible raw native geometry mount merely from GLB fit. No nearest-byte rounding in production.
