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

The revised walks used the production build of `cc2aef5ec` with the six game files from `8eadd6923`. Both the 1440 × 900 keyboard run and the emulated 402 × 874 DPR 2 touch run used the same approach and real input events. The touch run captured 53 market frames and 49 hall frames. Both pans had zero centre obstructions, head or chest ray hits, and lens contacts. In the market the player's head centre crossed the left edge in 27 of 53 portrait samples. The furthest point was at −1.025 in a frame spanning −1 to 1. The hat and scarf were still visible. This is a framing limit on that phone. The player's feet were visible on the walks in and out in 32/32 and 30/30 portrait samples, 28/28 and 29/29 desktop. The alternate approach from the market start via x = 3.5 stopped at a stall. A full trip from Play to the revised mark and the landscape phone walk remain open.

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

## V05 · Where a player can reach the rail

**Initial survey only, on city 878defec.** This was the same revision of the two marks as the staged V03 walks. The [survey](../../../../../tools/v3/camera/survey.mjs) reads the actual registry. For each of 146 distinct keys, the first pass put the telescope post on the solid ground, tried a local approach and return with a Climber and traced the five-second sweep at 4 Hz through both tiers of the district drawing and the city's solid world. The first pass placed posts without the separate nearby chest list. The current script includes that list. Recheck against the current city before using the results to move a mark.

| Question | Desktop geometry | Phone geometry | Solid city |
| --- | ---: | ---: | ---: |
| At least one near foreground hit | 41 | 41 | 49 |
| Head ray blocked | 31 | 31 | 39 |
| Chest ray blocked | 31 | 31 | 39 |
| Lens contact | 27 | 27 | 33 |
| Any of these | 49 | 49 | 53 |

The union is **70 marks for inspection**. A single frame with a rail across the centre counts here. Some views frame a nearby object on purpose. No clear ray can establish that a landmark is legible.

The capsule returned along the approach at 143 marks. At 139 the navigation graph also supplied both directions. The four exceptions were `black-streets.view-nest`, `coffin-row.view-row`, `hanging-galleries.view-city` and `scrap-yard.view-hill`. Three marks had no local walking return in this probe. They need a separate check from below, including a safe way back.

- `coffin-river.view-ledge` has the cutter's anchor.
- `coffin-row.view-top-roof` is reachable on a nearby city anchor in a staged simulation. The return caught a lower ledge.
- `coffin-wall.view-lookout` has a post near the maker's landing. In this simulation the landing failed the hook's clearance check.

### What still obstructs the shot

Six marks have desktop and portrait walks in the revised build. The two named in B06 are above. Three more have reproducible obstructions. These counts use the final camera and the streamed collision world.

| Mark | Desktop centre hits | Portrait centre hits | Desktop body hits | Portrait body hits |
| --- | ---: | ---: | ---: | ---: |
| Station roof | 37/51 | 36/51 | 37/51 | 36/51 |
| Under the wheel | 28/52 | 27/50 | 14/52 | 5/50 |
| The whole hall | 51/51 | 50/50 | 24/51 | 23/50 |
| Where the wind comes from | 0/51 | 0/51 | 0/51 | 0/51 |

The last of these also had 26 portrait samples with the player outside the frame. The first walks predate the two turns on release and the desktop backend check. The [ledger](../../../../../tools/v3/camera/ledger.mjs) flags those missing checks. No landscape run or full set of 146 rendered walks is claimed here. V15 remains open.

### First Station stairs

A [separate staged check](../../../../../tools/v3/camera/stair.ts) on `8eadd6923` ran both flights, turned at the top and came back, in three lanes at 30 and 60 Hz for each layout. All 18 returned alive. Across 7,899 pictures there were no abrupt cuts, shoulder contacts or blocked head or chest rays past the near cut. The camera cut away intervening geometry in 61 pictures. In the lane 45 cm to the east the player disappeared inside the short arm for 73 pictures in total. Head or chest projection missed the frame in 80 pictures. The middle landing also passed below the bottom of the frame on the descent. The first-picture change alone cannot resolve these turns.

### Repeating the staged checks

1. Run `node tools/v3/camera/survey.mjs <new-directory>` with the city file and its corresponding land data. The optional second argument restricts the geometry to comma-separated cards. A third argument in metres asks for nearby seats to inspect, preserving the original bearings. It never edits a card.
2. Run `node tools/v3/camera/routes.mjs <directory>/views.json <new-batch-directory>` for short walks. Supply specific save keys separated by commas for a subset. It reports keys with no separate approach and exits unsuccessfully if any are missing.
3. Use [walk](../../../../../tools/v3/camera/walk.mjs) for each route and layout. Keep the frames and trace. The [readback](../../../../../tools/v3/camera/readback.mjs) reconstructs the mark from the lens, checks both ends of the arc and reports gaps over 250 ms.
4. Run `node tools/v3/camera/ledger.mjs <directory>/views.json <new-file.json> <run-directories...>`. It preserves earlier attempts and reports missing and flagged walks separately. A complete set also needs review of the actual frames.

## V02 · The grey object on the last roof (B05)

The last-lamp walk on `c9063d11e` reached the stairhead at (98.26, 465.14, 116.93) in the staged M20 story. Holding W for 970 ms put the player on the deck near (103.64, 465.14, 114.05). A quarter turn to the right showed the plain grey box, about 146 × 103 pixels at 1280 × 720. The camera was at (101.02, 467.08, 110.46) with the normal 52° field of view. The reverse showed it in front of the stair. There was no separate inspection camera.

Rays from the actual picture intersected the top at (−3.51, 0.70, 5.83) and the face at (−3.49, 0.13, 5.60) in deck coordinates. That is the 1.2 × 0.7 × 1.2 m iron vent in [the shared deck](../../../../../src/one/roof/roof.ts). Its only shaping was a 4 cm bevel. This identifies a piece of authored geometry independently of the simultaneous renderer error.

The [profile check](../../../../../tests/v3/camera-vent.test.ts) uses both dry and 2 cm wet versions of the deck. Before the repair neither had a single opening. In each revised drawing all four sides step out at the four louvres and again at the cap. A separate cross section through the top counts seven bars between the two end bars. The original box still supplies a negative control. The solid and light blocker compare equal to the originals, with no new light. [The intake](../../../../../src/one/roof/vent.ts) adds 702 triangles to the existing merged shape (1,080 to 1,782 on either deck), with the same three lamps and no new draw object.

### The renderer failure in the same story

On the desktop choice, walk, gap and clash the old batch had already released its CPU index buffer. All 327 far-city pieces lacked boxes. Asking for one via `Behind.piece` and `Joined.getBoundingBoxAt` stopped occlusion testing for the whole page. The missing index depended on the first piece checked. The reported 33 is reproduced deliberately by the [upload test](../../../../../tests/v3/camera-joined.test.ts). In this browser run the first missing reads were 633 or 93.

The renderer now keeps translated bounds with the uploaded geometry. Refills replace the bounds and invalidate an earlier hiding decision, including across an empty piece. An unrelated batch with no surviving bounds remains visible where its extent is unknown. The active lens can skip an occluded range without also hiding it in the shadow pass. All six regressions failed on the old code and passed after the repair.

### Wet roof on the desktop

The staged WebGPU check used `/one/?city=city&stories=all&from=m20.zhen.choice&stand=-188,400.11,-196.4` at 1280 × 720. It also used the `m20.lamp.last-lamp` walk and `m20.duel.gap` fight. The game chose the lens and drove the story. No choice was made. The walk is the only one of the three with player input. It repeats the forward movement and four quarter turns. The fight observes normal attacks without defending.

| Shot after the repair | Depth queries | Objects hidden | Pieces skipped | Calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| Choice, 8 s | 18 | 11 | 337 | 112 | 345,184 |
| First turn held | 17 | 10 | 335 | 152 | 462,383 |
| Second turn held | 18 | 11 | 336 | 106 | 319,172 |
| Duel, 6 s | 20 | 10 | 339 | 117 | 341,217 |

These are individual readings from the page, including ongoing streaming. Frame times require a separate comparison. Previously the disabled choice pass reported 0 queries, 125 calls and 437,994 triangles. The three revised shots kept testing and emitted no console error. The old loader warning about multiple KTX2 loaders remains. The room limit stopped the combined session during the wait for the fourth scene. The three completed traces and the per-shot log survived. The [replay](../../../../../tools/v3/camera/roof.mjs) now writes checkpoints and stops short of the three-minute page limit.

The new louvres, dark frame and bronze grille are visible both against the wall and in the turn back to the stairs. In the choice, the player still masks the other character. There were no head or chest obstructions, shoulder contacts or projected head or chest misses in 127 choice samples or 222 walk samples. The arm ranged from 2.91 to 4.42 m in the walk. Feet were in frame in 86 of the 222 samples, with a tight shot in the stairhead.

**The duel still exposes a follow-camera problem.** Of 132 samples, 39 of 39 attack tells and 131 of 132 target chests were visible by projection and ray test. The arm closed to 0.52 m and the shoulder moved between 0 and 0.48 m to the left. The player failed the body check four times. The first obstructed rays came 9.30 s into the trace. Twice the player was no longer drawn, once the lens was inside a solid, and one later chest fell outside the frame. These checks overlap. The short arm needs a separate fix without disturbing the combat director.

### Clear night on the same roof

A fresh WebGPU session on `87079d8ad` opened `/one/?city=city&stories=all&from=m18.forty.knock&stand=55.4,250.1,143.4` and waited through the knock without skipping. The actual C4 film returned to the stairhead and used all seven pictures. All 327 far-city pieces had bounds after the index buffer was released. Occlusion stayed on. The original choice error did not recur.

**The film is still obstructed.** The opening sees ordinary corrugated roofs. A wall crosses the second picture and a planter occupies the fighting floor. At 9.20 s the centre ray hit at 0.89 m. In the fourth picture the 48° lens at (108.87, 467.02, 112.39) started inside a solid. At 24.79 s the sixth picture looked into sheds and awnings. Of 300 film samples, 40 put the centre of the lens inside geometry. The merged dry deck passed its geometry test, but these pictures cannot establish that the intake reads in this film.

[Both Hands](../../../../../src/one/m20/city.ts) clears the ordinary city in the roof volume and temporarily hides the near roof group while this deck is in use. [Quiet](../../../../../src/one/stories/city/quiet.ts) shows the story deck without those two steps. The film needs a check of that transition and its reversal on leaving the roof. No change was made to either story or to its authored cameras.

### Touch on the wet roof

On an emulated 402 × 874 viewport with DPR 2, coarse pointer, phone geometry and WebGPU, a touch drag on the movement stick carried the player from the stairhead to (103.64, 465.14, 114.05). Touch turns through four quarter circles showed the intake to the player's right, then partly at the left edge with the stairhead behind. In 136 samples the head, chest and feet stayed in frame with no obstruction or lens or shoulder contacts. The swept arm ranged from 2.90 to 5.24 m. All 327 boxes survived upload. At the second held angle the page recorded 67 calls and 194,165 triangles. The phone also reported its existing warnings about plain fallback geometry.

The separate emulated 874 × 402 DPR 2 walk on `2e03f3d6b` showed the louvres from front and side and the bronze grille in both turns. In all 208 samples the head and chest were clear, neither shoulder nor lens touched and the depth pass stayed active on the roof. The arm went from 2.91 to 4.42 m, with shoulder offsets from −0.40 to +0.62 m. As on desktop the tight stairhead framing cropped the feet. They were visible in 70 samples. The second held angle took 73 calls and 220,604 triangles. The phone checks cover the walk. Combat, choice and C4 above were checked on desktop.
