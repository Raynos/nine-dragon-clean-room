# Kite Roofs · A swallow with one wing short

[Graphics plan](../../2026-12-29-codex-v3.1-graphics-PLAN.md) · [The commission](../DISTRICTS.md#kite-roofs) · [Floor map](../map.html#x22-y19-z00/22/0/3/0) · [How to repeat the views](../PROOF.md)

**Stand outside the railing at (197, 395, −246).** Look left for the cut paper, then follow the long broken arc to the edge. Turn there. The way back runs past the crossed-out setting and curves round the open end of the fence. On the benches’ side of the rail, try the old red bundle. Look up at the short wing again. A seam of five stitches holds a new red tip.

| Same start in the survey kit | First working court |
| --- | --- |
| ![The player faces the spectators across the rail. The near half is empty paving.](sail-court/before.jpg) | ![A cut paper wing, paired peg holes and chalk arcs lie beneath the kite’s shadow. A flyer in blue stands beside the reel.](sail-court/first.jpg) |

Both stills are original captures on a shared development tree, 29 December 2026. The [older desktop photograph](../field/gap-kite-roofs-d.jpg) and its 278 draws / 1,947,899 triangles belong to a different build. This is a pilot for **one** floor and its approaches. Independent review, a release build and real phone checks remain open.

## What carries the weight

The [pinned floor](../map.html#x22-y19-z00/22/0/3/0) has 480 linked samples beyond the streets among 1,107 in the section. That is 120 m² within 276.75 m² in the frozen graph. The western [take-off](../map.html#x21-y19-z00/22/0/3/0) lies across a cell boundary. The earlier V11 desktop and touch work lists at `0bd5514bc` put the court and approach in `x22-y19-z00/1` (1,497 samples), `x21-y19-z00/1` (136) and `x21-y19-z00/2` (466). Looking down reaches `x21-y18-z00`, Four Towers. Those lists and [the territory totals](../../v3/evidence/territory.md) use different cuts of the city. None of those sample counts certifies a view.

In film `878defec-7f242b7d.city.gz` the standing point belongs to Kite Roofs. No street claims it. It sits 3.8 m past the [makers’ box](../../../../../src/districts/kite-makers/card.ts). Packed group 2775 includes slab 23794, posts 23795, 23797, 23799, 23801, 23803 and 23805, and beam 23807. The makers mask them. The hard surface here is the rock at 395.00 m. The spectator deck is 13 cm higher. The [iron rail](../../../../../src/districts/kite-makers/plan.ts) runs at z −241.52. Its east end has space to walk through near x 204.85. No new walkable box, launch, hook or climb rule was added.

The [launch boards](../../../../../src/districts/kite-makers/sail-court.ts) follow the **west** break of the rock from z −242.66 to −249.43. At −246 the break is x 185.586. The spar returns under the joint against a face that recedes about 65 mm per metre of drop. The lighter lap is bound in two colours. A turned bolt head and dark underside remain visible from below. No launch board points towards the world boundary at z −250.

| Looking back from the launch | Looking out from the lee |
| --- | --- |
| ![The bound launch lip under the player’s feet and the worn way back to the rail.](sail-court/reverse.jpg) | ![The player has returned without jumping the rail. A bright red triangular patch closes the short wing.](sail-court/lee.jpg) |

## The work

The flyer checks a split cane, signals to the original spectator at (192.6, −239.7), leans over the reel and watches the swallow lift. The [visitor](../../../../../src/districts/kite-makers/sail-court-flight.ts) uses one crowd place near the court, from 07:00 to 20:00 except in a heavy shower. The hand prop follows the wrists only while the crowd supplies that body. At closing the paper is rolled on the rail. The street owns the moving pieces and releases the visitor. A [city part](../../../../../src/zone/open/sail-court.ts) lends the current visit to this scene without an update loop.

The [wing and its shade](../../../../../src/districts/kite-makers/sail-court-silk.ts) share a cut. Daylight on desktop uses the sun map. Phones project in the sun direction. At dusk both use the existing yard lamp. The projection fades where the flat stone ends and as the rain rises. The old find `kite-makers.ground` alone restores the tip and adds the last triangle to the silhouette. The [book](../../../../../src/districts/kite-makers/sail-court-book.ts) only reads it. Nobody is obliged to open the parcel. A hero who walks past keeps the original wing.

## Feet, flight and a separate failed test

The [controller tests](../../../../../tests/v3/sail-court-walk.test.ts) cast under every chalk, socket, paper and path vertex, then across the descending face every 89 mm at four depths. One walk reaches the bundle from the launch with no jump or damage. In the same city the five flights 29627, 29629, 29631, 29633 and 29635 climb from the 370.625 m landing to 384.167 m. The first glide lands at about 380.35 m and continues up the last turns. A jump 0.86 seconds into the sprint reaches the lower stair at 374.20 m. At 0.81 seconds the hands take a ledge near 384.06 m and the hard landing costs 10 health. The [moving-work tests](../../../../../tests/v3/sail-court.test.ts) cover the tether, both sides of the repair, a second hero, reloading, closure and retirement.

Farther south at z −101, the first packed suite lost 12 of 2,019 launches. The [test](../../../../../tests/districts/kite-roofs-edges.test.ts) included the open end but omitted the [washers’ landing](../../../../../src/districts/kite-lift/plan.ts) beyond it. Replaying x 175.8, 177.3, 178.8 and 180.3 with zero, one and two jumps reproduced all twelve drops. Adding just the real landing recovered all twelve. The [all-card harness](../../../../../tests/zone/city-body.ts) with 165 cards and 367,933 solids, plus local roof and edge pieces, also let all twelve cross and walk back at 100 health. Lowest y was 395.105 m. At `b94f8ef3` the fixture loads that neighbour and asserts each arrival. It keeps all original launches. The packed run then passed all 210 tests in 12 files. The game needed no new rail or collision bake.

## Comparing what was drawn

The [fixed camera](../approaches.csv) asks for (197, 395.05, −246), facing −45°, pitch −8°, zoom 1.15, 1.6 seconds to settle, HUD hidden, dry. The kit reports 18.64. In the first working capture the body stood at y 395.03. The desktop and landscape eyes reached (200.160, 397.245, −250.036), vertical field 52°. Portrait reached (201.267, 397.598, −250.267), field 74°. These camera positions extend past the map even with the player safely inside.

| WebGPU still | Before in this tree, draws / triangles | Court with the original catalogue lot |
| --- | ---: | ---: |
| Desktop 1440 × 900 | 278 / 1,950,379 | 296 / 1,970,406 |
| Emulated portrait, renderer 603 × 1311 | 181 / 1,171,748 | 199 / 1,182,141 |
| Emulated landscape, renderer 1311 × 603 | 245 / 1,446,072 | 263 / 1,456,978 |

Both phone views already exceeded the [1.075 M ceiling](../../v3/CITY.md#the-cost-of-a-street) in the control. The first court adds 4,574 static triangles to the makers’ worker mesh, from 167,992 to 172,566 with 304 solids on each tier. The moving batch adds 622 triangles plus up to 14 for the projected silhouette. The table measures the entire frame, including people, other streets, shadows and any work in progress.

## Walks in the game

The [live route](../../../../../tools/v3/sail-court.mjs) uses the play camera, controls and HUD. A local `/one/` page starts from the public `m7.lift` bookmark at the benches (197, 395.19, −235.5). A fresh browser closes after each attempt. The first desktop trip before the court travelled 78.06 m. The first one through it travelled 83.02 m. Health stayed 208. On both trips the ordinary **Open** action raised coins from 25 to 143. The new silhouette went from 13 to 14 triangles. Neither run logged errors or warnings.

| First desktop pass | Peak draws / triangles sampled while travelling | 3.1 s at the court, median draws / triangles | Callback ms, p50 / p95 / p99 / max |
| --- | ---: | ---: | ---: |
| Control | 463 / 3,754,094 | 263 / 1,927,285 | 33.3 / 33.4 / 50.1 / 50.1 |
| Original lot with sail court | 489 / 3,642,874 | 282 / 1,950,217 | 33.3 / 33.5 / 50 / 50 |

The stationary samples contain 91 browser frame intervals apiece with no input or image capture. All exceeded 33 ms. The samples include scheduling stalls on a shared machine. Neither can establish presented frames per second. During movement the independent peak counters exceed the desktop targets in both passes.

The first umbrella attempt held back until x 176.91, then released steering while looking east. It drifted against z −249. Holding forward carried it along that boundary to (249, 351.84, −249) with sky visible and no landing by the 19-second cutoff. This failed take and its trace are retained. It needs a boundary review.

The second attempt held a line away from the cliff, then steered back at y 390. It passed under the spar at (177.44, 389.93, −245.62) and touched down on the stairs at (182.76, 387.65, −242.02) with 208 health. The 35.51 m trace peaked at 310 draws and 2,342,177 triangles.

![Tao looks up past the open umbrella at two fresh ties, a split spar, bolts and the return under the launch.](sail-court/under.jpg)

Both emulated touch trips used the left stick and camera drags. The portrait start dropped directly onto the rock outside the street. The court was already drawn with the visitor, flying wing and shadow. I turned at the edge and walked back round the east end without touching the parcel. In landscape I started at the benches and tapped **Open** on the return. The shadow gained the last triangle and the coins again went from 25 to 143. Neither trip lost health or logged warnings or errors.

| Touch pass | Distance | Peak draws / triangles | Still samples | Median draws / triangles | Callback ms, p50 / p95 / p99 / max |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Portrait on the turn](sail-court/turn.jpg), 402 × 874 | 46.89 m | 301 / 2,013,102 | 85 | 188 / 1,117,997 | 33.3 / 50 / 50.1 / 50.1 |
| [Landscape on approach](sail-court/launch.jpg), 874 × 402 | 70.40 m | 320 / 2,150,763 | 90 | 256 / 1,450,804 | 33.3 / 50 / 50.1 / 50.1 |

## Turning away from the hall

The bench, flying ground and hall used to share a single draw. Looking west over the cliff kept submitting the red columns’ contents behind the camera. [Two catalogue lots](../../../../../src/districts/kite-makers/look.ts) now turn separately at z −222. Both retain the same material, full and light forms, and cast and receive shadows. The [retained check](../../../../../tests/v3/sail-court-lots.test.ts) compares each attribute and both triangle index lists against the single lot, then repeats six frustum tests with the live camera. Across the rail, looking back inland or diagonally across the court, both lots remain. Looking west, east, towards the chalk on arrival or up from under the lip keeps the reels and 8,735 close triangles on the flying ground. The hall’s 75,290 can drop out. The two distant forms cost 1,404 and 5,458 respectively.

The following pairs compare the **same court before and after splitting**, on the working tree leading to `7ecf90ad`. Each entry is mean / p95, rounded to whole triangles. The counts are all renderer calls including desktop shadows. The [summary script](../../../../../tools/v3/sail-court-stats.mjs) distinguishes trace samples collected on the route from consecutive browser callbacks with the player standing still. Sampling during play includes loading and turns, with controls advancing at different rates. It does not give identical frames or exact GPU times.

| Live route, samples before → split | Draws before | Draws split | Triangles before | Triangles split |
| --- | ---: | ---: | ---: | ---: |
| Desktop from the benches, 393 → 382 | 204.57 / 384 | 212.56 / 379 | 1,460,813 / 2,888,485 | 1,456,375 / 2,888,688 |
| Desktop underflight, 110 → 135 | 201.25 / 222 | 200.61 / 224 | 1,502,354 / 1,766,237 | 1,356,845 / 1,578,337 |
| Touch portrait from the rock, 208 → 205 | 167.96 / 269 | 168.73 / 270 | 991,682 / 1,800,518 | 957,577 / 1,797,794 |
| Touch landscape from the benches, 290 → 293 | 175.33 / 311 | 177.08 / 312 | 1,052,295 / 1,989,746 | 1,007,222 / 1,991,564 |
| Desktop still, 91 → 92 | 298.44 / 387 | 299.21 / 386 | 2,120,566 / 2,782,151 | 2,064,217 / 2,727,213 |
| Portrait still, 85 → 89 | 199.88 / 233 | 193.22 / 224 | 1,256,278 / 1,604,024 | 1,219,704 / 1,612,527 |
| Landscape still, 90 → 91 | 261.99 / 290 | 262.60 / 295 | 1,553,912 / 1,994,582 | 1,560,938 / 1,997,038 |

A separate replay of the same captured eyes, yaw, pitch, FOV and aspect against the old and new bounding spheres isolates the main pass at full detail. It omits shadow passes, streaming and distance changes. The split took fewer triangles in 293 of 382 desktop samples (mean reduction 55,255), 135 of 135 underflight (75,290), 143 of 205 portrait (34,895) and 215 of 293 landscape (52,953). Those are modelled savings. The observed reduction in the first table is smaller on the desktop walk, which also travelled 72.53 m against 83.02 m. The two touch routes travelled 47.16 m and 70.27 m. The 39.98 m umbrella return landed under the launch again. All four finished with 208 health, no browser warnings or errors. The sealed bundle paid on the desktop and landscape walks only.

| Matched fixed camera, both lots visible | Split draws / triangles | Page ms before → split, median / p95 | Through GPU completion ms before → split, median / p95 |
| --- | ---: | ---: | ---: |
| Desktop | 298 / 1,970,406 | 10.2 / 14.5 → 10 / 12 | 16.9 / 21.9 → 15.8 / 19.9 |
| Portrait | 200 / 1,182,128 | 5.8 / 10.5 → 4.4 / 5.3 | 10.6 / 15.7 → 6.6 / 8.7 |
| Landscape | 264 / 1,457,235 | 5.4 / 11 → 5.8 / 11.5 | 11.8 / 23.5 → 9.6 / 20.1 |

At that angle the price was one draw per pass, two on desktop with the shadow. The [kit](../../../../../tools/media/adapter.js) warms ten frames before measuring. These numbers cannot describe a cold shader compile. The motion samples include fresh entries, with peaks of 487 draws on desktop, 302 portrait and 320 landscape against 489, 301 and 320. The first posed live arrivals cost 190 → 177 draws at the desktop benches, 190 → 197 before the jump, 220 → 226 on portrait rock, and 83 → 83 at the landscape benches. All four arrivals submitted fewer triangles. Other streets streamed in at different times, so the totals vary by more than the one additional local submission. The still landscape tail and both fixed phone triangle counts need more work. I saw the same roof and reel detail in the sampled returns and did not catch a missing lot. This does not establish a frame rate or certify every intermediate view.

One suspended line without an outer support is still visible in the desktop turn. `washing[403]` in the existing city motion data runs from (219.3, 401.7, −239.5) to (220.1, 401.7, −251). That end extends beyond the cliff. The line is outside the local makers’ lot. The phone tier skips it. The source and both return views are retained for the city pass.

## Return to the same edge after the shift

At `1b06f7e9` a pale grip sits across the drum at (193.28, 395.96, −242.273), with bare cane beyond the wrapping where the palms rest. Some windward slats have stayed dark. The first moving part now submits the whole wing, patch and clipped shadow together. One frame can no longer show the old cut after the repair. The static addition is now 4,674 triangles within 172,666 for the makers, 622 moving and 13 or 14 projected. The district still has 304 solids. With the same packed film **213 tests in 13 suites passed**, including the six views, both levels of detail, a same-frame repair, 80 moving shade bounds, the 2,019 edge launches and [the route under the deck](../../../../../tests/v3/sail-court-walk.test.ts).

| [Noon, touch portrait](sail-court/noon.jpg) | [After midnight, desktop](sail-court/night.jpg) |
| --- | --- |
| ![The working flyer and tether seen back across the chalk in hard sun.](sail-court/noon.jpg) | ![The same turn with the reel parked, the flyer gone and the audience beyond the handrail.](sail-court/night.jpg) |

Both walks began on the outer rock at (197, 395.05, −246) using the completed-story fixture. The night walk used its saved clock. The day walk changed the same fixture’s time to 2,160 seconds, 12.50 hours. These are fresh `/one/` entries at two times. I did not wait through a full night. Neither opened the red bundle. Both kept 1,102 health and 2,710 coins. Both recorded zero warnings or page errors. The noon portrait panel covers part of the high kite on first arrival and some sunlit chalk loses its texture. The edge turn exposes the full length of line. In the night turn the reel, worn arcs, spectator and lit homes remain.

| Walk | Distance | Samples | Draws mean / p95 | Triangles mean / p95 | Stationary callbacks ms p50 / p95 / max |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop at 0.72 h | 48.21 m | 258 | 221.29 / 363 | 1,522,200 / 2,810,511 | 33.4 / 50.1 / 1,049.9 |
| Touch portrait at 12.52 h | 47.71 m | 213 | 178.62 / 279 | 1,013,008 / 1,858,804 | 33.4 / 50 / 66.6 |

The desktop run lost over a second between two browser callbacks. The trace preserves that stall. I cannot attribute it to one part of the scene. For the final fixed view the desktop kit recorded 298 draws / 1,970,840 triangles, portrait 200 / 1,182,296 and landscape 268 / 1,458,455. Median / p95 through GPU completion were 9.9 / 11, 7 / 12 and 13.4 / 25.7 ms respectively. The last pass included other changes on the shared tree. Use the paired comparison above to measure the catalogue split.

At the south opening the desktop player crossed from z −101 towards −90.4 and back at x 175.8, 177.3, 178.8 and 180.3. The eight crossings covered 91.94 m with 208 health throughout, no warnings or errors and the HUD visible. The 401 samples had 220.24 / 391 mean / p95 calls and 1,227,578 / 2,163,150 triangles. The fixed-tick suite keeps checking jump timings there.

## Working from the reverse

The [extra cameras](../../../../../tools/v3/sail-court-views.mjs) are staged desktop views at 1440 × 900. In `after3-more/gaps/` the east approach puts the outside edge against the sky. Looking back from the west, the dark slats and their painted ends stand apart from the stone. Across the rail a person can see the swallow, spool and flyer. The high view shows the runner’s line across the chalk, with the wing’s shadow falling on the same roof. From below the red and white lashings turn under the lap and down across the diagonal braces. The three-minute reservation ended after these five JPEGs and their camera records, before the kit wrote measurements. Treat these as sight checks only.

The remaining views ran separately in `after3-underside/gaps/`. From the stairs at 384 m the strip and braces show above the rock face. In rain the sail is furled on the rail and the wet far edge catches enough sun to obscure part of the outer chalk. At 12.5 h the line is out and the wing stands against the makers’ hall. These two views use the same eye, (200.16, 397.25, −250.04). The one-minute system load average was 12.3 when the kit wrote the records.

| Staged view | Draws | Triangles | Page ms median / p95 | Through GPU completion ms median / p95 | Continuous ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Stairs | 191 | 1,329,289 | 4.4 / 5.1 | 6.9 / 7.5 | 4.28 |
| Rain | 297 | 1,969,627 | 10.1 / 12.9 | 16.3 / 20.2 | 8.68 |
| Midday | 298 | 1,922,041 | 10.1 / 12.0 | 16.4 / 20.3 | 10.19 |

For the live overnight stall, see `after3-midnight/trace.json`, interval 59, between the arrival and measure photographs. No input or capture ran during the 3.1-second callback sample. At 00:43 on the city clock the player was stationary at (197, 395.03, −246). The previous callback recorded 257 draws and 1,869,447 triangles in 33.4 ms. The next recorded 260 draws and 1,869,754 triangles after 1,049.9 ms. This trace cannot establish the cause.

## A second, lower edge on the washers’ lift

The walking map above the railing at (174.43, 267.98, −57.48) allows 6.33 m of clearance. The [old data](../../../../../src/zone/city/edges/878defec/kite-lift.json) extended the unseen barrier 8.77 m above that point. Generating it from the current floor map at `33c8c4a0` changed this single height. The new top sits at 274.31 m. The city’s physical stairs and the rest of the rails are unchanged.

In the shared CPU queue, `node tools/zone/rails.mjs kite-lift` wrote that row and tested 103 rails. The exhaustive run failed on **two double jumps**, at (173.8, 261.5, −57.2) and (168.4, 300.3, −64.6), both towards (+0.9, −0.4). With the previous JSON, `env ALL=1 SAYS=1 ONLY=kite-lift node tools/test.mjs tests/zone/rails-hold.test.ts` reproduced both of them. Each exhaustive run also let the free-roaming hero clear 74 of 83 file edges. Those two escapes remain open for the lead. With the regenerated row, `node tools/test.mjs tests/zone/edges-under.test.ts` passed. The ordinary scoped run `env SAYS=1 ONLY=kite-lift node tools/test.mjs tests/zone/rails-hold.test.ts tests/zone/edges-under.test.ts` passed five tests with nine mode skips.

## Repeating the comparison

Use the same local film. Start a fresh `/one/` in the shared GPU queue. Hold the page reservation through the server and browser close. In this lane we used the name `nine-dragon-v3-breath`, port 54103 and WebGPU over Metal. A new output folder is required on each trip.

```sh
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/benches" desktop court
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/rock" portrait outer
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/return" landscape court
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/below" desktop flight
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/south" desktop south
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/night" desktop midnight
node tools/v3/sail-court.mjs http://localhost:54103/one/ "$out/noon" portrait noon
```

Each invocation closes its browser. After the GPU job, run [the summary](../../../../../tools/v3/sail-court-stats.mjs) in the CPU queue with one directory per attempt. For the fixed views use [the private gaps kit](../PROOF.md) and `gaps/gap-kite-roofs` on all three layouts. [The extra eyes](../../../../../tools/v3/sail-court-views.mjs) append only to the private kit. They leave the first frame intact. To exercise the packed launch test set `KITE_CITY=.vite/films/878defec-7f242b7d.city.gz` in the test environment.

The evidence folder keeps nine unedited frames. The full live traces, fixed measures, camera records, unsuccessful takes and numerical checks for this session are in `/tmp/nine-dragon-v3-live.1xQCrZ/lanes/breath/kite/`. The first control is `before1`, the original catalogue with the new court is `after1`. The failed umbrella take is `after1-flight` and the second is `after1-flight2`. The lower rail controls are `oldrail.log`, `rails.log` and `rails-check.log`. The split uses `after2`, the final return `after3`. Packed tests and triangle counts are in `frame-packed.log` and `counts3.log`.
