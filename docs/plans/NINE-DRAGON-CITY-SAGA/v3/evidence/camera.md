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

## V03 · Reopen the named views

The city now places **The gorge** between the glasses on the middle deck at (1.3, 226.05, 57.2). The lower roofs show the drop, the cables cross the gap and the round tower comes between the two red struts. The stall is still open below its cloth. **The long table** starts at the head of the west row at (−69.5, 7.25, −8.5). The nearest pot, both rows of diners and the lit banners lead to the far doors. Nothing opens the shutter. Both pans keep their original bearings, pitch, shoulder, height, lens and timing.

### What the cameras saw

The first desktop run loaded the untouched Night Market save through Play, walked north from Yun, used Look out, let it finish and walked back. First Station used the after-mission-14 save and a staged approach on the steps near (−75, 12.95, 8.9), then the same inputs. On the two revised marks the check staged the all-over save on the nearby floor at (0, 226.05, 60.5) and (−69.5, 7.25, −5). It walked up, used the visible prompt, watched the full sweep and walked back. After placement the script used movement and the prompt. The game controlled the characters, weather, lens and time. These staged walks only establish local access.

| Rendered desktop sweep | Samples | Centre blocked within 4 m | Head or chest blocked | 22 cm contact |
| --- | ---: | ---: | ---: | ---: |
| Original market | 50 | 50 | 50 | 19 |
| Middle deck | 52 | 0 | 0 | 0 |
| Original station | 51 | 51 | 51 | 0 |
| West table | 51 | 0 | 0 | 0 |

These counts use the streamed collision world and the final camera, starting at its actual near plane. The game includes solids which extend beyond the district triangles. The small disagreement at the market is visible in the two counts. The saved shot of the old hall shows grey iron edge to edge. The actor was drawn in all 101 original samples. A check of the actor's visibility flag or of the spring behind the movie would have missed both failures.

### Discovery and saves

Each discovery radius still starts from the original mark. Moving the radius with the seat dropped the lane, passage and shops in the market and added the cable in the hall. The optional `showsFrom` is read only when rebuilding the map pins. Discovery, repetition and reload keep all six market finds and all three station finds. Both old keys survive. A repeat visit grants no further XP.

Run `node tools/test.mjs tests/v3/camera-lookout.test.ts tests/v3/camera-saves.test.ts`. The [drawing check](../../../../../tests/v3/camera-lookout.test.ts) takes 151 samples per tier per new seat. It also checks the drop through 24 m of air at two angles and projects the actual soup pots through each aspect ratio. The [save check](../../../../../tests/v3/camera-saves.test.ts) discovers each original mark on a retained profile and reloads the change through the real save and map code. It substitutes textures and finishes the five seconds in the test harness. The browser walk exercises normal timing.

The revised walks used the production build of `cc2aef5ec` with the six game files from `8eadd6923`. Both the 1440 × 900 keyboard run and the 402 × 874 DPR 2 touch run used the same approach and real input events. The touch run captured 53 market frames and 49 hall frames. Both pans had zero centre obstructions, head or chest ray hits, and lens contacts. In the market the player's head centre crossed the left edge in 27 of 53 portrait samples. The furthest point was at −1.025 in a frame spanning −1 to 1. The hat and scarf were still visible. This is a framing limit on that phone. The player's feet were visible on the walks in and out in 32/32 and 30/30 portrait samples, 28/28 and 29/29 desktop. The alternate approach from the market start via x = 3.5 stopped at a stall. A full trip from Play to the revised mark and the landscape phone walk remain open.

### Following the player

A free camera began inside the player's coat for the first few pictures after a cut. [The regression](../../../../../tests/v3/camera-follow.test.ts) failed all four cases before `6fd740599`. On the first picture the arm and shoulder now take their swept positions, even with no elapsed time. The test moves from open ground to a short arm against a wall and back. A second test puts a post on each side in turn. The fight director and a search already under way in a cramped room keep their spring.

The [walk](../../../../../tools/v3/camera/walk.mjs) runs against the built game served on port 54110. Supply an unused output directory, a layout (`desktop`, `portrait` or `landscape`) and a JSON route. For example, this stages a nearby start on the west side of the hall and uses the actual prompt.

```json
{
  "save": "all-over",
  "steps": [
    { "stage": [-69.5, 7.25, -5, 3.141592653589793] },
    { "walk": [-69.5, -8.5], "pause": 300 },
    { "look": "long-table" },
    { "walk": [-69.5, -5] }
  ]
}
```

The [trace](../../../../../tools/v3/camera/trace.mjs) records the requested arm, swept arm, actual camera, shoulder and projected body. A movie can own the lens while the spring continues to move behind it. Only the final camera establishes the picture. The script rejects staging during an encounter, death or flight. In the portrait run it stopped an attempted change to a fight because the player was still gliding. The 25 glide samples had the head and chest in frame without obstruction, the swept arm at 5.20–5.39 m and the actual distance from the shoulder at 5.05–5.21 m. This was a staged jump from (−42, 229.4, 76.45), before the change to the first picture. It does not establish a landing, a hook flight or the following fight.
