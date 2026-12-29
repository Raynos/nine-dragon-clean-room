# V12 · The Empty Stop

[Kitchen Line](../TRADES.md#03--kitchen-line) · [Work and clues](../../../../../src/zone/neighbourhood/kitchen-line/orders.ts) · [Control replay](../../../../../tools/v3/empty-stop.mjs)

Builder’s observations, 29 December 2026. The city lead holds independent review. These frames are the unedited local WebGPU output with the game controls in view.

## A bowl without a door

Po-ying cooks against the north side of the pier. Lower the flame, lay the strip over three stops, then choose the cord or the covered passage. Both ways end at the folding leaf at −182.51, 250.16, −3.27. Sending bowls to The Well leaves a red rim among the returns upstairs. Feeding the night porters opens the table and gives Yan a seat. Only the final choice spends the tale.

The [rail](../../../../../src/districts/kitchen-line/empty-stop-rail.ts) eases a real car to the hands at x −165.2. Its 16 seconds belong to a player at the cord. The [service](../../../../../src/zone/neighbourhood/kitchen-line/service.ts) gives up the line for M2, an interruption, departure or unload. A missed order can go to the station clock. No deck, boarding prompt or new train. The plain hoist still hangs at x −165.6.

## First live walks

The [runner](../../../../../tools/v3/empty-stop.mjs) starts a fresh local browser for each row. The `order` and `blank` runs use Continue from the shipped `all-over` save. A later row changes only the street address and facing of the save earned in the preceding run. The hook walk starts separately at the existing `m7.lift` checkpoint. These are separate legs, with no claim of one continuous walk between them.

| Layout and walk | What happened in /one/ | Retained frame |
| --- | --- | --- |
| 1440 × 900 desktop, `order` | Held left until the flame reached one bubble, chose the wrong halt, corrected it and kept `call`. 95 samples, 1,102 HP. | [Po-ying at the pier](empty-stop/counter.jpg) |
| 402 × 874 touch, `blank` | The stick lowered the flame. Tapping the clock left the slip usable. Kept `cover`. 77 samples, 1,102 HP. | The two starts used the same corner. |
| 874 × 402 touch, `climb` | Hooked the gate to y 257.03, then the roof at 269.45. Walked behind the stove to the short cord. 105 samples, 208 HP and 25 coins throughout. | [Two rings and the round lift](empty-stop/cord.jpg) |
| Desktop, `call` with `order/ticket.json` | Signalled, released the cord without spending the order, pulled again, waited and handed the bowl through. 90 samples, 1,102 HP. | [Over the lip](empty-stop/rise.jpg) · [Open sash](empty-stop/car.jpg) |
| Portrait, `covered` with `blank/ticket.json` | Tucked the cloth, walked through the gate around the round table, held at the yard window. 86 samples, 1,102 HP. | [The first steamers](empty-stop/yard.jpg) |

The first three runs used `65b9e111` with the local shifts subsequently published in `c5cf88db`. The last two used `09616d45`. Both supper saves still had 2,710 coins. On desktop the free eye before and after the pass was −164.02, 271.39, −11.57. While waiting it was −162.80, 280.45, −8.44. At the opening sash the whole frame cost 148 draws and 882,705 triangles. This is a single sampled frame. The extra landscape gate shot in that batch never started because of an empty argument in the batch wrapper.

The [first strip view](empty-stop/first-strip.jpg) failed to show the clue. At z 6.75 the wall compressed the camera arm to 0.16 m and the canvas crossed the original wire. The round lift also sat on the opposite side of the short cord from the written cue. `8a36991c` corrected the direction. `12d6a64b` moved the wire beyond both curtain lips and put the reading point at the open corner, z 3.69. The western pot keeps a separate approach.

## What the packed street checks

[Sixteen checks](../../../../../tests/v3/empty-stop-floor.test.ts) at `0f540842` use the actual body and collision world. The ticket, clock, covered passage, lids, timetable and cord are walkable in both directions. The return iron is out of reach beside the south stove. Walk east along the front of it and head diagonally towards the iron. Turning the camera alone picked a higher city hook in the first attempt. The successful run caught both gate irons and both crossings and walked back to the first scrap. The tall and wide tray paths each have 401 checks for the 0.22 m eye, the bowl, the sightline and both sills.

The [supper tests](../../../../../tests/v3/empty-stop-supper.test.ts) reopen after every handoff. The [service tests](../../../../../tests/v3/empty-stop-service.test.ts) cover leaving, losing the line and collecting once. [Lunch Line](../../../../../tests/v3/empty-stop-lunch.test.ts) uses the original three moving groups for all 24 carriers. The loaded sway fades at the ends of the shift. A stopped train, retired visit and empty night run leave the tins level.

## The two suppers and the saved window

On `9623d9b2` desktop `relay` reopened the cord supper and sent a stack upstairs. Portrait `table` reopened the covered supper and [set the extra place](empty-stop/table.jpg). Across 46 and 32 samples respectively, both wallets went from 2,710 to 2,930 coins and stayed there after asking who was sitting in. Each walk finished on the other side of the diners with 1,102 HP. Landscape touch `well` at 65.85, 211.03, −1.70 on `fb408b05` reopened the desktop relay save. The dishes loaded, the mark was readable and the wallet held at 2,930. The player hid most of the stack from this angle.

Landscape touch `resume` started from the desktop `waiting.json`. The 102 samples include taking up the cord again, a handover and return to the free eye at −164.07, 271.39, −11.56. The [first sill view](empty-stop/before-sill.jpg) exposed the unsupported paddle. `cbe37792` seated it on the crossbar. The added packed check follows 37 places along the handle at 257 moments in the rise.

## The new corner and the patrol

The [new corner](empty-stop/strip.jpg) shows how to line up the red dot. On `fb408b05` with the paddle change in the tree, desktop `order` and portrait `blank` repeated the wrong stop and both ways out. The 120 and 72 samples held 1,102 HP. On portrait a passing conversation temporarily covered the strip. The prompt remained available.

Desktop `hand` borrowed the lids, tried the wrong two teeth, then seated the broad lid. The [Company patrol](empty-stop/patrol.jpg) saw the player coming round the east side of the yard. At the second pot the fight took priority, HP fell from 1,102 to 1,050 and the run failed with the second fitting still pending. `ae297356` checked both directions round the back of the sideboard through −171.22, 250.16, −22.41 and −172.23, 250.16, −20.08. The checks exercise the actual walking body and fixed geometry. The patrol keeps its original beat and notice distance.

## Around the back and into the next train

At `f3a7635c` the desktop retry reached [the washer](empty-stop/rack.jpg) with the same `relay/served.json` and took the same three lids. Fit the crease, then go back towards the washer, around the sideboard and out past the back of the cooker. That left the patrol by the stools. The thumbprint fitted the deep pot and the two teeth fitted the narrow one. The 432 samples retained 1,102 HP. Coins went from 2,930 to 2,996 at the third seal.

Portrait `ticket` reopened `hand/quiet.json`. The teeth were gone, with [a single red bar](empty-stop/bar.jpg) in their place. Rice for someone without teeth went back to the cook. Congee and a held wrap put the next order in `call`. All 59 samples kept 2,996 coins and 1,102 HP. The [washer](../../../../../src/zone/neighbourhood/kitchen-line/washer.ts) adds seven meshes totalling 2,487 triangles before visibility tests. Only one type of service mark can show at once. [The fit test](../../../../../tests/v3/empty-stop-washer.test.ts) checks 301 positions between the two catalogue appliances, then the three marks and the return to the first.

Landscape `call` repeated the release and handover after the paddle fix. At [the sill](empty-stop/sill.jpg) the eye was −162.80, 280.95, −8.44. The crossbar, pivot, tray and attendant are visible together. Whole frame cost there was 110 draws and 481,369 triangles. The 109 samples held 1,102 HP. The free eye returned to −164.07, 271.39, −11.56. All three runs recorded zero console errors and warnings.
