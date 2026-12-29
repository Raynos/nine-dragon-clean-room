# V12 · The Door That Opens Out

[The New Tower](../TRADES.md#21--the-new-tower) · [Letter Walk](../LIFE.md) · [Orders](../../../../../src/zone/neighbourhood/new-tower/workshop.ts) · [Working street](../../../../../src/zone/neighbourhood/new-tower/scene.ts)

Builder’s checks, 29 December 2026. The street opened in `639772e6`. The reverse of the folded tags and the last train’s bowl service followed in `bf17a5c3` and `65b9e111`. Independent judgement stays with the city lead.

## Room for six bowls

Yuen’s brother has to come up nine steps with both hands full. The [sample](../../../../../src/zone/neighbourhood/new-tower/bench.ts) turns round (62.87, 250.025, 147.2) on the public lip. Hold chalk at the white cross, then at the brass stop, and ask the man with the tray for a loaded turn. He has to go a shoe’s width round the arc. Give him 4.4 seconds, then tap the pin when the two short brass lines make one long one. A missed tap leaves the pin where it was. In the wet the slide takes 5.9 seconds instead of 4.8.

The 0.82 × 1.64 m leaf comes off the frame and lies on the chosen supports. The [checker’s board](../../../../../src/zone/neighbourhood/station-road/marked.ts) can read the same receipt through [the station’s own reader](../../../../../src/zone/neighbourhood/station-road/stub.ts).

| Choice in `tale/new-tower/hinge` | What changes at the bridge | Who uses it |
| --- | --- | --- |
| `won`, `table` | West rail, x 55.3. Look under the cup for the spare seat chart. | After four the porter takes his tray to the table between trips up the steps. |
| `won`, `shelf` | Opposite rail, x 67.5. Three parcels and a folded tag. | Saan finishes the current round, then turns back at the shelf, saving more than twelve seconds per ordinary trip. |

Yuen checks the gauge, planes the offcut and carries the curls to the bin. The [tested grip](../../../../../tests/v3/hinge-trial.test.ts) puts the two handles within 1 mm of the solved wrists and the mallet within 2 cm of the strike. The tray envelope clears the moving leaf over a full twelve-second cycle sampled at 90 Hz. The [echo](../../../../../src/zone/neighbourhood/new-tower/sound.ts) mirrors that strike through the Sunken Court glass. Moving the listener off a pane or onto the joint removes the return. Three direct taps and three returns survive drawing twice per tick in the [sound test](../../../../../tests/v3/hinge-return.test.ts).

## From the sorting room to the first gallery

* **A Letter Edgewise.** Opposite the sorting room, unstick the envelope, then catch the brass tongue as it centres. A button stitched inside catches on the edge if you miss. After two passes the second joint starts to steady it. The [same arch](../../../../../src/zone/neighbourhood/new-tower/arch.ts) carries the chute and the wash above it. Moving it from an early survey position brings the two ends onto slice 22 with clear space behind the cloth.
* **The Return Fold.** The first delivery unlocks after freeing the envelope. Look for the child drawing at the rail by the paper shop. A fan goes opposite tea, a beak goes west to the waiting rail, a step goes to the rail across from the stairs. A wrong match leaves the parcel in hand. After 420 city seconds another round takes the next fold. Saan carries the red envelope past the sample once in three trips if the existing “You have to write” contract has been paid, even after the shelf goes up. The ordinary route remains shorter.
* **The Fitter’s Fold.** Look for the snag on the chipped stair. At the third landing, turn west and tap jump from the loose paper towards the lid. Follow the child’s finger up to the first gallery. Yan-yi washes before eleven, exchanges a white bar for bluing one bay east and gathers the sheets after four. Take the rubbing between the hems. Its folds point to the existing parcel on the next gallery. Finding it is still the player’s work.

## Ground, quiet hours and leaving

The [controller test](../../../../../tests/v3/hinge-walk.test.ts) uses the packed film, real district bodies, terrain, roof solids, stairs, a shut gate and an ordinary Climber. It walks the three postal trips out and back and both scaffold flights. The lid is 1.2 m above the nearby street point. The prompt checks the standing height. A long jump can sail past onto the stair. Two held attempts tested the safe return, three tap speeds the landing. All tests compare health at each stop. The [arch](../../../../../tests/v3/hinge-arch.test.ts) and [bench](../../../../../tests/v3/hinge-frame.test.ts) checks include the existing lamps, line of the planks, reverse supports and moving register.

At 21 the work stops and the unused sample holds halfway open for nine city minutes. The panel stands on two rest blocks until six. During M18 the new street clears entirely. From the studio handoff on the last day through the crowd and The Other Uncle, the court stays free for the story. Mak, every lock and the original route remain under their existing authority. After the gate has opened and the street is clear, the east door has the same three witness cuts if the panel has been fitted or the rubbing taken.

The [saved order checks](../../../../../tests/v3/hinge-orders.test.ts) resume the choices and every delivery, exercise each paid occurrence once and leave the rubbing unpaid. The [street test](../../../../../tests/v3/hinge-street.test.ts) opens and retires all five guests and the geometry three times. A button retained through retirement cannot advance an order. The [hands test](../../../../../tests/v3/hinge-hands.test.ts) also covers combat, a missing landing, the closed shift and a mistimed rubbing.

The final walk test (`f008fcfd`) builds both forms of the gate with Station Road’s bridge and the packed floor. Approaches from x 74.04 and x 166.9 stopped short at the two locks. In the open version the player walked from the waiting rail out through the north gap, round slices 17–30, across the bridge end and back through door seven to the cuts at (162.75, 250.05, 139.21). The player kept the same health and used no jumps. Thirteen controller checks passed.

## Cost of the street work

At `d74b7209` the 14 suites below passed 58 tests. The scoped type check passed too. Run in the CPU queue from the project root with the current film under `.vite/films/`. To include the geometry figures, pass `env HINGE_COSTS=1` to the queue before `node`.

```sh
node tools/test.mjs tests/v3/hinge-*.test.ts tests/v3/neighbourhood.test.ts tests/zone/nameless.test.ts tests/zone/way-out.test.ts -- --silent=false
node tools/types.mjs src/zone/neighbourhood/new-tower/ src/zone/open/hinge.ts tests/v3/hinge-*.test.ts
```

The [street measurement](../../../../../tests/v3/hinge-street.test.ts) counted 12,586 triangles resident across all options. For the resting, pin and fitted states at each stop it counted every visible part before frustum culling and added the largest object for each of four carriers, 1,252 triangles together. The guest bodies share the existing crowd budget and are excluded. The table peaked at 16 meshes and 8,244 triangles, the shelf at 16 and 7,980. Charging a second pass for each one gives a maximum 32 calls and 16,488 triangles in the sample. These are local estimates against the [historical part allowance](../CITY.md#the-cost-of-a-street). Whole-frame samples follow below.

The two high marks added 180 resident triangles, 144 at the busiest stop and no new meshes. The door gauge inherited a 25 mm error from the shim under the frame. It now seats against the fixed line and the head meets the mallet at rest. The moving tip at the slot sits at 1.94 m. The two white stops are 99.96 mm either side of centre. The tests read back both meshes to check actual movement against the accepted intervals.

## Hands on the bridge

The [browser walk](../../../../../tools/v3/hinge.mjs) starts by the steps at `m7.lift` on the ordinary story route. Each run gets a fresh local `/one/` session. To repeat, hold the GPU slot with a pages reservation through server start, the walk and shutdown. Leave the output directory for the script to create.

```sh
node tools/v3/hinge.mjs http://localhost:54103/one/ "$out/first-portrait-shelf" portrait shelf
node tools/v3/hinge.mjs http://localhost:54103/one/ "$out/post-portrait-chute" portrait chute
node tools/v3/hinge.mjs http://localhost:54103/one/ "$out/post-desktop-kite" desktop kite
node tools/v3/hinge.mjs http://localhost:54103/one/ "$out/west-desktop-table" desktop table
node tools/v3/hinge.mjs http://localhost:54103/one/ "$out/west-landscape-nine" landscape nine
```

The first portrait run used Chromium WebGPU, 402 × 874 at scale 2, with a touch stick, swipes, taps and holds. After the loaded turn, the player seated the pin and held the shelf choice. The account stayed at 25 through the cut, rose to 115 at fitting and stayed there through the second look at the parcels. The player kept all 208 health. Both choices fit on screen. The gauge mallet, plane, pan of shavings and tray all appeared in the trace. From the near side the player can hide part of the porter as he turns. This is touch emulation on the host GPU. A physical phone still needs a look.

The first desktop take ended at the loaded turn. The player came within 3 cm of the mark. The next sample, 1.43 city seconds later, put him 4.9 m away on the bridge, out of reach of the offer. The desktop shot of the stair lip also shows a passer crossing the player. The [walk at `926c679d`](../../../../../tools/v3/hinge.mjs) allows up to three approaches with ordinary movement and keeps any overrun in the trace. The street and the prompt radius stayed the same.

Raw local captures, including failures, are under `/tmp/nine-dragon-v3-live.1xQCrZ/lanes/breath/hinge/`. Each folder holds unedited JPEGs and `trace.json`. The figures below count the whole frame at input and capture samples, including repeated frames. They measure workload along the walk. They do not measure frame rate.

| Folder | Ground distance | Samples | Calls mean / p95 / peak | Triangles mean / p95 / peak |
| --- | ---: | ---: | ---: | ---: |
| `first-portrait-shelf` | 18.97 m | 91 | 96 / 135 / 157 | 391,871 / 579,283 / 858,448 |
| `post-portrait-chute` | 45.96 m | 150 | 128 / 159 / 258 | 660,587 / 832,113 / 1,190,992 |
| `west-desktop-table` | 26.02 m | 117 | 216 / 485 / 696 | 1,494,238 / 3,117,983 / 4,897,567 |
| `west-landscape-nine` | 5.38 m | 26 | 104 / 115 / 115 | 360,129 / 422,390 / 422,390 |

### The loaded turn and the last shift

| Before the tap | Seated |
| --- | --- |
| [![The two halves at different heights, with the tray coming round the chalk arc](hinge/register.jpg)](hinge/register.jpg) | [![The two lines joined as the porter heads west](hinge/cut.jpg)](hinge/cut.jpg) |

The second desktop player used WASD, mouse look, E and a held mouse choice in a 1440 × 900 WebGPU session. The short brass lines stood apart above the hat as the six bowls came round. At the cut the lines made a single bar. The player held all 208 health, went from 25 coins to 115, then read the Station Road checker’s seat plan at (55.31, 250.03, 146.14). The script recorded no overrun, console warning or exception. Of the 117 samples, 23 exceeded at least one desktop target. The peak was walking west to the chart at (56.49, 250.03, 143.13), yaw −4.49, 22.43 city seconds.

For landscape, `nine` loads the existing `all-over` save with the starting point by the bench and the clock at 287 before play. It uses Chromium touch emulation at 874 × 402, scale 2. The tray and plane were present at hour 20.914. At 21.010 both were gone, with the leaf at −0.781 radians. The player walked up and tapped the hours. At 21.171 the upright panel rested at (63.994, 250.912, 147.195) with zero turn. No new order or payment appeared. The account held 2,710 coins and health stayed at 1,102.

### The west yard still collects a toll

On the first portrait postal run the brass tongue released the letter, then the fan went from the child to the rail opposite tea. The player kept 208 health and coins went from 25 to 52 to 79. At the slot, straight on, the hat covered the centre of the mouth. Keep `post-portrait-chute/sliding.jpg` for comparison. The first run used the low mark alone.

At the crate on desktop, the player landed at (60.60, 245.23, 123.20). The level 4 [stair crew](../../../../../src/districts/tower-stair/zone.ts) had already taken 28 health. The prompt stayed shut during the fight. Waiting seven seconds for it cost the level 7 player the rest of his health. This take ends in `post-desktop-kite/failure.jpg`. The kite now warns about the toll before the job and again on returning (`44af5432`). The [keyboard walk](../../../../../tools/v3/hinge-toll.mjs) now answers the crew using the ordinary screen signs, keys and mouse. To reproduce the two original takes, use the walk at `d7ae868b`.

The [whole-frame targets](../CITY.md#the-cost-of-a-street) are exceeded here. One portrait postal sample on the way to tea reached 1,190,992 triangles at (79.22, 250.07, 113.88), yaw 2.338, 14.82 city seconds. The next highest was 899,899. Eleven of 56 samples on the interrupted desktop table run and 70 of 153 on the interrupted climb exceeded 395 calls or 2.65 M triangles. The highest triangle count on the climb was 5,909,181 in 784 calls by the toll men at (58.52, 244.06, 121.19), 14.82 city seconds. These are the renderer's full counters in the current city. They include the rest of the street and cannot isolate the cost of any one part.

### Repeat with the high mark and the toll warning

In `wash-portrait-chute/sliding.jpg` both stops and the travelling tongue clear the hat at (107.86, 250.07, 92.13). Compare `post-portrait-chute/sliding.jpg` in the same scratch directory. The touch run paid 25 → 52 → 79 and kept all 208 health.

In `wash-desktop-kite` the level 7 player fought twice, took 45 damage, copied the lid, followed the drawing and reached the washing at (108.11, 259.52, 92.78). The folded rubbing appeared and the account stayed at 79 for the rubbing. Neither repeat logged a browser error or warning. The east door remains a controller check only.

| Run | Distance | Samples over target / total | Calls mean / p95 / peak | Triangles mean / p95 / peak |
| --- | ---: | ---: | ---: | ---: |
| Portrait letter and fan | 45.85 m | 2 / 155 | 129 / 162 / 299 | 660,981 / 843,768 / 1,407,003 |
| Desktop rubbing | 232.12 m | 476 / 1,234 | 337 / 664 / 1,008 | 2,093,248 / 3,527,270 / 5,789,954 |
