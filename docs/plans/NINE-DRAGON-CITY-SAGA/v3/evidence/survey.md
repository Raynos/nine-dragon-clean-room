# Where the city needs another look

[Remake plan](../../2026-12-29-codex-v3-remake-PLAN.md) · [Pictures and survey limits](../CITY.md) · [Atlas](../atlas.html)

## V01 · Geometry and approaches

The reference game is `8a68d5ad`, city `878defec`. The old sorter returned the same 9,239 rows as the planning run, including 4,557 rows it called solid. It omitted the 6,386 rows it called air. Two empty painter lists caused false warnings, repaired in `c9de76dc`. The corrected run `98e120eb391e5439` returned zero loader faults and identical working lists, routes and targets. Seven survey tests passed.

Run this from the repository with the current city film available. Leave off the revision to compare the latest committed game. The tool measures a fixed export of the requested game with the current survey code. The export is removed after use. The output folder must be empty and outside the checkout.

```sh
out=$(mktemp -d)
python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=6000 tools/survey/v3.mjs baseline "$out" 8a68d5ad
node tools/test.mjs --minutes 4 tests/v3/survey-baseline.test.ts tests/v3/survey-painters.test.ts
```

Read `build.json` for the game commit, source trees, survey, film, way and front hashes. Read `report.json` for the totals and exceptions. Filter `work.tsv` by lead, district, trade, warning or level. `cells.json` keeps each standing sample, the nearest and farthest floor positions on each level and the two nearest named districts from its central sample. `approaches.json` lists the authored position and snapped floor of every static find and view. `routes.json` follows actual half-metre steps from the 150 crossing and triple-warning stands to their nearest goal and district marks. `base/` holds the old survey for direct comparison.

| Question | Reproduction | Who checks what |
| --- | --- | --- |
| Which cells need an owner? | All 15,625 have a lead and trades. Of 4,682 surfaces, 1,147 have no survey territory. Of 1,826 cells with at least 4 m² of sampled floor, 117 have no survey territory and 69 of those lack even a nearby box. | The stated leads in [the first fifteen](../CITY.md#fifteen-places-to-try-first) take priority. Elsewhere the game territory or the appropriate crossing, boundary, roof, water, foundation or skyline crew leads. Both named walking ends join a seam. These are work assignments, with no change to gameplay territory. |
| Where do map and game differ? | The survey includes the high face of a territory box. The game excludes it. 517 centres differ, of which 101 have exposed surfaces and 18 have at least 4 m² of floor. Check (40, 10, 0) and (100, 70, −20). | Crossings and the two named districts check the actual approach and both signs. The south boundary crew owns the 13 floor nodes at z = 250. They are outside the half-open grid. |
| Where can a whole floor disappear in the average? | The marks reach 1,914 cells with 3,980 locally connected levels. 88 cells have less than 4 m² of floor, including 17 rounding to zero. 178 cells contain at least one isolated single sample within the cell. | Edge and collision owners inspect every thin landing and the entrances to stacked levels. Single samples can connect across a boundary. |
| Which defects are in view? | The old sort gives 943 stand-ins, 3,344 partial and 395 real by data. 456 substantial floor cells warn for people, light or furnishing. Fifteen warn on all three. | Residents, lighting and furnishing leads examine the actual scene. The west bridge has an existing lamp despite the warning. Painters and fronts check the 1,366 floor cells with room-picture warnings. |
| What is reachable? | All 1,893,620 nav nodes are loaded. The 1,372 district marks leave 10 unsnapped. Their flood reaches 949,202 nodes, of which 949,189 occupy 278,475 in-bounds metre bins. | Routes and collision own the other 944,418 samples. They include detached shelves and places reachable by other movement. Check doors, jumps, rides and story changes before calling a floor inaccessible. |
| How far to a find or view? | 476 of 537 records land on the marked graph. Of the rest, 14 have no floor within 1.5 m and 47 land on another component. Inside the city, 1,365 nodes in 33 cells have no directed walk to a mapped record. Among finite walks, 238,452 exceed 60 m and 118,597 exceed 120 m. All samples exceed 120 m in 267 cells including 16 thin ones. | The named district in the manual list checks the approach and a return with the goal spent. These distances exclude other activities, height shortcuts, changes of state and waiting. |
| What can still be wrong? | The static floors reproduce every standing cell and rounded area. All out-of-territory levels have two named district ends. The original route list has 20 walks and 14 approximations for missions 1–6 only. | The routes crew replays transfers. District artists and schedule owners check moving objects, people added by scene code, mission people and residents. The graphics and device reviewers inspect the camera in motion. |

The graph keeps a step down one-way where the game does. Reverse Dijkstra uses the 3D length of each legal step. A second search keeps the nearest two **different** parent districts. The check walks every outgoing edge, verifies that none gives a shorter answer and requires an actual decreasing path to every claimed goal. A level is a connected piece inside one cell. A stair outside it cannot erase a separate inspection. The two named ends are destinations from that floor. Test the journey back independently.

### Retained failures

* [Bowl brake](../atlas.html#x16-y10-z12) at (80.5, 211, −2) and [Six sleepers](../atlas.html#x17-y10-z12) at (100, 211, −5) each sample 160 m². Walking to the old toll box costs 249.4 m and 270.2 m respectively. Load a save where it is gone and test the alternative on both sides.
* [Engine Row](../atlas.html#x03-y24-z06) at (−186.5, 490, −127) has two walking levels and an estimated 100% stand-in ground view. Check both independently, including the turn away from the sunset.
* [Southern lip](../atlas.html#x18-y03-z24) at (128.5, 64, 244.5) has two levels and an estimated 100% stand-in view from both floor and air. The [gantry turn](../atlas.html#x07-y16-z05) at (−93.5, 320.5, −150) has only 6 m². Check the landing reverse and the camera sweep at full travel speed.

Every one of these records opens for inspection. **Independent visual passes recorded here remain zero.**

## V05 · Volume, cameras and defects

Use the same sorted baseline for both tiers. The two runs execute the actual district shape functions with the corresponding phone flag. The touch run produces separate portrait and landscape reviews. Keep the generated files in scratch storage. Each tier's triangle and floor data occupy over one gigabyte.

```sh
desktop=$(mktemp -d)
touch=$(mktemp -d)
python3 tools/ship/room.py run --gb 6 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3.mjs volume "$desktop" "$out" desktop
python3 tools/ship/room.py run --gb 6 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3.mjs volume "$touch" "$out" touch
node tools/survey/v3.mjs check "$desktop"
node tools/survey/v3.mjs check "$touch"
node tools/test.mjs --minutes 4 tests/v3/survey-volume.test.ts tests/v3/survey-routes.test.ts tests/v3/survey-ledger.test.ts
```

### Read the measurements

`audit.json` records the build, tier, input digests and counts. `bins.rle` covers all 125,000,000 metre bins. The `bins.json` directory records the offset, byte count, digest, owner, all uses and the connected air channels in each 20 m cell. Each run is a little-endian unsigned 16-bit length and 16-bit mask, ordered east first, then south, then up. Every cell must decode to 8,000 bins. Its centre belongs to exactly one of solid, exterior air or possible enclosure. The remaining bits can overlap.

The scan reads the rock height and mesh, removes the authored cavities and applies the cuts used by the all-rooms floor bake. It adds the remaining measured bodies, painted pieces, district colliders, post-cut floors and the shape worker's geometry. A full quaternion and the eight authored vertices of a skew hull survive. A triangle uses its plane and all nine edge cross products against each candidate metre. A zero-thickness sheet exactly on an integer wall is visible to both sides. A six-neighbour flood starts on all six outside faces. A second flood separates each piece of air inside each work cell. Every pocket has a camera or a reason to move the camera. No pocket receives an automatic exemption.

| Question | Where to look |
| --- | --- |
| Which room, iron, ride or neighbourhood touches a cell? | `scene.json` keeps doors, cuts, lights, schedules, the opening and post-story hook sets, all 15 climbs, eight operating district ride tracks and the main train and first cable car corridors. Interpret a cut, a card and an occupied volume separately. Their counts overlap. |
| What happened to an old empty cell? | `holes.json` names old air or solid cells with surface contact, exposed air within former solid cells, pockets, water, floors surrounded by core and original surfaces the new projection did not see. Review each discrepancy. |
| What can actually be seen? | `faces.bin` stores 9 float32 coordinates per triangle, then a uint32 source per triangle, then one byte per face for front and reverse hits. `sources.json` labels each shape, material and trade. `face` returns any face and a candidate camera on each side. A collision at a proposed lens calls for another approach. |
| Can a player turn and leave? | `floors.bin` has a 40-byte record for every half-metre floor. The `floor` command reports the tile id, position, warning bits, a downward face witness from the occupied metre, nearest objective, route to a mark and time at walking, running and sprint speed. `layers.json` preserves examples and a sample for every detached level. |
| Is this a real crossing? | `campaign.json` pairs each quest with the original steps, including gated choices. Paths and returns are measured separately on the directed graph. A handoff retains both poses with no path between remote interiors. A flight estimate, mission-only leg or disconnected stop stays unresolved until played. `scene.json` also stores both sides of changes in drawn floor material or local walking level. |
| Which views need review? | `cameras.json` indexes `views.jsonl`. Each camera retains the visited cells, nearest hits, side, face, distance and visible source. Every channel, reached and detached level, threshold, climb, landing, ride and campaign transfer has its own job. The survey records a low probe as a diagnostic lens. Use the actual controls in play. |

```sh
node tools/survey/v3.mjs cell "$desktop" x16-y10-z12
node tools/survey/v3.mjs view "$desktop" x16-y10-z12/4
node tools/survey/v3.mjs floor "$desktop" 276180
node tools/survey/v3.mjs face "$desktop" 712
node tools/survey/v3.mjs mission "$desktop" 20
node tools/survey/v3.mjs sample "$desktop" 12
```

### First paired run

Both tiers used game `8a68d5ad` and survey signature `fa0e259b538ec89e`. Each classifies 125,000,000 metre centres. A skin can touch a solid or either kind of air. A static ray measures a surface. It cannot judge the picture.

| Question | Desktop | Touch |
| --- | ---: | ---: |
| Solid centres | 50,198,755 | 50,201,947 |
| Exterior air centres | 74,739,889 | 74,734,730 |
| Possible enclosure centres | 61,356 | 63,323 |
| Metres touching rendered skin | 7,209,932 | 7,222,538 |
| Exterior channels / enclosed components | 14,193 / 2,770 | 14,148 / 2,836 |
| Triangles / still without direct ray contact | 25,624,076 / 25,295,947 | 25,615,598 / 25,287,864 |
| Proposed cameras / static view rays | 107,440 / 1,074,400 | 107,505 / 1,075,050 |
| Condition sequences to inspect | 532,864 | 1,066,368 |
| Floor samples with centre clearance warnings | 2,439 | 4,923 |
| Independent approvals | 0 | 0 |

Both runs read 1,893,620 floor samples, cast 278,475 additional downward rays and found 13,667 changes of layer or material including 52 groups with only one direction. Keep 28,250 detached local layers in the check. Different ways to reach them include climbs, rides, jumps and story changes. The 634 hooks, 15 climbs, 134 door records and 53 cuts are overlapping evidence. A cut gives no automatic credit for entering a room.

### First route checks and unknowns

* All **20 quests** load. The 255 stops give 235 legs. On the reference desktop, 77 walks have both a directed outward path and a separately measured return. The other 69 proposed walks require the mission geometry or another approach. There are 57 explicit changes of space and 32 moving or airborne legs. No transformed stop lies outside the 500 m city. Four destination hints in the final mission are deliberately raised above the roof. Inspect the real stair and lever using the transformed local marks.
* At **(−168.5, 250.54, 30.5–31)** two nodes have a directed approach and no marked street return. Check nodes 276180 and 276306. Nine more lie at **(176–177.5, 418.28–419.03, −216 to −214.5)**, starting at 1706939. Try a jump, hook and a return under story conditions. The floor graph alone cannot diagnose a trap.
* The desktop sweep finds 142 former air cells and 401 former solid cells touching visible geometry. Check `x08-y03-z00`, `x07-y00-z03` and the water at `x10-y03-z00`. The older measure found a surface in 27 cells where the new projection found none. Start at `x20-y07-z16`. An outside face remains exposed even if its centre falls in a solid.
* The shape pass includes people in the district files, generated crowds, schedules, routes through the street and room occupants. It cannot determine actual occupancy at an hour from the union of those paths. Check the doors and the opening and closing of a shift by eye. The water sets include the measured city sheets and the district extras in `water.mjs`. Small independent basins still need a look.
* The floor clearance test checks the centre segment of the game's vertical capsule, then the radius against expanded hull planes. The second test is conservative at corners. Check a live collision before altering a wall. The static pass uses the all-rooms cut and records the changed footprint, exterior and return. Check the closed state, dynamic story geometry, moving veil, real camera boom, wet light and recovery in the game. A nearest lamp flag uses a 5 m sphere. It cannot tell how bright the scene is.
* The ride times include boarding wait, door slide, acceleration, cruise and braking. A missed car, a blocked stop and the two story-controlled lines need a timed replay. Walking times assume full speed. Confirm elapsed time, recovery and a spent objective on the route.
* Rays are diagnostic samples against static triangles. They can meet transparent paper or miss a narrow object. A skyward miss is a sight line into the sky. A miss straight down calls for a deck check. A missed face stays indexed with a proposed eye on both sides. Every visual verdict still requires actual images.

### Make and validate a review

Use the private media kit for a turn from the `view` sample. Pick a job from the current build's `cell` output first. The last argument can select directions 0–9. Omit it for the full turn, up and down. Keep the server, session and port private to the capture.

```sh
kit=$(mktemp -d)
node tools/survey/v3.mjs kit "$desktop" x16-y10-z12/4 "$kit" dusk 2,6,8,9
MEDIA_SESSION="$session" node "$kit/tools/media/shoot.mjs" --url "$site/one" --out "$kit/images" --workers 1 --view d survey/
```

Here `$site` serves the production folder containing `one/`, `assets/` and `films/`. Use the root URL if the game is at the root.

**Trial on the Meal Rail crossing before the new work.** The earlier camera list called the same (79.5, 212.52, −0.5) eye `/2`. Four 1440 × 900 pictures on the later `af1ba7b5` build at 18.9 in dry weather took 133 seconds with one worker. East and west face similar black booth windows with no work visible behind them. A bright faceted lamp dominates the eastern opening. Overhead the wide green underside is blank beside the moving traffic. Underfoot the change from a plain sheltered slab to repeated dark paving is abrupt. Keep both railings and the view through the truss readable while adding activity. This exercises capture across builds. The images carry no approval for either build.

Open `contacts.html` in that folder. `frames.json` records the source camera, proposed clock, weather and bearings. Repeat at night and in rain. The camera staging deliberately leaves the hero out of the fixed-eye view. Play the slow approach, reverse, normal crossing, story state and cut return independently. Keep the whole strip, film and the worst picture. A rating below records just **one** condition for one device and one camera.

```sh
node tools/survey/pass.mjs "$desktop" "$camera" --by "$viewer" --built "$builders" --picture "$still" --film "$film" --build "$commit" --device desktop --condition "dry dusk" --phase "$phase" --hour 18.9 --weather dry --purpose "$purpose" --why "$reason"
node tools/survey/v3.mjs check "$regenerated" "$desktop"
```

Use `--no "$fault"` in place of a positive reason to reject a scene. A refusal can be recorded from the first bad picture. A passing observation needs the sequence film and a distinct picture. Both media files are hashed when recorded and checked again. A second person must be credited by name. The latest observation for each device, condition and pose controls the result. Opposite bearings, all visited neighbours and the whole mission remain open when a failure affects them. A change to any source tree invalidates the build stamp even outside the sampled sight lines. This deliberately invalidates more views than necessary until every moving silhouette has an exact dependency.

The older single-cell `seen.json` format and shader mark are still readable by the original survey. Neither supplies V3 credit. The measurements above are open evidence for independent review.
