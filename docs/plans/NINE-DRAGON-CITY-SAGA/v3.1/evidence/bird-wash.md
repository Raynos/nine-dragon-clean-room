# The Well · Where the empty basket goes

[V3.1 plan](../../2026-12-29-codex-v3.1-graphics-PLAN.md) · [The assignment and its archived view](../DISTRICTS.md#the-well) · [Review rules](../PROOF.md) · [Construction map](../map.html#x13-y05-z13/9/0/3/0)

This is a pilot in the lower market and on the public return stair. The rest of the Well, adjacent rooms and school remain separate reviews. The whole row stays open for a second player to review on the candidate build and real phones.

## The missing street

From the Drain sill at 31.5 / 100.05 / 27 I walked towards the survey mark at 21.5 / 100.05 / 20.5. A pink doorway stopped the player at 25.54910 / 100.02914 / 22.77979 with 208 health and no encounter. Starting at the mark instead pushed him to 21.40811 / 100.02992 / 20.42559. That side hid the doorway. The camera looked straight down at the woven hat and paving. The back sweep from eye height was 132 mm.

[First actual obstruction](bird-wash/before-wall.jpg) · [First desktop repeat](bird-wash/before-pin.jpg) · [First portrait repeat](bird-wash/before-portrait.jpg)

The walking grid permitted that crossing. The city appends the generated roofs separately. On the phone, querying the loaded physics shapes found a 4 × 2.5 × 3 m solid centred at 23.4 / 101.25 / 21.7 at 321°, its tin roof centred at 102.72 and a unit at 103.02. Each of those two player stops is 2.350 m from the centre along the local X axis, on opposite sides. The nominal radius of the player is .35 m. The original row was `[0,23.4,100,21.7,321,656]` in city `878defec`. The roof hut had a painted door and no enterable room.

I reserved the socket's own footprint and the survey start through the existing [roof exclusion](../../../../../src/zone/city/roofs.ts). This removes the same single row for drawing and collision on both tiers. There is no camera, arm length, player hull, stair, room, landing, walking file, or generated catalogue edit in the pilot. The [reproduction](../../../../../tests/v3/bird-wash-roof.test.ts) derives the affected row from the current catalogue and compares near shapes and solids independently.

| Snapshot | Raw | Before missions | After missions |
| --- | ---: | ---: | ---: |
| Initial capture, before Station Road work | 4,296 | 3,161 → 3,160 | 3,160 → 3,159 |
| Shared city after separate Station Road work | 4,293 | 3,154 → 3,153 | 3,153 → 3,152 |

Each arrow holds the rest of that snapshot fixed. Differences *between* snapshots include other work. The loft at 18.6 / 100 / 24.1 and tank at 20.8 / 100 / 27.2 both stay. The shortest grid diagonal through the loft still fails a body sweep. The player goes through 21 / 100 / 24 and 19 / 100 / 26 to pass the loft. A separate roof also rules out the diagonal to the first riser. Approach it on the eastern bend at 30.5 / 100 / 9.5.

## What happens here

From the old pinned footprint the brass strainer and blue tile repairs lead to the lined back of seller 163425. A little canary turns its head in the wicker. The hooked yoke has removable pins at both ends. The pail clips into a bracket away from the food counter and runs into a strapped sump under the slab. A second inlet drains the strainer. The marker, raw surface 3209 in group 445, stands at y100. The soffit is at 96. The stair's rail 51695 at 111.10 holds the upper bearing.

A keeper above pauses, then the keeper by the cage looks up. When a school session has settled the bell, the pair follows its actual 23 s shared or 18 s loop beat. They leave the existing cage walkers and school script alone. Between 06:00 and 19:00, approach the red stop from outside the booth. Hold **Clear millet husks** for .58 s. The grain drops into the small tray. The canary stays on its perch as a separate empty pannier climbs 8.2 m and the counterweight goes down. No coins, journal, story, travel, save or camera changes. The delivered basket remains upstairs across streaming within this visit and comes back just before morning. A new visit starts fresh.

## The same pin

Repeat `gaps/gap-the-well` with the [survey recipe](../PROOF.md#repeat-the-photographs). Start 5 cm above the mapped floor, heading −135°, pitch −8°, zoom 1.15. Allow 1.6 seconds to settle. A read of the camera and two swept distances just after each capture gives the following. The camera arm is in metres. The repeats used dry weather and a sky clock of 18.64, 52° vertical on desktop and wide, 74° on tall. The touch captures are 804 × 1748 and 1748 × 804 with the game rendering at 603 × 1311 and 1311 × 603.

| Staged view | Original arm | New arm | Back / up clearance after | Draws / triangles after |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 0.40283 | 5.13833 | 9 / 16 | 181 / 931,170 |
| [Portrait](bird-wash/after-phone.jpg) | 0.10045 | 6.09429 | 9 / 16 | 102 / 580,268 |
| [Landscape](bird-wash/after-wide.jpg) | 0.14575 | 5.13833 | 9 / 16 | 103 / 566,390 |

The same desktop framing with the roof fix alone gives 5.13833 m, 179 draws, 906,859 triangles. The old marker now stands on a repaired joint. In the full desktop picture the hole is across the market at middle left, the high stair climbs diagonally opposite and the lower keeper stands to the right by the cream lining. Grain and bronze cross the bottom corner. At portrait width turn right for the cage.

![Repeat of the first desktop turn. A keeper and fan seller stand on the right, a stair rises across the hole and a line of millet leads under the curtain.](bird-wash/after-pin.jpg)

## An ordinary return

Use the [walk](../../../../../tools/v3/bird-wash.mjs) on the local `/one/` page. Its start is a story fixture at `m7.lift` on the Drain landing, with normal health and controls. It dispatches keys and mouse movement on desktop, CDP fingers on touch. Both touch layouts use coarse media and DPR 2. No input run moves the hero, edits the city clock, pulls the handle or rotates the camera through game state.

| Run | Input | Stair | Return | Peak calls and triangles | Frame callbacks, median / 95th / max in ms |
| --- | --- | --- | --- | ---: | ---: |
| Desktop, 1440 × 900 | 108 keys, 89 pointer moves | 100 → 110 → 120 → 100 | 19.17 h | 769 / 3,630,130 | 33.3 / 50 / 2583.2 |
| Portrait, 402 × 874 | 111 touch starts | same | 19.10 h | 259 / 1,635,835 | 33.4 / 50 / 116.63 |
| Landscape, 874 × 402 | 100 touch starts | same | 19.07 h | 282 / 1,806,205 | 33.4 / 50 / 116.7 |

A 190 ms hold leaves the prompt up. An 860 ms hold releases it. The empty basket starts at 102.24 and stops at 110.44. The weight moves the other way. The brake does not return on the same trip. The climb takes the outside of the old roof at 30.5 / 100 / 9.5. In every run the last sample is grounded at the recess, both hands free, health still 208 and purse still 25.

[The turn back to the recess](bird-wash/reverse.jpg) · [Finger on the brake](bird-wash/recess.jpg) · [The overhead bearing](bird-wash/bearing.jpg)

The continuous western pass in the first follow-up caught a wooden produce box. I had only searched for nearby shapes within 12 m and missed it. The box is still there at 14.318 / 100.38 / 28.67. The [route check](../../../../../tools/v3/bird-wash-feet.mjs) now takes 22 m and turns outside the stall, through 16.5 / 100 / 27, 15.75 / 100 / 25.5 and 12 / 100 / 25.5.

## What holds it up

The marker is inside the Well territory but outside a named street. The pilot is centred on [x13-y05-z13](../map.html#x13-y05-z13/9/0/3/0), with 283 m² outside street outlines among 332.5 m² of linked floor. The east approach extends into x14-y05-z13. The underside extends into x13-y04-z13 above Riverside. The floor count does not measure how much art is complete.

The test uses real city `878defec`. The checker compares roofs on both tiers, early and complete. On the late route it records 42 floor points, 70 directed paths and 25 direct links. The two keeper routes have 0.488 m to the nearest solid and 1.328 m to existing walkers. They leave at least 0.801 m to the service route. The nearest line, rising basket and stone clear solids by 0.534, 0.674 and 0.500 m respectively. The smallest player clearance along the checked aisle is 0.393 m against a 0.35 m radius. The four sump straps meet the underside at 96 with zero measured gap. The nearest surveyed hook or landing is over 46 m away.

The nearest reachable shot I checked from below was from Riverside, at 27 / 64.89 / 23.5. Pillars and the depth of the slab read from there, but I cannot identify the sump at that distance. A search on a metre grid, sampling at half-metre heights from 70 to 95.5, found no public support within 22 m of the drain. The [close inspection](bird-wash/under.jpg) is a **fixed inspection lens** from 25.82 / 92.4 / 22.44 towards 25.24 / 95.35 / 19.32, vertical field of view 53°.

## At closing

A [night pass on portrait](bird-wash/night.jpg) started with the sky pinned to 23 h. The actual shift clock continued through closing. At 18.55 h the brake was available. At 19.05 h the shift had ended and the brake was unavailable. This run used 131 touch starts, no keys or mouse. It reached the western stall at 11.529 / 100.03 / 26.441, swung back to the Drain and walked the line again. Turning with a second finger took the player from 24.167 / 100.03 / 21.847 to 27.033 / 100.03 / 19.618 without stopping. A [jump](bird-wash/air.jpg) rose to 101.327 over the joint and came down at 100.03. Health and coins stayed at 208 and 25.

Of the 779 camera samples in that pass, 23 eye positions touched a solid. One sample at the western rim had the avatar hidden, close to 18.33 / 100.03 / 20.51. The first desktop attempt at the turning run also failed. After a long frame the driver went from 24.536 / 21.926 to 31.519 / 20.991 between observations and missed the short approach. Its largest callback gap was 1,366.5 ms. I kept that trace separately. The full desktop return above completed in a different run.

A separate 1440 × 900 run using `turn desktop` reached the brake, looked up at the pulley, turned while moving and passed the joint on the way back. It used 21 key presses and 27 pointer moves. The jump rose from 100.03 to at least 101.506 and came down on the same paving. The walk ended grounded at 21.56 / 100.03 / 20.366, still at 208 health and 25 coins. That trace had no hidden player in 217 camera samples. Three eye positions were inside a solid and the longest callback gap was 1,933.3 ms. Completing the turn leaves both the camera and timing findings open.

## What I would repeat

The commissioning point on the upper ring is [−17 / 216.4 / 28.5](../map.html#x11-y10-z13/9/3/3/0). A [portrait turn there](bird-wash/upper.jpg) still shows coloured sills and the next rings. I saw none of the six lower groups loaded during the turn and no central camera collisions in its 39 samples. This reference is about 53 m from the school window at 25.04 / 214.49 / −3.16. The search I tried between them did not finish a continuous route. What connects the two keepers to school is the **existing saved bell outcome**. This pilot does not establish a new path or a 116 m line of sight to the lower keeper from the window.

The moving camera merits another look. On the three full returns the camera observer logged 1 / 794, 12 / 730 and 4 / 703 positions inside a solid with a 2 mm test sphere, respectively. None of these runs hid the player. On portrait, after releasing the brake at 25.73 / 100.03 / 20.37, drag up from yaw .12 and pitch −.06 to −.33 / .51, then −.5 / 1.17. At 11.781 s of the trace the eye was 24.332 / 99.331 / 24.463 inside floor 3209, group 445. A ray starting there naturally hits at zero. With 2.489 m of near clipping the centre starts at 25.036 / 100.546 / 22.407 in clear space. The actual head and chest rays after clipping were clear on all six affected samples at the pulley. A separate replay against the packed solid set and generated roof boxes identifies the same floor (shape 237233, piece 3130). That does not clear the lower edge. At x=0 and y=−.95 in normalised screen coordinates, four near samples still start inside the same floor and one inside its neighbour 237232. The last clears. Shared camera review needs to check these against the rendered frame.

Frame times above are browser animation callback intervals with capture and tracing on, including pauses, from development builds sharing the host. The [whole-frame targets](../../v3/CITY.md) require a fresh measurement. The desktop peaks exceed both 395 draws and 2.8 M triangles. Both emulated touch runs exceed 1.075 M triangles but stay below 314 draws. The onset of the heaviest scene on the stair and a desktop pause over 2.5 s need a candidate run without capture. These numbers do not measure GPU time or a sustained release rate. The wash itself builds six meshes with 15,798 triangles and no point lights. The static group alone casts. The two keepers use the local crowd. The wash starts loading at 84 m and retires beyond 106 m. Handlers and bodies leave together even if a pending import finishes after departure.

### Reproduce

Use a fresh scratch directory for every run and a private named browser session with the local server. On the shared machines take the CPU slot before each check and the GPU slot plus page memory reservation around the whole server and browser lifetime. The WebGPU runs used the prebuilt city on `/one/`. In the test run below 72 tests passed and two were skipped by their existing conditions.

```sh
node tools/test.mjs tests/v3/bird-wash.test.ts tests/v3/bird-wash-roof.test.ts tests/v3/bird-wash-view.test.ts tests/zone/roof-near.test.ts tests/zone/roofs.test.ts tests/zone/roofs-clear.test.ts tests/zone/floors-on-phones.test.ts tests/zone/bounds.test.ts tests/v3/engine.test.ts tests/zone/side-rails.test.ts
python3 tools/ship/room.py run --gb 4 --kind types --what "Lower Well route" -- node tools/v3/bird-wash-feet.mjs "$out/feet"
node tools/v3/bird-wash.mjs "$site/one/" "$out/walk" send desktop
node tools/v3/bird-wash.mjs "$site/one/" "$out/tall" send portrait
node tools/v3/bird-wash.mjs "$site/one/" "$out/wide" send landscape
node tools/v3/bird-wash.mjs "$site/one/" "$out/rim" night portrait
node tools/v3/bird-wash.mjs "$site/one/" "$out/move" turn desktop
node tools/v3/bird-wash.mjs "$site/one/" "$out/below" below desktop
node tools/v3/bird-wash.mjs "$site/one/" "$out/high" school portrait
```

Production references are `adc22538` for the one roof, `b8c48f73` for the rig and shifts, `b0eb1264` for the extended route. This is developer evidence. Hardware phone performance, release capture, full-height flight, unsampled sides and independent review stay open.
