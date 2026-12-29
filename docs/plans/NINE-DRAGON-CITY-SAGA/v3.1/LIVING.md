# Who left the latch open?

[Graphics remaster](../2026-12-29-codex-v3.1-graphics-PLAN.md) · [Work map](map.html) · [Opening](OPENING.md) · [Life between missions](../v3/LIFE.md) · [District route book](../v3/districts.csv) · [Review rules](../v3/REVIEW.md)

Take the back stair in West Market. A boy in stocking feet is holding the bedroom door open with his heel. His grandfather lifts the loose brass latch. Down the stair a carrier turns sideways, ducks a shoulder and shouts to the second man to wait. The bed is only going to fit one way.

Look down from the opposite roof. You can barely make out the people. One striped awning rises, then the next. A bright patch of bedding pauses at a corner, pivots and disappears under the open door. The boy’s shadow crosses the window as he jumps onto the bed.

Come back that evening. A slipper is wedged beneath the door, the lamp is lit and a blue binding has been tied round the loose latch. On a day the carriers lost the bed, a chalk number on two boards tells you to look for the porter instead.

**That is one handover from three viewpoints.** Its cause, ownership and result must survive a street turn, a lift ride, a launch from a roof and a reload. This chapter directs the next visual build. The examples are targets for the artists and gameplay team. Existing measurements and played routes are identified separately.

## Pick the worst seat first

Freeze the best minute at Dragon Gate and the five minutes around it. Pair them with the weakest minute and five-minute walk a visitor can find in each territory. Match camera height, lens, screen size, weather, traffic phase and speed. Include a wrong turn. As soon as a rival view beats the opening, keep both references. New work has to meet the stronger one at the matching scale.

Start the first comparison with these four situations.

| A place to stop | Start with the ordinary action | Walk around to the side most likely to betray the trick |
| --- | --- | --- |
| [The Meal Rail](../v3/CITY.md#the-two-cells-at-211-m), x 70–110 at y 211 | Look west from (100, 211.05, −5). Wait for a loaded shelf and one returned dish. At the worker’s end, distinguish a full load from an empty one by stance. | Drop below the rail and look up past the brake. Read the load from the angle of the cable. Ascend past the ventilator into the receiver’s room. Account for the bowl on a shelf, in a hand or in transit for the whole trip. |
| Dragon Gate into Night Market | Watch the repaired head clear the lintel, then find the little ones by the seller at the stair. A wide jaw, green crown seam and paper orange must survive the scale change. | Look down through the stair, then over the seller’s shoulder into the queue. Walk the same line with the crown unpinned. The copy rack belongs to the eaves decision. The unpinned crown belongs on Lantern Terrace. |
| West Market above Porters’ Row | Start on the reverse approach at the bend. The first warning is a grocer raising an awning to clear a bed. The next is a carrier having to turn sideways. | Slip behind the bedding. The pole should bend under the same weight as the carrier’s shoulders. Look through the back window after the family returns or walks away. Preserve the [twelve landings and family outcome](../v3/evidence/public.md). |
| Four Towers, keeper’s sling and the ward landing | Watch the brake on the service trolley, the cook awaiting a return and the travelling cage separately. The cook has a reason to wait even on a quiet day. | Descend past the cage, reverse at the bottom and cross while it is away. Check rail and rope contact at both heights. Reach the ward from below. Its cart must stand entirely on the landing. The soup lid and padded brake tell different stories. |

Use the [work map](map.html) to pick additional seats. In the [graphics snapshot](../2026-12-29-codex-v3.1-graphics-PLAN.md#how-much-city-this-really-is), 263,305 of the 1,010,130 candidate floor samples in the territories lay beyond mapped streets. Another 31,452 lay outside both. Start with these gaps inside the 24, finish all sides within each territory, then continue into the rest of the city. Work on anything visible from the current street immediately. These are stacked half-metre samples. They can lead to a roof, the back of a tank or a sealed landing. Recompute after a bake. Keep disconnected places visible from legal air routes on the inspection list.

Every such place gets a local answer to **who comes here, from where, to change what, then goes where?** At an occupied doorway show a job or a visit. At an inaccessible pipe saddle show the maintenance loop, an old rope burn and a way to lower a part. Where nobody could stand, show the wet underside, light from a neighbour, gulls flaring at a gust or a shadow with a real source. Keep a dark sleeping room quiet. An open right shoe by a mat, a cup drying upside down and a shutter pulled just clear of the blanket can do that job.

## Make the person and the job agree

### Cast the whole route

Start in [the resident day](../../../../src/residents/day.ts), [local ways](../../../../src/residents/ways.ts), [occupations](../../../../src/residents/doings.ts) and [who the district makes present](../../../../src/zone/open/people.ts). Give each recurring worker a home threshold, ordinary work, break, return and a reason to vary the trip. Use the existing face, clothes, voice, profession and story availability. Before adding anyone, check for a resident who already has the trade, route or family connection.

* **At the bench**, settle the person’s feet against the true support. Shift weight before lifting. A shoulder follows a heavy hand. Put the working hand on the tool and give the free hand a job such as holding a sleeve away from a flame. A seller takes up less space when someone passes behind. The carrier of a full pot takes a longer turn than the carrier of an empty one.
* **At the counter**, use the actual shelf height, grip surface and receiving palm. Approach, fix the gaze, take the weight, let go, then move away. Keep one copy of the parcel. At contact change its parent while preserving the world pose. A second person can touch it before the first hand lets go. Reverse the load if the handover is interrupted before the existing commitment. After commitment the receiver owns the load, including during recovery.
* **In a face**, carry the same brow, jaw, lids, hairline and distinctive wear from the street to dialogue. Look at the person until the object needs attention. Track the object briefly, then check the other hand. Put the reply on the listener’s face before turning them away. Separate the start of a breath, a blink and the opening of the jaw. Keep quiet work quiet. Leave the mouth at rest when someone else is speaking.
* **At the back**, let the knot, heel wear, shoulder patch and way of carrying identify someone from a roof. On the inward side of a shop let cooking light catch the cheek nearest the stove. On the outward side let the cool window cut the edge of the ear, nose and sleeve. A brim shades the eyes. A turn into daylight brings out the weave before it bleaches the whole coat.

Use the [motion study](MOTION.md) and [surface references](MATERIALS.md) with the existing [body](../../../../src/crowd/body.ts), [work poses](../../../../src/crowd/poses.ts), [hand props](../../../../src/crowd/things.ts), [head attachment](../../../../src/crowd/true-head.ts), [expressions](../../../../src/faces/feel.ts), [eyes](../../../../src/faces/eyes.ts) and [hair response](../../../../src/faces/sway.ts). Extend job poses and grip sockets where needed. Test short and tall workers, left and right hands, seated work, a step and a pitched support. A close face should hold through interruption, dialogue and the first step back to work.

For the first fit, target a hand within 20 mm of its handle at contact, a planted sole within 15 mm of its support and at most 25 mm of horizontal drift over a planted interval. Measure against the moving support in its own coordinates. Use actual mesh contact for a finger on a latch or a sole glimpsed against sky. A visible gap, a shoe through a step or a doubled parcel fails even inside the tolerance. Keep the contact trace and a close moving view in both directions.

### Keep the worker at every distance

[The crowd renderer](../../../../src/crowd/view.ts) already switches by apparent size using a common lens. Inspect its transitions on screen. The figures below describe its reference scale. They are starting points for captures, independent of the camera’s world distance.

| Picture height of a person | What the viewer needs | What can be made cheaper first |
| --- | --- | --- |
| Above about 190 px | A recognisable person. Eyeline, jaw, blink, hand closure, material difference between skin and cloth, a weighted stance. | Hidden layers under clothing, unseen accessories and small shadow casters behind the worker. |
| About 60–190 px | The same hair, apron cut, load, dominant hand, contact, turn and shadow. Two different people wait differently. | Fine skin shading, individual hair movement and distant expression updates. Preserve direction of attention. |
| About 29–60 px | The carrier still has a pole, two loads still hang and a person stops to help. A customer turns to make room. | Share figure geometry and clips. Carry the coat value, load outline and exact action phase across the swap. |
| Smaller, across the void or in a window | An occupied sill, door opening, light briefly blocked by a person, a tool passing from one height to another. The shift agrees with the close view. | Batch silhouettes and use the phase of the job to drive a shutter or a carrier shadow. Cull the interior hidden behind it. |

Hold the same identity and phase through a slow zoom, a fast hook, an overhead crossing and a 180° turn at each boundary. Test the reflection, floor shadow and carried item separately. The [ordinary street](../../../../src/zone/open/people.ts) currently requests 12 bodies and up to 64 figures of each look, with the far option off on phone. The [Night Market](../../../../src/night/people.ts) requests 16 bodies and up to 72 figures of each look. Verify which view owns a person before spending a budget. Preserve the main worker, receiver and anyone touching the hero first. On phone the far shift can be read in the moving shelter and load even where the distant person has no detailed body.

## Twenty-four ways to recognise a place without a label

Give the nearest pair of hands one specific task and put its consequence where the player can see it from a different direction. The location on the right is a second inspection, often a different district. Use the matching story branch. During a mission closure keep the existing public alternative. Every row also needs an ordinary day after the job is over.

### [Opening walk](../v3/OPENING.md)

| Territory | Read at arm’s length | Reverse the view |
| --- | --- | --- |
| 01 · Dragon Gate | Sing palms the jaw hinge, waits for the crown shadow to clear the band, then releases it. The rear bearer ducks a beat later. | From inside the temple see the unpinned crown go to teaching. From the market stair see children press paper oranges into the eaves copies. |
| 14 · Night Market | In daylight the hooked seam changes colour. Two straight stitches stay white. Wai-ling keeps her wet thumb off the clean sleeve. | Behind the awnings read patchwork and cancelled tally slips. On the other branch inspect the same hook on the pockets of cheap aprons in Kitchen Line. |
| 07 · The Well | A child reaches for a bag a floor too early. The hand at the old window now points down the ring. | From the opposite curve follow the shared bell hammer or a single return cord. The corresponding hammer or flags are fitted to a meter on Hum Street. |
| 06 · Hum Street | A vibrating vane, the radio dial and the apprentice’s tapping finger fall in and out of time. The speaker keeps moving after the plug comes out. | Look under the bridge to find the private pair. For the public lesson see a listener on the stair repeat the pattern on a market repair strip. |
| 19 · Four Towers | Yeung checks a single spoon against the service ledger. Yau sets the rear wheels across a riser before lifting. | From the outer service ledge count occupied seats at the long table or watch the trolley stop quietly. In White Wards find the late pot or folded pads. |
| 23 · Engine Row | A spare cup stays dry until the wrong blade stalls. The fitter watches the meniscus before releasing the pin. | Drop past the blade shadow. A loose sample catches on its final stitch in Sail Yard. A balanced pair lifts a red parcel between two cords at Kite Makers. |

### [Trades and crossings](../v3/TRADES.md)

| Territory | Read at arm’s length | Reverse the view |
| --- | --- | --- |
| 02 · West Market | The porter quietly adds a pebble to the empty basket. A second weighing exposes the bad tare. | Crouch behind the scale. The brass table brings witnesses, or a low-house shutter opens for fair weights. Marked baskets reappear up the line. |
| 03 · Kitchen Line | Po-ying wipes the lid rim. Yan braces a stack against his ribs when the train has no open door. | From the dam-facing roof follow bowls through alternating windows, or see aprons come off at the communal table beneath the trestle. |
| 24 · Station Road | Kai holds two torn stubs together against the light. The punch hole passes through both halves. | Across the track see relatives at the waiting hatch or the seat released to a clinic worker. A late radio or folded programme reaches Hum Street. |
| 04 · Red Door | One mouth rehearses while scissors trim the scenery. Behind the flats the listener starts laughing before the gesture lands. | Keep the hidden room private. After the move find the trick repeated at the lower workroom, then a screen or row of lids at Station Road. |
| 21 · New Tower | Yuen sets a hinge on the exterior sample, ducks under the leaf and sweeps its arc in chalk for someone carrying a parcel. | Come along the back of the crossing. A spare seat chart lies on a folding table, or parcels rest on a shelf. Inspect the locked threshold in the early story. |
| 15 · White Wards | Oi-yan holds two matching numbers apart. The queue folds round a chair while the volunteer catches their breath. | Look down the spiral. A moving ticket line or three rest chairs changes its rhythm. Follow the spool or folding feet back to Hum Street. Preserve the clinical order. |

### [River and roofs](../v3/RIVER.md)

| Territory | Read at arm’s length | Reverse the view |
| --- | --- | --- |
| 05 · Drowned Market | Half a sandal is dry. One upright answers the tap with a second ring of bubbles. | From the waterline find someone speaking into a pipe beneath the floor, or a buoyed sign that rises with the shared stand. |
| 10 · Riverside | A potter releases a tile with the dull side up so the letter stays dry. The eddy turns it beneath the arch. | Look back from between the masts. There is a string of tile pictures or a gallery above the waterline. A child on Coffin Row has copied the view. |
| 08 · Coffin Row | Every third board is padded. One suspended spoon barely moves as a night worker goes home. | From a consenting mender’s rear door follow the quiet route by bell pulls or see the long route pause at a working tea table. |
| 09 · Temple Street | The paper folder shields one wall with a thumb. The other wall bows first. Ash reveals the crack behind the drying bench. | From above the covered arcade see the changed draught in the drying racks, or a miniature street in a shared court. Relatives unfold spare chairs below it at dusk. |
| 16 · Hanging Village | One knot is still dripping in full sun. A cloth pressed to the next beam finds the stain. | Follow the spout from below to an herb box or a covered wash trough. Sprigs or washed aprons reach a cook at the Golden Carp. |
| 22 · Goodnight Bridge | A joiner steadies a chair while an actor tests the wrong rung. A notch can be found by touch. | Approach from behind the public demonstration. See where cover will give or watch a student teach the same chair test back at the Gate. |

### [Wind and upper air](../v3/WIND.md)

| Territory | Read at arm’s length | Reverse the view |
| --- | --- | --- |
| 11 · Foundry | Ying presses a pattern in a cold bay. The returning glove has a clean thumb over the stamp. | Under the hoist find a newly usable crossing, or watch one person turn a loaded trolley. Track the bell frame or wheel to the receiving shop. |
| 12 · Black Streets | Chin takes a peg from the wrong end of a row. Through a gap in the laundry the trunk starts moving. | At the far hatch a tagged hold floats off to Riverside or the trunk sides fold into a public shelf. A pair of shoes comes back to its owner. |
| 13 · First Station | The cook changes the soup at an empty place. The wheel worker can only lift one hand at the safe stop. | From the rim see the relief sitter take the chair, or watch a basket descend on a returning rack. Preserve the reveal and the gift. |
| 17 · Sparrow Town | A worker takes down the gloves before sitting. Someone catches a hot rivet and passes the empty cone on. | From behind tomorrow’s panel find a stored eighth stool under a beam or a swinging lunch table in the newly clear passage. |
| 18 · Kite Roofs | Chee bends two ribs to the same curve. A learner pays out line slowly enough to feel the strain change. | Fly across the gap. The learner’s long tail and the timed strip at the garden gate describe different safe routes and different returns. |
| 20 · Cloud Gardens | A single dry saucer protects a chalk drawing. Repeat with a watering can before the rain starts. | Look up through the canopy that stays here or down onto the carried screen at an Engine Row lunch. Follow the folded keeper’s answer back. |

## A change a stranger can read

![West Market on a real return, with a hand on the cart and a sightline up the stair](../v3/evidence/public/cart-return.jpg)

In this [V3 return](../v3/evidence/public.md) the game tells us how much is aboard. Repeat with the interface hidden. See the load sit lower on the uphill wheel, a wheel brace go in and a helper turn to scan the next corner. A child can watch from behind the rail. Keep the wheel lane clear. At the window the family should still be able to see what happened.

Use [incident ownership and original outcomes](../../../../src/zone/public/sites.ts), [off-screen time](../../../../src/zone/public/away.ts), [recovery work](../../../../src/zone/public/returns.ts) and [receiving streets](../../../../src/zone/public/receiving.ts). Each action needs an onset, a change under the player’s hands and something left for a returning neighbour. The rows below name the visual work to add or strengthen. Preserve the current choice, deadline, account and access rules.

| Incident and witness | Look back after help | Distinguish loss from walking by | Find the repair or the witness elsewhere |
| --- | --- | --- | --- |
| Everything on the Cart · Long Step’s red shoe braces the far wheel | The bed is upstairs, the lamp behind the headboard. A hand parts the curtain. | Boards and a chalked number after a loss. A cage swinging at the foot of the market if passed. | Unboard the door or carry the bed into cover. See the blue binding on a porter’s key in Porters’ Row or Rope Street. |
| One Tap · Tin Cup passes cans across the line | A red tap, one bench and a shared awning. Watch two colours of cord go onto a single handle. | A lock and a double yoke for the climb from below, or the dividing line freshly chalked. | Break the lock or set a second draw. Follow a changed tin to Tower Lift. Keep the clinic door clear of both queues. |
| Last Boat Up · Reed minds the brake | Six hung hulls, washing and moving bowls at the third. Come in from the water and look up. | Shut flood doors, or one suspended hull and a ladder halfway up. | Return names from luggage or secure the ladder. Follow the change into Coffin Row without implying the fate of a story family. |
| The Lamp Line · Wax shields the wick with a lid | A chalk tick at every door, four people and the dog coming home. | A row of ticks that ends too soon, or burned lamps lying cold along the road. | Carry a light back or lift a damaged lamp. Check the search table at First Station. Keep the unlit gas route dark. |
| The Knot · Hook Eye holds strain with the line running through a thimble | A new lashing repeats across the houses. It pulls taut under the next load. | Four bare hooks after a safe evacuation, or a crooked door one floor down. | Follow salvaged beams or a levelled threshold to a new rope order on Gold Street. |
| Payday · Chalk marks the release above the cage | Coats on sale, coins on sills. A sleeve now hangs where a blade used to stand. | A fresh higher price pasted over an older edge, or matching new coats on every man. | Return a slip or unpick a lining. Look over the Cloud Gardens rail as well as back toward the cable. |
| Runaway · Paper Bird calls the slack | One blade upright and a small tied flag. Check the wind on cloth behind the observer too. | A bare mast, or the broken hub below the lone pine after dawn. | Tie a marker or sling the remains. Read the flag from Kite Roofs. Preserve the irreversible lever and the cost-free descent. |
| The Night Shift · Spare Coil holds the brake contact | Edge light returns, the deck clears, the hoist moves, the shift shares a meal. Read each stage from the other two levels. | Carriers pair up on a dark branch, or neighbours make a lantern path while the high stall stays shut. | Test the spare feed or collect borrowed lamps. Return to the Gate. Check the market and freight approaches against one night and one deadline. |

A repair should leave both layers of history. Show the old nail holes beyond a new board or the dry rectangle beneath a moved can. Where the campaign window has closed, show the existing late task. Keep the receiver’s knowledge limited to what reached them. The [Wire regulars](../../../../src/zone/wire/regulars.ts) are residents of this city. Recognise each at a distance by a work habit and at the next visit by what they carried. Try the entire sequence with the Wire muted.

### Let the day interrupt

* During a shift change the next worker arrives early enough for a real overlap. The outgoing worker passes the tool, rubs the sore fingers and leaves by a separate visible route. An empty seat between shifts has the next worker’s folded cloth.
* In rain, water reaches exposed sleeves and tin roofs first. Show shelter by who moves, where umbrellas collapse and where the wet footprints end. Under a roof keep a delayed leak after the sky clears. In the dry version give the same investigation a local source of water.
* At high water, mooring slack, reach to the lowest basket and the usable step follow the same height. On falling water leave a drying band. In a gust show the source vane move before a sheltered sleeve. Keep the landing and the brake legible in the same shot.
* During a local power cut show loss of the matching practical lights and powered motions. Night Market switches to clipped tickets, the Hum Street mender to a winding handle. Keep daylight, unaffiliated circuits and story-owned lighting intact. At each repair a witness changes how they work. Use the [lighting plan](LIGHT.md) for the shared source, falloff and spill.

## Follow the thing, then come back empty

Keep one source of time and authority. [Local visitors](../../../../src/zone/neighbourhood/residents.ts) and [room neighbours](../../../../src/zone/rooms/street/neighbours.ts) can use the resident work cycle. [The supply timetable](../../../../src/zone/supply/timetable.ts) and [its visible crew](../../../../src/zone/supply/view.ts) own cargo. Public outcomes belong to the hero’s [street record](../../../../src/zone/street-life.ts). A renderer can read those systems. Drawing, hiding, culling, taking a picture or entering a volume must never pay a job or decide an incident.

1. At each handoff assign the visible object to the sending hand, fixed support, vehicle or receiving hand. Log the owner and supported pose before and after the transfer. Include the return trip and time spent waiting.
2. On a streamed boundary keep the outgoing carrier visible until the receiving pose is ready. If a journey uses a timed freight transfer, show the carrier put the item in its berth, the vehicle depart and a different crew unpack it at the scheduled end. On a slow load keep the shutter or old worker in place. A route with a broken path needs a corrected walk or an honest transfer.
3. During combat clear bystanders by their actual exits, leave the foreground tell visible and retain the load at the last safe support. Resume from the same state on the next valid shift. Given the same saved time, unloading the street and returning must agree with continuous observation.
4. When the player circles a room, test through glass, a second entrance and the window above. The same worker gets one body. A door, curtain and shadow must share the same movement. Keep private rooms private. Inspect both front and back using the [measured room checks](../v3/evidence/survey-rooms.md).

Walk the [five supply lines](../v3/evidence/supply.md) from the receiving end first. Follow the three-bowl puncture pattern back to Kitchen Line, a blue tie from Coffin Row back to the weighing house, a repair spool and punched docket back to Hum Street, an underside stamp back to the foundry, and a clipped sail patch back to Cloud Gardens. On the outward run change one decision at the sorting stop. Have a second observer identify the altered load with the tracker hidden.

### Land between the destinations

Use the [22 ways in both directions](../v3/CITY.md#the-twenty-two-ways). At the midpoint of **each**, leave the road by a legal jump, flight, ladder or opening. When an exit is unreachable, inspect it from the nearest legal sightline and record the obstruction. Check the street below while returning. Assign the outward view to the sending street, the reverse to the receiver and every exposed surface between them to a named owner.

| Ways | What crosses | Where to turn around |
| --- | --- | --- |
| W1–W4 | A folding parade frame, a mirrored address, a bowl of steam and a pair of quenched tongs | Duck behind the arch, the post room, the lobby grille and the scrap bucket. See who makes each exchange possible. |
| W5–W9 | A snagged crate, red wrapping, dye drips, a felt-wrapped mould and moving candle tins | Drop to water height or a lower landing. Check the underside of the lift, a sheltered hand and the moving pools under the candles. |
| W10–W13 | A screened speaker, dimming bearer lamps, a lift shadow and a flood seal | On the inward spiral follow a queue. From the floor below check the passing party, car and high-water line. |
| W14–W18 | A hooded cage, feather stencil, flour wheel, bearer’s shelf and a signal between houses | Come through the print shop, over the dam or under the shelf. See who catches the far signal when voices cannot carry. |
| W19–W22 | Shift tags, leaf tins, lift-gate tails and a polished grip change | Ride the long side past the shade crew. Fly below the return, then approach the wheel from behind the pusher. |

In the four story pockets inspect the wet wrap beneath Medicine Yard, the clasp inside the Freight Yard recess, an empty peg reflected in Hatless Street and the guide cloth in Lampless Lane by touch. Respect the closing conditions in [Play](../v3/PLAY.md). On the external roads follow a dam sack north, inspection flag east, returning frame south and bent wheel west. Show a lawful turnaround and a receiving place back in town. From direct flight check the back wall, roof drain, interiors seen through the void and the turning crew against the [height plan](HEIGHTS.md).

## How to prove the street works

### Keep a bill for the whole picture

Use [the city budgets](../v3/CITY.md#the-cost-of-a-street) for the **whole busiest frame**, including everyone outside the window. At 60 fps the frame lasts 16.67 ms. Where accounting matches, start with at most 395 draws and 2.65 million triangles on desktop and 314 draws and 1.075 million triangles on phone. Log the real render pass, backend, resolution and device. Charge carried objects, shadows, reflections, animation, uploads and the old and new resident during a handover. Never multiply the budget by the number of visible streets.

* Measure the standing crowd, then add a handover, a sudden camera reversal and a public interruption in the same shot. Log active bodies, fine bodies, figures, specks, held objects, new allocations and queue time. Compare identical routes against the frozen build. A spare millisecond on one street cannot be spent twice at a join.
* Schedule the next change for a distant job. Stagger setup by view and likely arrival. Use the existing worker and instance batches. At hand range keep continuous contact on the current worker. At distance derive the pose from city time. Test that a worker carrying a load through the frame cannot blink out when a richer face is admitted.
* Under pressure retire hidden layers, then reduce distant shading and update frequency. Keep the route, silhouettes, grip, clue, receiving hand and alternatives on both tiers. Drop upgraded head detail only where apparent size allows and protect the face already being addressed.
* Keep cold first sight separate. Alternate old and new in both orders over at least three matched pairs. Trace the warm hour with the Well, market, a blackout, a lift and a full descent. Include memory at the approach, overlap and return, worst frame, p95 and p99. Require at most two frames over 33 ms per matched Well lap and no repeatable transition over 50 ms. Label emulation. Hardware decides sustained performance.

### Put the evidence in the route book

1. **Choose a save and a view.** Record build, baked city, hero, campaign step, real hour and held hour, weather, event result, occurrence, room, route, eye position, lens, input and tier. Use the [route book](../v3/districts.csv) for the known legs. Add the actual missing floors, joins, aerial approaches and newly visible interiors. A route sample never clears an unseen wall.
2. **Film the cause.** Walk in under normal controls with no quest accepted. Stop for a work cycle, circle the worker, leave by the weaker exit and return. Repeat from above, below and through a doorway, once in daylight and once after a shift change. Try a cold arrival, a reversal on a threshold and a lift travelling back without the player. Preserve the original recording with controls and an unlabelled replay of the same action.
3. **Change one thing.** For a tale play both choices and walk past once. For public work record the warning, participation, loss, pass, win, repair and later return where available. Start with [public walks](../../../../tools/v3/public-walk.mjs), [supply checks](../../../../tools/v3/supply-play.mjs), [Wire visits](../../../../tools/v3/wire.mjs) and the [door-to-door journey](../../../../tools/v3/journey.mjs). Flag all seeded starts. Also travel the entire route under ordinary controls. In a second hero’s file the first hero’s repair must be absent.
4. **Try to break continuity.** Unload or suspend one step before contact and one step after it. Load the receiving street first. Turn a camera through the wall-side view on each level of detail. Interrupt with a fight, a held story hour, an outage, a full bag and a drop to the floor below. Check the physical item count, support, sole and hand traces, receiver, saved result and exact payment. Use [the old saves](../v3/evidence/saves.md) and [public clock checks](../../../../tests/v3/public-away.test.ts). Run the week of local transitions and the two natural days in [the life brief](../v3/LIFE.md#the-rules-underneath).
5. **Give the silent clips to someone new.** Randomise before and after. Hide the HUD, place names, captions, choice names and route notes. Ask who is doing what, what has changed, where the thing went and how a visitor can reach it. Have the observer walk to the next place and point out the evidence. Repeat with regular sound and controls, then mute the Wire. If an answer depends on the objective text, fix the scene. If the person understands but cannot act, fix access.
6. **Score the weakest stretch.** At the slower supported pace record the longest gap to a fresh local cue, an available action and a satisfying discovery or change. Include ordinary waits and wrong turns. Respect the 30, 90 and 300 second limits on fresh, missed and post-story walks. Keep the observer’s first answer, failure footage and the corrected rerun. Independent review applies the [full quality gates](../v3/REVIEW.md), including every claimed corner.

Start production with the cart, the Gate head, the Meal Rail hatch and the late trolley. A handover that fails in profile, from below, with the sound off or on a warm phone gets fixed before its technique is used in another street. Close each district only after a second person can find the after-effect by taking the long way home.
