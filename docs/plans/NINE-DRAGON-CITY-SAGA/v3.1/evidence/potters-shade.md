# Riverside · The potter’s shade

[Graphics plan](../../2026-12-29-codex-v3.1-graphics-PLAN.md) · [The inch between the tents](../DISTRICTS.md#riverside) · [How to review](../PROOF.md) · [Movement probe](../../../../../tools/v3/potters-shade.mjs)

At the west end of the lane a pair of chipped tiles leads to a brass shoe. Step on it before seven in the evening. A clay weight tips the letter up. Follow the blue boat around the corner to a child watching the river, then look up under the spiral stair. Come back after closing to see how the clerk has secured the slot.

## Two different addresses

| Map location | Film 878defec and the original survey | What to examine |
| --- | --- | --- |
| [−1.5, 64.20, −141](../map.html#x12-y03-z05/15/0/3/0) | 1,270 samples, 317.5 m². Desktop and touch standing and low bins `x12-y03-z05/10` and `/11` in 0bd5514bc | Stand between the two corners, rotate both ways, walk east past the apron and come back looking at the counter. |
| [14.5, 99.13, −155](../map.html#x13-y04-z04/15/0/3/0) | 315 samples, elevations 98.17–99.92 m. Bins `x13-y04-z04/22` and `/23` | Cross the high segment, look over both sewn roofs, open the umbrella early or late. Get back to the street. |

Both points return Riverside in `groundOf` and no named walk in `whose`. Neither is a new street. The first sits on slab 55843, centre (0, 63.9, −140), width 24.752 m, with a hut blocking part of the north return. The slab is 55607 in the initial undressed survey. The two booths are original pairs 163489/490 and 163499/500. Their bodies turn to 229.66° and 346.46° when painted. The caps keep their own headings of 178.83° and 82.34°. Neither has a seller or a lamp. Keep the fish and fabric stalls to the west and the very close pair 163493/503 to the northeast in any wider overlap review.

The [two cuts](../../../../../src/things/potters-shade.ts) use the original cloth, supports and distance tiers. Corner posts now sit within the body. Pulls, bindings, holes, repairs, test glaze and rack are close detail. The overhang follows the actual landing box even when the post square runs across it. The passing wedge opens beside the counter. The boards are solid and the player goes **around** them.

The [pavement](../../../../../src/districts/tile-post/potters-shade-stamps.ts) and [moving scale](../../../../../src/districts/tile-post/potters-shade-balance.ts) travel with Tile Post’s loaded picture. Its nearest normal contact is over 31 m away. The 12 m contact radius would never start a shift here. The open city lends only the visit hour, through a weak reference removed at the end of that visit. One [child](../../../../../src/districts/tile-post/potters-shade-watch.ts) joins the local crowd near the bottom flight. The taller landing rail screened the view at a child’s eye height. At the foot both feet land on real paving, with a sight line from the end of the tile band. Leaving the street removes the visitor. No offer, save entry, payout, light, actor replacement, walk mask or new collision shape.

## The same place in two cameras

| Original desktop stage | Revised desktop stage |
| --- | --- |
| ![A pole intersects the hat in front of a closed yellow sheet.](potters-shade/before-d.jpg) | ![Knotted cloth parts above the rack. The turn is visible on the right.](potters-shade/after-d.jpg) |

| Foot on the press in the live portrait walk | Under the return in the same walk |
| --- | --- |
| ![The sealed letter lifts across from the stamped clay weight.](potters-shade/weigh-p.jpg) | ![The same sampan is set in the blue and terracotta edge above Tao.](potters-shade/underside-p.jpg) |

The stage uses `gaps/gap-riverside` from the fixed comparison kit. The original was captured on 3852ffdd at 18:54:59 UTC on 29 December, before the hooks were installed. The two portrait images above are from 607b1256 with normal touch controls, before the child was placed. The staged shot has no HUD. The playable walk uses the actual gameplay camera, HUD, collision, hour and input. All images here are original browser JPEGs.

The original desktop stage drew 218 calls and 713,170 triangles. The 19:33:19 comparison recorded 223 calls and 654,333 triangles on desktop, 86 and 356,356 in portrait and 91 and 337,341 in landscape. These are stills of the loaded city. Nearby work changed between runs.

## Where the repair failed first

1. The first band ran under the hut and two overhead stamps crossed stringers. Move the band around the hut, take both stamps to the exposed side of landings 54841 and 54843. The [physical checks](../../../../../tests/v3/potters-shade.test.ts) now hit the supporting slab at 2,585 phone and 3,401 desktop vertices, plus 512 underside and 48 top samples on each tier. The tile and treadle relief stays within 20 mm.
2. The first tied curtain helped the picture, but left 3, 63 and 3 close lens contacts. Fold the fringe back, lift the battens and move the last upright 34 mm inward. The [triangle sweep](../../../../../tests/v3/potters-shade-optics.ts) compares the two fitted booths and the scale with the old two booths at the same 360 camera positions. It tests the 0.22 m lens sphere on two complete turns at the pinch, 30 Hz, pitch −0.1. This leaves the original camera and all collisions in place.

| Layout | Original → fitted contacts | Existing shell contacts at 0.215 m | Hero drawn / visible to the camera test | Shortest arm → clear reverse |
| --- | --- | --- | --- | --- |
| Desktop 1440 × 900 | 106 → 0 | 2 | 294 / 222 | 0 → 4.42 m |
| Portrait 402 × 874 | 204 → 0 | 5 | 322 / 255 | 0.077 → 5.10 m |
| Landscape 874 × 402 | 116 → 0 | 2 | 300 / 232 | 0 → 4.42 m |

Compression and brief loss of the character remain real on the underlying camera. This comparison checks the new surfaces in a controlled turn. It cannot certify all positions, body occlusion or movement between frames.

3. The simulated bridge walk passed, but the first live landscape walk stopped 30 cm in. The viewpoint telescope is added by `Laid` after loading the map. Include its actual placement from `scopeAt` in the test. Pass on the north side and descend by the public stairs. The first live high start also exposed a completed save with no umbrella outside the named streets. That run stopped on the slab without jumping. Both failed traces are retained.

## Cold Continue and the umbrella

| Descending at 70.39 m | Looking back after landing |
| --- | --- |
| ![Tao steers the open umbrella above the river stalls and the occupied windows.](potters-shade/glide-d.jpg) | ![Safe on the red canopy beside the sewn patch.](potters-shade/roof-d.jpg) |

Run `node tools/v3/potters-shade.mjs http://localhost:54101/one/ /tmp/river-cold desktop spiral` inside the GPU reservation with a fresh browser and unused output path. The probe loads [the real completed save](../../../../../tools/saves/all-over.json) with the existing hero, inventory, clock and campaign. Only the hero’s `parts.spot.at` and `test-one.stood` move to (14.5, 99.18, −155). Continue in the city. At the high crossing no named district is near enough to start its exploration module. On 607b1256 the earned umbrella was absent at 1.53 s. At the low corner it also remained absent through a full walk.

With the main city fix in 2370ec9e present on disk, the run at e171f627 started at 00:43 on the city clock, 99.155 m above datum. The umbrella was available on the first sample. Face the potter at (−2.98, −142.90), look down and sprint off the lip. Hold Space once below 90 m or after 1.25 seconds, release as the umbrella opens, then steer back toward the counter. The player opened the umbrella by hand. The game reported `glide` at (4.98, 84.18, −148.36) at 6.43 s, then (−3.55, 70.39, −142.45) at 7.37 s. First grounded sample was at 7.93 s. After releasing movement the player stood on the patched roof at (−4.65, 67.00, −142.02) with all 1,102 HP. No automated rescue or health change occurred.

The 24 airborne glide samples and 25 around the landing kept the character visible. The camera arm shortened to 0.834 m near 75 m altitude and recovered on the approach. No blink or lens penetration was evident in the saved landing frames. The gaps between screenshots cannot rule out a brief clip or stutter. The flight also showed the closed slot waiting for a low approach before lowering its latch. Change a1a6bc42 sets the latch from the loaded hour even at the high crossing.

### Cold descent with no captures in flight

On c2f9a734 at 19:46 UTC the same Continue, sprint and manual Space input gave 38 glide samples. The [browser trace](potters-shade/cold-flight.csv) covers all 98 animation callbacks from the high slab to 1.4 seconds after contact. Use the same command with `desktop flow` in a fresh directory. After closing the browser, run the [trace reader](../../../../../tools/v3/potters-shade-flow.mjs) on that directory. The `time` column is simulation seconds. The `dt` column is wall time between browser callbacks in milliseconds. No screenshots were requested during the measurement.

The umbrella opened at 89.80 m. First contact was at 7.05 s. The player settled at (−4.705, 67.000, −142.117) with all 1,102 HP. From the first high sample the night latch held at 65.578 m. All 98 samples showed the character, reported a visible page and no loading veil. There was no detected blink. At 6.067 s and 6.950 s the boom shortened sharply. Its minimum length was 0.648 m. The eye moved 0.333 m at the second retraction. No centre entered a solid. The outer 0.215 m feeler grazed a solid once before opening at eye height 99.98 m. Neither the 38 glide positions nor the 31 samples centred on contact touched that feeler or either stall’s triangles. Brief blank frames between callbacks cannot be excluded by these flags.

**The cold run stuttered.** Gaps of 433.3, 416.6, 566.6 and 350.0 ms occurred on descent between heights 80.00 and 71.14 m. The contact window had a 33.4 ms median, 66.8 ms p95 and 116.7 ms maximum. That last gap came after the player’s feet settled. The largest draw count in flight was 442, with a separate peak of 3,165,051 triangles. These are whole-city observations with concurrent jobs on the machine. They do not establish a cause.

### The approach from the stair

The landscape rerun turned north of the scope, walked down from (−46.2, 67.83, −159.1) and pressed the plate at 18:37. The arm reached 0.295 radians and the shoe sank 8 mm. The portrait return pressed the same plate at 00:44. Its arm remained at zero, the plate stayed up and the lower shutter stayed at 65.578 m. Both walks, with 338 and 198 position samples respectively, ended on foot with unchanged health, experience and coins. Neither logged a page error or warning.

Moving around the corner found a tighter line than the stationary turns. The first fitted frame passed within 15 mm of the eye on the way up from below. The roll and frame at ae482f40 set the blind higher, set the five exposed uprights into the sill and bring the balance jambs in under the beam. The [25 distinct close positions](../../../../../tests/v3/potters-shade-turns.test.ts) include points where an intermediate fix brought the shoulder back into view. Replaying all five ground traces against the same 0.22 m sphere gave 104 contacts on the stock tents, 22 on the first fitted stalls and none after this change. Those 985 camera positions include the two touch walks, the stair from below, the desktop crossing and the portrait turn. The 70 positions from the photographed flight and the 98 from the timing run also cleared the revised surface. This is a replay against the new geometry, with the old physical hulls intact.

### Following the clerk around the back

The next walk continued to the child before turning back. These raw views from d46d1dcf show the late shift and the return after midnight. The moving arm reached 0.295 radians at 18.62 h. At 00.73 h it stayed at zero under the closed shutter. The plate stayed at 64.20 m. The day walk began and ended with 208 HP and 25 coins. The night walk kept 1,102 HP and 2,710 coins.

| The child at 18.66 h on the bank approach | Back at the locked window at 00.73 h |
| --- | --- |
| ![A child in a green coat looks back across the tile line.](potters-shade/keeper-l.jpg) | ![Tao on the raised brass shoe outside the two closed slats.](potters-shade/shut-p.jpg) |

The new walk exposed six more distinct lens positions, including two adjacent samples at the same point. On the landscape return the nearest triangle lay 114 mm from the eye by the rear upright at (−4.360, 65.893, −144.005). In portrait the left fold came within 207 mm. The [return sample test](../../../../../tests/v3/potters-shade-turns.test.ts) now keeps all 31 positions. Change 0c16c4df hangs that half of the blind from a separate rail behind the comb and seats the other post inside the counter. The three additional traces contained 188, 343 and 204 positions in desktop, landscape and portrait order. Replaying all eight walks and both earlier flights against the revised shapes gave 0 contacts in 1,888 samples at 220 mm, compared with 169 on the original tents. This is a geometry replay. The two pictures above precede the final rail.

### The raised landing

The [landing test](../../../../../tools/v3/potters-shade-landing.mjs) originally allowed the pavement at 64.20 m and the two canvases at 66.97 m. A separate run ended at (−2.777, 67.1997, −143.219). The ray below the centre still reports canvas. A foot at the actual controller radius also touches the stone supporting aerial 856 in the [roof list](../../../../../src/zone/city/roofs/878defec.json). That base is a 0.70 m square, rotated 352°, centred on (−2.4, −143.3) with its top at 67.17 m. The test now checks the grounded player, the swept foot, the distance to the rotated square and the support from the physical scene. The same height over bare canvas fails. The roof and movement rules are unchanged.

![One boot bears on the stone plinth at the edge of the aerial.](potters-shade/aerial-d.jpg)

On 9906380a the [second cold trace](potters-shade/roof-flight.csv) reproduced that landing with manual Space on the dev server, using the packed film. At (−2.737, 67.1998, −143.482) the new probe reported 67.17 m with all 1,102 HP. The browser returned 100 callbacks with no captures during measurement. The median was 33.4 ms and p95 was 66.8 ms. Two long gaps remained during glide, 616.6 ms at y 89.37 and 466.7 ms at y 86.97. The 31 samples around landing had a median of 33.3 ms, p95 of 66.8 ms and a maximum of 83.3 ms. No centre penetration, hidden player or veil appeared. One outer feeler touched before glide. No feeler touched during glide or landing. The scene still needs a cold-load investigation.

## Costs and limits

The [whole painted set](../../../../../tests/v3/potters-shade-art.test.ts) was exercised at all three distances, including return. The first baseline had 44,683 things and 63 cached forms. The later set had 44,827 things and 73 forms including concurrent city changes. There was no overflow. Near the stage the phone batch measured 13 calls and 26,803 → 32,015 triangles. Desktop measured 18 calls and 83,344 → 88,556 triangles. The two near forms are 4,406 and 4,478 triangles, 415 and 403 at middle and 98 each at distance. The final rail accounts for 12 triangles in the first booth at near and middle distance. The [Tile Post comparison](../../../../../tests/v3/potters-shade-balance.test.ts) isolates 2,794 extra fixed triangles on phone, 3,322 desktop and 720 moving on either tier. Lamp, ground and collider arrays match the original.

On the first desktop live run the original south turn already reached 574 calls and 3,665,260 triangles. The first revision reached 588 calls and 3,126,775 triangles at separate instants. In the 201 samples from the revised lower stair walk, portrait medians were 112 calls and 481,828 triangles. A single turn near (−5.98, 64.23, −142.95) reached 219 calls and 1,189,743 triangles. Keep these over-budget views open for the full scene review. These counts include the background and other loaded work.

## Reproduction

Use the packed city and the local `/one/` page. Keep browser and server within the same GPU reservation. The probe takes a local URL, a new folder, a layout and a route. Use a fresh session for every walk. Keyboard, pointer lock and emulated touch supply movement. Only the starting place is supplied. The ordinary start is `m7.lift`. For the high crossing and overnight trip use the existing completed save with only its address changed. Run the four `tests/v3/potters-shade*.test.ts` files through the project runner. The machine checks include story and free walks, both directions, early and late opening from 99.13 m, repeated pressure at 15/30/60/120 Hz, closing during a press, retirement and re-entry. The early simulated flight lands at (0.96, 67.01, −139.24) and the late one at (0.59, 64.28, −144.44). Both return to the street with full health.

This is builder evidence for one section. Independent review, hardware phone timing, the continuous blind walk and all-weather coverage remain open.
