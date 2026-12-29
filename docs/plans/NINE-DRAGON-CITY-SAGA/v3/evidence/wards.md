# White Wards · The Number on the Chair

[Trade brief](../TRADES.md#15--white-wards) · [Original queue](../../../../../src/districts/white-wards/zone.ts) · [Orders](../../../../../src/zone/neighbourhood/white-wards/work.ts) · [Walk](../../../../../tools/v3/wards.mjs)

From the travel stop, walk up past the tea and the rack until you reach the two women sitting on the bench. Sixty-two is still there. Look across at the hollow. There is another sixty-two on a chair and another on the line, already a door uphill.

## What to try

* At the seated woman ask about the two chairs, then leave. Check the log. Ask again and take the duplicate from the rail. Hold the button away from the arch and Oi-yan takes the chair back. Lift it again, follow the red line up five steps and stop on the inside of the big arch. Hold still to set the chair down. Look back at the woman. One of her slips has already made the next turn.
* Opposite the eye, work the return crank on the out-breath. The catch keeps each short pull while you let the line slacken. A single hold across a full breath works from any phase. Move to leave. Down by the first door a switch on the rail lets the lights stay steady. The setting lasts for the page and also follows reduced motion on entry. The valves, cloth, hands, steam, click and captions keep the clinic’s [shared 2.4-second beat](../../../../../src/kit/breath.ts).
* Take the service ticket to Hum Street, the shop after the food stall. The little rack at the far end of the counter contains either a long spool or three pairs of folding feet. Fit the spool by the eye and watch a marked slip come back down to the lower clinic. Or climb one turn each to the bone setter, tooth and foot. A player returning to the same street can see the three seats by the rail. Ask the woman what her boy does now.
* **Five Steps at a Time** starts after the fitting. A second chair goes two turns. Rest on the middle landing and come back to carry the last leg. The next shift, at least 720 city seconds later, starts along the same curve with a different destination.
* **The Unclaimed Sheet** starts at Tip’s board. Read two short stitches and a long one. Below the pump hall at the red wheel, try a plate the wrong way around, then reverse the seam. Move right to flatten the new tag. Bring the folded linen back to the warm seat below the travel stop.
* On the wet towel there is a second, backwards tag. Follow it back up to the old siding. The existing parcel behind the pumps must be opened before the hand bell will lift. It keeps its original find ID and reward. The bell and the climb pay nothing.
* At the crown follow the paper clips around the back of the three existing boxes. Hold jump for a little longer on the third box. The highest one puts the back of a sign at eye level. Turn towards the open centre and look down the spiral.

## People and hours

[Oi-yan](../../../../../src/zone/neighbourhood/white-wards/crew.ts) works from 06 to 22, following the moving clip between the patient and the foot sign. She carries an unnumbered spare up and down the five rises, resting at the four landings between them. At the two nearest the arch one hand takes the paper and the other rests against the rail. At night her sleeve is tucked away. Tip is an apprentice to the existing sheet washer. From 05 until the last trip she presses at door −26, pushes the loaded trolley 32 turns up to door 6 and returns empty. Chun starts at 07, visits the three valves, takes lunch at the warm room and rides the empty trolley down on the last run with a spool in his lap. The three guests share the existing crowd budget. A local [repair cut](../../../../../src/zone/supply/orders.ts) puts them at the manual bags in bay 4. The campaign’s actual light switches take priority and clear the extra hands.

The position of the idle duplicate reflects progress in Number sixty-one. The sitter, the washer’s four original shifts, care order, the contract, the bag exercise, the campaign and the supply records keep their owners. The service cabinet spans only 22.03–22.60 m along the meter counter, entirely behind its front. No new solid, light, personal inventory field or private save. Ward meshes and guests retire with [the nearby street](../../../../../src/zone/neighbourhood/nearby.ts), and the manual actions belong only to the occupied district.

## Builder checks

Production starts at `7e8bfa968c05ac73e71bc373c00b6194492e98ae` including the scoped White Wards changes up to that point. The [LOOK receipt](../../../../LOOK.md) preceded art. An initial pass found that the first version of winding took the movement stick. Free walking restored an immediate way to leave. Sampling a full day also caught Chun briefly pointing at the intermediate door. He now walks past it. The first stop on the crown sat 3 cm from the contract board. It moved to the other side of the first box, 1.69 m from the board and 6.8 cm from a walk sample. The 20 stops all landed within 55 cm of a floor sample at the required height, including 30 cm to the one on top of the last box.

Run the following through the city CPU slot. The 50 checks passed across eleven files on the second build, `9906380a`. With the four new patrol checks, all 54 passed across twelve files on `b42550e0b4b25809fe87626e9958f62f48889b01`. They passed again with the shorter caption in `44b19a99d2e48907621255ec4f878b5224e17263`. The scoped types were clean.

```sh
node tools/test.mjs tests/v3/wards*.test.ts tests/v3/neighbourhood.test.ts tests/zone/way-out.test.ts tests/districts/white-wards*.test.ts tests/districts/ring-above*.test.ts
node tools/types.mjs src/zone/neighbourhood/white-wards/*.ts src/zone/open/wards.ts src/districts/white-wards/look.ts src/districts/ring-above/look.ts tests/v3/wards*.test.ts
```

The checks cover the real save reader and reloads for both choices, reward recovery and stale clicks, rest and repeat legs, the original queue, reversed plates, climb clearance, steady and moving light, the cut, dropping a load, retirement and a full day without duplicating a body. The [two fixture checks](../../../../../tests/v3/wards-resume.test.ts) open the original after-M14 and finished-game saves. On the finished save the old copper repair docket survives a reload, three people take the manual bags, then the paper moves again without losing the chair job. On the after-M14 save the test supplies the existing parcel ID, confirming the bell cannot run before it or pay again afterwards. These simulation checks do not establish a new M14 playthrough.

## First attempts

* On the first build, both players declined without starting the order, accepted on the second visit, [picked the chair up](wards-first-lift.jpg), held to pause and picked it up again. On the walk under the arch both triggered the existing patrol. The desktop player stopped at (0.77, 337.78, −121.60), [the portrait player](wards-first-watch.jpg) at (0.11, 337.78, −121.64). Both fell from 208 to 118 health. The ticket stayed at the first lift and neither earned money. The five-metre notice area spans the whole flight at the inner end of the patrol. On an ordinary walk, wait for both to go back to the porch.
* [The service crossing](../../../../../src/zone/open/wards.ts) at `7805367b` moves the handoff inwards to (−1.91, 337.80, −121.44), 1.78 m from the telescope and 12 cm from a walk sample. The red line is the inside of the two flights. Oi-yan explains it at the handoff. The existing watch can let a working chair or service order cross there for up to 30 seconds. No one gets passage for a refusal or for accepting a chair without lifting it. It cannot calm an angry guard. Stop work, drop the chair, strike, take a hit, leave the steps, begin a mission or finish the job and the ordinary rule applies. The bridge, the approach and the outer 1.6 m of the street have no crossing. [Tests](../../../../../tests/v3/wards-watch.test.ts) cover the two ends of the real patrol, the limits of the strip and removing its listener.
* On the crown the first portrait player cleared the two 1.50 m jumps. A single press near the last box left him on [the second](wards-second-box.jpg), at 369.09 m. The repair is a hint about the second jump in the air. The single jump peaked at 370.54 m. The [new instruction](../../../../../src/zone/neighbourhood/white-wards/work.ts) landed at `b42550e0`. The boxes, jump height and wall contacts are unchanged.

## How to replay

Use a private local production build, the matching city film and the [input runner](../../../../../tools/v3/wards.mjs). Keep the browser, server and cleanup inside a single city GPU slot. The runner requires its own empty output folder, a private session named `nine-dragon-v3-underpass`, and emulated touch for either phone layout. It uses input events through the actual controls. It never sets the camera, position, hero, clock or reward during play. The regular starts use the public story runner at `m7.lift` with a stated initial landing. Appending `after-mission-14` on a chair route instead loads the [unchanged project fixture](../../../../../tools/saves/after-mission-14.json) on a fresh shelf and presses Continue.

```sh
node tools/v3/wards.mjs http://127.0.0.1:54104/one/ output-dir desktop return after-mission-14
```

## At the switch, the mangle and the pumps

The second production snapshot at `9906380afcbc50a684bc2793adb61dba2a8b894d` includes Oi-yan carrying her spare. The staged `m7.lift` starts used a normal level-seven character with 208 health, 25 coins and zero XP. Desktop ran at 1440 × 900. Portrait used touch emulation at 402 × 874, device pixel ratio 2.

* **Desktop, lamp.** Press E on [the rail switch](wards-steady.jpg), wait, then press E to restore the original pulse. Walk four turns uphill to [the waiting woman and the duplicate](wards-under.jpg). The switch and both prompts worked. Across 21.02 m of movement all 118 position samples were grounded. Thirteen trusted key presses, zero touches, unchanged health, empty local order book.
* **Desktop, wash.** At the wash house choose the rubbing. The 113.9 m descent reached [the three plates](wards-plates.jpg). The original pump crew noticed the run on the way down. The fight cleared after 11.85 s with no health lost. The reversed plate was still unclaimed after a wrong answer. The runner missed the next counter menu and stopped with the match prompt visible. No payment.
* **Portrait, bell.** Trace the second tag and climb from the mangle up to the pumps. After 91.17 m [the original parcel and the hint](wards-pumps-first.jpg) were both visible. The stick settled 36.2 cm from a 36 cm target. The script hadn't reached for the parcel yet. All 339 samples were grounded. No combat, no payment. This angle also exposed a drawing error. Both rails on the old siding finished 10 mm below the 25 mm tile skin of the [pump room](../../../../../src/districts/white-wards/room.ts).

[The floor correction](../../../../../src/zone/neighbourhood/white-wards/linen.ts) at `90bc5f50` beds seven sleepers in the tile, with running faces 21 mm above it. The [geometry check](../../../../../tests/v3/wards-props.test.ts) and scene tests passed 7/7. No new solid. The input walk now leaves time to reopen the counter and accepts the small thumb-stick margin before asking the player to read the tracks.


## Sixty-two comes back

The next three walks used `b42550e0b4b25809fe87626e9958f62f48889b01`, before the pump rail change. The desktop player pressed Continue on the untouched after-mission-14 shelf. He arrived at (6.30, 336.65, −122.71), level 15, about 05:16 city time. The portrait player started at the bench at dusk via the staged entrance.

* Both refused the first offer, checked the empty book, then accepted. Lift, hold to pause, lift again, [carry to the arch](wards-crossing.jpg), set down and look back. At the closest photographed holds the nearest watchman was 91 cm from the desktop player and 89 cm from the portrait player in plan. Neither watchman woke. Both players stepped away from the crank, saw the ordinary prompt return with passage off, engaged it again and held through a breath.
* **Desktop, return.** Open the journal, follow the order, descend to the post, ride to Hum Street, walk up to [Chun’s counter](wards-trade.jpg) and choose the long spool. The existing wires cross the close view of the rack here. Ride back, climb to the eye and [fit the return](wards-reel.jpg). One fitting changed 2,820 coins to 2,990 and 516 XP to 7,119. The lower line and a returning slip appeared. Passage ended. Wait for the watch to leave the steps, then [ask at the bench](wards-return.jpg). No second payment. All 1,014 sampled positions were grounded. Across 169.33 m of sampled horizontal movement excluding travel, health stayed at 617 and there was no combat.
* **Portrait, controls.** The [old winding label](wards-held.jpg) repeated the touch button’s hold instruction. The player reached the service ticket in 26 touch presses with zero key presses. All 98 samples were grounded over 12.05 m, at 208 health with no combat. The order was still open, with 25 coins and no XP. [The shorter prompt](../../../../../src/zone/neighbourhood/white-wards/chair.ts) at `44b19a99` leaves the hold instruction to the controls and preserves the 0.88 s pull.
* **Portrait, crown.** A second jump reached 372.43 m. This time the player carried past the third box onto [the adjacent roof](wards-roof.jpg) at 372.38 m. The opening is on the box, 1.72 m lower. No discovery or payment.

## The narrow way through

Production `90bc5f50be00a75a2455a8bca8d881716c3d8f18`, still using the level-seven staged starts. Three more failures with health intact and no payment.

* Desktop reached the wash counter after 114.31 m. This time [the plates reopened](wards-plates-again.jpg), but the click on the right answer left the first row highlighted and the receipt at `match`. The next walk uses S to move the highlight and E to choose.
* Portrait reached the [exposed rails](wards-siding.jpg) without a fight. The parcel remained behind the two pumps. The player caught the left corner of the 1.44 m gap at (−15.11, 323.40, −158.74). The bell kept pointing at the parcel. All 356 samples were grounded over 91.73 m.
* On desktop a second jump landed on the same high roof as on portrait. A short step back still left the player at 372.40 m, with the discovery waiting. The next walk allows more time to descend and a longer step back over the edge if needed.

## Three seats and another chair

At `44b19a99d2e48907621255ec4f878b5224e17263` both staged portrait walks passed on the actual touch controls, with 208 health and zero keyboard presses or combat.

* **Seats.** At the arch a guard passed 89 cm from the occupied landing. Let go, turn to the woman, step away from the crank, come back and [wind with the new label](wards-compact.jpg). The ticket remained unpaid. Open the journal and follow the order, ride to Hum Street and turn a little to the right. [The rack marked 62](wards-rack.jpg) sits on the far corner of the meter counter with the feet folded beneath the spool. The customer can follow the painted footprints past the meter reader.
* Ride back. The receipts advanced one door at a time, adding a seat by the bone setter at 339.68 m, the tooth at 340.64 m and [the foot at 341.59 m](wards-feet.jpg). The last hold added 90 coins and 1,035 XP. [The woman’s reply](wards-boy.jpg) mentions her boy and the new seats. The first two can be hard to pick out from the bottom behind other people and the telescope. All three remained in the scene after returning.
* **Five Steps at a Time.** Go down to the glass beds, carry one door, [rest at the queue](wards-rest.jpg), resume and [deliver to the bench](wards-round.jpg). The extra chair retired. The three fixed ones remained. The job added 27 coins and 207 XP, leaving 142 coins and 1,242 XP. Across both errands, 68 touch presses, 759 of 759 grounded samples and 212.54 m of sampled movement excluding travel.
* **Crown.** Two short taps and a longer press of 257 ms cleared the third box without overshooting it. Peak 371.23 m, landing 370.69 m. Twenty touch presses. The discovery recorded a look and no payment. [The eye on this build](wards-eave.jpg) runs into the eave and the turn towards the bench leaves the house in the way. At the time of the look Oi-yan’s spare moved from 337.75 to 338.17 m above datum. The roof hid the chair in this view.

[The new arms](../../../../../src/zone/neighbourhood/white-wards/signs.ts) at `537ad1b4` take the sign out 1.85 m from the crate and towards the open centre. The hint now describes the sustained jump. The look turns past the eave instead of into the neighbouring house. The [clearance](../../../../../tests/v3/wards-props.test.ts) and [direction](../../../../../tests/v3/wards-hands.test.ts) checks passed 9/9. The full suite passed 55/55 and the scoped types were clean.

## Costs and limits

Each row below covers the entire visible game in one playthrough. The tab observer reads the production renderer counters once per animation callback from real street entry onwards. Callback intervals include captures, crossing between districts and game pauses. The browser reports sampled JavaScript heap usage. It cannot measure the GPU’s physical memory or prove performance on a phone. A mesh listed in the extra group has passed the district and distance checks. It may still be behind a wall or outside the camera.

| Run | Frames | Calls, median / peak | Triangles, median / peak | Peak heap, GB | Callback, median / p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| First desktop, interrupted | 347 | 189 / 407 | 1,230,236 / 2,735,949 | 1.52 | 33.4 / 50.0 |
| First portrait, interrupted | 358 | 117 / 235 | 509,087 / 1,259,220 | 0.75 | 33.3 / 50.1 |
| First portrait, two boxes | 268 | 104 / 211 | 656,129 / 1,106,614 | 1.00 | 33.4 / 50.1 |
| Desktop, lamp | 208 | 203 / 413 | 1,173,794 / 2,829,876 | 2.03 | 33.4 / 50.1 |
| Desktop, first wash | 766 | 145 / 426 | 803,626 / 2,539,986 | 1.86 | 33.4 / 50.0 |
| Portrait, first bell | 574 | 98 / 241 | 480,091 / 1,617,974 | 0.86 | 33.4 / 50.1 |
| Desktop, return after M14 | 1,926 | 176 / 629 | 986,570 / 4,539,402 | 1.89 | 33.3 / 50.0 |
| Portrait, service ticket | 518 | 110 / 234 | 506,682 / 1,245,073 | 0.75 | 33.4 / 50.1 |
| Portrait, adjacent roof | 183 | 120 / 211 | 730,631 / 1,130,984 | 1.03 | 33.4 / 50.1 |
| Desktop, reopened counter | 781 | 155 / 423 | 857,565 / 2,608,846 | 1.94 | 33.4 / 50.0 |
| Portrait, pump corner | 658 | 99 / 238 | 477,512 / 1,663,725 | 0.90 | 33.4 / 50.1 |
| Desktop, adjacent roof | 191 | 194 / 401 | 1,246,209 / 2,445,324 | 1.67 | 33.4 / 50.1 |
| Portrait, seats and round | 2,117 | 126 / 371 | 673,680 / 2,267,036 | 1.19 | 33.4 / 50.1 |
| Portrait, high box | 233 | 126 / 211 | 785,356 / 1,134,344 | 1.00 | 33.4 / 50.0 |

The first two attempts had up to seven nearby ward groups with 8,472 triangles, including the crown in the same tower. No page exceptions. The optional versioned city film returned two 404 responses at each initial load. The matching `878defec-7f242b7d.city.gz` loaded with HTTP 200 in each case. These measurements leave costs above the city targets visible. A successful input route is separate from a performance sign-off.
