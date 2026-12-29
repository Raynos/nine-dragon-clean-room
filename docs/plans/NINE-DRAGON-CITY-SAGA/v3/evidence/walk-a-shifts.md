# Walk A at the other end of the street

[Opening walk](../OPENING.md) · [Public shifts](public.md) · [City time and saves](saves.md) · [Probe](../../../../../tools/v3/handovers.mjs)

## What changes hands

These stops use the earlier decision in the hero’s street book. A visitor who has never started the work sees no extra counter. The recipient checks the decision before each press. A fight, a scene or walking out of reach releases the hand. A street name changing above the same floor keeps the counter in place. At a new handover the first use leaves one receipt and the next visit gets a different answer. The fruit seller keeps her existing clue. Examining the result pays nothing.

| Source | Find it again | What to try |
| --- | --- | --- |
| Dragon Gate | Night Market at the foot of the stair | Leave the head under the eaves. The children’s copies have green repairs on their crowns, moving jaws and oranges. Lai’s existing prompt owns this spot. The hall route leaves the copy rack empty. |
| Night Market | Kitchen Line by the cook's rail | After a refund, lift the roll to see six cancelled amounts. Marked seconds put three cheap aprons on the rail with a hook sewn into the pocket. |
| The Well | Meter shop on Hum Street | Ring the shared supper bell or pick out one household with the middle flag. |
| Hum Street | Night Market near the dyer | Tap the teaching strip for the hooked stitch or ask the two apprentices for their quieter way under the stalls. They give one turn at a time down the 84 steps, past the washing and west to the lift. The campaign stays selected. |
| Four Towers | White Wards on the landing by the tea counter | Try the felt brake or climb back between 18:00 and 02:00 for hot food. The daytime ticket gives the time. The cook uses the normal meal price, portion and save. |
| Engine Row | Sail Yard or Kite Makers | Pull a sample of the loose seam on the low trestle, or send a parcel up the paired line. Only one yard gets the new equipment. |

The [order checks](../../../../../tests/v3/public-orders.test.ts) take the actual choices from Dragon Gate, Night Market, The Well, Hum Street, Four Towers and Engine Row. All 12 choices pass. The tests reopen a copied save at each turn, try a stale action and allow one payment for the original work. Mechanical timing and hand positions belong to the district checks.

The service line at the Well clears the clinic. The first hundred tins stand on a slatted rack at 2.55 m. The can beside the tap descends as the other street draws water, stops with a padlock attempt and resumes at the saved can count. The shared bench turned round to the yard side, leaving the clinic door open. The hero, both queues and the toll crew still use the original floor.

A West Market or porters’ cut makes the dyer use clipped tickets and the mender wind a spare cell by hand. Their earlier equipment stays in place. These are precautions, so neither action changes an isolator, claims a phase, resets the timer or cuts power to a different district. A successful repair, the first dawn or a story that takes the lamps removes those hands.

## On the street

| Where | Evidence from the development page, city `878defec` |
| --- | --- |
| Night Market | [Little heads](public/orange-crowns.jpg) beside the real fruit seller. Both uses give the paper orange clue. [The dyer at 320 × 650](public/dyer-strip-320.jpg) keeps her answer, the action and the tracked lift in view after a touch and a reload. The arrow previously reached x 348. On both new visits it lay between x 277.54 and 310.46. The nearest part of the pointer cleared the hand by 7.55 px. |
| Hum Street | [One shared bell at 393 × 852](public/meter-393.jpg). The second touch gives the quiet-hours answer. |
| Kitchen Line | [Three seconds aprons at noon](public/seconds-aprons.jpg). Both visits keep the hook stitched to the same pocket. |
| White Wards | [Felt brake in daylight](public/trolley-brake.jpg). All four wheels rest on the landing. A different save reached the hatch at city hour 20.03. Buying wonton soup once took 995 coins to 986. After a reload, reopening the menu and closing it left 986 coins and the same meal until 1673.067 seconds of play. A second run after the counter changes kept the same nine-coin price and held the new expiry at 1673.633 seconds across the reload. |
| Wind route | [Loose edge at the sail yard](public/sail-seam.jpg). The other save gave the parcel to Kite Makers. The equipment responded on both visits. |

An arrival notice could swallow the reply and a narrow screen could lose the direction arrow. On return both should stay in view. Check the [reply timing](../../../../../tests/v3/hud-history.test.ts), [carried choices](../../../../../tests/v3/walk-a-shifts.test.ts) and [third boat](../../../../../tests/v3/public-receiving.test.ts). The old menu of either cook must refuse coins after a departure, a replacement counter, a story scene or a fight. The next working shift can sell a fresh serving. A cook whose scene cannot start leaves no loose bowl attached to the hero.

## Down to the west lift

A route across walkable floor led directly through a dining table. Moving the target to the gap still caught a keyboard player on the dyer's counter. The apprentices now ask for the east turn before calling northwards. Near those first two corners a direction stays put to within 43 cm of the turn. At the tables they aim between the occupied stools.

The [floor check](../../../../../tests/v3/public-walk-a-floors.test.ts) follows both an exact path and a player who turns the moment the direction changes. It counts the stools, table tops and seated people. The [movement check](../../../../../tests/v3/public-callers-body.test.ts) sends the player from the mark and three positions within arm’s reach. It walked four routes down and one back up on each of the two district builds with city `878defec` loaded, as well as on the local district floors. The full city case requires the downloaded city file. The [interruption checks](../../../../../tests/v3/public-callers.test.ts) reopen the save on the stair, return after a fight and wait for a cut to clear. Walking away closes the directions. The apprentices will start again on request.

On the development page I asked the pair for directions, returned through the title and asked again. The same guide stayed active. With only the current direction for a target, the keyboard walk followed all 24 turns, passed [the working vats](public/quiet-vats.jpg) and ended on the west sill at (−30.59, 211.03, 108.67). The guide cleared once, with no payment. The campaign kept the same lift. A second walk after the [HUD repair](../../../../../tests/v3/hud-guide.test.ts) ended at (−30.63, 211.03, 108.55). On that walk, [Below the beams](public/quiet-stair.jpg) cleared the tracked arrow and its distance by 59.55 px on the stair. The label fit without shifting at that camera angle. The HUD checks also put it directly over the arrow and verify the move on a crowded screen.

## Holding the emergency lantern

The old walking swing could drive the emergency glass below the floor. Both emergency crews now reach out and grip the bail. The body moves the hand, the wire hangs straight down and the recorded location of the glass stays 23 cm above the base. The lamp uses the same luminous material on both lighting tiers and adds no point light.

The [carrier check](../../../../../tests/v3/public-grip.test.ts) follows both crews through four changes of direction. It keeps the grip within 1 mm of the wire, the base above 8 cm and the glass upright. It switches to and from the distant pose and checks the hand, prop and light record are released together. Sight lines from eye height meet a solid rail first from either side. A second check uses the actual West Market bridge model. Sight lines through its upright stop at the timber. Moving two metres sideways clears the post and reveals the lantern above the top rope.

On a fresh arrival at the receiving gate, the signal began after its normal wait. On desktop and [the 874 × 402 phone layout](public/lantern-phone.jpg) the two studs led to the public scale. The game kept the next handoff, the original 1,165.567 s deadline and the tracked lift across a reload. The two devices used different controls throughout play. Each showed a single lantern on the carrier. Twelve consecutive samples per layout after reload measured no wrist slip or tilt. The base stayed at least 59.5 cm above the foot on desktop and 58.3 cm on the phone during those samples. Looking straight down the line after the reload put the player between the camera and much of the carrier. Turning 1.12 radians showed [the carrier beside the third isolator](public/lantern-profile.jpg) without moving either person. That separate run kept its 1,165.967 s deadline across the title and measured at least 62.2 cm of clearance through 12 samples.

## Across a district line

The [crossing checks](../../../../../tests/v3/public-flight.test.ts) start outside the receiving street, approach from above, descend, step across a district boundary, turn round and leave again. A point 2.5 m west of the meter belongs to the Winding Rooms floor. That wing keeps the Hum Street name on the public map. The sail yard changes to Tile Post after 8.5 m diagonally, Kitchen Line to its arm at 11.5 m and Kite Makers to Kite Roofs at 13.5 m. The nearest tested side at the ward trolley is 16 m away. At Night Market the checks include the space under the floor and the height where the starting square takes over. These are measured changes of district in space. They do not imply a player can walk through the floor or rail.

Every piece stays on its own loaded floor. It appears within 18 m on the phone or 28 m on desktop. An existing piece can remain out to 24 or 36 m respectively. Crossing to another district with the equipment still close keeps both the model and the offer. When a floor unloads, the piece leaves and a late input does nothing. A new visit recreates a single counter with the same saved receipt. The only overlapping locations are the two in Night Market. Their small crowns and teaching strip together use four meshes, 2,120 triangles, no new light and no new person.

The [spool walk](public/spool-walk.jpg) took the keyboard player from the meter to (68.06, 215.07, −150.95) on the Winding Rooms floor and back into Hum Street. Both directions used the same scene object. The distant bridge offered no bell. On returning, ringing again kept the same 184.0 s receipt, 995 coins and tracked lift. The bridge rail obscures the counter from some angles. The probe checks its identity during movement, without claiming a clear view from every point.

## Who heard about it

Two people within 4 m can exchange the report if both are visible to Ren within 7 m. A neighbour up a sloping stair may answer. A resident above a ceiling, behind a wall or already greeting someone leaves it alone. The listener turns to the person who spoke, at seat height if they are sitting. A cook who is carrying a bowl keeps it.

The same line waits an hour before anyone says it again. If the citywide lines have already played, a resident with time to talk can still tell a different part of the story from this street. After a successful move West Market remembers a sore shoulder. The Kitchen Line cook saves two bowls for the porters. A neighbour on Rope Street remembers how the bed took up the whole second turn. The first missed cart and its repair travel separately. A reply about the repair stays quiet until the second report arrives.

The [local replies](../../../../../src/zone/public/neighbours.ts) cover 24 territories and four stops with their own words. The [tests](../../../../../tests/v3/public-neighbours.test.ts) check 112 distinct lines for help, loss, passing by and repair, including the sender of each outage and a greeting that starts while a reply is queued. A stopped reply leaves the original report heard.

## Repeating the checks

A grouped run on 29 December exercised 479 checks in 55 files with both city builds available. It covered all six completed sending books, the [public shifts](public.md), off-screen clocks and saves, the carrier, the revised west-lift directions, news, menu ownership, Street Wire, touch controls and the campaign gates.

```sh
node tools/test.mjs --minutes 4 tests/v3/public-*.test.ts tests/v3/save-events.test.ts \
  tests/districts/on-the-cart.test.ts tests/districts/one-tap.test.ts tests/zone/big-events.test.ts \
  tests/zone/happens.test.ts tests/zone/power.test.ts tests/zone/cut.test.ts tests/districts/west-market.test.ts \
  tests/zone/early.test.ts tests/districts/four-towers-leaps.test.ts tests/news/news.test.ts \
  tests/v3/wire-*.test.ts tests/zone/nameless.test.ts tests/zone/way-out.test.ts tests/v3/walk-a-shifts.test.ts \
  tests/v3/hud-*.test.ts tests/mmo/off-thumbs.test.ts tests/mmo/aside.test.ts tests/v3/bell.test.ts \
  tests/zone/news.test.ts tests/zone/people.test.ts tests/zone/quarrel.test.ts tests/v3/minute-scene.test.ts
```

Start a local development page on an unused port. Each probe uses the free `nine-dragon-v3-save` profile and a fresh output directory. It gives a copy of the game after the sixth mission one recorded choice and a starting position before boot. From Play onward it uses the visible action with a keyboard or touch, takes a picture of the response, reloads, and uses the action again. These are direct checks at the receiving stops. They do not stand in for walking every sending story or the hour-long district reviews.

```sh
node tools/v3/handovers.mjs http://localhost:54195/one/ /tmp/ndc-bell meter --portrait
node tools/v3/handovers.mjs http://localhost:54195/one/ /tmp/ndc-spools meter --cross
node tools/v3/handovers.mjs http://localhost:54195/one/ /tmp/ndc-strip dyer --small
node tools/v3/handovers.mjs http://localhost:54195/one/ /tmp/ndc-ward ward
node tools/v3/handovers.mjs http://localhost:54195/one/ /tmp/ndc-quiet quiet
node tools/v3/public-walk.mjs http://localhost:54195/one/ /tmp/ndc-lamp market --lantern --profile
node tools/v3/public-walk.mjs http://localhost:54195/one/ /tmp/ndc-lamp-phone market --lantern --phone
```

Other positions are `dragon`, `till`, `soup`, `seam` and `kite`. Use `--day` for noon. Soup needs the night shift. The city clock remains live and the tracked story should remain at the lift. The script saves each picture and a diagnostic record in the selected directory.
