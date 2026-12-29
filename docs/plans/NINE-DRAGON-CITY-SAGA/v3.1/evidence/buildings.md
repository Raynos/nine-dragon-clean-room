# A street of homes, from the window to the water

[Buildings](../BUILDINGS.md) · [Ten priorities](../BUILD.md) · [Real openings and return routes](../../v3/evidence/survey-rooms.md) · [Graphics plan](../../2026-12-29-codex-v3.1-graphics-PLAN.md)

## Which windows belong together

**Two windows may share a household. A room count needs a door, a floor, a use and a way out.** The [first inventory](../BUILDINGS.md#what-we-can-count-today) at `f4b3cd8d4` found 187,096 panes and balcony backs after 155 physical cuts. The river, furnace and Peg Houses work later added 87 real addresses and 74 cuts. On the same city `878defec`, the 229 cuts now leave **186,900** private and closed shop views in 259 cells. That change predates this graphics pass. The [door survey](../../v3/evidence/survey-rooms.md#the-river-the-furnaces-and-peg-houses) accounts for the 367 addresses built during the first two walks.

| After the cuts | Windows | Balconies | Workshop views | Bedroom views | Kitchen views | Living room views |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 155 openings | 161,274 | 25,822 | 49,813 | 46,281 | 45,267 | 45,735 |
| 229 openings | 161,105 | 25,795 | 49,743 | 46,240 | 45,220 | 45,697 |
| Difference | −169 | −27 | −70 | −41 | −47 | −38 |

In [the original plan of a flat](../../../../../src/fronts/plain.ts), windows 0 and 1 share a room, then 2 and 3, and so on. These numbers run backwards on the opposite face. [The joinery](../../../../../src/fronts/households.ts) follows that original numbering. It finds 49,832 complete pairs and 85,733 single bays. Together they account for 185,397 views. The other 1,503 are the separate workshop panes in board fronts. They keep their shop fittings. Rock seats, counters, open doors and transitions have their own builders.

Along a paired sill, look for the same painted frame under two different signs of use. A quilt on one side can sit beside a lowered blind. A louvred vent and the short shelf beside it belong to one kitchen. The [near view](../../../../../src/fronts/joinery.ts) gives each one a real opaque backing and a return to the frame. The [distant view](../../../../../src/fronts/middle.ts) uses its silhouette. The existing lamp, light level, curtain, room, figure and blackout still come from the pane. A view through the net never offers an action.

### Comparing the private fronts on foot

These are dry 18:30 views at 62° through the same lens in `bridge8b` and `bridge9`. Both builds have the same 229 physical cuts. The second includes [the household work at `4769a529`](../../../../../src/fronts/households.ts) alongside other changes to the streets. The counters below cover the whole frame. Use the isolated 259-cell comparison below to attribute a cost to the windows.

| From the street | Before | After |
| --- | --- | --- |
| Unclaimed lane at (228, 405.53, −48.5) toward (231.612, 405.5, −48.918), 1440 × 900 | ![A flat band of closed windows under the shop sign](../field/architecture-home-b8-menders-d.jpg) | ![Shelf on the left, grille below the sign and a blind on the dark side](../field/architecture-home-b9-menders-d.jpg) |
| Draws / triangles | 184 / 715,736 | 184 / 714,968 |
| Riverside at (−76.5, 78.53, −125.5) toward (−76.384, 78.085, −129.314), 603 × 1311 | ![The mint curtain runs to the balcony floor](../field/architecture-home-b8-veranda-p.jpg) | ![An opaque wooden panel and stock behind the handrail](../field/architecture-home-b9-veranda-p.jpg) |
| Draws / triangles | 66 / 362,912 | 66 / 367,933 |
| Same balcony, 1311 × 603 | ![Three similar frames above the lane](../field/architecture-home-b8-veranda-l.jpg) | ![The blue end screen behind the washing and a second shelf behind the cage](../field/architecture-home-b9-veranda-l.jpg) |
| Draws / triangles | 71 / 378,174 | 68 / 383,895 |

At phone width the difference reads most clearly across the bottom of the mint curtain. The planter, clothes and balcony rails stay outside the partition. In landscape the bright gap on the far right still loses detail. The third façade remains dark at this hour. Test exposure against that edge before changing the light in the flats. Both orientations on the high lane had 98 draws and went from 392,693 to 398,143 triangles. The Riverside desktop frame rose from 557,096 to 559,458 at 109 draws.

## What a complete elevation can do

At Black Streets, find the two low oil lamps between arches 14 and 15. There are seven landings at 12.7, 18, 26, 32, 39, 45 and 51 metres. Twelve households occupy the lower six. The crown is a vent. Look for nets, a balance, hanging canvas, a mail slot and the damp course at the low row. The [building](../../../../../src/districts/black-streets/sinkers.ts) keeps the private leaves closed.

Walk to the lower gauge. In [The Sinker’s Weight](../../../../../src/zone/open/sinkers.ts), read the brass tooth when it settles. Climb two floors, catch that mark upstairs and come back down to release the latch. Catching the wrong mark costs time. Leaving returns the same target after reloading. The dry stripe under the doors and the stopped weights survive the return. The task pays no coin. The [physics and return tests](../../../../../tests/v3/survey-sinkers.test.ts) walk both directions and cover a late object arriving after departure. The 40 watch windows and the 37 carried light positions remain in the original order.

### Same camera before and after

These are the actual game captures from the December 29 `bridge7` and `bridge8b` builds, dry at 18:30 with a 62° lens. Camera positions and aims are world metres. The handheld captures use 402 × 874 and 874 × 402 CSS pixels at 2×. Their internal render size was 603 × 1,311 or 1,311 × 603. Desktop used 1,440 × 900. Each line records whole-frame draws and triangles, including other surfaces present at capture.

| At the lower gauge | Before | With the lit sill |
| --- | --- | --- |
| Desktop from (−66.4484, 19.53, 163.2314) toward (−62.3432, 19.255, 165.2626) | ![Original closed bay](../field/architecture-sinker-b7-house-d.jpg) | ![Oil lamp below the gauge](../field/architecture-sinker-b8-house-d.jpg) |
| Draws and triangles | 77 / 189,315 | 79 / 197,954 |
| Landscape from the stair at (−68.56, 33.48, 165.04) toward (−63.52, 33.58, 164.96) | ![Original upper return](../field/architecture-sinker-b7-climb-l.jpg) | ![The scale, cord and upper light](../field/architecture-sinker-b8-climb-l.jpg) |
| Draws and triangles | 55 / 132,750 | 56 / 137,480 |
| Portrait from the river at (−77.46, 13.86, 156.92) toward (−64.7, 23.78, 164.55) | ![Blank wall from the river](../field/architecture-sinker-b7-drain-p.jpg) | ![Upper and lower lamps through the wet haze](../field/architecture-sinker-b8-drain-p.jpg) |
| Draws and triangles | 58 / 193,719 | 60 / 198,515 |

The first close portrait showed nearly identical cylinders flanking the low lamp. Revision `a083e4c6` hung a tied hank from the right peg over a single roll and left the oil tins on the left. Both gauges deliberately keep the same three marks. The two hoods use fixed oil sources 0.41 m above stone with 5.3 m reach, including during a power cut. The lowest 2.22 m of each sill projects less than 0.53 m. The whole worked bay including its two returns takes 5,748 desktop or 5,162 phone triangles. Applying that allowance to 45 other elevations would reserve 258,660 and 232,290 more triangles respectively. Each location still needs its own lighting review, work, landing and geometry.

## Cost across the whole city

At `4769a529`, the [measurement](../../../../../tools/survey/v3/households.mjs) runs the worker’s real wall, glass and hanging assembly at each distance on both tiers. It sums all 259 cells once per distance. Only a subset is streamed at any one time. Use the matched game captures to measure a frame.

| Tier and distance | Original triangles | After | Cells costing more |
| --- | ---: | ---: | ---: |
| Desktop, at the sill | 83,236,128 | 72,135,914 | 0 |
| Phone, at the sill | 83,236,128 | 71,434,236 | 0 |
| Desktop and phone, across the street, each | 14,468,893 | 14,468,893 | 0 |
| Desktop, across the city | 3,602,100 | 3,517,932 | 0 |
| Phone, across the city | 2,955,730 | 2,955,730 | 0 |

Each near tier retains 373,800 pane triangles and 6,441 lamp registrations. One pitched face on a continuous shutter board replaces a box per louvre. That accounts for most of the saving. The 25,795 balcony backs cost 111,442 extra triangles across the desktop near meshes and 11,278 on phone. The comparison includes those costs. Look closely at these backs when a player stands on the opposing rail.

For a repeat, keep the same city film, registrations and room cuts. Run the script by absolute path from the checkout under inspection, giving it an unused filename outside the repository. Pass a baseline as the second argument on the comparison run.

```sh
measure="$candidate/tools/survey/v3/households.mjs"
node "$measure" "$tmp/original.json"
# In the candidate checkout
node "$measure" "$tmp/candidate.json" "$tmp/original.json"
node tools/test.mjs --minutes 3 tests/v3/survey-households.test.ts tests/v3/survey-sinkers.test.ts tests/fronts
node tools/test.mjs --minutes 4 tests/v3/survey-obstacles.test.ts tests/v3/survey-passages.test.ts
SAYS=1 ONLY=crane-pans,ladle-steps,peg-houses,tile-post node tools/test.mjs --minutes 4 tests/zone/bounds.test.ts
```

[The household checks](../../../../../tests/v3/survey-households.test.ts) cross the opaque corner positions, lamp, curtain and silhouettes through all three ranges. [The passage checks](../../../../../tests/v3/survey-passages.test.ts) include 457 mouths and the 367 interiors. At the Nest, the original guard overlaps the edge of the higher paving by just 3 cm. The [two brackets](../../../../../src/districts/black-streets/lanyard.ts) tie the lines to slabs 16188 and 16190. Both ends are pinned at the 32 m and 39 m levels. [The survey rays](../../../../../tests/v3/survey-obstacles.test.ts) meet the line from either direction and leave the drop beyond it clear. The four affected cards now report zero invisible obstructions, unsupported crossings, behind-wall starts and air starts over 1,330 sampled positions.

## What the solid walls hid at Station Road

The survey bot crossed three completely brown doors. From the counter the old packed stair sleeves still sealed the street. The repair in `368bb488` lets the stair generator cut its lit and shaded panels against each room, using the original packing scale. Six intersecting pieces became 24 returns. All 94 unaffected records kept their original placement, shade and finish. An immediate second bake was identical. In the next area the same check found two more panels across Fine Wire’s apothecary, at Gold Street indices 2 and 27. The targeted regeneration in `07ff9d78` changed 77 pieces into 81 there, leaving the other 75 records intact.

These are the full 1440 × 900 views at a 62° lens and 17.2 h, dry, in the isolated `8d74f19d` build and the December 29 19:31 joined build. The two builds include other changes. Per-frame counts include the visible city. The pair is useful for judging the opening and what becomes visible through it.

| View | Eye and aim in metres | Before | Repaired |
| --- | --- | --- | --- |
| The apothecary from the stair | (113.7469, 251.75, -101.2907) toward (116.8581, 251.355, -101.2988) | [109 draws, 463,784 triangles](../field/architecture-shade-out-before.jpg) | [109 draws, 464,000 triangles](../field/architecture-shade-out-repaired.jpg) |
| The apothecary from the counter | (117.0048, 251.75, -101.3121) toward (114.1308, 251.386, -101.2637) | [121 draws, 462,632 triangles](../field/architecture-shade-in-before.jpg) | [155 draws, 669,846 triangles](../field/architecture-shade-in-repaired.jpg) |
| The repair shop from the stair | (124.0627, 193.58, -39.5451) toward (126.4306, 193.185, -41.5632) | [104 draws, 534,048 triangles](../field/architecture-battery-out-before.jpg) | [105 draws, 534,270 triangles](../field/architecture-battery-out-repaired.jpg) |
| The repair shop from the counter | (126.5339, 193.58, -41.6681) toward (124.373, 193.216, -39.7727) | [152 draws, 630,995 triangles](../field/architecture-battery-in-before.jpg) | [268 draws, 1,807,237 triangles](../field/architecture-battery-in-repaired.jpg) |
| The upper grocer from the stair | (124.0627, 232.2, -39.5451) toward (126.4306, 231.805, -41.5632) | [97 draws, 461,231 triangles](../field/architecture-larder-out-before.jpg) | [99 draws, 461,459 triangles](../field/architecture-larder-out-repaired.jpg) |
| The upper grocer from the counter | (126.5339, 232.2, -41.6681) toward (124.373, 231.836, -39.7727) | [144 draws, 619,429 triangles](../field/architecture-larder-in-before.jpg) | [295 draws, 1,861,809 triangles](../field/architecture-larder-in-repaired.jpg) |

From outside, read an illuminated medicine shelf, a stack of television sets or the green grocer’s counter. The power case at the left of the larder still projects into the sightline from the stair and should be inspected from a moving shoulder. The reverse views now show a wall lamp, a neighbour or the canyon across the threshold. The sunlit strip above the apothecary rail is severely bright. The two reverse views of the Red Door stair cost over 1.8 million triangles. The outward-facing camera sees far across the gorge. Profile those two actual views separately from the three quiet outside views before giving the stairs a performance verdict.

Regenerate with `node tools/survey/v3/rooms/baked-gaps.mjs .vite/films/878defec-7f242b7d.city.gz`. A run without `--write` checks both packed representations. `tests/v3/survey-baked.test.ts` checks the whole tower inventory against live openings, the measured sill at three widths and three heights from both sides, and a retained wall above the lintel.
