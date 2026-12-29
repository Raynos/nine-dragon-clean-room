# Four Towers: recover existing façade rhythm at distance

**Status:** CPU audit and opt-in material candidate. No GPU/visual sign-off, no live game change. This is the existing ballroom tower, not additional skyline massing. Do not treat source projections as game screenshots.

## What the existing city has

The dressed district has a seven-floor lower ballroom tower, an open garden storey, seven more floors, and the round crown. It loads near the district and falls out beyond its 130 m retain boundary (src/zone/city/district.ts, src/districts/four-towers/tower.ts). The far base is not a missing skyline building: it already has the stock glass-wall box (release part **259702**, material code **25** = glass, paint palette index **140**, face byte **221**). In the fallback glass shader the frame/grid increasingly blends into glass with distance (pages/city/look.ts), and ordinary office rhythm doesn't convey the dressed tower's identity. This audit does not show exactly what that shader looks like in a specific live capture.

| CPU check | Result |
|---|---:|
| West elevations from native plans | 11 across 4 existing towers |
| Test points per elevation per view | 9 |
| Authored V3 camera configurations | 9 |
| Coarse first hits within 2.2 m of target band, authored Canyon / Cube | 19 / 63 |
| Exact original wall hits at the proposed course centres, Canyon / Cube | 2 / 2 |
| Projected course width, Canyon Y348 / Cube Y360 | 3.95–4.09 px / 1.19–1.20 px at 1440×900 |

Canyon sees the lower course at its right edge. In this coarse check it does not see the upper one; Cube sees two upper-course samples. A deliberately synthetic west-aligned control sees both. The projection uses the authored vertical FOV and hero origin, no camera crop or game screenshot. Rays cover the native packed release geometry and standing roofs with stationary desktop cell residency. They omit asynchronously dressed districts, cover masks, painters, transparent treatment, GPU visibility and post. The wide target-band count is a screening heuristic; the course numbers are confirmed against the original part ID, normal and paint bytes. None of the counts are figures for new models.

## Test this, not more detached skyline assets

The optional patch puts two restrained pale stone courses across the **lower west** glass, with a softer three-bay grouped rhythm. The first and second courses are centered at world Y348/Y360, on the original 26 m wide glass face. It adds **zero triangles, draw calls, texture reads or runtime lights** by design; GPU cost is unmeasured. A material mask checks west normal, stock finish, palette/face bytes and a narrow world-space region. The blend starts at 130 m and reaches full strength at 185 m. Default/invalid URL setting does not build the new color graph; the test does not change emissive, geometry, district loading, the map, nearby rooms or collision. Do not promote before reviewing real shots.

1. At pin `049726043ac62e634b1e81867733ae8253763554`, apply `ballroom-far-courses.patch` from the repository root in a disposable checkout.
2. Capture `v3/canyon` and `v3/cube` with the same released city, authored time, size, seed and wait before/after. Compare stock query vs `?ballroomFar=courses`. Also take a steady actual cross-district approach and a Tower Road close-up negative control. Confirm active terrain/cell/district state; see receipts for the original part. Do not use synthetic west as a gameplay viewpoint.
3. Look for clearer volume at a glance without striping, shimmer during camera motion or a visible transition as the district loads. If it works on Canyon but breaks Cube, fade out unresolved groups instead of increasing number of bands. If it doesn't read on Canyon, reject it rather than spread it to four towers.
4. Only after visual sign-off, test the garden tower's terraces and the gold-cross tower's stacked steps separately using their original shapes. Then compare other districts' fallback materials, rather than applying the same pattern everywhere.

## Reproduce

Use pinned checkout, Three 0.187.0, Node 24+, and the 878defec compressed city release (validated against the SHA-256 recorded in `check.mjs`; release is not copied into the art branch).

```sh
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types check.mjs /path/to/game /path/to/city.gz proof.json
# With the patch applied; constructs and inspects the real material node graph, no GPU:
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types graph-smoke.mjs /path/to/game
```

`receipts.json.gz` is the complete deterministic ray/projection record. `coverage.csv` is the quick per-view decision index. The source-only material patch is a draft, not a release.
