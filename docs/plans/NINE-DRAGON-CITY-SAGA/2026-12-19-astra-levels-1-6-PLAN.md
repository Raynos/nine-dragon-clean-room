# Dead Drop · The complete level 1–6 slice

> **State:** in progress, 2026-12-21: All eight missions, both endings and the return trip are playable. Recheck combat, camera handoffs and the train in a fresh run. Expansion waits for player review.

19 December 2026 · [City plan](2026-12-19-astra-city-megabuild-master-PLAN.md) · [Graphics Maxx](2026-12-19-astra-graphics-maxx-PLAN.md) · [Review sheet](../../v2/astra/REVIEW-MATRIX.md) · [All plans](../README.md)

[Current playable build, route notes and open checks](../../v2/astra/BUILD.md) · 20 December 2026

**Playtest update · 21 December.** Walking, climbing and landing are open in every built district from arrival. Gates below apply to story, train service and named entrances. See [project status](../../../project/README.md) for implementation evidence and the remaining work.

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| DD1 | Open all six districts to walking, climbing and landing from arrival | Done | `97b45ff8`, `e75ad901` and `dbb98f40`. Story triggers, rail service and secured rooms keep their own conditions. |
| DD2 | Make the eight missions and both endings playable through the return | Done | [Campaign routes](../../v2/astra/PHYSICS.md) and [return play](../../v2/astra/RETURN.md) |
| DD3 | Ship the district stories, 24 contracts and both optional dungeons | Done | [Playable content](../../v2/astra/BUILD.md#whats-ready-for-a-player) and [first detours](../../v2/astra/EXPLORATION.md) |
| DD4 | Cover level six with guaranteed story rewards | Done | [Mission exits](../../v2/astra/PROGRESSION.md#eight-mission-exits) |
| DD5 | Record the 823 scripted lines | Done | [Audio checks](../../v2/astra/AUDIO.md). Listen for mistimed dialogue during the next run. |
| DD6 | Hold the 9:40 on the platform if the courier leaves during the fight | Done | `49c51524` · [carriage tests](../../../tests/chapter/carriage.test.ts) |
| DD7 | Catch missed landings below the last street | Done | `56c69f98` · [recovery tests](../../../tests/chapter/recovery.test.ts) |
| DD8 | Reboard in combat and verify normal service afterwards | Open | Leave during the platform fight, return to the cab and ride again after the quest. |
| DD9 | Reproduce the held hand during attacks and aim changes | Open | [Input sequence to try](../../../NEXT.md#combat-lighting-and-character-art). Check both Hawk conversations, including skip and resume. |
| DD10 | Judge Red Mask’s tells during the blackout | Open | [Operating theatre comparison](../../v2/astra/BUILD.md#after-the-player-review). Follow the footsteps and switch the light from the floor. |
| DD11 | Time fresh story and optional runs with the dialogue playing | Open | [Both routes](../../v2/astra/REVIEW-MATRIX.md#the-two-progression-runs). Log interruptions, missed cues and the first wrong turn. |
| DD12 | Complete the independent review and level-six playtest | Open | [Review procedure](../../v2/astra/REVIEW-MATRIX.md#how-to-collect-a-round) and the [production checklist](#production-checklist). |

**What Jake should be able to do at playtest.** Start fresh, leave Shan almost immediately, spend a whole session getting lost in Dragon Gate Square, come back and still understand the delivery. Or go straight through eight fully voiced missions, take a real train, beat three bosses, reach level six without grinding and see a proper ending to this chapter. Both runs deserve the same finish.

See the [eight-room comparison](../../v2/astra/EIGHT-ROOMS.md) for the source and test behind each decision about the HUD, crowd, camera, combat and progression.

The world, immediate freedom within the Square, quiet friendship, martial arts, voice coverage and stop at six are agreed. Specific names, timings, rewards, scene beats and optional routes below are the production draft. Replace a weak idea with a stronger one that serves the same purpose. Ask before reducing scope. None of these tables means the replacement content is already in the game.

## The first thing to build to completion

Begin with [one walkable street](2026-12-19-astra-graphics-maxx-PLAN.md), then finish the **whole first district**. The street proves rendering and movement. The district proves the game. No other district enters full production until the Square is good enough to keep.

### The first wrong turn

1. **Wake up the city.** A ripple in a bowl of rainwater, a shadow crossing three shopfronts, the train's wheels directly above. Shan crosses the reflection. Brief tilt to the occupied bridges, then settle into the playable camera. Continue first on a returning save. Make a new game playable within ten seconds of launch, with the reveal skippable immediately.
2. **Give the player a choice they can see.** Steam and a striped awning mark the noodle counter. A worker pulls a laundry rack across the alley. Its counterweight rises beside a staircase. A radio plays the wrong half of a conversation above a shop. These are three playable invitations in one view. One objective, no modal tour.
3. **Street.** A Carp collector blocks Mei’s shutter. Intervene, vault the counter, parry his hook and launch him into a stack of empty baskets. Or pass without engaging. Mei responds to the actual outcome. A peaceful player still learns the combat controls before the first compulsory wave.
4. **Roof.** Hook the moving rack, ride the counterweight and jump to the radio. Tune by signal bars, needle and sound, with captions for every clue. Hear an eviction notice with Mei’s address. Look down through the rail and recognise the same shutter. Kick down the ladder. You now know a shortcut that will matter in the escape.
5. **Interior.** The address leads to a fuse cupboard behind Mei’s shop. A maintenance sketch and an odd pulse in the lamps reveal the Switch House. The entrance works before the bounty. A player who missed the radio can see the clue from the shop or hear it from a neighbour.
6. **Lunch when ready.** Qiao waits inside. Crossing the street or walking on the roof never triggers the shooting. Give the player a clear interaction at the table. Let them turn away, save and come back. The closed station is legible in the distance. A guarded platform and a closed maintenance connection explain why the Square is the current boundary.
7. **Return to play.** Shan knocks you under the table. Two waves, a bright kitchen door, a lift of steam and a roof ambush. The earlier ladder is an advantage. An alley stair and hook route always work. The case changes the Courier's silhouette. The station opens when the escape resolves, including on reload.

### Shan is a companion with a life here

Shan knows a cook, recognises the failed radio and stops to let a trolley through. Give the player room to look. Never put Shan in the landing spot or between the camera and a threat. Walk abreast where possible. On a climb, route Shan by stairs or a parallel hook. If separated, use a plausible off-camera entrance. Keep the player free to move. A delayed companion cannot block the table.

Use short, interruptible exchanges with remembered state. Complete or abandon the current thought after danger. Avoid repeating the start of a line after every hop. At the roof, Shan can point out where the two once slept through a train strike. At the counter, offer the better bowl and steal the first dumpling. A player should be able to describe Shan without mentioning the plot.

**Failure cases to play.** Sprint straight to Qiao, circle the building, leave during dialogue, enter the dungeon, fall mid-grapple, rotate the phone, reload on the roof, talk to Mei after Shan dies. Shan must never reappear as a living speaker after the shot. Replace pre-bounty lines with informed alternatives. Missing an optional scene cannot leave an objective detached from its giver.

## Six places that earn their own visits

Each district has a local activity you can recognise from the street, an original sound, a resident with a stake, a dangerous place and a permanent shortcut. The following is the authored content list. Use the [day paintings](../../mockups/day/) for materials and composition. Repaint any view that no longer fits the walked geometry.

### Dragon Gate Square · levels 1–2

The skyline is a train framed between two blocks of flats. Down here the sound is steel bowls, a shop bell and a radio drifting out of tune. See [the covered road](../../mockups/day/dragon-gate-square/01-covered-road.jpg) from the rack above it.

**The Names Under the Paint.** Mei has painted over an eviction mark. Follow the radio address, find the stolen notices and choose whether to broadcast the names or warn residents privately. One outcome produces a crowd at the board, the other leaves coded chalk beside doors. Both open the Switch House shortcut. The independent street event is a feeder blackout. Players can run a temporary cable to the food stalls or protect the line crew. Afterward the lights tell you which circuit was saved.

### Through-Tower Station · levels 1–2

Metal shutters chatter, a chime calls the next stop and people run before the doors open. Watch [the train arrive](../../mockups/day/through-tower-station/02-train-arrives.jpg) through a building, board, sit, stand, cross cars and ride again after the fight. Give Pang a cab, a driver, passengers, working leaves, wear at hand height and audible stop names.

**Last Passenger.** Pang recognises a missing passenger on the platform cameras. Trace the same carriage past three windows to discover a stowaway under a false seat. Turn off the ticket scanner or distract the inspector by running a parcel relay. Unlock a maintenance footbridge. The repeatable dispatch game routes colour-and-symbol coded crates to moving cars. A door jam becomes a timed public rescue. A miss sends the passenger to the next platform with a clear follow-up.

### West Market · levels 2–3

Goldfish tanks project light onto wet canvas. From [the ramp](../../mockups/day/west-market/02-the-ramp.jpg) you can see two approaches to Han, a butcher lowering a counterweight and a kite line that disappears overhead. Ling knows who intercepted the delivery.

**The Kite Above the Scales.** A kite-maker is selling wind readings to smugglers. Balance loaded pans to raise a stall canopy, then follow the draft to a single enclosed rooftop in the upper city. Play with the wind line to photograph the train from above. Return by canopy to the market. Keep a spool that changes the grapple trail. The wider upper city remains locked. When the fish pumps fail, players can sequence valves to save the tanks or clear the gang leaning on the owners.

### Eighteen Steps · levels 3–4

A shoe hammer ticks in the shadow under a stair. Each landing has a destination. A long descent should let you read a route before throwing yourself down it. [Look back up](../../mockups/day/eighteen-steps/08-look-back-up.jpg) and trace your path.

**The Empty Shoes.** Cobbler Fei recognises a tenant’s boots on a departing soldier. Follow scuff marks through a freight stair to locate the evicted family. Choose a discreet escape or seize their belongings in public. Repair the goods brake to open a return ride. The trolley can be braked, steered at switches and dismounted onto a hook. Time a descent through hanging delivery rings without fighting. A separate stairwell fire calls for a bucket line or a gliding rescue.

### Taiping Ward · levels 4–5

A clinic glows under stacked kitchens. A dentist’s drill cuts out. The [blackout](../../mockups/day/taiping-ward/09-blackout.jpg) leaves reflected light moving up the walls. People close curtains when the Painted Faces pass.

**Voices Below the Waterline.** A maintenance diver hears patients answering calls from an evacuated block. Pair recording fragments by floor number and echo. Divert water to expose the Flood Archive. Bring the records back to the clinic or entrust them to the families. An old pipe lift becomes a way home. During the public emergency, route battery power between operating lights and the evacuation lift. The unpowered service needs a manual solution and a visible outcome.

### Dragon Vein · levels 5–6

Colour-coded trunks cross above a warm residential row. The pressure beat grows faster near [the gauge yard](../../mockups/day/dragon-vein/08-gauge-yard.jpg). Watching steam lift a strip of cloth teaches you how to launch the umbrella before Hawk tests the same skill.

**Borrowed Heat.** A family has tapped a return line. Follow its vibration, then retime three valves to keep both the family and the district supplied. Closing the branch immediately is faster and changes who helps you in the yard. Unlock a crawlway behind the gauges. A pressure surge creates a co-operative-looking solo event. Workers hold valves while you ride updrafts to the relief wheel. Miss it and the workers move to an alternate line, with steam changing the next route.

## A real MMO layer

### Hunting grounds

Three persistent camps per district, three to six foes per camp, with a 60–90 second return after clearing. Reinforce from a visible entrance when the player has left the spawn footprint. Each district has an always-available elite and a named rare with a distinct cue, move and reward. Baseline enemy families also get recognisable rare variants. Display level and threat with text and colour. The rare’s absence never blocks a quest. Track sightings in the log and let residents tell the truth about them.

| District | Three camp locations | Resident elite | Roaming rare → tell, counter and drop |
|---|---|---|---|
| Square | Goods yard, clock roof, underdeck | Toll Collector, armoured front | Red Thread → line glints between signs, sever it to ground her, braided grip |
| Station | Parcels, maintenance pit, signal balcony | Rail Captain, shield rush | Night Porter → second whistle, dodge the phantom trolley, conductor coat |
| Market | Fish tanks, hanging scales, awning walk | Brass Butcher, cleaver feint | Glass Eel → ripples connect tanks, jump the surge, arc-bolt mod |
| Steps | Upper barricade, freight turn, bottom bridge | Stair Marshal, shield line | Bell Runner → chain rings above you, parry on landing, light boots |
| Ward | Laundry deck, theatre store, pump court | Masked Orderly, smoke screen | Pale Sister → reflection gives away her flank, break the mirror drone, lens |
| Vein | Pipe gate, valve floor, trunk span | Pressure Chief, vent hammer | Blue Rupture → pipe frosts before discharge, open bypass, heat guard |

Golden Carp brawl in pairs and use ropes. Painted Faces feint and trade positions in cover. Visors own firing lanes with shields, grenades, heavies, balcony marksmen and drones. A roaming jiangshi moves in failing mechanical hops. Break its balance, then tear the shutdown tag. A player must recognise each attack by stance and sound before reading its name.

### Two optional mini-dungeons

| | Switch House · Square | Flood Archive · Ward |
|---|---|---|
| Discover | Follow Mei’s notices or trace a flickering feeder | Locate a submerged records office through the call signs |
| Learn | Divert current from a shutter to a maintenance lift. Indicators show where it went. | Route water between two floors. Depth marks and float lines preview the change. |
| Combine | Ride the lift, hook past a fan and open the vent from above. A missed hook falls to a fenced walkback. | Drain one room to float a filing platform into the next. Find the dry return crank before committing. |
| Climax | Fight Dimming Sun, a breaker guard who charges the live rail, or sneak through vents and isolate the breaker. | Reconstruct the housing list. Optional diving drone boss telegraphs with a searchlight tracing the flooded floor. |
| Payoff | Power returns to homes, a shop opens its back door, obtain an insulated wrap. | Hear a lost voice identify a family, return the list, unlock a clinic shortcut and salvage a sonar module. |
| Return | Reset the circuit challenge separately from the residents’ power. A cleaner route earns a cosmetic. | A second water configuration reveals a hidden recording and a dry route to the boss. |

Both support mid-room save, failure, voluntary exit, immediate retry and a clearly marked path home. A full inventory, missing voice line, bypassed fight or solved puzzle cannot strand the player. Give players the information needed to solve every puzzle without sound or colour alone. These local adventures complement the later fort, restaurant and Spire.

### Repeat visits and peaceful play

- Six boards. Each offers a clear, hunt, recover and escort contract with local targets, route, time expectation and reward. A clear can use an existing camp. A hunt must offer a reliable trackable target. Recovery asks for navigation or a physical puzzle. Escorts adapt to alternate paths. Never require a random spawn or hide the player’s selected story objective.
- Six district radio signals to collect. Each unlocks a voiced vignette, a place to look for the next clue and a replay in the log. Plan one vista, one hidden interior and two physically reachable caches per district in addition to dungeon rewards. Put a landmark seen earlier in every vista. Give the last signal a payoff in the train carriage.
- One local challenge per district with a practice state, personal best and cosmetic reward. Make the rack, dispatch switches, kite, trolley, floodgate and steam vents usable outside a race. Preserve free play when a timer ends.
- Street events recur every few minutes away from active story scenes. Seed the warning in sound, lighting and crowd behaviour. Acknowledge success, failure and leaving. Remember the outcome on a return visit. Keep the sim alive behind the player without ambushing them in shops.
- People travel among home, work and shelter. Build a recognisable regular at every counter and two residents per district whose conversations change after the local event. Use crowds for commuters, porters, musicians, children with guardians and onlookers. Follow one resident for a complete routine, then follow another at a different height. A crowd that dissolves at the first turn fails.

## The main journey

This is a sample first run. The minute column includes the proposed skippable direction. Let playtests change it. Retain the sense of danger without interrupting a peaceful detour to satisfy a fight timer.

| Mission | Level | Min | Scene seconds | Play, consequence and route out |
|---|---|---:|---:|---|
| Dead Drop | 1 | 11 | 120 | Walk with Shan, optional shakedown, shooting, two waves, kitchen, roof ambush. Bounty screens activate. |
| Price on Your Arm | 1–2 | 8 | 55 | Seven hides you for a debt. Survive the yard from ground, stair and roof. Board the 9:40 and fight through the cars. Pang opens the market stop. |
| Red Pole | 2–3 | 8 | 60 | Rescue Ling by the ramp or tanks. Break Han’s stall defences. Spare or finish him. A spared Han can reopen a gate in the return run. |
| Eighteen Floors Down | 3–4 | 6 | 40 | Route around snipers and a shield wall. Ride the trolley or turn it loose. Find weight marks on emptied homes. |
| The Surgeon | 4–5 | 8 | 55 | Dr Fong tries to remove the case. Red Mask hunts through moving shafts of light. The exposed page explains the door markings. |
| Hawk | 5–6 | 8 | 60 | Climb under fire. Break the sniper's sight line, duel in steam, fight on the red pipe. Decide his fate after he names Ma. His testimony or a recovered recording informs the yard. |
| The Engineer | 6 | 5 | 70 | Ma shows the faults and her signature. A charge fires early. Protect Ling while the order copies. Use earlier repairs to choose defences. |
| Forty Thousand | 6 | 6 | 80 | Pursue Ma or open the gates. Race back through changed landmarks to the train. Broadcast the order. The choice changes the last carriage and who speaks. |

The sample sums to **60 minutes including 540 seconds of cinema**. Measure shortest story, first-time story, long detour and optional-only play separately. Start with roughly half the direct run in combat. If a quiet passage is working, leave it alone. A choice stops the cinematic clock. No deadline on Shan or optional play.

**Stop at six.** Give a chapter result, record completed choices and gear, keep a labelled pre-finale checkpoint alongside the completion save and allow revisits for playtesting. Verify the checkpoint before committing the finale transition. Defer permanent post-collapse geography until Jake has played. Do not build level seven to solve a level-six ending.

## Combat and rewards

### Three fights players can retell

- **Iron Han.** First a cleaver wind-up the size of a shop sign, then a delayed backswing. Let him smash a fruit stall and take cover away. Bait the overhead into a suspended weight or parry the delayed edge. The broken guard is visible in his shoulders. The choice happens after control of the arena is secure.
- **Red Mask.** Open with a readable silhouette under the emergency lights. During blackout, follow reflected movement, captions and a clear step sound. Reconnect lamps to limit ambush lanes. A perfect parry cracks the mask, revealing the real attacker for the last exchange. Camera and contrast must hold without target text.
- **Neon Hawk.** Show the red sight line before a shot. Break it behind pipes or close the gap. Steam vents telegraph knockback, then become launch points. On the last pipe, preserve a recoverable lower landing. His exit, death, sparing, retry and resume all have observable outcomes. Never let the boss vanish mid-fight.

Keep one active attacker through level three and two thereafter, counted across mobs, reinforcements and off-camera shooters. Refuse overlapping lethal attacks. Give offscreen warnings at least 0.6 s and heavy damage above a quarter of health at least 1.2 s. Let idle attackers reposition and react. Use grounded swing contact, 60–150 ms impact holds, directional flinches, separate parry and counter, readable stagger and a committed finisher. Test 1.25 m pairing with no knock-away and a 1.4 s end. Preserve input buffering and avoid repeat freeze on a group strike.

### Level rewards and the market

| Level | New expression | Player test |
|---|---|---|
| 1 | Jian, wrist hook, vault, launch, air follow, parry, plunge, umbrella | Cross the rack, break a guard and take a different way home |
| 2 | Arc crossbow and first cooldown, a rising cut | Shoot through a wet group, holster into a train uppercut |
| 3 | Twin blades and a hook reversal | Reverse past a shield or move through Han’s tight stalls |
| 4 | Guandao and a sweeping third skill | Throw a charging enemy into a barricade on the stairs |
| 5 | Firework launcher, ultimate charged by varied play | Light a dark lane, then clear space around Fong |
| 6 | Rail rifle and mastery of the three cooldowns plus ultimate | Counter high gunners or use the grapple to reach them |

Keep the melee camera in third person, draw ranged into first person, return to the previous shoulder on holster. Every weapon changes reach, recovery, impact sound and one interaction with the city. A falling sign must hit where its shadow and warning indicate. Test near civilians, shop stock and quest actors.

**Economy.** Prototype five equipped slots covering melee, ranged, coat, boots and module. Four grades, visible changes on the body or weapon. Earn coins, parts and drops. Sell, compare, buy food, rework gear and equip by thumb. Give the player one affordable meaningful upgrade after the first district, plus a reason to return. A first race win must not buy the entire shop. Never destroy a unique item on overflow. Use stable reward IDs and a claim box.

For each mission, add only mandatory XP to a running total, including the least rewarding choice. Grant any shortfall as mission completion XP. The minimum path must meet each next level gate without contracts, side trips, camp repeats, rare drops or purchases. Optional play earns earlier power, appearances and alternate techniques. Compare first and tenth clears for time, gold, upgrade availability and difficulty. Cap the slice at six. Preserve optional progress without silently advancing the next release.

## Direction, interface and sound

**Nine minutes of new direction.** Arrival gets 30 seconds. The noodle house and aftermath share 90 seconds interrupted by real fighting. Open on ordinary gestures, hold on Shan as Qiao falls, cut to the case reading the pulse, return control before the swing. Echo Shan’s two taps on the train glass in the finale. Stage a passenger shielding the case in mission two, Han at eye level, families on the stairs, Fong’s work lamp dying, Hawk seen through the reverse angle of the shooting, Ma demonstrating a crack with her hand and the platform choice. The [living book](https://nine-dragon-city-v2-storyboard.raynos.chatgpt.site/#cinema) carries the draft shots.

Rehearse in the actual level with final actor heights, hands, contact props and lighting. Reuse [scene timing and skip machinery](../../../src/scene/) where it passes. Replace the single old dispatch in [game scenes](../../../src/game/scenes.ts) with authored scene and cast IDs. A skip stops at the next choice. Watch, skip, pause, rotate, die and resume must converge on the same world state. Keep the eyes, hand gesture, threat and subtitles legible in portrait as well as landscape.

**Voice manifest.** Every line gets a stable ID, speaker, language, context, acting direction, branch, subtitle, recorded take, duration, mouth track, mix level and fallback. English for story, contracts, side quests and all choices. Mandarin for incidental street life and battle shouts. English subtitles throughout. Traditional Chinese signage. No Cantonese. Credit Fish Audio as agreed. Record alternate takes, listen in scene, check names and sync at close range. Audit every reachable state against shipped audio, including failed events and branches. A text fallback keeps a damaged download playable but cannot pass the release gate. Duck music during speech and preserve threat cues. Give each district a sound identifiable with eyes shut.

**Screen priorities.** A minimap is always present in normal play. Show traversable edges, enemy levels, shops, givers, transit, destination and the first stair to a different height. Full map previews a path through layers. Only the player switches the tracked quest. Keep the action readable behind one prompt, one toast, one objective. At most seven thumb controls per state, 44 px minimum, mirrored for left hand. Use contextual Cut, Counter and Finish, stable parry and evade positions, and a deliberate skill selection. Desktop gets target, health, stagger, action bar, keys, XP and a compact local chat and event log. No fake multiplayer.

Title, loading, Continue, character, bag, log, map, skills, shops, board, pause, death, settings and chapter end share glass, worn steel, brass and cinnabar. No HUD on loading. Persist captions, individual volumes, invert, sensitivity, shake, keys and quality. Backgrounding saves safely. Defeat wakes the Courier close to the encounter within 60 m and three seconds after retry, without duplicating rewards. Check an old save in a separate profile. Never silently wipe a player’s slot on migration.

## Production checklist

| Owner | First integrated result | Proof that blocks expansion |
|---|---|---|
| World | Square with stable doors, anchors, landings, shortcut and locked station | Walk every route both ways. Fall, glide and resume without reset. No marker through a wall. |
| People and scenes | Shan routes, Mei and her neighbours, Qiao, shop, bounty and aftermath | Quiet and rushed runs, no duplicate Shan, no stale line, real voiced takes, visible eye and hand contact |
| Combat | Optional shakedown, ambush, three camps, elite, rare and Switch House guard | Normal and missed parry, bypass, return, death, no offscreen chain or level lock |
| RPG | Board, hunt, radio, dungeon, event, reward loop and shopping | Complete before or after the shooting. Reload each payoff. Spend, equip, compare and see the result. |
| Graphics and controls | Live street through roof and back, shop, fight, crowd, title and camera | [Graphics Maxx gates](2026-12-19-astra-graphics-maxx-PLAN.md) and [surface checks](../../v2/POLISH.md) in all orientations, on the device for final judgement |
| Independent review | New save without hints from a builder | Trace the worst minute, fix it, replay it and the adjacent route. Retain failed evidence. |

The Square exits production only after these checks, a complete optional-first run, a no-detour run, a quiet no-combat outing before lunch, the nine-point polish review on applicable rows and Jake’s phone play. Repeat the same completeness test at the Station and every later district. Exit the slice only by the [full review procedure](../../v2/astra/REVIEW-MATRIX.md). A trailer, bot win or one good camera cannot close a failed row.
