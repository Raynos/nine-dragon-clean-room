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
