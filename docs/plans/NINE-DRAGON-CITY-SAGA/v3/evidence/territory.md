# How much city lies between the streets?

[The city](../CITY.md) · [Remake plan](../../2026-12-29-codex-v3-remake-PLAN.md) · [Routes and camera survey](survey.md) · [Counting code](../../../../../tools/survey/v3/coverage.mjs)

**Build out the full 24 territories first.** Use the opening minute as the visual reference. Do the other side of each landing, the rooms over the stair, the outside of the wall, its roof and the flights past them. A district name, a person within earshot or a door count does not pass a street. Keep the outside work visible too. A solid hillside on this sheet still has a face.

### The cube

The 71 boxes in [the map](../../../../../src/districts/ground.ts) are disjoint. Together they take **55,426,020 of 125,000,000 m³**. Assigning all that space to its district, including its rock, leaves the following exclusive groups.

| Where | m³ | Whole cube |
| --- | ---: | ---: |
| The 24 territories, including the buildings and rock inside them | 55,426,020 | 44.34% |
| Outside, open to a connected player-sized channel | 39,891,698 | 31.91% |
| Outside, blocked or isolated at this resolution | 29,682,282 | 23.75% |

Dividing all districts themselves in the same way leaves 32,801,101 m³ in connected channels inside them. That gives **26.24% inside, 31.91% outside and 41.85% blocked or isolated** when counting only channels on both sides. The last category includes usable structures with a solid core. Only geometry outside all lines of sight and movement can be excluded from art review. The space the street cards themselves mark for walking, including their roofs and attached streets, measures about 6.51% of the cube by bin centre.

Read these as spatial estimates. A channel can extend into high sky beyond actual jump range. The unrestricted flood of open metre centres, with no player clearance, found 74,740,071 m³ open in all. For the player-sized pass, expand physical faces for a .32 m radius, .03 m skin and 1.1 m centre segment. Start a six-direction flood at the open body centres on or above the mapped floors. A closed corner cannot be crossed diagonally. Narrow gaps, half-metre offsets and sub-metre holes still call for a game check. Of 309,589 candidate foot bins, 83,399 had neither of the first two centres free. The exact floor nodes remain in the street inspection list.

A second estimate descends from possible double jumps on those floors using the game's umbrella speed, sink and stamina. It touches 46,440,286 centres, 27,323,022 in the 24. This approximation allows immediate direction changes, rounds height and limits horizontal propagation to four directions. It skips moving lifts, wind, midair line casts and the need to earn access. Neither estimate proves a route or entitles a bin to a pass.

### Space underfoot

Count half-metre floor nodes reached by directed steps from the city marks. Add floors linked to mapped climb points and opening-state hook landings once, even if several hooks or streets overlap. Each level is its own area. Restrict the percentage to the 500 m cube. The game's automatic nearest name in open air is excluded.

| Sample | In cube | Inside the 24 | With a street envelope including attached streets |
| --- | ---: | ---: | ---: |
| All baked floors including detached islands | 1,934,637 | 1,704,328 (88.10%) | 947,473 (48.97%) |
| From street marks | 976,332 | 926,183 (94.86%) | 703,696 (72.08%) |
| Can also get back to a mark | 976,321 | 926,172 (94.86%) | 703,687 (72.08%) |
| Marked graph next to a rise over .12 m | 90,283 | 83,327 (92.30%) | 65,583 (72.64%) |
| Grapple landings at opening | 634 | 621 (97.95%) | 633 (99.84%) |
| Grapple landings after all story switches | 631 | 618 (97.94%) | 630 (99.84%) |
| Stops on recorded hidden climbs | 40 | 40 (100.00%) | 40 (100.00%) |
| Combined reachable floor candidates | 1,052,598 | 997,913 (94.80%) | 758,167 (72.03%) |

On this graph 13 linked nodes lay outside the cube. The 1.5 m snap missed 48 marks, 15 hook landings and three climb points. A scripted encounter can close access temporarily. The 634 hooks describe destinations, with any individual hook subject to line of sight, clearance, equipment and position. Real return walks and throws are still required.

### Where to start

Of the 997,913 mapped samples in the 24, **262,979 are outside the defined streets**. That is about 65,745 m² of horizontal surfaces across stacked levels at .25 m² per sample. Another 31,452 such samples lie outside the territories too. These are leads for new connecting streets, jobs and physical art. Keep the existing walk boxes tight to the actual construction. A larger label does no work.

| Territory | Assigned m³ | Mapped floor samples | Outside streets | Within streets |
| --- | ---: | ---: | ---: | ---: |
| [riverside](../../../../../src/districts/riverside/card.ts) | 2,184,960 | 120,710 | 39,892 | 67.0% |
| [the-well](../../../../../src/districts/the-well/card.ts) | 2,172,848 | 68,012 | 31,076 | 54.3% |
| [black-streets](../../../../../src/districts/black-streets/card.ts) | 1,531,400 | 31,383 | 22,722 | 27.6% |
| [foundry](../../../../../src/districts/foundry/card.ts) | 3,975,888 | 86,875 | 22,509 | 74.1% |
| [night-market](../../../../../src/districts/night-market/card.ts) | 1,352,220 | 59,432 | 20,593 | 65.4% |
| [first-station](../../../../../src/districts/first-station/card.ts) | 2,349,000 | 42,111 | 17,047 | 59.5% |
| [hanging-village](../../../../../src/districts/hanging-village/card.ts) | 3,089,847 | 45,675 | 13,494 | 70.5% |
| [hum-street](../../../../../src/districts/hum-street/card.ts) | 2,773,504 | 23,914 | 12,820 | 46.4% |
| [coffin-row](../../../../../src/districts/coffin-row/card.ts) | 3,106,560 | 22,677 | 11,342 | 50.0% |
| [sparrow-town](../../../../../src/districts/sparrow-town/card.ts) | 2,655,872 | 31,302 | 11,281 | 64.0% |
| [cloud-gardens](../../../../../src/districts/cloud-gardens/card.ts) | 1,449,000 | 31,315 | 9,468 | 69.8% |
| [engine-row](../../../../../src/districts/engine-row/card.ts) | 2,793,000 | 47,830 | 9,464 | 80.2% |
| [drowned-market](../../../../../src/districts/drowned-market/card.ts) | 1,408,176 | 62,689 | 9,234 | 85.3% |
| [station-road](../../../../../src/districts/station-road/card.ts) | 3,584,272 | 39,507 | 8,296 | 79.0% |
| [kitchen-line](../../../../../src/districts/kitchen-line/card.ts) | 2,174,137 | 52,383 | 7,139 | 86.4% |
| [temple-street](../../../../../src/districts/temple-street/card.ts) | 1,738,376 | 20,734 | 3,934 | 81.0% |
| [four-towers](../../../../../src/districts/four-towers/card.ts) | 2,565,425 | 35,855 | 3,763 | 89.5% |
| [new-tower](../../../../../src/districts/new-tower/card.ts) | 1,356,264 | 17,148 | 3,042 | 82.3% |
| [red-door](../../../../../src/districts/red-door/card.ts) | 2,529,720 | 18,273 | 2,637 | 85.6% |
| [kite-roofs](../../../../../src/districts/kite-roofs/card.ts) | 1,711,832 | 31,413 | 1,336 | 95.7% |
| [white-wards](../../../../../src/districts/white-wards/card.ts) | 2,397,360 | 17,604 | 1,030 | 94.1% |
| [west-market](../../../../../src/districts/west-market/card.ts) | 2,893,940 | 27,872 | 464 | 98.3% |
| [dragon-gate](../../../../../src/districts/dragon-gate/card.ts) | 2,022,864 | 37,557 | 221 | 99.4% |
| [goodnight-bridge](../../../../../src/districts/goodnight-bridge/card.ts) | 1,609,555 | 25,642 | 175 | 99.3% |

### Reproduce and refresh

Snapshot on 29 December, city `878defec`, 149 cards excluding the skyline, 365,480 bodies, way file at `d225af86e`, SHA-256 `ef7fdcce2f662423886b68683aa23fa43a9c4d03b5f8d503c9207e740b98ddec`. The final Wind Shed, Letter Quay and Winding Rooms columns were awaiting a bake. This is a construction baseline. Each change to geometry, story access, way tiles or card boundaries calls for a new reading.

```sh
out=$(mktemp -d)
python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3/coverage.mjs "$out"
node tools/test.mjs tests/v3/survey-coverage.test.ts tests/zone/territory.test.ts
```

The command writes `coverage.json` with totals, missing snaps and district ownership and `gaps.json` with x, y, z, territory and street for every location lacking either one. An empty name means there is no assignment of that kind. Use the actual level when finding a camera or placing a new passage.
