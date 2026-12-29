# Nine clean rooms, one city to judge

[Remake plan](../2026-12-29-codex-v3-remake-PLAN.md) · [City tests](CITY.md) · [Life](LIFE.md) · [Play](PLAY.md) · [Scorecard](#the-scorecard) · [Release](#the-release-decision)

## What the starting number means

[Nine Dragon's merged review](../../../REVIEW-R2.md) was made at `620d5cd` on 26 December. [Its borrow brief](../../../BORROW-R2.md) gives **6.79**, aims for a seven in each category and projects 7.25. The review displays 6.8. These are the paired current files here. There is no Round 7 pair among the nine checkouts. Treat the seven-point brief as the first repair pass. Nine is a new target, with its own evidence below.

| Round 2 | Graphics | World | MMO | Animation | UI | Polish |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Published group marks | 7.5 | 7.4 | 6.7 | 6.9 | 6.3 | 6.0 |
| V3 minimum for each independent review | 9 | 9 | 9 | 9 | 9 | 9 |

Start with five strengths. A district is recognisable by its face and height. The story changes form, ends in a real choice and respects consequence. A boss teaches a rule in the room. Side games have distinct hands and tools. The first car joins talk, hazard, movement and humour. The new problem is the quality of a minute between those moments, especially **after** the nearby prize has been taken.

UI on a real phone and steady frame rate were unscored. Audio coverage scored 6, with listening still unknown. Parts of the play evidence were staged, rescued, eased or begun later. The [old open-zone plan](../2026-12-22-opus-open-zone-PLAN.md) records important worked routes. They do not supply an uninterrupted test of the new build. Keep all three evidence classes separate, namely source inspection, staged observation and an unaided attempt.

The planning snapshot is [`049726043`](https://github.com/Raynos/nine-dragon-clean-room/tree/049726043ac62e634b1e81867733ae8253763554). The game-source change found after the reviewed tree is [the coach shader reduction](https://github.com/Raynos/nine-dragon-clean-room/commit/2f786361b7da113de932edfda9acd6ab92646f65). Give it its required cold tests. The [stopped plan](../2026-12-25-opus-v3-remaster-PLAN.md), [handoff](../../../NEXT.md#december-handoff), [look record](../../../LOOK.md), [zone brief](../../../ZONE-DESCRIPTION.md), [design tables](../../../research/v2-for-real/plan/zone.md), [story](../../../research/v2-for-real/story-v2/both-hands-bible.md), [district cards](../../../../src/districts), media references and [new field survey](CITY.md#what-the-survey-can-see) each answer a different question. When figures disagree reproduce the current behaviour and record what was measured.

## Lessons from the other eight rooms

These are the latest complete matched review and borrow pairs found locally. Scores identify the published rounds. Links are pinned to the checkout used for reading, which can be later than the game commit that the reviewer played. The code links point to specific implementation examples. A suggestion in a borrow file is a candidate to test. These comparisons are source and review work, without eight new playthroughs.

### Brasscap Mesa

[Review R3](https://github.com/Raynos/brasscap-clean-room/blob/f4f58361ea579e6916b7115f3517b8aa37d5ab65/docs/REVIEW-R3.md) · [Borrow R3](https://github.com/Raynos/brasscap-clean-room/blob/f4f58361ea579e6916b7115f3517b8aa37d5ab65/docs/BORROW-R3.md) · [daily-logic.ts](https://github.com/Raynos/brasscap-clean-room/blob/f4f58361ea579e6916b7115f3517b8aa37d5ab65/src/game/rpg/daily-logic.ts) · [chat-logic.ts](https://github.com/Raynos/brasscap-clean-room/blob/f4f58361ea579e6916b7115f3517b8aa37d5ab65/src/game/rpg/chat-logic.ts) · reviewed 5244717 · 7.21

**Keep the return leg.** Roll call, Main Street, the newspaper and roof travel give the town a centre, a memory and a time. The daily logic picks work reproducibly. The chat logic associates lines with people and responses. R3 proposes eighteen accurate, unpinned rumours, full backs and a single battle line.

**Apply.** Make Auntie Seven's the reliable home, pair a report with a changed place and use the game's played clock for work. Start with eighteen true local tips spread over low, middle and high streets. Test each from the speaker's side of the obstacle with the nearby purse already claimed. A barber on the other side of a locked door cannot be the first instruction.

### Driftwood Isle

[Review R3](https://github.com/Raynos/driftwood-clean-room/blob/933c8428647f4e7d642c550bd593413ecc6faac0/docs/REVIEW-R3.md) · [Borrow R3](https://github.com/Raynos/driftwood-clean-room/blob/933c8428647f4e7d642c550bd593413ecc6faac0/docs/BORROW-R3.md) · [happenings.ts](https://github.com/Raynos/driftwood-clean-room/blob/933c8428647f4e7d642c550bd593413ecc6faac0/src/sim/quests/happenings.ts) · reviewed a7e9b13 · 7.56

**Keep two versions of the same ground.** The tide and Dry Deep change how a player reads a place. Timed happenings can be missed. R3 proposes a working port, reachable next marks and an improved fight camera.

**Apply.** Make both Riverside walks rich. Repeat the same delivery in each direction, just before and after a release. A crate, boat or weather change must move a person, alter a route and leave a legible result. Test Last Boat Up once by arriving late and once by never going down. A lingering marker in the water is a failure.

### Mossgate Hollow

[Review R3](https://github.com/Raynos/mossgate-clean-room/blob/115c785c42b2b6782cf0e6525108a5b001fa402c/docs/REVIEW-R3.md) · [Borrow R3](https://github.com/Raynos/mossgate-clean-room/blob/115c785c42b2b6782cf0e6525108a5b001fa402c/docs/BORROW-R3.md) · [hushlesson.ts](https://github.com/Raynos/mossgate-clean-room/blob/115c785c42b2b6782cf0e6525108a5b001fa402c/src/game/hushlesson.ts) · [chat.ts](https://github.com/Raynos/mossgate-clean-room/blob/115c785c42b2b6782cf0e6525108a5b001fa402c/src/ui/chat.ts) · reviewed ae09fae · 6.94

**Keep the lesson in the material.** Light changes the waking land. A poor result against Old Hush can teach the light rule. Its chat panel has six concrete replies. R3 proposes off-road turns, local silhouettes and a better combat lens.

**Apply.** Make a short first failure legible at Kang's step, a clinic breath and a lamp fight. Let a resident demonstrate a repair and change a real window. Re-enter after dark with no text. Can a newcomer tell what changed, and what to try after one failed hit? Can that same player use a reply to find the correct stair?

### Nalati

[Review R2](https://github.com/Raynos/nalati-clean-room/blob/7948f130afa747b6925230abb3aa6eefc7186f02/docs/REVIEW-R2.md) · [Borrow R2](https://github.com/Raynos/nalati-clean-room/blob/7948f130afa747b6925230abb3aa6eefc7186f02/docs/BORROW-R2.md) · [horse-mind.ts](https://github.com/Raynos/nalati-clean-room/blob/7948f130afa747b6925230abb3aa6eefc7186f02/src/play/horse-mind.ts) · reviewed 08bc26a · 6.26

**Keep the independent behaviour.** The lent mare, the herd, the ford and the act of naming make a relationship early. Attention and idle decisions give the animal a life beyond direct steering. The borrow file proposes a camp with three working acts in ninety seconds and a lighter screen.

**Apply.** Watch an animal attend to its keeper, a carrier respond to a falling bowl and a climber hesitate at a gust before any prompt appears. Use a shift change to show three linked tasks within ninety seconds. The service cradle has its own weight and brake. Score the actual result for creatures and riding.

### Pine Hollow

[Review R3](https://github.com/Raynos/pine-hollow-clean-room/blob/80e4013195514fbae70b36b47d0c26455ddbe19c/docs/REVIEW-R3.md) · [Borrow R3](https://github.com/Raynos/pine-hollow-clean-room/blob/80e4013195514fbae70b36b47d0c26455ddbe19c/docs/BORROW-R3.md) · [happenings.ts](https://github.com/Raynos/pine-hollow-clean-room/blob/80e4013195514fbae70b36b47d0c26455ddbe19c/src/game/happenings.ts) · reviewed ea37291 · 6.94

**Keep the consequence.** A call can bring help, a wave can fail, and work on a crossing can matter to movement and price. R3 asks for readable lamps, recognisable close faces and creatures that fight in distinct ways. The separate [R4 interim](https://github.com/Raynos/pine-hollow-clean-room/blob/80e4013195514fbae70b36b47d0c26455ddbe19c/docs/REVIEW-R4-INTERIM.md) records a break in blind conditions. Use it as a caution about testing.

**Apply.** At One Tap see the bench, padlock or chalk, then follow the water carriers up from the lower ring. Test the local benefit in time and available service. A player should recognise the helper on a second visit by gesture before a name appears. Keep all earlier scores out of the next scorer's brief.

### Cratefall

[Review R4](https://github.com/Raynos/showcase-zone-clean-room/blob/fc38877082cb2c85dff9905d0ac7d89d752a9fb3/docs/REVIEW-R4.md) · [Borrow R4](https://github.com/Raynos/showcase-zone-clean-room/blob/fc38877082cb2c85dff9905d0ac7d89d752a9fb3/docs/BORROW-R4.md) · [roster.ts](https://github.com/Raynos/showcase-zone-clean-room/blob/fc38877082cb2c85dff9905d0ac7d89d752a9fb3/src/systems/adventurers/roster.ts) · [field.ts](https://github.com/Raynos/showcase-zone-clean-room/blob/fc38877082cb2c85dff9905d0ac7d89d752a9fb3/src/systems/adventurers/field.ts) · reviewed c4a1ff8 · 7.15

**Keep independent adventurers and a trade with several verbs.** The lost crate, machine rescue, canal locks and measured overtime use the same ground in different ways. The roster and field modules place simulated adventurers on validated ground. R4 proposes working crews that react to alarms, a closer lens and unchosen full turns in the yards.

**Apply.** Give each Wire regular a legal route, an errand and one memorable way to help. During the cart descent a porter takes a corner, a seller clears it and another climber makes space. Inspect from below, from a shop and from behind the cart. The long route must also work with the companion dismissed.

### Signal Dunes

[Review R2](https://github.com/Raynos/signal-dunes-clean-room/blob/bc7f9987864c2076ec5581e2b968d38c89dbd862/docs/REVIEW-R2.md) · [Borrow R2](https://github.com/Raynos/signal-dunes-clean-room/blob/bc7f9987864c2076ec5581e2b968d38c89dbd862/docs/BORROW-R2.md) · [shops.ts](https://github.com/Raynos/signal-dunes-clean-room/blob/bc7f9987864c2076ec5581e2b968d38c89dbd862/src/rpg/shops.ts) · [caravanEvent.ts](https://github.com/Raynos/signal-dunes-clean-room/blob/bc7f9987864c2076ec5581e2b968d38c89dbd862/src/quests/caravanEvent.ts) · reviewed 2cbb10a · 7.10

**Keep visible trouble and an economical return home.** Lastwater's vendors and buyback, the storm and the visible caravan supply concrete reasons to go back. R2 calls for a quiet slot, a camera clear of rock and an unaided journey from first press to the free zone.

**Apply.** At West Market a player can see the cut before hearing about it, choose whether to answer and recover a mistaken sale after it. At the end of the first trip from Dragon Gate the player can identify one hub, one trader and one way home. Test with full bags and an offer declined.

### Sky Reach

[Review R2](https://github.com/Raynos/sky-reach-clean-room/blob/397db064fb2b6b6df1213404ac2e804b80e8fd1c/docs/REVIEW-R2.md) · [Borrow R2](https://github.com/Raynos/sky-reach-clean-room/blob/397db064fb2b6b6df1213404ac2e804b80e8fd1c/docs/BORROW-R2.md) · [skyways.ts](https://github.com/Raynos/sky-reach-clean-room/blob/397db064fb2b6b6df1213404ac2e804b80e8fd1c/src/world/skyways.ts) · [chimeRumours.ts](https://github.com/Raynos/sky-reach-clean-room/blob/397db064fb2b6b6df1213404ac2e804b80e8fd1c/src/game/data/chimeRumours.ts) · reviewed e932bcd · 6.82

**Keep the recovery as attractive as the leap.** Routes through the air, a dive and catch and the return to Kitewick make vertical travel an activity. Rumours point towards discoveries while preserving their IDs. R2 proposes three readable air conditions, recurring riders and sixty falls with a way home.

**Apply.** At Kite Roofs find a rise, a lateral lane and a recovery gust from cloth alone. Repeat on the rain and night variants. Take sixty failed flights and deliberate drops across this city. On each, see a useful next action within five seconds and regain a working uphill or transit route within one minute. A player can choose to stay down because the landing is interesting.

**Synthesis.** The borrow files converge on backs and undersides, a hero who remains visible in motion, the first step a player can actually reach, a quiet screen, a trade happening in front of you and a persistent return. Those six concerns belong in the same district review. Reusing eight disconnected minigames would leave the walk between them unresolved.

## The thirteen repairs

Read each row against [the borrow brief](../../../BORROW-R2.md). Reproduce before editing. Record the ID, build, device, route, raw result, independent observer and evidence link. A change in source is a retest lead. All thirteen remain open for the remake candidate.

| ID | What to check first | Evidence to close |
| --- | --- | --- |
| B01 | M2 and M19 coach roofs and sides. The fix commit reports 17 interstage values reduced to 15, under the reported limit of 16. | Three cold desktop loads for each appearance, no validation error. Ride and fight on the full coach, check walls from outside and compare both touch layouts. |
| B02 | The first car ramp and its return | Ten independent starts without a fall. Force the miss and show the next reachable stair. Track the return time. |
| B03 | Version note, frame cost, Fly and production credit in live play | New and returning profiles, loading and play in three layouts without stray controls or notes. Developer controls still available to developers. |
| B04 | F, 5, Bow slot and Crossbow string | Hide inactive promises. Then test smith unlock after M3, old string save and working bow in every supported context. |
| B05 | Blank close faces and grey last roof | Reach the market cold and warm with recognisable faces within two seconds, never arm's-length blanks. Turn around on the last roof in play and film. |
| B06 | The gorge and The long table | Correct their actual obstruction. Walk, frame and leave all 146 registered views on desktop and both phone orientations, keep a before/after log and check any new seats. |
| B07 | Held choice, approach to red door, repeated blocked hit, next lamp | A newcomer understands the required action and cause without coaching, finishes the relevant sequence and can cancel an uncommitted hold. |
| B08 | Bead table opens at five when four is the limit | First legal bet works with adequate funds. Test minimum, maximum, short purse, repeat visit, payout and save. |
| B09 | M1 ten-man wave | Each normal fresh candidate run clears that segment within 120 s of engaged play. No fast-forward, forced kills or loss of the intended ending. |
| B10 | Contracts take over, item sales permanent | Entry, offer, decline, accept, track and switch stay distinct. Undo an exact sale after a reload. |
| B11 | Open edges, rail, fitter, lost enemy and stair | [All route probes](PLAY.md#repair-the-path-under-the-player), including five early bot walks, 60 drops and the M6 stair at least 27 of 30 within three attempts. Include a one-hour moving-roof idle test. |
| B12 | No clean full run on this candidate | Unstaged, normal, levels 1–20 on one continuous save per run. Repeat independently, exercise both final choices and verify later visits. No console, warp, hidden helper or edited save. |
| B13 | Real phone and sound unproven | A human completes the [device and listening pass](PLAY.md#a-city-that-moves-and-sounds-occupied) on an iPhone in Safari, including both orientations, warm play and suspension. Record the limits of the result. |

The five original build proposals have explicit homes. **Safe streets** are V03, V05, V07 and V08. **Quiet screen and Wire** are V04 and V09. **Arc crossbow** is V10. **A six-minute, three-height cut** is V09, repeated across the waves. **The six-wave wash house** is V14. Retain the earlier focus on existing foes, blade, story, city and score. The maintenance cradle is a proposed movement experiment in the existing city. It is the one deliberate extension to the old list of deferrals concerning mounts.

## The scorecard

Use the same 56 criteria as Round 2. R2 is the historical merged mark. The final column names a minimum demonstration for the new review. It does not confer a score. Each scorer supplies a mark, time and place, strongest evidence and worst contrary observation for **every** line. A question mark stays open.

| ID | Criterion | R2 | What to try on the candidate |
| --- | --- | ---: | --- |
| G1 | Look and feel | 8 | Recognise the same city in dry dusk, rain, cut and sunrise from a pilot roof and an unseen drain. |
| G2 | Detail of the zone | 8 | Read the maker, age, support and use of each surface at hand, street and flight distance. |
| G3 | Light and image | 8 | Read a face in the M2 and M4 talks, a foot on the Well stair and moving wet light under a car. Inspect in motion on the phone. |
| G4 | Composition | 6 | Turn both ways at a blind stop, on a landing, under a girder and at every named lookout. Keep actor and promised view legible. |
| G5 | Biomes look distinct | 8 | Identify randomly cropped streets by silhouette, work, materials and height without signage or colour alone. |
| G6 | Effects | 7 | See steam, rain, bow charge, contact, wake and flying cloth obey shelter, surface and movement. Repeat at reduced intensity. |
| W1 | First five minutes | 7 | Time first control, invitation, choice, crossing, miss and recovery. Repeat five minutes starting in every district. |
| W2 | Zone depth | 9 | Spend an independent hour in each district, including the rear and the route above and below. Name who works there and why. |
| W3 | Zone quests | 8 | Play the 30 earlier quests, 25 proposals and affected follow-throughs with a decline, a late arrival and a saved consequence. |
| W4 | Zone enemies | 7 | Meet a different tactical problem on every band of streets. Track repeats and the effect of disrupting a camp. |
| W5 | Special bosses | 8 | Each special fight teaches one rule before testing it. Film the coach, Kang, Rain, Lin, Tsui, Fung and final duel. |
| W6 | Combat activities | 6 | Choose defence, pursuit, rescue, the Ring, the three long returns and the arena. Return after progress and find a changed rule. |
| W7 | Non-combat activities | 9 | Finish peaceful work across all districts. Repeat beads, kite, rivet, cats and radio by the instructions on screen. |
| W8 | Exploring pays | 7 | Use the original find after the purse is spent. Discover a new view, route or person. Verify all 61 uncertain approaches. |
| W9 | Density and flow | 7 | Clock the longest cue, action and payoff gaps at 30, 90 and 300 s or less. Include a missed route and postgame. |
| W10 | Built well | 6 | Traverse every join with both cameras and every legal approach. No wall arrows, traps, snagging posts or closed return. |
| W11 | Happenings | 6 | Witness, join late, win, lose, leave and return for each public incident. Check three visible outcomes plus repairs. |
| W12 | Pillars and charm | 9 | Ask for five remembered moments from different heights including one the player found on their own. |
| M1 | Feels alive | 7 | Watch workers exchange real goods, leave and find the same people later. Follow another climber without talking to them. |
| M2 | Levels, con colours, givers | 7 | Read a risk band, locked offer and legal next action in symbols, words and colour before committing. |
| M3 | A hub | 8 | Return to a useful home hub without a map. Find recovery, travel, trades, companions and a new reason to leave. |
| M4 | Quests, chat and shops | 6 | Decline a job, ask a companion, buy an item, pin a step and keep the intended goal through a save. |
| M5 | Loot and economy | 6 | Make and reverse a costly choice. Compare actual play with the effect shown on the item and check late prices. |
| M6 | Core loop | 7 | Run a session for progression, one for discovery and another to return a favour. Measure where the next decision occurs. |
| M7 | Combat is fun and fair | 8 | Take parry, displacement, evasive and ranged approaches through the same challenge. Explain every loss from a tell. |
| M8 | Movement and mounts | 7 | Chain hook, safe release, running, air, transport and a controllable service ride. Test a clumsy return and report any missing mount. |
| M9 | Camera controls | 4 | Use both shoulders and first-person sights on a coach and in a tight lane. The correct hand, feet and exit remain readable. |
| M10 | Audio (coverage) | 6 | Listen to the full journey, including near and distant work, a cut, conversation, duel, quiet and return from suspend. |
| M11 | World systems and return | 6 | Return on a new shift, after a missed event and after each ending. People, offers, news and routes agree. |
| M12 | Verdict | 8 | Record whether the reviewer chose to stay and what brought them back. Include the strongest reason to leave. |
| A1 | Main character model | 8 | Check Tao in direct light, under a hat and from the back with wet cloth, gear and fingers on a prop. |
| A2 | Main character motion | 7 | Frame-step a brake grab, sudden stop, turn, sprint up stairs, landing, hook release and ride. Check the coat. |
| A3 | Combat animations | 8 | See anticipation, contact, recoil and recovery. No slide, disembodied hit or interrupted bow hand. |
| A4 | Enemy models | 7 | Read a job and risk from posture, tool and clothing before reading a name, including in a crowd. |
| A5 | Enemy animations | 7 | Check a flanker, carrier, retreat, reroute and boss tell on narrow ground at real speed. |
| A6 | NPC models | 6 | Hold a close market conversation on both tiers. Recognise the same working face again without a label. |
| A7 | NPC animations | 7 | Watch a whole task, interrupted task and two-person handoff. Verify weight and eye lines from behind the counter. |
| A8 | Mounts and creatures | 5 | Find cats, birds and fish unaided. Test carried weight and the service ride with actual mount and dismount input. |
| U1 | Title screen | 8 | Launch and resume. See the living picture and clear first action in both orientations. |
| U2 | Loading screen | 7 | Compare three real destinations and a retry. Progress is accurate and readable without engine jargon. |
| U3 | HUD minimal | 5 | Count idle elements and time their fade. No stale stack. Necessary controls remain available. |
| U4 | HUD on the phone | ? | Play on a handset in both orientations, left and right thumb, sun and shade, larger text, panel open and after return. |
| U5 | HUD on desktop | 7 | Fight Tsui with the tracker on. Boss counters, log, district name and next move never collide. |
| U6 | Minimap | 6 | Leave Night Market by the right floor using only a clustered local map and the next turn. |
| U7 | World and zone map | 7 | Pick an upstairs service, identify its connected approach and take the whole route from the wrong side. |
| U8 | Character and inventory | 7 | Describe what Tao actually wears, the learned moves and what equipping a new piece changes. |
| U9 | Quest HUD and log | 7 | Pin an optional task, cross two districts, decline a contract, see a cutoff and resume from save. |
| U10 | Chat and shop UI | 5 | Use all six replies, an optional pin, a shop comparison and buyback with keyboard and either thumb. |
| U11 | Hints once, no dev chrome | 4 | Start and resume clean. Hints arrive when actionable, dismiss once and can be recalled. No workshop overlay. |
| P1 | No placeholder | 5 | Look for a flat face, grey roof, repeated interior, painted entrance, missing coach and visible unloaded shell. |
| P2 | No slop | 6 | Check names, translations, reused pictures, repeat lines, timestamps and held objects against the current scene. |
| P3 | Every seen m2 polished | 6 | Inspect every registered surface and journey. Compare the weakest wrong turn against the Gate after a full turn and on return. |
| P4 | Physics works | 6 | Push against rails, press every join, ride an hour, disembark during rain and try to lose a foe behind a wall. |
| P5 | Stability | 6 | Cold boot, long run, network failure, save migration, death, storage interruption, rotation, suspend and both endings. |
| P6 | Steady frame rate | ? | Use actual presentation traces and memory readings for the worst mobile and desktop laps. Publish tails and outliers. |
| P7 | Sanity check of done | 7 | Reproduce every claimed result on the identified live build. List all contrary findings and remaining limitations. |

## The release decision

**Freeze one candidate.** Store commit, city hash, renderer tier, device, OS, viewport, backend, input, locale, weather, hour, seed, starting save and story state. Keep a known good version for diagnosis. Test the built game and the same live version by ordinary input. Label every staged setup, emulator, shortcut, forced clock and restore. Use these to diagnose, preserve or repeat a specific state. Use clean attempts to prove the player experience.

**Two independent reviews.** Give two new players separate, unassisted runs on normal and blank [scoring forms](scoring.csv). Give no prior score, plan, checklist of faults, location of secrets or preferred route. Ask for their experiences before the directed checks. Each finishes levels 1–20 from a single fresh save, with normal breaks and reloads. Retain distinct play histories. Verify both endings, adding a clean alternate run if both players chose the same one. Never tell an independent scorer which choice to make. Have each cover desktop and an actual phone, including iPhone Safari, plus listening. Use a separate returning tester for named regression checks. If a scorer has seen the answers, keep the session as diagnostic evidence and obtain a new blind review.

**Scoring.** For each reviewer take the arithmetic mean of the criteria within each group, then the mean of the six group means, without rounding until display. Recomputing this on the known R2 marks gives 6.7931. For V3 any missing mark blocks the decision. A competent demo is 5, a polished shipped game is 8, 9 needs a distinctive strength that survives routine play and revisits, 10 is best in class. A named feature earns no automatic points. Record times, losses, contrary evidence and why the player would return.

| Gate | Required for a claim of 9/10 or better |
| --- | --- |
| Both reviews separately | Unrounded overall and **every group** at least 9.00, every individual mark at least 8. G4, W1, W9, W10, W11, M1, M9 and P3 at least 9 individually. All 56 observed. No averaging the two people to rescue a failure. |
| City | Every exposed surface, landing, room, outside skin and action corridor has a current independent pass. All [22 ways](CITY.md#the-twenty-two-ways), actual joins and all 24 districts pass in both directions. Check the four story pockets, shared seams and boundaries as additional places. |
| Life | First, ignored, failed, helped, repaired and returned states verified wherever applicable. The 30 / 90 / 300 second exploration limits hold away from the quest line and after local completion. Nobody needs an unaccepted quest or an online companion. |
| Player | All thirteen repairs verified. No critical blocker, input loss, unreadable required tell, repeatable camera obstruction, lost progress, unreachable turn-in, duplicate pay or irrecoverable fall. |
| Evidence | Final candidate has ordinary whole runs, independent area review, real-device memory and frame results, listening, route traces, save comparisons, identified screenshots and an open issue list. Record and resolve material disagreements using a new attempt at the disputed situation. |

### Make the best corner a moving standard

Use one [district sheet](districts.csv) per build. Its 216 starting checks cover 144 district legs, 44 directed crossings, four story pockets, four boundary roads, two pilot cells and the 18 flagged floor boundaries. For each district the starting lead prioritises multiple warnings, then stand-ins, missing paths, long walks and flat surfaces. Replace a lead with a worse one as soon as you find it. The field reviewer is separate from the builder. Compare the repaired five-minute opening against the best later street, then use whichever is stronger as the control. Pick the weakest point from the atlas, a player-chosen detour, an unseen random branch from a saved seed, an arrival from above, a return from below and a return with tasks already complete. Include rooms, service doors, an edge and a moving view. One continuous hour per district must include a stretch away from signs and pins. These are minimum human tests on top of the full volume inspection.

Have independent players judge **place and light, physical finish, visible work, freedom of movement and meaningful discovery** separately from 0 to 10. Use the same lens, conditions, time allowance and local task freedom at the control and the comparison. Shuffle unlabeled clips for the visual pass. For action, allow control from the start. Ask which minute felt least finished, whose work was interrupted, what changed, where the way back lies and what they chose to follow. Record a score for the weakest minute as well as the full visit.

Every test leg and its weakest minute must score at least 9 in each of the five dimensions and stand level with the control on those dimensions. If one loses, show the exact view or moment that made the difference, repair it and recheck from the other direction. A ten for a busier event never obliges a quiet garden to add noise. It obliges the garden to give that much attention to its own subject. A newly superior control reopens comparisons that fell below it. A tiny place is judged with its approaches and sight lines, retaining a close review of the tiny place itself.

**Evidence trail.** Each defect has an ID, physical position, floor, direction, expected and observed behaviour, reproduction, severity, owner, source build and proof on the repaired build. Retest neighbouring cells and any views that depend on the repair. Store both the failures and the best comparison at sensible sizes. If testing runs out before the whole city is covered, report exactly which parts are open. Remake plans, mockups, field measurements and good intentions have no power to issue a score.

## Planning checks already run

These establish a baseline for V01 and V02, which still need real play. On the `049726043` source with documentation edits, the following nine suites ran locally, **93 tests passed**.

```sh
node tools/test.mjs tests/zone/territory.test.ts tests/zone/climbs.test.ts \
  tests/zone/big-events.test.ts tests/districts/on-the-cart.test.ts \
  tests/districts/one-tap.test.ts tests/zone/free-stories.test.ts \
  tests/zone/people-day.test.ts tests/dungeons/drains.test.ts \
  tests/dungeons/wash-house.test.ts
```

A separate local game build supplied the [staged street views](CITY.md#the-two-cells-at-211-m). The planning atlas was exercised from disk in a desktop browser at normal and narrow viewport widths. All three projections mapped every cell back to itself. The 23 queue counts, 15 priority stops, 24 district selections and the outside selection were checked. The full 15,625-row CSV was compared to the recorded survey, both ground conventions and walking ranges. The device, scoring, visual pass and live-play obligations above remain open.
