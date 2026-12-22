# Dead Drop acceptance matrix

**For builders and the review lead.** The rows below describe work to prove on
the rebuilt levels 1–6. None is a new score. Keep this page out of the blind
review packet.

Start with the walk from the Square to the noodle counter and the escape.
It exercises the first frame, a contested prompt, low health behind a crowd,
the case locking to an arm, a death, a rooftop exit and a reload. Keep the
whole recording, including mistakes. Get mission 1 to nine before building
mission 2. Repeat the checks as each place joins. Only the full eight missions
can pass the final review.

## What to fix first

Scores are from [V1 R1, 344f9b5](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v1/REVIEW-R1.md) and
[the earlier V2 slice, 3af762f](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/reviews/r1-first-slice.md), in that order.
The first was a merged review of a longer game. The second was one reviewer,
muted, with quests 3–8 partly played by bot. Compare failure modes across the
two builds. The scores do not measure progress on the replacement city.

| Category | V1 | Early V2 | Start here |
|---|---:|---:|---|
| Graphics | 6.50 | 5.7 | G4. Turn into a crowd and keep the player, threat and exit in view. |
| World | 6.92 | 5.5 | W5, W10. Reproduce the disappearing Hawk and the wrong train stop. |
| MMO | 6.25 | 4.8 | M5, M7. Make a purchase change a fight and test overlapping threats. |
| Characters | 6.00 | 5.4 | A5, A8. Watch a death through cleanup and follow a creature close up. |
| Interface | 5.70 | 3.7 | U6–U8 scored 0, 0, 1. Find the trader two floors away and wear the purchase. |
| Polish | 5.50 | 5.0 | P1, P3, P4 all scored 4. Check the case, the back of the route and every collision. |

V1 navigation, eight attackers and the boss retry are in its **Top ten gaps**.
Early V2 faults 01–15 below refer to the numbered reproductions in **Top
fifteen faults**. The review text is the source. Its PNGs are absent from this
checkout. The old lantern, lift and train quest are regression examples.
Exercise their equivalents in Dead Drop.

## How to collect a round

1. **Freeze the build.** Record commit, launch URL and command, browser,
   device, graphics backend, tier, viewport, orientation and input. Give three
   fresh non-builders separate profiles with empty saves, a normal player URL,
   a neutral scope statement and the frozen 56 questions. Withhold targets,
   code, earlier reviews, walkthroughs, each other's notes and this matrix.
2. **Play.** Each reviewer plays at least 15 minutes by hand at 402×874,
   874×402 and 1440×900. Time W9 on the first fresh play. Keep one continuous
   story run through the ending. Include fights in each band, an elite, all
   bosses, every screen, a deliberate defeat and Continue. Use separate runs
   for alternate choices, optional activities and returning after the credits.
   Record which inputs were physical, simulated or automated.
3. **File the evidence.** Save one folder per build, round and reviewer.
   For each ID record score or `?`, strength, weakness, artifact path and
   timestamp, location, save step, inputs and reproduction. Use sequences
   with sound for timing and motion. Keep the route log, W9 table, five
   strengths, ten gaps ranked by effect on play, broken mechanics and verdict.
   An observed absence scores 0. Unseen or unsupported stays `?`. Unplayed
   W/M rows cap at 6. The single-zone map caps at 8.
4. **Resolve discrepancies after submission.** The review lead replays any
   factual conflict, missing evidence or spread of ≥3 on the same build.
   Preserve the three results, the deciding evidence and any correction.
   A single reproducible blocker counts. Repair, retest that route and run
   fresh reviews on the new candidate.
5. **Score twice running.** Use the arithmetic mean within each category.
   Overall is the mean of six categories, never the mean of 56 rows. For
   diagnosis show the measured mean and unknown count separately. For a
   proposed three-reviewer rollup, average each row across the three before
   computing categories and show individual scores alongside. No rounding up.
   Each round needs **P ≥9, every P row ≥8, G/W/M/A/U each ≥8**. Investigate
   any individual P below 8 before passing. A complete P sheet needs
   at least 63 points from seven rows. Six 9s and an 8 give only 62.
   Two consecutive passing rounds require fresh reviewers both times.
   A failed round breaks the streak.

**Device evidence stays separate.** A browser reviewer leaves U4 and P6
`?` and may grade M10 coverage only. Report the blind result as provisional.
Attach Jake's same-build iPhone touch and frame measurements once per round
to fill the device rows, with his listening, camera and combat verdict. Never
count one measurement as three votes. Recompute the complete means. No
unknown earns a pass. Keep open what still needs the phone.

## The two progression runs

- **Story only.** Begin at level 1. At every mission entry and exit record
  level, XP by source, guaranteed rewards, coins, gear, deaths, retries and
  time fighting. Take the least lucrative legal path through each choice.
  Use the guaranteed minimum for random drops. Skip contracts, camps, rares,
  side quests and repeat kills. Log a retry with no extra XP. At every
  required gate the cumulative guaranteed XP must meet the threshold and
  the worst affordable loadout must still allow a fair win. Reach level 6
  through the story and finish Forty Thousand. Any forced grind fails M2,
  M6 and P7 acceptance. Check both the reward arithmetic and real play.
- **Optional play.** Start from a separate earned save. Clear a camp twice,
  hunt, trade, complete a contract and resolve a street event. Compare the
  next fight, wallet and remaining reasons to return. Show stronger choices
  without making the first run dependent on them. The approximate 60/40 XP
  mix is a tuning reference. Required combat must cover the story's needs
  alongside mission rewards even when contract XP is zero.

## Checks by owner

Each owner supplies the evidence. Reviewers judge the experience. The last
column gives specific tests for this slice, including proposals where the
design leaves the solution open. Passing the tests alone cannot award a 9.

### G · Graphics

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| G1 | Look and feel | 7 | 7 | Art | Pair the first controllable frame and a 40 m walk with the day painting. Can a new viewer name the stacked city, machinery and next landmark before any caption? Keep the awning out of the lens. |
| G2 | Zone detail | 6 | 5 | Environment | Capture the counter, shutters, roof and train at 1 m and street scale. Inspect wear, joins and working interiors. Reject raw stall blocks or slab backs as in fault 07. |
| G3 | Light and image | 6 | 7 | Lighting | Keep 40 random daylight frames with mean grey and share below 15% per frame. Aim for the painting range 32–39% and 5–12%, flag any outside 31–42% and 3–15%. Check faces, contact shadows, reflections and depth. Preserve the walls. |
| G4 | Composition | 5 | 5 | Camera | Film both directions at awnings, stairs, crowd and boss. Keep hero and attacker visible in ≥95% of fight frames, with speaker and exit readable. Inspect worst frames, especially faults 05 and 15. |
| G5 | Distinct places | 8 | 6 | Art | Shuffle unlabelled street, high and reverse views of all six places. Ask viewers to identify them by silhouettes, light and trade. Record confusions and fix any pair distinguished only by signs. |
| G6 | Effects | 7 | 4 | Effects | Show slash, parry, steam, rain on steel and level-up in motion. Freeze at peak. Blade, threat and ground remain legible through the effect. Reject the white fan, smoke dome and yellow cylinder of fault 13. |

### W · World and content

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| W1 | First five minutes | 7 | 7 | Onboarding | Film a cold start with Shan. Ask where, why and what to do next after five minutes. Show an early decision and a taught gate fight without an empty 45 s opening or spawn attack. |
| W2 | Zone depth | 8 | 6 | World | Log a distinct main encounter, voluntary detour and changed return in each of six places. Walk the finale in reverse order and identify what changed on each leg. |
| W3 | Quests | 8 | 6 | Narrative | Finish the main chain and side stories by hand. Record both outcomes of each choice and the later witness or consequence. Pair spoken claims with visible action, especially the case and door numbers. Faults 04 and 09 lacked the object or payoff. |
| W4 | Enemies | 8 | 6 | Encounters | Meet each family at its band. Film different answers to shield, grenade, drone and heavy. In each place verify a resident elite and a named visiting rare with distinct loot. |
| W5 | Special bosses | 7 | 4 | Bosses | Enter Han, Red Mask and Hawk deliberately. Capture intro, tells, openings, phase bar and defeat. Push Hawk along the pipe at 8% HP and replay all three phases. No unexplained reset, disappearance or 15 s parry stall (01, 08). |
| W6 | Combat activities | 7 | 3 | Encounters | In each place find three optional camps of 3–6 foes and time refills at 60–90 s. Play a hunt, clear, escort and wave defence. Show how objectives change tactics. Respawns leave the story route safe. |
| W7 | Peaceful activities | 8 | 5 | Traversal | Complete a voluntary traversal challenge and a quiet discovery without combat. Film input, alternative line and payoff. A timed wait beside a prop earns no credit for play. |
| W8 | Exploring pays | 5 | ? | Exploration | On an unbriefed detour record the first clue, route, find and use. Test every advertised find for reachability. V1 had 36 caches but one reviewer found none in about 40 minutes. |
| W9 | Density and flow | 6 | 7 | Pacing | Log 15 minutes of game time with time, new sight or sound, interaction, set piece and gap. Aim for 20–40 s, 1–2 min and 5–15 min respectively. Exclude tool pauses and HUD chatter. Keep wrong turns, including a missed train, in the clock. |
| W10 | Paths and traversal | 4 | 5 | Level design | Hide markers for ten fresh turn choices, require ≥9 correct. Then follow only guidance to eight goals across levels. Record zero false turns through solids, incorrect doors, falls or mandatory detours (06, 15). Show a way up at every landing. |
| W11 | Happenings | 7 | 5 | Events | Approach a distant alarm. Film arrival, countdown, success, timeout and recovery on separate visits. Show a lasting consequence and readable result in each branch. Keep the active story tracked. |
| W12 | Signature moment | 8 | 7 | Direction | Record the moving-train fight and return through falling streets in one player's journey. Ask what they would show a friend before offering examples. Check nearby people react to the broadcast (11). |

### M · MMO and play

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| M1 | MMO life | 5 | 6 | Population | Watch a street before entering, after a disturbance and on return. Follow named workers through three stops, other travellers and calls about events that start independently. Keep solo presence truthful. |
| M2 | Levels and givers | 7 | 5 | Progression | Attach the story XP ledger with level bands, enemy difficulty colours and available or locked givers. Each unlock fires once. Fall, climb and watch unrelated deaths with zero XP change. |
| M3 | Hub | 7 | 4 | World | Find a giver, counter, board and exit from the Square without hints. Approach from both sides. Interact ten times at the closest competing prompts. Record zero inaccessible traders or accidental rides. |
| M4 | Quests, chat and shops | 6 | 4 | Systems | Accept in ≤3 taps, switch tasks, use a local radio reply to follow a lead, trade and turn in. Skip dialogue up to each choice. Reload and check exactly one reward and correct balances. |
| M5 | Loot and economy | 6 | 3 | Economy | Log both wallets by level. Inspect four grades and five gear slots, sell a drop, compare and buy a visible upgrade, then use it. Show worthwhile remaining purchases. Watch for V1's 35k total upgrade cost against 75–137k earned, or early V2's 482 idle coins. |
| M6 | Core loop | 6 | 5 | Progression | In 15 minutes record fight, payout, build decision, a changed result against the same threat and a clean save. Plot combat share across the story against roughly half. Keep the no-grind run alongside. |
| M7 | Fair and fun combat | 5 | 5 | Combat | Overlap an event, camp and ranged threat. Count all attackers per tick, one at levels 1–3 and at most two after. Compare damage to warnings, ≥0.6 s off screen and ≥1.2 s for blows over 25% HP. Log ordinary losses (~1 in 10), reasons and boss attempts (aim ≤3). |
| M8 | Movement and mounts | 7 | 6 | Traversal | Time a run, jump, hook, glide, board and exit in both directions. Repeat by touch across rails and lines and while the car moves. Score riding and control honestly. Record any absent mount separately. |
| M9 | Camera controls | 6 | 5 | Camera | Record third person → drawn crossbow first person → third person on phone and desktop. Right-click once, release, click again inside and outside fights. Verify aim persists then clears and return heading is stable. |
| M10 | Audio | 7 | ? | Audio | Record audible place changes, combat transitions, warnings, hits, dialogue, captions and interruptions. Switch each bus separately, then background and resume. Check English story and side lines. Have Jake identify places and hits by ear and flag masking or audible loops. |
| M11 | World and return | 6 | 4 | Events | Revisit after the ending and after a reset. Demonstrate three distinct reasons to return, such as a rare, a renewed contract and a changed street. Log actual weather and clock behaviour, including any missing day/night cycle. Keep the noon art direction. |
| M12 | Another zone? | 7 | 6 | Playtest lead | After the ending, privately ask each player what they would do next and why. Record the answer and voluntary next action. Separate desire for the story from interest in combat, exploration and building a character. |

### A · Characters and animation

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| A1 | Hero model | 6 | 7 | Character art | Orbit the Courier in daylight and shade. Inspect face, scarf and case on the left forearm at 1 m. Identify an equipped change at 10 m and after Continue. |
| A2 | Hero movement | 7 | 6 | Animation | Film starts, turns, stops on slopes, vault, hook, umbrella, landing and recovery from dodge. Track planted feet against floor marks, <5 cm drift on stops and turns. |
| A3 | Combat animation | 7 | 5 | Combat animation | Step through cut, perfect parry, projectile, stagger, finisher and player defeat. Show contact, sound, spark and directional reaction together, 60–150 ms hit-stop on impact and a convincing fall (10, 13). |
| A4 | Enemy models | 6 | 6 | Character art | Hide names and compare silhouettes at encounter distance. Identify faction, role, weapon and boss. Check close views for repainted civilian bodies or mismatched grips. |
| A5 | Enemy animation | 6 | 5 | Combat animation | Capture idle to pursuit, wind-up, counter, break, death and removal for every family. Overlay damage timing. No idle boss lock or shrinking body in view (08, 12). |
| A6 | NPC models | 5 | 5 | Character art | Shuffle unlabelled shots of Shan, Seven, Ling, Pang, Fong, Ma and street workers. Check recognition by face, clothing or tool at 10 m and inspect mouths, cuffs and hands at 1 m. |
| A7 | NPC animation | 5 | 6 | Population | Film a full talk with eye contact and four gestures, a seated task with real support, yielding and sheltering. Replay the killing and finale from the crowd's side. Check onlookers respond and resume (11). |
| A8 | Mounts and creatures | 6 | 3 | Animation | Follow a visible street animal from rest through movement and startle. Inspect gait, grounding and obstacle avoidance up close. Audit any mount and rider contact separately. Report absent creatures or mounts explicitly. A train cannot demonstrate animal motion. |

### U · Interface

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| U1 | Title | 7 | 7 | Interface | Capture fresh and returning launches. Show the living city, Continue first when valid and one deliberate action into play. Compare the first playable view to the promise. |
| U2 | Loading | 5 | 7 | Runtime | Record cold and warm load to movement with network conditions. Aim for control within 10 s, true progress and one useful world or route detail. Verify the last asset delay cannot strand a full bar. |
| U3 | Quiet HUD | 4 | 5 | Interface | Film 30 s at rest, then combat, overlapping rewards and HP below 25%. Keep minimap, one goal and one 2.5 s toast slot. Combat HP stays anchored and bright. Keep centre 30–70% width and 22–75% height clear of fixed chrome (02). |
| U4 | Phone HUD | ? | ? | Touch | On iPhone rotate during a fight, aim and swap with both hand layouts. ≤7 fixed thumb actions, targets ≥44 px, Cut largest (~18% of landscape height). Test safe areas, Safari bars, simultaneous input and no overlap or lost presses. |
| U5 | Desktop HUD | 6 | 3 | Interface | Capture 1440×900 exploration, fight, boss and menus with mouse and keys. Use the keyed action bar, cooldowns, target and stagger, phase bar, map, log and menu shortcuts. Text ≥15 px. Fault 14 lacked desktop controls. |
| U6 | Minimap | 7 | 0 | Navigation | Record the always-on map at a vertical fork. Turn, change floors and ride a train. Match orientation, walkable exits, danger edges, enemies, givers, vendors, goal and height arrow to the street (03). |
| U7 | World and zone map | 5 | 0 | Navigation | Press M or tap the map. Plan a destination two levels away from floor plans, legend, fog, pins and selectable crossings alone. Walk it. Compare every leg and require route and tracker distance to agree within 5%. Apply the single-zone cap (03). |
| U8 | Character and bag | 7 | 1 | Inventory | Press I or tap. Compare two items, equip, inspect skills, level and exact stat changes. Cross-check model, bag count and saved loadout after selling and restarting (03). |
| U9 | Quest HUD and log | 7 | 6 | Quests | Run story, side and contract together. Only the player changes tracking. Compare next turn, height, counts, recap and reward to reality before and after death and return. Test the train platform against the named stop. |
| U10 | Chat and shop UI | 4 | 4 | Interface | Open a radio badge, read and reply, then trade by touch and mouse. Inspect pictures, price, quantity, comparison and wallet before and after both buy and sell. Close without activating another prompt. |
| U11 | Hints and chrome | 5 | 4 | Onboarding | Record first use, repeat, reload and input change. One hint per new action, correct device words, no dev labels. Miss a train stop and return. Check calls against actual door side, station and landing state (06). |

### P · Polish

| ID | Criterion | V1 | V2 | Owner | Test and evidence |
|---|---|---:|---:|---|---|
| P1 | No placeholders | 6 | 4 | Art | Audit every carried, placed and aimed object. Show hands on the weapon, steel case through attachment, play and reload, real goods at the counter and finished boss floors. Zero proxies, test labels or missing payoffs (04, 07, 09). |
| P2 | One coherent style | 5 | 6 | Art direction | Put title, street, talk, combat, map, trade, pause, death and ending side by side. Track typography, scale, surface wear and colour cues across them. Inspect transitions for floating props, flat panels and overlapping text. |
| P3 | Every visible surface | 5 | 4 | Environment | Save coordinates and seed for 100 random turns, ≥10 sites per place. At each record four headings plus up and down. Include train roofs, undersides and district edges. Keep every view. Zero bare backs, obvious clones, floating pieces or stretched textures. |
| P4 | Physics and collision | 4 | 4 | Physics | Log every frame for 30 minutes across stairs, moving cars, props, crowds, wall slides, bosses and falls. Zero embedded lenses, body intersections, jitter, inaccessible interactions or route snags >0.2 s. Verify rails beside main paths, open drops ≤25 m and recovery on foot. |
| P5 | Stability | 6 | 7 | Saves | At each step pause, background, restart the browser and Continue. Compare case, gear, choices, settings, rewards, objective and solid footing. Retry from each boss phase. HP and phase reset together on a fresh attempt. Zero lost state, duplicate grants, errors, crashes or locks. |
| P6 | Frame rate | ? | ? | Performance | Capture actual presented frames over busy Square, steaming boss, moving train, streaming and finale after warm-up. Target steady 30 fps phone and 60 desktop, zero >50 ms gameplay frames after loading. Phone <250 draws and <1M triangles. Report median, p95, p99, maximum, heap where available and thermal drift. |
| P7 | Finished run | 7 | 5 | Release lead | Attach the continuous level 1–6 story-only recording through Hawk, the yard and the last train. Include defeat, safe recovery within 60 m and 3 s with progress, ending card, restart and free return. No debug starts, forged saves, skipped traversal, boosts or bot handoffs. |

## Evidence behind these checks

[Production save and restart audit](STABILITY.md) provides the reproducible P5 browser checks and focused recovery tests.

[Continuous physics journey](PHYSICS.md) provides the P4 browser trace and contact definitions.

[Combat fairness audit](COMBAT.md) records the M7 overlapping fights, warning times and retries.

[Economy and return audit](RETURN.md) records the M5 wallets and trade checks and the M11 ending visits.

[Audio and speech audit](AUDIO.md) records the M10 mixer, speech and browser lifecycle checks.

[Movement and camera controls](CONTROLS.md) records the M8 traversal and M9 sights checks in production Chrome.

[Prompts and district navigation](NAVIGATION.md) records the Square, work boards, higher and lower routes, and discovery checks.

[Handoff](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/HANDOFF.md), [Square One](../SQUARE-ONE.md) and
[Dead Drop](../DEAD-DROP.md) govern scope, lighting, missions, optional
play and the HUD. [Polish](../POLISH.md) supplies camera, movement, combat
and layout checks. [Slice 1 §§2–3](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/SLICE-1-PLAN.md) supplies the score,
two rounds and the tighter speed and recovery targets. Use the current
story and streets when those older checks mention retired quests.

The following links pin the local research checkout
`~/projects/games/wildshard/shard-showcase` at `ba9a3a9`. Access to its
GitHub repository may be required.

- The [saga](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/2026-11-26-opus-cleanroom-saga-master-PLAN.md#L55-L86)
  separates playable clean rooms from future engine integration.
  [Decisions D32–D42](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/decisions.md#L29-L140)
  distinguish implementation from finish and specify camera, borrowing and
  blind review. The [local shard generator](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/src/generators/world.ts)
  builds sky, lights, ground and spawn. The playable Cratefall evidence is
  in the separate clean room. [Kitchen Sink](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/KITCHEN-SINK-SAGA/STATE.md)
  records a design. Its kill-only economy does not govern Dead Drop.
- [What good looks like](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/WHAT-GOOD-LOOKS-LIKE.md#L46-L158)
  connects a 30-second action, a 15-minute payoff, the longer arc and a
  return. [Frozen rubric and pilot rulings](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/RUBRIC.md)
  supply the rows and evidence limits. The [zone review plan](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/2026-11-30-opus-zone-review-PLAN.md)
  used two blind authors and a merger. Here all three play independently.
  Keep the [merger's replay rule](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/MERGER-BRIEF.md#L22-L40).
- The [Nine Dragon pair](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/pairs/nine-dragon.md)
  compares the [engine prototype on staging](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/wildshard-nine-dragon/REVIEW.md#L13-L32)
  with V1. Its transferable details are readable wet surfaces and a quiet
  HUD. The [revised V1 brief](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/briefs/nine-dragon-r1/ROOM.md)
  proposes route and tracker agreement within 5%. Its projected 6.9
  is a forecast. The [catalogue](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/CATALOGUE.md#L543-L549)
  flags G4, W10, P4 and the two unmeasured phone rows. See also the
  [eight sibling reviews](EIGHT-ROOMS.md) for later room evidence.
- [Signal Dunes R2 M7](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-signal-dunes-r2/REVIEW.md#L465-L477)
  reports precise telegraphs alongside a three-attacker death in minute
  three. Mix encounters in the test. [Cratefall R3 P6–P7](https://github.com/project-wildshard/shard-showcase/blob/ba9a3a9cfcdb5fc11e87623c169e580c9757546e/docs/plans-jake/CLEANROOM-SAGA/support/zone-review/cleanroom-cratefall-r3/REVIEW.md#L954-L981)
  saw 60 fps in emulation and a boosted completion. Real-device speed and
  the uninterrupted run remained unproved. Preserve both distinctions.

## Existing checks to extend

At Nine Dragon `900380e`, the [lens test](../../../tests/camera.test.ts)
samples walls, yaw, tilt and shake on a test course. Apply the same checks
to dressed corners and moving crowds. The [combat observer](../../../tests/combat/watch.ts)
checks attacks and telegraphs. Match its timings against visible warnings
in the actual overlapping encounters. The [thumb tests](../../../tests/thumbs.test.ts)
measure hit areas and synthetic fingers. Add final combat states and play
on the device. The [brightness tool](../../../tools/paint/brightness.py)
needs the whole sample, including bad angles. The [bench](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/bench/run.mjs)
forces mobile touch and muted Chrome. It records browser animation callback
gaps. A wider window there cannot establish desktop controls, rendered
phone frames or audio quality.
