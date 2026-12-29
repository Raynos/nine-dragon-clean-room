# V11 · The Missing Minute

[Four Towers brief](../OPENING.md#19--the-four-towers) · [Orders](../../../../../src/zone/neighbourhood/four-towers/orders.ts) · [Walking survey](../../../../../tools/v3/minute-feet.mjs) · [Input walk](../../../../../tools/v3/minute.mjs)

Builder observations from 29 December 2026. Gameplay landed in `8cf086c5`. The city lead owns independent review.

## Before the meal

The first order test found no Four Towers neighbourhood entry. The first touch walk found a second problem. A level-seven runner leaving the pantry on the south stair met three level-seventeen house guards. The runner started with 208 health and fell to zero on the road.

Now start at the hatch inside the green door. Take Yau’s turn, walk the soup past the hoist and let it settle at the split flags by the door and the basin. Set it on the slide between the ballroom doormen. Catch the empty one on the leather tongue. The return tray and the steward’s ledger disagree about the minute between the two recorded deliveries.

A held tray gives the player walking controls and puts both hands on the handles. Each change of velocity tips the tray. Let it settle before setting it down. Hold the same button away from a rest to pause. A fall, a fight or going four metres off the carrying route also returns the load to the last handoff, before the carrier can enter a guard camp.

![Two hands on the brass grips and the two covered bowls at the hatch, desktop](minute-tray.jpg)

The spoon print earns a [kitchen pass](../../../../../src/zone/neighbourhood/four-towers/pass.ts) at the high bridge. Keep it both ways on later shifts. The strip of road and stair is 1.82 m wide and 15.85 m long. It applies solely to the resting house guards. A strike, a shot or stepping outside the brass lines exposes the runner to their usual response. It cannot stop a fight already in progress. The hired blades and northern patrol keep their own rules.

## The two tickets

Lift the pantry ticket. Follow the steam through the kitchens to the waiting bowls. The service lift covers sixty seconds of eating. A first picture showed standing cooks from up close even when their distant figures were seated. Both now use the same stool, pose and clock. Each of the six bowls has a worn ring on its shelf. Cross by the red hem, catch the second ticket on the moving line and bring both slips to Pui’s press.

| Choice | Behind the kitchens | On another visit |
| --- | --- | --- |
| Swap the deliveries | A hinged table opens, the six bowls leave the shelf and a spare pair of sticks waits at the end. | [White Wards](../../../../../src/zone/public/shifts.ts) reads the late soup receipt. Listen for laughter on the next lift run. |
| Pad the wheels | The cart settles sooner. Four folding perches and a strip of felt appear on the landings. | Follow Yau’s four brass treads down the south stair, resting at each raised tab and again at the foot. Walk away or try again for free. |

![The staff eating behind the kitchen, with the laundry bench and the street below](minute-table.jpg)

The three crews share the ordinary crowd budget. Gardener Sze-wai tends the water, changes gloves and buys tea. Luk covers the steward’s inspections while Yeung keeps his appointment upstairs. Yau climbs with the trays, takes the folding seat, then carries the last bundle home. The blackout brings level hand lamps to the lane. The laundry list distinguishes the upright blade, bare mast, fallen hub and later repairs in Runaway.

## Work left after supper

* **The Name on the Pot** starts in the gardener’s net. Rub four lids, turn the tea stain and hang the cook’s name on the rack by the green door. A wrong name leaves the rubbings intact.
* **An Empty Return** starts between five in the evening and two in the morning. Roll the bare cart past the guard’s mirror or take a cover from the public hatch. A glint costs a pause. The next shift changes the watched bridge, receiving door and cloth on the brake. The order survives daylight. Half a city day must pass after payment before another evening order can start.
* **What the Wind Said** starts at the east bridge horn. The whispered reply under the roof and the steward’s shout at the clinic end depend on the words sent.
* **Three Clipped Corners** begins at the Mill Roofs reel. The line leads over the existing canopy climb and back through the goods lift to the last glass. Opening the original satchel first gives a lead. The staff answer only after the three clips. Repeating the greeting leaves the original find and its payment alone.

## Repeating the checks

Run the [order](../../../../../tests/v3/minute.test.ts), [hand and guard](../../../../../tests/v3/minute-hands.test.ts) and [scene](../../../../../tests/v3/minute-scene.test.ts) tests with the project runner in the CPU slot. The save cases reopen at each handoff, between choice and payment and again after payment. They exercise another hero, stale actions, both outcomes, both trolley routes on two shifts, interruptions, the earlier satchel, blackout and event repairs. The guard cases use the actual camp with the combat runner. The scene cases retire and reopen the street, checking meshes and guest lists.

The old [Four Towers inventory](../../../../../tests/districts/four-towers.test.ts) expected exactly three residents with a schedule. It failed when the three new names appeared. In `5d42a42d` the inventory checks all six by name. It still checks the original three in four places around the clock. It also checks the new shifts and who is off duty every half hour.

All 34 Minute tests ran successfully. With the two Linen Walk suites, the original Four Towers suite, the neighbourhood, receiving and way-out checks the run was 79 tests across nine files. The filtered type check reported no faults. These commands use the active team's queue wrapper in `$slot`.

```sh
"$slot" cpu node tools/test.mjs tests/v3/minute*.test.ts tests/v3/neighbourhood.test.ts tests/zone/way-out.test.ts tests/v3/public-receiving.test.ts tests/v3/survey-linen.test.ts tests/v3/survey-linen-actions.test.ts tests/districts/four-towers.test.ts
"$slot" cpu node tools/types.mjs src/zone/neighbourhood/four-towers/*.ts src/zone/open/minute.ts src/districts/{linen-walk,four-towers}/people.ts tests/v3/minute*.test.ts tests/districts/four-towers.test.ts
```

The walking survey used city `878defec` and a scratch output directory. It inspected 36 stops and 12 resident shifts. It found 201 floor samples, 82 clear segments and 136 paths, counting outbound and return paths separately. The segments include the retreat behind the laundry carts, the bridge roof, the three clips, the cook’s route and the turn around the ballroom columns. The gaps across the powered lifts and the hook flight are separate from those walks.

Use a pages reservation in the GPU slot for the entire local server and named browser lifetime. Give the input walk a local `/one/` URL, a new output folder, a route and a layout. It starts a fresh `m7.lift` character at the named approach with the prebuilt city. It records screenshots and a trace, reads the hero and receipts, and uses ordinary input for the work.

With a fresh scratch directory in `$out`, run the first command separately. Run the second inside the same GPU reservation as the local server. Use the assigned port and close that server when the walk exits.

```sh
"$slot" cpu python3 tools/ship/room.py run --gb 3 --kind types --what "V11 minute feet" -- node tools/v3/minute-feet.mjs "$out"
node tools/v3/minute.mjs http://localhost:54102/one/ "$out/press" hatch portrait
```

### Live controls

On `hatch desktop` at 1440 × 900 the player took the soup out and the empty tray back, read the ledger, used the kitchen pass, lifted the first brass ticket and opened the shutter. At the rear, the first picture showed three cooks on their seats and six waiting bowls overhead. The player then caught the second ticket, swapped the deliveries and walked back. The result was `won` with choice `table`, one `first` receipt, 25 to 115 coins and 208 health throughout. The receipt appeared at 90.950 s of city time and the return picture at 101.133 s. These times are a scripted route with known turns. A blind player still needs to find the route.

An early high apron line blocked the view back. The cloth now folds over the rail and the return picture shows the open table. At this stop the live scene reported 30 enabled Minute prop meshes with 9,171 triangles before renderer culling. This count excludes the shared cast and the existing city.

On `hatch portrait` at 402 × 874, DPR 2, the player chose the padded wheels, walked back, took Yau’s lesson and stopped at the four brass treads and the foot. The `pad` receipt at 89.350 s brought the same 25 to 115 coins. At 114.567 s, back on the road at (130.59, 330.10, −172.02), the player still had 115 coins, 208 health and full control beside the guards.

![The touch player has finished the descent beside the house guards and can still move](minute-lesson.jpg)

On the approach some tiles hid sections of the brass between the pale markers. The return picture above records that earlier height. The brass lip now stands 12 mm above the wet paving, 9 mm higher than in that picture. Its underside is buried in the tiles. The change affects only the drawing, with the same pass boundaries and walking floor.

![Two continuous brass strips meet the paving under the guards at the foot of the stair](minute-brass.jpg)

The photograph above comes from the `reel desktop` run with the raised lip. At 63.450 s both exposed edges showed between the markers, with no visible shadow gap. From the Mill Roofs the runner had taken the hoist down to the lane, done the tray round and earned the pass. The hook from the pantry stair at 65.800 s reached the canopy at 335.73 m. The player followed all three clips, jumped back to the stair at 77.050 s and walked down past the guards. The path behind the carts passed the hired blades. The goods lift took the player up to the 412 m ballroom. The original satchel changed the purse from 25 to 206. At 105.200 s the player had received the silent answer, full control, the same 206 and 208 health. The satchel and nod stayed separate. This WebGPU run reported no warnings or errors.

On the first `nod landscape` run at 874 × 402, DPR 2, the original satchel paid once. At 3.950 s the runner had 206 coins. The gesture owned both hands at 4.400 s, then released them without input by 5.383 s. After a second greeting and a walk left on the stick at 7.533 s, the runner still had 206 coins and 208 health, and no premature secret entry. The unit check measures the gesture itself at 1.25 s. A column blocked the right side of the first landscape picture near the glass.

On `rounds landscape` at 874 × 402, DPR 2, the player followed the lid rubbings and tried Pong. At 21.633 s the rack offered another try and the purse still held 25 coins. Ping paid the job once, bringing it to 52 at 22.200 s. The same player followed the brass horns on foot. The steward put out four bowls at 49.217 s. The `kept` receipt left the player at 52 coins and 208 health. WebGPU reported no warnings or errors. A Travel Stop label crossed the last temporary caption in the picture.

The browser uses touch emulation and muted audio. A real phone, listening and independent unassisted play remain separate checks. Earlier local runs reported the shared multiple-KTX2-loader warning.
