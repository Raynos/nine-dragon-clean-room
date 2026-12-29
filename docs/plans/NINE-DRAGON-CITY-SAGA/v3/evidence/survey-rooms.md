# V08 · Which openings can actually fit?

The [paired volume survey](survey.md) leaves a record of every measured floor, including a forecourt with no recorded way back and a roof above a shop. Use a fresh pair after a cut, floor bake, mission or district change. Keep all the generated evidence outside the game.

```sh
rooms=$(mktemp -d)
python3 tools/ship/room.py run --gb 6 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3/rooms/run.mjs "$rooms" "$desktop" "$touch"
node tools/test.mjs --minutes 4 tests/v3/survey-rooms.test.ts tests/zone/rooms-floors.test.ts
```

## Existing rooms

In `0bd5514bc`, 51 ring rooms and Rope Burn in The Well plus Black Eyes on Dragon Gate Square account for all **53** cuts. Each has a local route to service range, and a separate return through its own threshold. The 51 ring rooms still carry the phone closure on this build. Repeat after each phone repair.

Of 134 older room cards, only Rope Burn and Black Eyes share the measured threshold of a cut. Each other card is a possible conversion with its own play and saves to preserve. The three Hatless Street doors remain independent. See `existing.json` for both directions of the walk, the opening and its card where present. The serving hatches next to Black Eyes have no matching walk-in.

## First physical search

Game `0bd5514bc`, paired survey `396db77a2105bbb6`, placement code `3a0d8f525da31a08`. Both tiers have the same 1,893,683 ordered floor samples. 759,999 are available as two-way street samples on both. The input has 25,863 vertical supports and 29,358 horizontal ones. There are 733,472 trials. 10,989 reach the painted geometry test and 8,889 survive it. Most are different placements of the same few rooms. After fitting the volumes together there are **527 proposed sites** and **62 reserves**. Zero of these proposals earns play or review credit.

The search retains 50 direct links across walls, 312 further cuts, 96 rim additions, 62 courts and seven other structures attached to walls. An ordinary cut or a court can also have a second measured way out. 194 selected sites are outside the footprint of a named card. Give these a real streaming host, usually a child card, before building. Keep each site's exterior claim distinct from its district and its eventual play.

| District | Goal | Selected | Spare | Routes still needed | Fights | Trade | Homes | Secrets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| dragon-gate | 40 | 12 | 0 | 10 | 0 | 8 | 4 | 6 |
| west-market | 40 | 2 | 0 | 10 | 7 | 8 | 7 | 6 |
| kitchen-line | 40 | 7 | 0 | 6 | 6 | 8 | 7 | 6 |
| station-road | 40 | 36 | 0 | 0 | 4 | 0 | 0 | 0 |
| new-tower | 80 | 58 | 0 | 5 | 14 | 0 | 0 | 3 |
| night-market | 40 | 40 | 10 | 0 | 0 | 0 | 0 | 0 |
| red-door | 40 | 2 | 0 | 10 | 6 | 8 | 8 | 6 |
| hum-street | 40 | 24 | 3 | 10 | 6 | 0 | 0 | 0 |
| the-well | 40 | 30 | 7 | 10 | 0 | 0 | 0 | 0 |
| coffin-row | 40 | 29 | 10 | 10 | 1 | 0 | 0 | 0 |
| temple-street | 40 | 0 | 0 | 10 | 7 | 8 | 9 | 6 |
| foundry | 40 | 40 | 10 | 0 | 0 | 0 | 0 | 0 |
| drowned-market | 40 | 23 | 0 | 10 | 0 | 1 | 0 | 6 |
| sparrow-town | 40 | 18 | 0 | 10 | 0 | 6 | 0 | 6 |
| riverside | 40 | 40 | 10 | 0 | 0 | 0 | 0 | 0 |
| black-streets | 40 | 7 | 0 | 10 | 7 | 8 | 2 | 6 |
| first-station | 40 | 0 | 0 | 10 | 7 | 8 | 9 | 6 |
| hanging-village | 80 | 78 | 12 | 0 | 2 | 0 | 0 | 0 |
| white-wards | 80 | 5 | 0 | 16 | 14 | 16 | 17 | 12 |
| goodnight-bridge | 40 | 13 | 0 | 2 | 7 | 8 | 4 | 6 |
| four-towers | 80 | 1 | 0 | 20 | 14 | 16 | 17 | 12 |
| kite-roofs | 40 | 14 | 0 | 10 | 5 | 5 | 0 | 6 |
| cloud-gardens | 40 | 16 | 0 | 9 | 3 | 6 | 0 | 6 |
| engine-row | 40 | 32 | 0 | 1 | 0 | 1 | 0 | 6 |

This is the capacity of **new** wall and deck placements. Existing and converted rooms need a separate judgement of their main use and quality. A room on a new service gallery also needs its own floor and exit checks before it can fill a gap in this list.

## Check a site

1. Read `sites.json` and match the id in `doors.json`. The first record gives the dimensions and position for the district. The second identifies the host, at least six distinct landing samples and any second entrance. The cut coordinates are always derived from the same room dimensions. A reserve stays out of the game.
2. Read `refusals.json` for the first rejected geometry, collision, mission, overlay or route. `report.json` includes the per-district count after removing overlapping selections. Check the numbered surfaces with the [face query](survey.md#read-the-measurements). Full scans use both tiers of actual static triangles. A wall can be removed only where a real cut can take it away. A cloth or sign with no collider can still block the threshold.
3. Recheck the same cut on the active host and the adjacent open and closed groups. Preserve independent volumes, every named place, all 255 quest stops, both paths of the 77 measured walks, boarding and landing spaces, iron and water. Test moving geometry, late mission changes, flying, sight lines and script actions in person. The static checks cannot rule these out.
4. A new house above an existing slab needs a local two-way path around it. The test removes every floor point in the proposed footprint plus a body margin, then checks the entire surviving border in both directions with earlier accepted houses also absent. Four later combinations fail this test on the measured build. After construction bake the actual graph and verify every route again, including any new stairs.
5. Test every door on desktop and both handheld orientations. Try the least obvious of ten first. Enter, turn, run or fight as appropriate, talk or trade, save, leave, reload and return at a different hour. A missing phone interior stops the batch. These measurements never vote on a picture.

## V11 · From pavement to the counter and back

The first eleven children contain 218 new rooms. Linen Walk adds 80 at Four Towers. The other ten add 12 at Dragon Gate, 40 at the Night Market, 30 at The Well, 24 on Hum Street and 32 on Engine Row. The eleven together have 59 homes, 47 shops, 30 return tasks, 39 through passages and 43 spaces with room to fight. The fight spaces need a separate encounter test before they count as playable fights.

The ten smaller children use exact oriented room volumes for ownership. Streets and the spaces between floors keep their previous owner. Where an approach fell outside the parent, the parent gains the measured landing only. In the city's original walls there are 102 new holes, 155 in all. The remaining 36 stand on existing floors. The two wings of Linen Walk have their own pavement, four bridges, 16 double flights and two approaches from Tower Road.

To repeat the cut and roof measurements on the assembled game, set `tmp` to an empty scratch directory.

```sh
children="fire-roofs ash-rooms dish-run lamp-cellars coil-houses tongue-court spout-court pressure-hall wheel-sheds switch-houses"
node tools/survey/v3/rooms/doors.mjs "$tmp/openings.json" $children
node tools/survey/v3/rooms/roof-gaps.mjs 0 $children
```

The cut tool takes the untrimmed boxes and verifies them against the room builds. Compare its output with the corresponding rows in the city cuts. Regeneration needs the graph from before construction. Later graphs already include floors inside the completed houses. On the pre-edit roof list from the parent of `f1e24be8`, the expected count is 22. The filter reports their positions and proves that all 3,187 visible placements survive in the same order. This changed the raw list from 4,331 to 4,309.

```sh
node tools/test.mjs --minutes 4 tests/v3/survey-{linen,linen-actions,doors,doors-nav,door-lifecycle}.test.ts
node tools/test.mjs --minutes 4 tests/v3/survey-{linen-city,doors-city}.test.ts tests/districts/four-towers-leaps.test.ts
```

For the second command supply the current joined city film as `CITY`, or put it under `.vite/films` with its original filename. A skipped film walk leaves the movement result unknown. Run the graph test after baking the matching columns. It checks the public mark in every room, every rear exit and all 136 actual use points. A floor must be on the same level and a use must be within 84 cm. Paths in and out must work without drops, with at most 3.5 m of extra walking. Test the service point because some rooms put a table in the middle.

At `f06a377a` the player body entered all 138 additions to the original streets, reached the activity or standing spot and came back. It also crossed all 19 rear openings both ways. Three narrow barbers had previously blocked the approach with a chair. The fix turned those stations to leave the aisle clear. The separate Linen Walk run covers both approaches, all 16 double flights and both directions of all 20 passages. On the rebuilt graph with 1,932,201 floor samples all 218 marks and 136 use points pass the path check. These walks still require visual review, play on the target phones and an independent check of interest at another hour.

## All six streets at f4b3cd8d4

The Well gained ten through rooms in Bell School. Winding Rooms at Hum Street added 16. Dragon Gate's Letter Quay added 28 in two linked wings. Eight new Wind Shed thresholds and ten relocated Fire Roofs doors clear the moving rams at Engine Row. The old ten keep their keys. Together with Linen Walk and the ordinary streets, these are **280 distinct new room ids**, with 63 homes, 56 trades, 42 secrets, 49 practice spaces and 70 passages. Four Towers has twice the other districts' allocation. A use point exists at 161 of the 280. The room purpose alone says nothing about how interesting its activity is.

```sh
node tools/test.mjs --minutes 4 tests/v3/survey-{school,courts,courts-city,doors-nav,passages}.test.ts tests/zone/rooms-floors.test.ts
```

Keep the film requirement above for the player walks. The walking graph in the pinned game has 1,951,400 samples. The separate cuts test covers all 155 registered cuts including the 53 original rooms. The 280 rooms comprise 102 cut rooms and 178 attached or freestanding rooms. Adding the 155 to the 280 would count those 102 twice. Check the actual work spot when a table occupies the centre. At the school inspect the low and high rail apertures, two old jump positions and the animated canopy against the occupied roof. At the three other additions inspect both states of the moving platforms as well as the old rail launches.

At the Cotton practice room on Tongue Court, a second painter put a repair counter and a blue screen across a real opening. On the old worker, 75 of the 350 measured mouths intersected a generated front in the desktop diagnostic. After clipping the original bays before the worker makes its three meshes, none of those 350 mouth volumes intersect their generated fronts on desktop or touch. This test includes the 70 rear exits. It covers an inset volume at each threshold and does not inspect unrelated district props, a camera behind the player, moving people or a room's design.

## The packed buildings and their painted openings

Reproduce the source and graph inventory outside the repository. The second command reads the reports from the first and exports the same revision into a temporary directory. It runs the release cutter there with `--dry`. Each target directory must be new. No cut or graph is published by either command.

```sh
tmp=$(mktemp -d)
python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=6000 tools/survey/v3/buildings.mjs "$tmp/buildings" f4b3cd8d4
python3 tools/ship/room.py run --gb 6 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3/building-table.mjs "$tmp/buildings" "$tmp/tables"
node tools/test.mjs --minutes 4 tests/v3/survey-buildings.test.ts
```

The game commit is `f4b3cd8d4767024e7ef0c9b28fda351ec0b80fa4`, city `878defec`, film `7f242b7d…`, ways `2520e9b8…` and fronts `a72768e4…`. In the measured run the survey signature began `0c09bc85`. It includes the current measuring tools. Changes to another survey can change that signature. Use the hashes and the stable flag in each `build.json` before comparing runs.

| Report | What it measures |
| --- | --- |
| `groups.jsonl` and `shells.jsonl` | 59,506 original pieces in 6,860 source groups, 8,857 housing blocks in 2,346 groups. The rooms cut into housing intersect 97 blocks in 37 groups. Of 155 registered cuts, 58 are outside those housing blocks. |
| `storeys.jsonl` | 26,213 clipped paint bands, including 19,075 at least 2.16 m high, 6,874 short ends and 264 with unknown pitch. For each band keep the nearest measured frontage and inner example with directed paths to and from the set of card marks. Their endpoints may be different marks. Of 2,466 bands with an approach, 2,395 have an identified storey and 71 have unknown pitch. |
| `facades.jsonl` and `report.json` | 44,493 faces in 259 worker cells before live visibility. Read the column names in `faces.columns`. Clipping adjacent faces at real openings turns 289,200 raw bays into 289,497 fragments. The 187,096 window and balcony views include four kinds of interiors. Several views can belong to one home. |
| `painted-doors.json` and `painted-wanted.json` | 306 counters and 525 fills with entry flags. All 525 have valid local room layouts. Their fitted shapes include 469 open and 56 with leaves. None has a registered cut under the same id. A standing test prism hits static geometry at 519 openings. Seven have a short graph walk both ways. Five satisfy both clearance and the short walk. |
| `tables/candidates.json` | Join each of the 525 to its dry proposal. 465 fit at full size, 51 request smaller dimensions, six lack a route and three overlap current uses. Keep the exact position, yaw, height, depth and width reductions and reasons. The two CSV tables roll up bands by survey ground and openings by the parent card at the approach, respectively. |

The shell scan considers the original housing blocks before district masks. The worker can draw a different set locally. The conservative body test includes both tiers' built geometry and omits edge guards and camera lenses. Hidden blocks can survive in that test, and a clean result can still be blocked by a live body. The dry test considers the 525 together, separately from the rest of the proposed and registered room catalogue. Neither script identifies a unique apartment, awards a walk-in, establishes a visible defect on every candidate, or changes the release. A player still has to enter, use the room, leave and return after a fresh stream.

## The river, the furnaces and Peg Houses

This build adds 87 actual addresses. The 40 at Riverside and the 40 at the Foundry each split into ten through ways, seven practice rooms, nine households, eight trades and six tasks with receipts. The remaining seven are homes at Black Streets, including the six levels at (−123.56, 232.90). Their altar tapers stay unlit. Each has one carried lamp on a low stone by the white line. The forty quest windows retain their addresses and access.

Of 87 sites, 74 cut through a wall and 13 stand on established floor. This brings the live cuts from 155 to 229. At the 22-column rebuild there are 1,957,511 floor samples. The new room tests trace short two-way paths from every approach to all 367 work points and 214 interactions built to date. At each new room the separate joined-city test walks a player through the real doorway with street guards, reaches the work or use point and comes back. Each through route also has its return tested from the far side. Repeat with the city film present. The ward and gate checks cover the hot channel, M10's gate and M11's river, each of the forty windows and the highest tide in a day.

```sh
children="tile-post ferry-lockers river-clay sampan-steps ladle-steps mould-court return-flue crane-pans peg-houses"
node tools/survey/v3/rooms/doors.mjs "$tmp/river-openings.json" $children
node tools/survey/v3/rooms/roof-gaps.mjs 0 $children
node tools/test.mjs --minutes 4 tests/v3/survey-{lower,doors,doors-nav,doors-city,passages}.test.ts
node tools/test.mjs --minutes 4 tests/v3/sparring{,-open,-pace}.test.ts
node tools/test.mjs --minutes 4 tests/zone/{wardens,titles,story-put-out-that-light}.test.ts tests/districts/{riverside,foundry,black-streets,black-climb}.test.ts tests/one/{m10-gate,m11-river}.test.ts
ONLY=$(echo "$children" | tr ' ' ',') node tools/test.mjs --minutes 4 tests/zone/bounds.test.ts
```

The roof filter found thirteen obsolete reservations on the previous list. The 3,161 visible placements remained identical in order as the raw list went from 4,309 to 4,296. At Pearl (46.03, 64, −115.13) the projecting rail from the neighbouring workshop impinged on the jamb. It is now a tall pane with the same interior and light. Opposite Kickboard (−27.93, 64, 60.33) the distant hardware counter reached across the lane. It now has a shallow ledge. Keep both legacy failures and Cotton in the comparison test. Check all 457 mouths including second exits at every worker detail level and on both rendering tiers.

## Follow the warning to a wall

Run `SAYS=1 ONLY=crane-pans,ladle-steps,peg-houses,tile-post node tools/test.mjs --minutes 4 tests/zone/bounds.test.ts` for the four initial problem areas. Read `.vite/bounds/<area>.json` next to the existing text report. It preserves the exact starting floor, ray height, impact, body or nearest drawn box and source card. City pieces carry their original group, piece and index when present. Objects without an id or seed keep that field absent. The nearest drawing is a lead to inspect against the live scene, since the capture also contains streamed hardware and city fronts.

The first search across the nine lower cards found 3,464 foot positions, six apparent invisible bodies, fifteen apparent unsupported surfaces, zero points behind the walls and zero in air. Twelve of those fifteen surface reports on different levels trace to one 7 m buttress on west pier 25 opposite Peg Houses. Three more identify east piers 11 and 12. Keep these addresses for comparison after repairing the projection and examine all six bodies at both foot and eye height. The ordinary tests and thresholds are unchanged.

## Station Road and Hanging Village

Through `dcb247ad` the V08 list has **487** distinct room IDs. A through route has two mouths. A room and its back hatch still count once. The 283 work points below use the actual action coordinates. Ring invitations, the legacy dungeon stock and the painted apartments are separate.

| Addition | Rooms | Openings | Through | Rings | Homes | Trades | Secrets | Work points |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Station Road | 40 | 50 | 10 | 7 | 9 | 8 | 6 | 23 |
| Hanging Village | 80 | 100 | 20 | 14 | 18 | 16 | 12 | 46 |
| V08 including the earlier 367 | 487 | 607 | 120 | 84 | 115 | 96 | 72 | 283 |

### Where to walk

* On Station Road try the repair shop and the grocer on different storeys of Loop Steps. The [matched views](../../v3.1/evidence/buildings.md) include a case where the paving, player capsule and door all passed but part of the tower still painted across the opening. Fifteen of the first nineteen addresses in these six blocks required a full cut. The active cut count went from 229 to 244. The local filter removed three obsolete fixture records by Night Porters. The six street blocks returned 722 floor samples, with two apparent hidden bodies and six apparently unsupported surfaces at first, none left on the recheck.
* For the other 21 rooms, leave Station Road End at (216.33, 250.21, 161.91). Take the Railway room in Moon Yard from (203.7, 253.61, 159.845) to (195.3, 253.61, 159.845). Cross west and come up the south return to (189.9, 257.01, 143.04). Walk over to the bench at (186.8, 257.01, 143.08). The permanent tray against the north rail has a 1.85 × .88 × .54 m solid. Reverse the trip with the tray in place. Moon Yard returned 2,149 floor samples with no warning. This does not clear older warnings on the neighbouring road.
* In Hanging Village the first eleven blocks contain 73 rooms. The final neighbours check tested 1,207,737 triangles per tier. It cleared all 73, but it cannot certify the separate city film. Thirty-five full cuts took the active count from 244 to 279. The roof check discarded ten obsolete reservations. Gold Street’s packed tower also had two panels across Fine Wire’s flux door. Keep the controls in `survey-baked.test.ts`. A separate first-frame and settled-street check caught eight projections from the old shop fronts. The service point by the bowls in Tea Knots moved from between stools to the actual seat.
* The last seven are in Rope Lofts beneath the food terrace. From (−173.43, 331.31, −137.35) take the four steps to the covered walk. Try the outward hooks, go right through four rooms and come back under the houses. The three other doors are two homes and a fitting shop. The two dry stops are at (−170.12, 330.60, −119.62) and (−170.15, 330.60, −113.25). The turn keeps the old wall on each side of a 2.12 m opening. Both hanging walks keep their hooks and supports. The player test takes five lines in both directions, walks the resident routes and makes 78 single and double jump attempts at 39 points including both edges of the opening.

### Check again

```sh
node tools/test.mjs --minutes 4 tests/v3/survey-{luggage,moon,rafters,doors-nav}.test.ts
node tools/test.mjs --minutes 4 tests/v3/survey-{doors-city,passages,baked}.test.ts
```

Use the current city film for the joined walking and packed tower checks. A skipped film case gives no physical evidence. The graph check looks up both directions separately and matches activity ownership against the actual room. The frontage check includes the first visible frame and both settled levels on both tiers. These checks leave the visual review, mission replays and measured minutes open.

## Ten public doors around New Tower

At `42d595a3` the V08 ledger covers 497 distinct rooms, 617 real openings and 293 available work positions. This includes 120 passages with two ends, 84 invitation floors, 115 homes, 104 trades and 74 return tasks. Do not add the openings to the room count. The new ten are eight fitter benches and two cabinet searches at Ready Curtains and Door Stock. The city has 289 full cuts. The joint map after columns (5,5), (6,5) and (6,6) has 1,995,906 floor samples and 28,406 gates.

* Walk out over Letter Walk to (123.89, 259.50, 95.16). Carry a broad fitting through the slot beside the bench and turn at the back. An early version passed its door cut check but blocked all eight shops with a cross-counter. Use the actual activity point 1.364 m behind the shutter and check the fitter’s own standing place. Both cabinet searches are 3.17 m in.
* Test both states of the existing gate. The ten routes from the bridge to the public doors measured 151 to 348 m outward. All returned. The approach through the west gate and the room with the brass at the east gate stay unavailable with the lock on. A static map alone had suggested another 48 candidates. None was accepted on that evidence. The tower’s glass, leaves and east gate furnishings must be present for this test.
* Run `node tools/test.mjs --minutes 5 tests/v3/survey-{doors,doors-nav,doors-city,passages}.test.ts`. Include the current film and both gate states in the joined check. The path check compares both directions against the point where the player actually works. It also rejects an interior that claims a neighbouring street.

## Receiving Floors inside New Tower

The six storeys in `08a367bb` and corrected west sill in `20afc14b` add 70 rooms to the 497 above. Only the new 70 wait on completion of M18. Together these V08 streets have 567 rooms with 707 measured openings. The 140 through rooms each have two. There are 98 invitation floors and 329 places to work or inspect, comprising 133 homes, 112 trades and 84 return tasks. These counts exclude window dressings and empty exterior marks. They cover 567 of the 1,120 requested V08 rooms.

* At 250 m pass the old post on its south side. Take the original wedge at (97.5, 250, 142.26), turn to (97.67, 250, 143.55) and cross to (109.08, 250, 143.55). The first version of the new rail lost the existing route node at (96.5, 250, 142.5). The short plate now extends 47 cm west and the return stops against wall 261243. The old rail stays. The corrective bake of (5,6) left 2,012,679 floors and 28,600 gates on the joined map.
* Both 100-tread stairs climb from 250 to 267 m. Walk each floor at radii 10.942 and 17.858 m from the centre to each flat face. The shaft stays open. The top of the cover at 270.4 m is over 5.5 m below the protected climb.
* Each of the 18 model flats has a distinct pair of installed objects. There are eight trade checks and ten hands-on stations with one paid return apiece. The three-ward lock is at Copies, Shuttle, Seal and Register. Also try the scales and darkroom. No resident, invitation or upstairs ownership is available before the gate opens. The 14 visiting teachers appear only on request.
* The current film passed both gate states with the actual player, the trip from the original gate onto the west staircase and back, all 70 front trips and 20 dual ends. On the corrected map both nav suites passed, including the climb to the old 259.5 m landing, all 36 work points, real stage changes and return to an earlier save. M16 and New Tower focused checks passed. Full campaign replays and desktop and phone visual review of these six storeys remain open.

```sh
node tools/test.mjs --minutes 5 tests/v3/survey-receiving*.test.ts tests/v3/survey-doors-nav.test.ts
node tools/test.mjs --minutes 5 tests/districts/new-tower.test.ts tests/one/m16-beats.test.ts tests/one/m16-siu.test.ts tests/one/their-windows.test.ts
```
