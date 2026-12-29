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

## Costs and limits

The [whole painted set](../../../../../tests/v3/potters-shade-art.test.ts) was exercised at all three distances, including return. The first baseline had 44,683 things and 63 cached forms. The later set had 44,827 things and 73 forms including concurrent city changes. There was no overflow. Near the stage the phone batch measured 13 calls and 26,803 → 32,003 triangles. Desktop measured 18 calls and 83,344 → 88,544 triangles. The two near forms are 4,394 and 4,478 triangles in total for each booth, 403 each at middle and 98 each at distance. The [Tile Post comparison](../../../../../tests/v3/potters-shade-balance.test.ts) isolates 2,794 extra fixed triangles on phone, 3,322 desktop and 720 moving on either tier. Lamp, ground and collider arrays match the original.

On the first desktop live run the original south turn already reached 574 calls and 3,665,260 triangles. The first revision reached 588 calls and 3,126,775 triangles at separate instants. In the 201 samples from the revised lower stair walk, portrait medians were 112 calls and 481,828 triangles. A single turn near (−5.98, 64.23, −142.95) reached 219 calls and 1,189,743 triangles. Keep these over-budget views open for the full scene review. These counts include the background and other loaded work.

## Reproduction

Use the packed city and the local `/one/` page. Keep browser and server within the same GPU reservation. The probe takes a local URL, a new folder, a layout and a route. Use a fresh session for every walk. Keyboard, pointer lock and emulated touch supply movement. Only the starting place is supplied. The ordinary start is `m7.lift`. For the high crossing and overnight trip use the existing completed save with only its address changed. Run the three `tests/v3/potters-shade*.test.ts` files through the project runner. The machine checks include story and free walks, both directions, early and late opening from 99.13 m, repeated pressure at 15/30/60/120 Hz, closing during a press, retirement and re-entry. The early simulated flight lands at (0.96, 67.01, −139.24) and the late one at (0.59, 64.28, −144.44). Both return to the street with full health.

This is builder evidence for one section. Independent review, hardware phone timing, the continuous blind walk and all-weather coverage remain open.
