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
