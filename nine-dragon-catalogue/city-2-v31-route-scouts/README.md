# City 2 · current source route scouts for distant facade priority

Source pin **f6f01b61ee46d57aac18016778f1f1360eb7de68**; original verified packed payload 878defec SHA256 7f242b7d2de694a7d050b0f17508550f157fd139ab58f7d04a52bd52048a978c. Current native worker register re-executed with 603 exact source dependencies: all 32 comparable outputs unchanged modulo pin metadata, including exact decompressed 22 shards. **8,857 original housing blocks, 186,708 closed private window/balcony addresses, 289 room cuts, 334 approach sills, 44,493 faces**. Do not confuse these stock address counts with unique models/apartments or installed artifacts.

## Two actual requested locations, plus ten more source camera scouts
The nine fixed V3 probes previously missed whether the new tower is an especially important background from the two routes Jake cares about. Read the actual current scripted shots and card marks, including **Hanging Village and Mill Roofs**. For orbit holds, ran the current game SpringCamera update for 120 steps through the local native stock Physics scene (current Cells, undress, cuts, land, local 18m cell region); used the media adapter's heading+π, original pitch, zoom, and lens conventions. For authored fixed golden shots, used the actual declared eye, look target, hero reference and lens. This has real source anchors and real stock camera math, but **does not recreate the loaded dressed district meshes, cinematic overlays, story, live camera motion, postprocessing, lighting, or actual gameplay**. Stored exact derived lens receipts, active source rows, and current chapter/media source hashes.

At each of 12 lenses, 36 × 22 coarse first-hit rays cast over the native stock geometry/residency estimate (9,504 total). 5,690 eligible unique broad-wall source rows /5,747 fragments; 254 provisional hit rows, 238 survive conservative cover exclusions; 46 positive owner groups, all directly mapped through active post-undress IDs. No smoothing/inferred pixels, transparent surfaces or retrace through hidden source boxes. Scores are unweighted hit counts in this **separate** 12-camera scout; don't add them mechanically to the earlier nine fixed-camera weighted scores.

| actual source camera | qualifying hits on top source group | implication |
|---|---:|---|
| zone/hanging-village (hanging-village/view) | 53 New Tower 2700 | Main existing tower is the distant target. Original source FOV52, 30° heading, 3.768m actual stock-lens arm. |
| zone/mill-roofs (mill-roofs/rise) | 19 New Tower 2700 | Target existing tower shape and large bands, not the bay's horizon substitutes. FOV52, 315° heading, 6.032m stock-lens arm. |
| golden/mills (mill-roofs/gorge) | 46 New Tower 2700 | A second source roof lens confirming the target. FOV52, 0° heading. |
| golden/train-bridge | 67 structural White Wards 4931 | The ring casing, not the hidden apartment fronts, is the relevant background. |
| golden/spiral-down | 1 house in 4931 | Different specific view; no broad housing visibility claim. |
| golden/hanging-houses / carp-on-cables | 8 / 11 group2648 | Actual target piece21891, stable original at (-177.598,349.25,-224.796), 197 stock closed views. |
| zone/station-road | 19 group2670 | Actual separate tower piece22427 at (230.3,270.55,152.505), 199 stock closed views. |
| golden/bridges | 16 group104, 10 group124 plus 33 catch-all group0 | Actual broad structural backs; don't infer housing from blind-back paint. |
| golden/train-bridge | 9 group2664, 6 group5053, 2 group2634 | Next layered source groups to scout. |

New Tower is highest priority on these additional routes: **118 qualified source hits, all from homes**. This is independent evidence supporting the existing source-derived far structural restoration, not validation of the candidate in the live game. White Wards 68 additional hits (67 blind-back and one homes). Group627 still zero qualifying broad-wall samples at both families of source cameras; not proof of absence on other views. In later work, prioritize 2648,2670,104,124,2664,5053 and actual nearby source houses. The current hour also targets the older main fixed exposures 2634,1966,2642,1443,2649,2639; do not assume those dominate these newer source routes.

## Archived game images, distinct from new evidence
The following exact bytes are historical screenshot files already present at the current commit (verified Git blob IDs in archived-camera-sources.json). They are **not new screenshots or matched live stock/candidate arms**. They help select where to use the actual game GPU later:
- [Hanging Village gameplay archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/zone/hanging-village-d.jpg)
- [Mill Roofs gameplay archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/zone/mill-roofs-d.jpg)
- [Golden Mills archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/golden/mills-d.jpg)
- [Hanging houses archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/golden/hanging-houses-d.jpg) and [Golden Carp archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/golden/carp-on-cables-d.jpg)
- [Bridges archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/golden/bridges-d.jpg) / [Train bridge archive](https://github.com/Raynos/nine-dragon-clean-room/blob/f6f01b61ee46d57aac18016778f1f1360eb7de68/docs/media/golden/train-bridge-d.jpg)

No live graphics host is currently available. For genuine before/after use those actual source routes, same fresh build and packed payload, fixed actual lens and buffer, weather/time/exposure/SSR/shadows, actor/story/ride phase and identical runtime flags other than the opt-in candidate. Current source painter retirement/loading-cover and camera adjustments are further reasons not to compare older archived pixels with newer model images.

## Reproduction
Read route-lenses.json, route-vista-groups.json, route-vista-ranked-groups.csv, walls.json.gz; script route-walls.mjs runs cameras and ray casts. Exact current pin; no source edits/no gameplay changes.

    CITY2_THREE_DIR=/path/to/three CITY2_NODE_MODULES=/path/to/deps/node_modules node --experimental-transform-types route-walls.mjs /path/to/current-sparse-game /path/to/878defec-city.gz /tmp/probe
    python rank-routes.py /tmp/register /tmp/probe/walls.json.gz /tmp/probe

Retain previous full 186,708-address register, since all shards match. Source data explicitly excludes the rendered actor, live district silhouettes, weather, atmospheric haze, shader, story state, and moving props. This is commissioning guidance and native geometry source evidence, not performance certification.

