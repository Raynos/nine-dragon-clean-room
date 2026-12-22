# Dead Drop · Playable build

21 December 2026 · [Play](https://raynos.github.io/nine-dragon-clean-room/play/) · [Field guide and city section](https://raynos.github.io/nine-dragon-clean-room/) · [Playtest journal](https://nine-dragon-field-notes.raynos.chatgpt.site/) · [Film](https://raynos.github.io/nine-dragon-clean-room/field/a-day-off.mp4)

**Current scope.** The [plans and progress tables](../../plans/README.md) track the city rebuild. [Next session](../../NEXT.md) gives the route to walk. Public traversal is open across the six playable districts. Quests still govern the train and story.

## After the player review

All 3,090 tests in 217 files passed at `e7ff9245`. The first run caught two blocked approaches to the West Market darkroom. The revised ramp support leaves both paths clear.

See the [city section and six comparisons](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-21-codex-city-structure-PLAN.md) for the station, apartments, market and streets above Dragon Vein. These additional captures come from the game in Chrome. They use test saves and controlled camera or input sequences. The desktop game and mobile WebGL layout both ran on the development machine.

**Red Mask.** During the power cut, the metering, overhead light and sky fill now drop together. Follow the marks on the floor, the remaining lamp and the switches. On leaving the room at the same height with the fight still active, the sun returned from 0.28 to 5.12 and the fill from 0.61 to 1.34 in the daytime desktop check. The [room boundary test](../../../tests/chapter/surgery.test.ts) also checks the levels above and below.

| Earlier | Revised |
| --- | --- |
| ![Earlier operating theatre during the power cut](photos/city/light-before.webp) | ![Revised operating theatre during the power cut](photos/city/light-after.webp) |

**Neon Hawk.** On the Wire now frames the helmet and breastplate together when Hawk names Ma. The new collar moves with the neck and the shoulder caps follow the arms. The check began in crossbow view, played the Courier and Hawk shots, skipped with Enter and returned to ranged play. The test covers the extra first-person arms and sight that could stay onscreen during dialogue. The original stuck hand while moving still needs an exact input sequence.

| Earlier | Revised |
| --- | --- |
| ![Earlier Neon Hawk close-up in On the Wire](photos/city/hawk-before.webp) | ![Revised Neon Hawk close-up in On the Wire](photos/city/hawk-after.webp) |

**Crossbow.** The stock, binding, latch and gloves share one mesh. The sight and string stay clear of the aiming mark. The [arsenal tests](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tests/hero/arsenal.test.ts) exercise all three variants, camera handoff, recoil and return from reload. The captures below show the same sighted stance.

| Earlier | Revised |
| --- | --- |
| ![Earlier sighted crossbow in Dragon Vein](photos/city/bow-before.webp) | ![Revised sighted crossbow in Dragon Vein](photos/city/bow-after.webp) |

## Earlier chapter evidence

The following walkthrough and measurements describe the builds named in each section.

**Start in Dragon Gate Square.** Take the red stairs before lunch. Find the rooftop set, turn the dial to 95.6 and listen. Stay for Shan’s answer. When you’re ready to start the delivery, return to Qiao. The route is yours from the first movement input. If you want to see how the city introduces itself, wait through the opening.

![Shan answers Mei’s tape on the roof while Qiao still waits for lunch.](photos/shan-roof.jpg)

## What’s ready for a player

| Plan | Built today | Further work |
|---|---|---|
| [Levels 1–6](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) | All eight main missions through both endings, six district stories, 24 contracts, two optional dungeons, three major bosses and return play. The chapter has 823 scripted voice lines. Story XP covers level six without grinding. | Polish the opening street, touch controls and the hardest camera turns. Check for interruptions and mistimed lines on a fresh run. |
| [City megabuild](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) | Six of 31 districts have playable quests. The full section establishes the skyline and 25 planned crossings. | Keep levels 7–20 on hold until Jake plays the slice. The other 25 districts still need authored routes, inhabitants and encounters. |
| [Graphics Maxx](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md) | Occupied shops, train interiors, resident faces, changing light, [rain and shelter](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-20-codex-covered-road-realism-PLAN.md) and [new Foundry props](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-20-codex-foundry-PLAN.md#what-dot-built). | Improve material wear and motion at walking distance. Reduce [phone startup time and peak memory](PHONE-STARTUP.md). |

**Ready for a first playtest.** The table counts implemented content. Playtesting and device validation have a separate job. A fresh player can tell us whether the route feels rushed or hard to read. The iOS Simulator ran the opening, a walk and a saved refresh. A sustained run on the affected iPhone is still needed to judge whether the browser reload is fixed.

The story budget is about an hour with room to listen and look around. The [desktop controller run](PHYSICS.md#1440--900-desktop-with-sound) reached the end in 26 minutes 14 seconds of game time. It knew the route. Judge the length from a new player’s run before changing payouts, inserting fights or shortening conversations.

## Play the district two ways

**A quiet crossing.** Tell Shan what you would do tomorrow. Walk by a fight without challenging the crew. Follow the radio lead, leave the street by a different route and reload on the upper walk. Shan should rejoin you without a second reward or a reset of the lunch prompt. The [opening log](EXPLORATION.md) covers the saved reply and the checkpoint by the loft.

**A busy crossing.** Try the district board, buy an upgrade, take an optional fight and return for the feeder outage. Run the cable or protect the line workers. Catch the laundry rack on the way back up. A longer trip can include the Switch House and Flood Archive, six local stories, 24 contracts, caches, hidden rooms, hunts and returning events. The district will still be there after the last choice. Keep the separate pre-finale save if you want to compare routes.

![A shower reaches Dragon Gate Square at the edge of the covered street.](photos/shower.jpg)

## Behind the second latch

Before meeting Qiao, [follow the two voices](https://nine-dragon-field-notes.raynos.chatgpt.site/#green-cord) or go looking on your own. Untie the green cord under the oolong sign. Behind the goods yard, find the matching knot under the serving ledge and turn the key. Watch the counter lift past the row of tins.

![Seven’s hatch at the back of the yard. Look for the 七 tag hanging from the bolt.](photos/tea-hatch.webp)

The first time you pour a cup, listen for who finds the good tea. Shan whispers if he’s with you. The Courier gets a different recording if you find the room later on your own.

![Bamboo steamers, a kettle and three blank score slips behind the lacquer table.](photos/tea-room.webp)

Sit down for one move of xiangqi. Choose a red piece to see where it can go. If the black general can escape, a cross marks the way out. Play in any order. The three first wins pay 3, 4 and 5 coins. Each leaves a mark on the wall and the third adds a red horse to the delivery book. You can walk out in the middle and come back to the next unsolved position.

![The legal landings of the red horse on Seven’s third board.](photos/horse.webp)

[Play the three positions and hear both readings](https://nine-dragon-field-notes.raynos.chatgpt.site/#sevens-table) in the journal. Its practice record is separate from the game. For the route and save checks, see [The Square before lunch](EXPLORATION.md).

## Two sides of a claim slip

Look for the red tag on the bell keeper’s tin. Open **Log → Finds** and turn the tin. The names on its slip belong to divers. Following the clue means going below the Square. Each of the six districts has a different pair of objects.

![The bell keeper’s tin in the open Log with its optional clue.](photos/bell.webp)

[Turn all twelve finds](https://nine-dragon-field-notes.raynos.chatgpt.site/#red-tags) or compare the old boxes and their replacements at the same camera angles. In the game, the page appears only after you collect your first object. The two finds in each district are optional and opening a clue adds no map pin.

## A walk through the market

From the fish stalls, follow the stair under the gold fish. Two tailors work on opposite sides of Cloth Way. Watch the handwheel on the left and the chalk and shears across the aisle. A porter takes the same stair you did. Let someone pass and follow them back to the market. The detail to look for is whether you can tell where people are going and what they do when they get there.

![The brocade ceiling above Cloth Way and the turn to the fish stair.](photos/cloth-way.jpg)

The [journal](https://nine-dragon-field-notes.raynos.chatgpt.site/#cloth-way) has the same view before and after. The [round trip](PERFORMANCE.md#cloth-way) measures what the crowd and stitching cost in play.

![The tailor guides a new length of teal fabric through the machine.](photos/needle.jpg)

## Three parcels and a pair of shoes

At Through-Tower Station, show Pang the ticket. Come back to ask about the Night Porter. If you want a break from fighting, look at the scales in Tower Yard. Each parcel has a shape and a colour. Two cars almost match. When you see the right car, walk up to its bay and wait for the loading light. Practice is free. Beat 42 seconds at the other desk for 17 coins and a luggage cord.

![The scales hold an amber triangle. Two cars have a load light, but only one matches the parcel.](photos/dispatch.jpg)

[Sort three parcels in the journal](https://nine-dragon-field-notes.raynos.chatgpt.site/#freight) or [check the measured run](CONTROLS.md#tower-yard). The journal keeps the clock stopped so you can study the windows.

At Eighteen Steps, turn around behind the shoe counter. Look past the handwheel to the street. A customer should be able to see the two boots Fei is working on. Take the first flight down and look back for the barber’s rotating pole. [Compare the previous shopfronts](https://nine-dragon-field-notes.raynos.chatgpt.site/#shoemaker).

![A view across Fei’s worktop to the lane, between the boot lasts and handwheel.](photos/fei.webp)

## A call in the kitchen

Fei’s recording at Herbalists’ Court sends you to the old switchboard. At the edge of the shared kitchen, listen for the double ring. Follow the amber light behind the bamboo steamers. The diver’s phone is still on its bracket. The lead coming out of the top feeds the six sockets on the right.

![The salvaged payphone and its three pairs of numbered jacks above the Ward receiver.](photos/ward-line.webp)

[Try the tuning dial and hear Wai](https://nine-dragon-field-notes.raynos.chatgpt.site/#switchboard) or [check the full in-game route](AUDIO.md#still-ringing). The journal uses the two first takes and the same five signal levels. In the game, recording earns eight coins. Leave and come back. The light stays green, the needle stays on the station and Wai will repeat the address.

## The night desk

Walk behind the shared kitchen in Taiping Ward. The inn sign hangs between the two windows. Two envelopes stick out of the mail slots. Count the keys to the right of the bell. The desk is scenery and the fighting lane stays open.

![The inn’s check-in window, with twelve letter boxes and nine tags on the brass hooks.](photos/night-desk.webp)

The key shelves and letter boxes adapt the original dimensions in Foundry’s [Returning Home pack](https://github.com/Raynos/nine-dragon-clean-room/tree/42fc87889f5a51af0fadd69b2443d25d9bd032b7/art/nine-dragon-catalogue/packs/ultra-returning-home). The [desk](../../../src/cityscape/night-desk.ts) uses the existing street mesh and materials. The two mail banks each have six doors, with the cases recessed into the wall. Each teak shelf has five hooks and three fobs. The bell and book spines fit within 18.4 cm of the wall. The desktop model uses 2,976 triangles. The phone version keeps the mail, slips and key tags in 584 triangles. The sign uses the existing atlas.

On Dentist Row, look through the glass and find the drawer pulls beside each chair. A drawing error had placed twenty cabinets 36 metres from the surgeries and their worktops 32 metres away. The [photograph pairs](https://nine-dragon-field-notes.raynos.chatgpt.site/#changes) show the pieces in the fight lane and back beside the dental chairs. The [geometry check](../../../tests/stack-ward-dentist.test.ts) measures both worktops in each of ten surgeries on both detail settings.

## Sixty metres below the Square

At Gauge Yard, look up the Dry Channel. If you came through the stair, turn back to see how far the channel fell. The brass skirting drops six metres under Valve Bridge. The last flood left a level stain across the grilles. Follow it uphill until it meets the ground.

![The work lights, grilles and drainage channels on the way back up from Gauge Yard.](photos/channel.webp)

The flock on the blue tiles marks the turn, 54 metres below the Square. Face the birds. Go left under the red pipes to Warm Row, or take the short stair on the right and double back along Pipe Gallery. Each flight climbs ten metres. [Trace both routes and compare the old wall](https://nine-dragon-field-notes.raynos.chatgpt.site/#herons).

![Three white herons above the flood line and two arrows for the return stairs.](photos/herons.webp)

The dial above the south gate reads the same pressure as Pipe Gate. Finish Borrowed Heat to open the grilles and unlock the diversion. During the fight at Ling’s copier, wait until two attackers cross the vents together. Open the diversion. Watch the dial fall, then count how long before you can do it again.

![The pressure dial over the south entrance. The diversion control is on the wet apron below.](photos/receiver.webp)

[Walk down through five levels of the city](https://nine-dragon-field-notes.raynos.chatgpt.site/#descent) or [compare the two views of the channel](https://nine-dragon-field-notes.raynos.chatgpt.site/#pressure).

## What to listen and look for

The first shower arrives after about three minutes of play. Walk under an awning, up onto the deck and back down. Rain falling on a roof stops there. From underneath you should hear the drumming overhead and the road beyond. The scene uses the same weather for drops, reflected rings, people hurrying, wet clothing and the mix. Compare the [clear street](https://raynos.github.io/nine-dragon-clean-room/play/?rain=0) with [steady rain](https://raynos.github.io/nine-dragon-clean-room/play/?rain=1). These links hold the weather for inspection.

The speech package has 823 scripted lines with two recorded takes each and timing tracks for the mouths. Fish Audio generated the performances. Listen for an interrupted line that fails to resume, a neighbour drowning out a speaker or a gesture that trails a word. The [audio report](AUDIO.md) distinguishes file coverage from the listening checks.

![Hawk’s interrogation. The Courier holds the blue sleeve above the case, then answers.](photos/blue-sleeve.jpg)

## Evidence by question

| What can go wrong? | Where to look |
|---|---|
| The delivery overwhelms exploration, a prompt steals an input or a pin leads to the wrong floor | [Square detour](EXPLORATION.md) · [Navigation](NAVIGATION.md) · [Controls and trains](CONTROLS.md) |
| A fight is unfair, a shop sells a useless upgrade or an optional grind blocks the finale | [Combat](COMBAT.md) · [XP by mission](PROGRESSION.md) · [Purse and repeat visits](RETURN.md) |
| A Continue loses a choice, a fall skips a mission or a carriage traps the player | [Browser restarts](STABILITY.md) · [Continuous collision log](PHYSICS.md) |
| A counter is washed out, an effect hides a threat or the camera stutters | [Light and combat images](LIGHTING.md) · [Frame cost and loading](PERFORMANCE.md) |
| We mistake a technical pass for player approval | [All 56 review questions](REVIEW-MATRIX.md) · [Eight comparison projects](EIGHT-ROOMS.md) · [Vertical city references](VISUAL-RESEARCH.md) |
| Old branch names or an older plan disagree with the game | [Recovery audit](RECOVERY.md) · [Zone brief](../../ZONE-DESCRIPTION.md) |

**Keep the blind review separate.** For an unaided playthrough send the game link alone. Ask afterwards where the player first chose to go, which moment cost them the most time and which district they would revisit. Use the reports to investigate failures after they have played.

## Reproduce

TypeScript and all 2,997 tests in 209 files passed on a clean archive of `dac0b8a7`. The harness found recordings for all 823 lines. The suite includes both chapter routes, the kitchen switchboard, the vent pursuit and the [camera checks under the stairs](PHYSICS.md#under-the-stairs).

The layout checker found zero faults across 27 legs, 41 rooms and 270 connections. It tested 8,454 drops onto 5,914 distinct landing cells.

Two automated Chrome runs started from a fresh save on the [public build](https://raynos.github.io/nine-dragon-clean-room/play/). One took control during the opening, found the brass key, opened the tea store, won the chariot puzzle and returned to Shan for lunch. The other watched the opening, chose fishing with Shan and tuned to 95.6. Both halves of the tape played before his reply. After a reload, **Continue** put them back together on the roof with the choice and tape retained. Qiao was still waiting.

The [playtest sheet](https://nine-dragon-field-notes.raynos.chatgpt.site/#notes) keeps notes on the device. Chrome restored both the checklist and text after a reload at 1,366 × 768, 402 × 874 and 844 × 390. At 320 × 568 with storage blocked, **Download notes** still saved the checked items, Chinese characters and line breaks.

From the repository root, use the existing pnpm install and the following checks. Browser captures require Chrome and Playwright. The individual reports give the route, revision, viewport and limitations of each measurement.

```sh
node docs/v2/stack-plan.check.mjs
pnpm exec tsc --noEmit -p tsconfig.json
pnpm test --maxWorkers=3
pnpm build
```
