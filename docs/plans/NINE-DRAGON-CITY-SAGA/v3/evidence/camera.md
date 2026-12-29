# The camera at the rail and on the street

[V3 remake](../../2026-12-29-codex-v3-remake-PLAN.md) · [B06](../REVIEW.md#the-thirteen-repairs) · [Movement](../PLAY.md#repair-the-path-under-the-player)

## V02 · Two obstructed lookouts

**Reproduced on 29 December 2026.** The gorge starts against the edge of a stall and disappears behind the awning. The long table is behind the boards that seal the threshold. A check for the lens touching a solid would miss the second failure entirely.

The first run on `72610018f` failed both seats on both drawing tiers. It used the pan from `explore`, then still private to that file. [Look out](../../../../../src/actors/camera-lookout.ts) now supplies that same pan to the game and the [probe](../../../../../tools/v3/camera/sweep.ts). Over five seconds it turns between the district's bearings with a smooth start and finish. The lens stays 3 m back, 0.7 m to the side, 2.5 m up, pitched down 0.1 radians at these seats, at a vertical 55°. Play, early release and the callback that records discovery still use the same clock and key.

| Old seat in city metres | Desktop / phone triangles | Centre blocked | Lens within 22 cm | Centre at 2.5 s |
| --- | ---: | ---: | ---: | --- |
| The gorge, Night Market (8.7, 226.05, 83.7) | 1,289,093 / 1,235,877 | 19/21 | 12/21 | Awning at 0.883 m, (9.557, 228.462, 85.763) |
| The long table, First Station (−75, 12.95, 11) | 155,858 / 155,858 | 21/21 | 0/21 | Boards at 1.911 m, (−74.370, 15.259, 12.140) |

Counts were identical on both tiers. Every quarter second including both ends, trace the centre ray through the first 4 m, about a metre beyond the seat. Independently test the lens sphere and the lines to the head and chest. The opening hit at the market is just 0.158 m away. At the station the first painted surface is the outside of the [boards](../../../../../src/districts/first-station/hall.ts) at z = 12.14, before the door.

Repeat with `node tools/test.mjs tests/v3/camera-lookout.test.ts tests/zone/glint.test.ts`. The original positions remain as obstruction controls. This is a staged geometry check. It builds a separate [query world](../../../../../tools/v3/camera/geometry.ts) from district triangles in city coordinates. It cannot establish access, moving people, the surrounding streamed city, rendered visibility or hardware performance.
