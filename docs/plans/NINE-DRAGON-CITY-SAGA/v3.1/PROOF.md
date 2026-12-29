# What would prove the whole place is finished?

[Graphics plan](../2026-12-29-codex-v3.1-graphics-PLAN.md) · [Construction map](map.html) · [Camera starts](approaches.csv) · [Original survey procedure](../v3/evidence/survey.md) · [Release decision](../v3/REVIEW.md#the-release-decision)

**A player on a bad landing gets one whole picture.** The room, the sky behind it, the person reaching across it and the street below are judged together. Keeping separate lists for geometry, art, play and frame cost helps find the fault. Only a joint review in the game can close it.

## What is frozen here

| Evidence | When and how | What it can tell us |
| --- | --- | --- |
| The [comparison photographs](approaches.csv) | Staged during the 29 December V3 work, on one local production build before Coil Steps and the 87 additional low rooms. The build contained work in progress. | Reproducible camera instructions and an actual early picture. The build was not a clean release candidate. The same position can settle on a different surface after a repair. |
| [Map](map.html), [outside routes](outside.csv) | City `878defec`, territory and walking survey at `51aa95226`, 149 cards excluding the skyline, 365,482 measured bodies. Survey code in `cbe01b506` and `2686fc3c7`. | Areas, paths, possible views, omissions and inspection order. Original walking data digest `56efc1fcec8a3da38162573ab2b0be15643817a6b72000735b4f4043296af08f`. |
| [Buildings](BUILDINGS.md) | Separate measurement at `f4b3cd8d4`. Source groups, worker faces, aperture candidates, housing bands and a few live examples. | The cost and construction problems of repeated architecture. Several bays can belong to one apartment. Some buildings have no painted front. |
| [Opening](OPENING.md) and [costs](COST.md) | Distinct staged, cold, live and instrumented passes, each with its own conditions. | The visual control and real performance risks. Do not substitute emulated Chrome for a physical Safari result or the cost of a still for the cost of the approach. |
| [Earlier volume and surface work](../v3/evidence/survey.md#v05--volume-cameras-and-defects) | Independent runs of desktop and touch district shapes on the earlier game. | Directions, routes, exposed surfaces and the dependency record. Regenerate those jobs against each candidate. |
| Later work on the same city | The 87 extra rooms in `30ace9497`, the stair approach in `4cc70d457`, the walking and phone floor update in `dbe2c4e0c`. | A concrete reason to keep the old evidence separate. These changes require a fresh survey before any current coverage claim. |

**No corner receives independent credit from this plan.** Differences between snapshots are retained for comparison. The earlier [territory article](../v3/evidence/territory.md) records 1,052,598 combined samples. The frozen construction map has 1,066,583. One row tagged as inspected on the old graph cannot be inherited by a new address just because its cell code looks the same.

### Read the two maps together

Use the [original field atlas](../v3/atlas.html) for defects, jobs, standing and attractions. Use the [V3.1 map](map.html) for split ownership, decks, air and the measured lead. Open the local HTML with its sibling files. Select an area and a height. Stack heights to locate tall trouble spots, then unstack and pick the row in elevation. Inspect every entry in the floor selector. If a coordinate has moved, compare it on the new build before replacing it.

The CSV buttons export **the entire selected area at all heights**. Floors exports separate levels. Volumes exports owner slices. Unlinked cells counts the remaining samples once per whole cell, regardless of area selection. Every new row starts open. Keep the map link, city, graph digest and original CSV. Put the current build, reviewer, evidence and outcome in a copy. The exported position is an actual sampled point where one exists. A missing position in a volume means no connected centre in that slice. Review its boundary anyway.

| What gets counted | Within the 500 m cube | Inside a territory | In a street outline |
| --- | ---: | ---: | ---: |
| All ground samples | 1,951,375 | 1,718,386 | 964,218 |
| Directed reach from street marks | 990,317 | 938,400 | 717,355 |
| Reached and able to return to a mark | 990,306 | 938,389 | 717,346 |
| Ground adjacent to a rise over 12 cm on that graph | 91,145 | 84,145 | 66,221 |
| Hook landings at opening | 634 | 621 | 633 |
| Hook landings after story changes | 631 | 618 | 630 |
| Recorded climb points | 40 | 40 | 40 |
| Combined linked ground | **1,066,583** | **1,010,130** | **771,826** |

The last two columns overlap. A **territory** is the union of its disjoint ownership boxes. A **street** uses a card’s walking envelopes or its box when no special walk is supplied. That includes attached cards. The combined search floods from the available marks, opening hook landings and recorded climb points once, using directed exits. It can pass through a drop. Reverse the graph to check the return. It cannot certify a live grapple, a moving crate, the route of a guard or what a new player can unlock. A quadrant of bare paving can still lie under a district name.

The 884,792 remaining ground samples have no combined approach in that run. Inventory them by connected component, then by floor and by arrival. Test fast drops, deliberate short landings, platform endpoints, water exits, one-way story changes, held inputs, unusual leaps and the edges of the grid. Distinguish a visible private roof from an actual place to stand. A proven new arrival enters the work list and may reopen earlier views. A wall, hidden back or support can only be retired with evidence that no allowed camera, reflection, shadow or silhouette uses it.

### Space is a different question

The cube is half-open on the high faces, X and Z from −250 to +250 m, Y from 0 to 500 m. It has **15,625 cells** of 20 m per side. Split at real territory boundaries, including partial cubic metres. There are 19,880 nonempty ownership slices in the measured build, with 2,840 cells split across owners. There are 10,899 cells with some connected clearance and 2,094 with linked ground. Within each cell split ground at territory changes, every four metres of height and each break in two-way local connectivity. This gives 6,241 floor sections. A room on the other side of a ceiling needs a separate review even if the two levels share a cell.

Use [the body sweep](../../../../tools/survey/v3/body-space.mjs) for the open channel estimate. Rasterise the city, remove genuine cuts, account for the moving body’s clearance, then connect the remaining metre centres by faces from eligible starts. Within a cut metre apportion its volume by the actual overlap. A centre near a thin edge can misclassify it. The connected estimate is permissive in high air. The separate jump and umbrella estimate is **46,464,426 m³**, of which 27,331,217 m³ lie inside territories. It can miss narrow openings and overstate real control in wind or beside a wall. Keep the two answers beside one another.

| Measured area in the cube | Ground, half-metre grid | Volume, metre-centre approximation |
| --- | ---: | ---: |
| Territory share of combined ground or of all connected clearance | **94.71%** | **45.12%** |
| Territory share of directed foot reach or of the descent estimate | 94.76% | 58.82% |
| Outside any territory, without assuming a floor | 56,453 combined samples | 39,891,698 m³ of connected clearance |
| Territory and street together | 746,825 combined samples | 7,746,804.5 m³ of overlapping envelopes including solids |

When reporting the **44.34 / 31.91 / 23.75** split, always name the first share as territory including rock and buildings. When reporting potential body clearance **throughout** the cube, use **26.24 / 31.91 / 41.85** for connected inside, connected outside and blocked or isolated anywhere. Neither breakdown measures art coverage.

## Rebuild the evidence

Use the checked-in game and matching local city film. Read the [project instructions](../../../../project/HELPERS.md). Use an empty folder outside the checkout for each run. Record the revision, uncommitted changes, assets, backend, settings, save or fresh start, time and exact command. For production evidence require a frozen revision. The command below uses the current tree. Regenerate all inputs together. The graph digest is checked when pairing exterior approaches.

```sh
out=$(mktemp -d)
python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3/coverage.mjs "$out"
python3 tools/ship/room.py run --gb 7 --kind strength -- nice -n 15 node --max-old-space-size=5000 tools/survey/v3/approaches.mjs "$out"
node tools/survey/v3/map.mjs "$out" "$out/map-data.js"
node tools/test.mjs tests/v3/survey-coverage.test.ts tests/v3/survey-layers.test.ts tests/v3/survey-approaches.test.ts tests/v3/survey-routes.test.ts
```

Compare `coverage.json`, `layers.json`, `gaps.json`, `outside.csv`, `outside.json` and `cameras.json`. Keep the original coordinates even when the biggest gap changes. Review every missed snap. On this snapshot **10 marks, 15 opening hook landings and three climb points** missed a graph attachment in the combined search. Resolve their arrival and exit in play. There can be a sound destination on a narrow ledge where the floor lattice fails, and a clear graph path where a real table blocks the player.

| Check | Must reconcile before showing a percentage |
| --- | --- |
| Floor conservation | Linked + unlinked = all in-bounds samples. District and exterior add once. Street + beyond-street add once. For every return compare the actual path with who can use it at that story stage. |
| Air conservation | Slices sum to 8,000 m³ per cell, 125 million m³ in all. Body and descent columns close against their own surveys, with the correct half-open boundary convention. Check any reassigned wet or private centre. |
| Approach identity | Every exterior section has a unique cell and section index on that graph. Retain the full paths. Costs are summed step lengths, not straight-line proximity. Never combine an updated way file and a previous layer table. |
| Image identity | Record requested start **and settled pose**, actual lens and masks, hour, save, frame and output. If a guard, wall or gust has moved the view, retain that event as the first result. |
| Source identity | Keep every original piece number before masking, surviving paint id, actual cut or removal, worker key, district addition and any state substitution. A second shop spanning the same footprint is a conflict until resolved. |
| Missing data | No old marker, missing scan, unloaded actor, blank image, timed-out query, held test input or out-of-range view can silently count as passed. Keep a reason and the retry beside it. |

### Repeat the photographs

The [32 leads](approaches.csv) take the largest local group of linked samples beyond the street outline for each owner. The last eight greedily pick large exterior groups more than 75 m apart in three dimensions. In each group the floor point is the measured sample nearest the gap centroid. Add 5 cm to Y, aim towards the horizontal origin rounded to the nearest 15°, pitch −8°, zoom 1.15, and settle for 1.6 seconds using the game’s over-the-shoulder kit. Keep the resulting view even when it is a dead end. These starts do not guarantee an ordinary trip to the spot.

Give `site` the base URL of the local production folder serving the matching city, and `session` a unique browser session. Run one worker on the available GPU. The first command copies a private shooting kit and selects the pinned starts. Pass a new `cameras.json` instead for the new worst leads. Keep the two sets in separate folders.

```sh
kit=$(mktemp -d)
map=docs/plans/NINE-DRAGON-CITY-SAGA/v3.1/map-data.js
node tools/survey/v3.mjs gaps "$map" "$kit"
node "$kit/tools/media/shoot.mjs" list
MEDIA_SESSION="$session" node "$kit/tools/media/shoot.mjs" --url "$site/one" --out "$kit/images" --workers 1 --view d gaps/gap-riverside
```

Use the names after `field/` in the CSV without the layout suffix and extension, prefixed by `gaps/`. Repeat on `p` and `l`. Take short batches in the shared page allowance and give each batch its own output path. Measure again without capture. The early desktop batch stopped after five saved frames when the allocation ended, before it wrote the cost report. The other 27 have reported still counts. The highest recorded was 367 draws at the grate exchange and 2,574,935 triangles at First Station, in different views. The five blanks are unknown. No steady-state performance follows from these numbers.

### Require all angles

The floor search must be followed by the [surface, bin and camera pipeline](../v3/evidence/survey.md). Rebuild desktop and touch shapes independently. Keep portrait and landscape reviews separate. The earlier survey found different exposed bins on the two tiers. At a minimum record the following for each newly affected surface or action.

| Pass | Acquisition | Find the failure |
| --- | --- | --- |
| Fixed eye | Use the existing ten-direction kit, eight bearings plus up and down, on both sides, then look along the seam at grazing incidence. Acquire bright, dusk, rain, local night and power-out states where distinct. | Missing faces, open seams, simplified phone work, floating joints, window light through walls. Generate additional oblique angles from every uncovered triangle group. |
| Body | Start on actual support. Idle, rotate a full turn each way, reverse, back against the wall and push forward. Enter by the familiar route, by the other door and on a late return. | Shoulder clip, lost player, invisible wall, impossible hand height, threshold, leg or stock passing through the lens. |
| Flight | Stand at the most awkward take-off. Jump and turn back, climb and let go, grapple late, open the umbrella early and late, land short. Fly the full-height diagnostic sweep separately. | Exposed caps, disappearing neighbours, unsupported steps, a different room or door across distance changes. Verify the first reachable recovery. |
| Rolling image | Record the complete turn and take-off, maximum speed, a reversal at every streaming boundary, the first frame after a cold load, camera squeeze and release. Pause at the ugliest transition and the preceding frames. | A single flash of sky or a prop that pops through the hero can hide between excellent stills. |
| Transit | Ride inside and watch from an opposite sill, station underneath, moving shadow and empty endpoint. Reverse or leave one stop early. | A car without passengers, missing underside, lit but unreachable floor, riders lagging behind the cabin or an invented train route. |
| Interruption | Start, ignore, help halfway, break away, blackout, defeat, leave and reload. Observe the host, receiver, bystander and route, then finish once and return. | Two payments, vanished goods, unreachable prompt, idle worker, wrong recipient, dead window or objective surviving a story loss. |
| Device | Carry original and upgraded saves through all layouts. Rotate in a doorway, on a moving carriage and at a choice. Interrupt a fetch and return through the old opening. | Camera on wrong side of wall, masks stuck, memory overlap, competing prompts and uneven presentation. |

A fixed turn every metre still misses angles. Build a visibility record per surviving face or equivalent continuous surface patch, side, level of detail, state and tier. For every unobserved front, return or underside, put the next camera just off the surface along the normal, try the nearest legal player eye and repeat from both tangents. Follow the boundary to a real place the game camera can reach. Where the projecting surface or a moving target occludes the view, repeat when it opens. Reflections and cast shadows count as exposure. A free camera helps identify the cause. It cannot sign off the player’s view.

**Keep the work finite and honest.** Begin with the [survey’s view dependencies](../v3/evidence/survey.md#make-and-validate-a-review). Choose the next real turn that reveals the most still-unseen surface for its cost. Give priority to seams, new openings, moving pieces, phone failures, the weakest recent review and unexpected user routes. Carry along a saved random selection of apparently clean views and one reviewer-chosen turn. The optimisation only changes the order. Every remaining visible patch still needs review, and an unresolved patch stays open.

## Decide what stays open

Keep one row per address, side, stage of the story, tier and test, with a link to the matching source and the person responsible for reviewing it. Use the existing [review ledger](../../../../tools/survey/v3/ledger.mjs) for the detailed survey. The map export is a work list you can carry to a walk. It has no power to grant an art pass. A fixed source, proven geometry, demonstrated play and accepted appearance answer four different questions.

| Record | Carry forward | What reopens it |
| --- | --- | --- |
| A building | Physical group and additions, storey spans, apertures, rooms, owner, corner, construction, occupancy by shift, night and distance variants, cut masks. | A wall edit, new sight line, changed light, door use, wetness, material variant, schedule or clip. Include the rooms immediately above and below. |
| A joint | Both real neighbours, load, sill and clearance, receiving side, before and after state, cancellation and return. | Either end moves or retires. Revisit the reverse, adjacent landings, nearest choice, item and action range. |
| A public street | Approaches, courtesy positions, trade route, two ways out where available, possible encounter and empty state. | Any changed actor, path, prompt, event timing, unlock, save migration or incoming goods. Replay ignored, failed, repaired and successful nights. |
| A moving view | Source and destination, moving body, clock phase, swept bounds, backdrop and occluders, camera and possible dismounts. | New geometry, new worker cell, lens, draw order, material, weather, animation or streaming decision. Invalidate the path between capture points too. |
| An apparently sealed surface | Seal and bounding surfaces, tested states, nearest legal observer, ray or collision evidence, reference to its visible neighbour. | A cut, fall, new move, camera change, different direction of light, reflection or lowered neighbour. A sealed room can have a very visible roof. |
| Frame and memory | Candidate, assets, build settings, device, thermal state, start or save, pace, resolution, traces and route population. | Any changed renderer, content residency, crowd load, resolution, effects, decoding or device. Repeat both cold and warm against the same baseline. |

If dependencies are missing, reopen the larger surrounding group until the smaller dependency can be established. Measure the number of stale and open rows explicitly. A changed shared painter can affect the entire city. Regenerate its membership before reusing the earlier inspection. Recompute denominators when anything splits or disappears. Retain the old row with its explanation, even when every successor passes.

### A five-minute check someone else can run

1. Give an independent player an ordinary save with movement appropriate to the route. Let them decide what to follow. No builder directions. Log the first visible cue, first usable action, first meaningful change, how the player knew and where they got stuck.
2. Pair the place with the strongest **equivalent** reference. Compare the first minute and a continuous five minutes in each, same weather, camera, freedom, time and traffic. Shuffle the pictures without labels before comparing them. Let the player control the action runs from the start.
3. Record every minute individually. Ask which place they would return to, whose work they saw and what they could do with it. A busy performance and a quiet back room can both deserve a ten. Keep a direct question about the weakest physical join and the worst turn.
4. Measure the slowest interval, including a wait or a wrong turn, to a fresh cue (30 s), a usable action (90 s), and a satisfying discovery or change (300 s). Repeat after closing with quests completed and when the player refuses all jobs. The player must be allowed to keep walking.
5. Use [the five independent dimensions](../v3/REVIEW.md#make-the-best-corner-a-moving-standard). Require **place and light, physical finish, visible work, freedom of movement and meaningful discovery** each at least 9 and at least as strong as the reference on the full leg and on the weakest minute. Record the exact failing second, direction and cause. Restore, revisit both ways and keep the first result.

Run this at the scale of the [216 original legs](../v3/districts.csv), plus every newly affected approach. Include at least one continuous hour off the mission route in each district. Keep an unannounced turn, arrival from above, lower return, quiet completed visit and genuine fall in each district’s review. Take every one of the **146 lookout** sequences at its actual discovery, throughout the five-second move and back to control on each layout. Include old reveal centres and the true reward after a seat moves. Blind turns down an alley carry as much weight as a selected scenic frame.

### Keep the phone in the work

Read [the cost study](COST.md) with the [parent budgets](../v3/CITY.md#the-cost-of-a-street). Take independent recordings of the image, programmed checks and trace-only performance. Report cold, second arrival, crowd peak, cut, recovery, repeated return and the busiest sustained hour. Include a real reference phone in Safari and the weakest supported device available. Separate the emulation set. Verify supplied input and actual presentation, dropped frames, 50th, 95th and 99th percentiles, worst duration, resident and transient memory, growth after retirement, and the exact place an overrun begins.

- Start at 60 presented frames/s. Compare the tighter like-for-like ceilings of 395 draws and 2.65 M triangles on desktop, 314 and 1.075 M on phone. Check the 300 MB renderer and 700 MB page budgets separately from the 1.6 GB process peak goal. Do not add incompatible counters together.
- The matched Well lap allows at most two frames over 33 ms, no repeatable transition hitch over 50 ms and no interval of missing work. Catch refills and shader validation across device tiers. Recheck the real mission view with opponents, prompts and shoulder motion.
- A known regression earns a repair, an attribution and a measured repeat. If the new finish is the cause, back out the expensive representation at the affected distance, preserve collision, action, story and identity, and try a cheaper construction. An older overrun also needs a fix. No credit for hiding a resident, shortening the view until the issue leaves the frame, or stopping a test before the bad turn.

## Release and archive

Maintain **separate counts** for assigned, implemented, built, player-tested, independently accepted, reopened and unmeasured. Publish denominators for each territory, both tiers, common painters, private homes, public addresses, exterior seams, unresolved air and visible sides. Report the worst district and the number of entirely unreviewed sections next to any aggregate. Never calculate readiness by dividing painted area by hours spent, volume owned or the number of plans written.

Keep the original [56-line review](../v3/REVIEW.md#the-release-decision). Two fresh independent players must each record every mark. For each player average criteria within each group, then take the mean of the six group means. Each group and the overall score must reach 9.00 unrounded, every item at least 8, with G4, W1, W9, W10, W11, M1, M9 and P3 all at least 9. Apply the additional local tests above. Neither reviewer can make up the other’s shortfall.

Before archive, reproduce both endings and the post-game on earned saves, verify all thirteen launch repairs, quests and peaceful routes, listen on the actual devices and recheck the final named build. A veto includes any repeatable missing street, unreturnable ordinary landing, critical camera obstruction, broken input, blocked turn-in, duplicate payment, lost save, visible placeholder, open ownership gap or unresolved hardware result. Keep a test failure with its repair. Mark independent and real-device checks as pending unless they actually happened.

The archive index should resolve directly to the exact candidate, asset list, survey tools and inputs, checked tables, comparison imagery, play traces, identified device evidence, independent score sheets, defects and retests. Check a fresh copy without the development cache. Keep development photographs available as the old view. **No statement of 9/10 or complete city coverage precedes that evidence.**
