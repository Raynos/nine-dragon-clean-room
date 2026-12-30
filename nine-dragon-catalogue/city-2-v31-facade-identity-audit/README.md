# V3.1 — existing facade identity across native cell partitions

A concrete source problem to address before remastering the windows: full-house seeds and coordinates in CityFronts can be lost when a coarse packed housing box is clipped at the cell boundary. The renderer's coarse wall seed is currently derived from BoxCol.was if present, otherwise the fragment centre. The native worker's house seed is based on the whole box before clipping. A split box can therefore change its window styles and light pattern on approach.

This diagnosis was independently found on the existing Night Market-facing 68.3 m slab (historical nth 256499, **current nth 256491**, original piece 18786, group 1963, actual worker archive row 6080). At (−162.6, 215.15, 10.6), the original house has owner seed 123. Native current source splits it into y186.5 / y220.65 pieces on cells 1,2,4 and 1,3,4; the emitted stock seeds are 211 and 82 respectively. The other geometry bytes and paint tint are unchanged in a rendering-only diagnostic that supplies full original house coordinates to joinMesh.

## Current native proof
Built actual main [1ff66fe307719e5b73676a0d892389c37bbbfe28](https://github.com/Raynos/nine-dragon-clean-room/tree/1ff66fe307719e5b73676a0d892389c37bbbfe28) from exact public city release 878defec (SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c), undress, hollows, current 289 cuts, actual Cells native partition. Land triangles and subsequently added roof objects not needed for house attribute analysis; no live masks/GPU. Matched original piece-centre key and paint/yaw to worker archive.

| Native stock analysis | Count |
|---|---:|
| Far-eligible painted housing/back wall fragments | 13,688 |
| Exact unique original-piece/worker matches | 13,446 |
| No unique source-front match within gate | 242 |
| Stock seed != worker seed, among uniquely matched fragments | **280** |
| Original source pieces affected | **127** |
| Window-coordinate byte differences in render-only diagnostic | **140** |
| Distinct unique matched fragments changed by either diagnostic | **298** |
| Native position, normal and index buffers unchanged in trial | **13,446/13,446** |

This is 2.08% of the matched fragments for seed mismatch. A precise local regression family, not evidence every box is wrong or that it alone explains gray-box backdrop. Groups: White Wards owner4931 has 46 seed mismatches, 1728 has 37, 503/283/531 each have 18, 1963 has 8. The 242 unresolved require actual correct source identity before edits.

The diagnostic passes canonical worker coordinates to a copy of BoxCol only for joinMesh; it is not an implementation patch or recommended manipulation of native physical 'was'. The GPU shader still has approximation differences from worker geometry, especially fractional horizontal clip coordinate and stochastic far branch. Correcting one seed does not establish exact alignment of every opening. Matching per-face source worker seed remains the truth where available. Native byte quantization and f32 centre rounding must be handled explicitly.

## Recommended engineering gate
1. Preserve immutable rendering-only house identity (original exact seed, signed face basis, original span and fractional bay phase) separately before cutPlace/cell partition. Preserve physical BoxCol.was for clipping, room masks, queries and collision. Use exact archive identity, not a float32 re-hash.
2. Emit correct render attributes for affected source rows only with a fail-closed source-ID/geometry check. No new collision or draw additions. Add default bit-identical tests.
3. Fix the 68.3 m Night Market slab first; actual source worker openings can be fitted by the candidate housing kit but do not align with the unstreamed far shader on affected fragment. Keep private pane, occupancy, curtains, shutters, blackout and authored aperture/door masks.
4. In live GPU match actual source eye/lens/weather/camera/residency, compare over stream boundary and through horizontal clipping, phone and desktop, alternate story/blackout state. Test 160px full-frame and full pixels. Source stock and trial require actual GPU checks before promotion. The White Wards and other cases warrant same targeted analysis, not global geometry/lighting threshold changes.

owner-audit.json records counts, exact current Night Market row and groups; owner-rows.json.gz contains affected native fragment keys/coords/stock and worker seeds. Reproduce with current sparse checkout (source + needed JSON imported from git), Node 24 and Three .187:
```sh
CITY2_THREE_DIR=/path/to/three node --experimental-transform-types audit.mjs \
  /path/to/current-game /path/to/878defec-city.gz /tmp/owner-audit.json /tmp/owner-rows.json.gz
```
No game source modifications, no live render or integration.
