# One life from Dragon Gate to One More Cut

[V3 remake](../../2026-12-29-codex-v3-remake-PLAN.md) · [Acceptance walks](../PLAY.md#repair-the-path-under-the-player) · [The first boarding](firstwalk.md)

## What the walk measures

The [first-six controller](../../../../../tools/walks/first-six.mjs) starts a fresh title on normal difficulty. It opens Play, holds W to the lookout, presses E to board and runs all six missions in the same page. It leaves storage, position, time of day, hit points and story progress to the game. It can press the travel button offered by the map. It has no Unstuck, flight command, mission jump or retry from a fabricated save.

This is a bot test. The [street walker](../../../../../tools/v3/journey-street.mjs) reads the live quest marker, including the next turn, and selects replies and attacks. The existing mission pilots set camera yaw and pitch, dispatch keyboard events and read game state. The page clock advances in controlled frames. A renderer without a picture still submits objects and checks the game’s budgets. Its virtual time, heap and object counts say nothing about a phone's frame rate or a new player's judgment.

The [recorder](../../../../../tools/v3/journey.mjs) retains raw airborne displacements separately from the [fall detector](../../../../../tools/chain/tumbles.mjs). The latter detects fast descents of at least five metres, separating a catch and a scene change. Walked stairs, an umbrella descent and a trip through a door are different events. The [stand detector](../../../../../tools/chain/stands.mjs) also flags time spent in place. The roster of visible, hidden and detached render entries and the active fight listeners is in [journey-render](../../../../../tools/v3/journey-render.mjs).

## First joined diagnosis

The build at `6f454b115` reached all six endings on 29 December 2026. **This run failed.** It exposed an unsafe approach to the market, a renderer budget breach and too many combat listeners. It took 2,365 game seconds and 2,559 wall seconds. Play led to control at 2.8 s, the boarding offer at 9.8 s with full health, and inspection by E. The fall detector joined after M1 in this diagnostic. The independent [opening walks](firstwalk.md) cover the boarding.

| Mission | End in game seconds | Level | XP | Coins |
| --- | ---: | ---: | ---: | ---: |
| M1 | 293.8 | 2 | 485 | 190 |
| M2 | 668.2 | 3 | 1,040 | 413 |
| M3 | 1,128.4 | 4 | 2,111 | 814 |
| M4 | 1,649.9 | 5 | 2,819 | 1,177 |
| M5 | 1,872.3 | 6 | 2,921 | 1,483 |
| M6 | 2,361.7 | 7 | 4,233 | 2,021 |

The game registered no deaths. The stand detector recorded 65 and 21 seconds near the return to Kang and 58 and 76 seconds around the cart on One More Cut. It measures time on the spot, including waiting for a scene or a cue.

## The umbrella over the market

The diagnostic flagged two unprotected descents in M4, from (177.6, 114.7, 143.6) to (175.8, 109.7, 142.9) and from (175.1, 111.2, 144.9) to (174.9, 103.0, 146.0). The second ended at 88% health. An independent desktop WebGPU replay used Play → Continue from the earned M3 save, walked to Roof homes and then to the table, and let the same M4 pilot play the glide. The following samples are in city metres and seconds on the saved clock. The two replays differ slightly in their path over the buildings.

| Build | Clock | x, y, z | Observed |
| --- | ---: | --- | --- |
| Before | 1,135.20 | 161.6, 226.0, 24.5 | Umbrella open, jump held |
| Before | 1,148.48 | 190.0, 150.4, 106.4 | Still turning past the end of the street |
| Before | 1,155.27 | 173.2, 113.0, 140.8 | Empty stamina bar, umbrella folds |
| Before | 1,155.75 | 172.1, 104.1, 143.0 | Hard landing, 90% health |
| After | 1,134.95 | 161.7, 226.0, 24.5 | Umbrella open, jump held |
| After | 1,140.10 | 162.4, 196.9, 69.2 | Brief touch on an intervening roof, immediate relaunch |
| After | 1,149.48 | 184.3, 150.0, 107.8 | On the street, 30 stamina |
| After | 1,150.85 | 184.2, 150.0, 107.9 | Next jump after 1.37 s of rest |
| After | 1,160.22 | 174.5, 103.1, 145.9 | Queue begins, 21 stamina and full health |

![The first landing on Sparrow Town's street. The cue “Catch your breath here” is clear above the roofs, with full health and roughly a third of the stamina bar left.](journey/breath.jpg)

A second 1,440 × 900 WebGPU replay using the filtered M3 strings showed the new cue on the street and reached the bridge with 22 stamina. A third replay from the next continuous walk's own M3 snapshot verified that the renderer was using WebGPU. It touched the street at (183.82, 150.08, 106.16), read “Catch your breath here”, and landed on the bridge at (175.65, 103.04, 145.72). Its lowest stamina was 22.68 and health stayed full. These rendered walks used `ccaf75dd6` with the local flight changes subsequently shipped as `61bac274`. These were desktop bot trials.

The player has to aim. The old pilot aimed directly at each marker, then kept turning at full speed as it passed it. It held jump until exhaustion. The two [Climber tests](../../../../../tests/v3/journey-landing.test.ts) replay the final approaches with ordinary steering and check for walkable ground at the crossing height. Before the change they crossed the deck height 3.73 and 3.90 m off centre. The [local wind](../../../../../src/one/m4/roofs.ts) now slows horizontal travel under the eaves of these two landings. It leaves steering, descent speed, stamina recovery, maximum stamina and fall damage to the usual controls. The street asks for a breath before inviting the next jump. The [M4 pilot](../../../../../tests/one/m4-hands.ts) now releases jump and waits for that cue. It still takes the second jump itself. M5 shares the input routine without the new wait.

## Returning to Kang

At the district fork the next stop alternated four times in 0.8 seconds over two heights a tenth of a metre apart. The [regression](../../../../../tests/v3/journey-arrow.test.ts) keeps the last usable direction within 2.5 m of the best route. A new destination, actual change of floor, a lost route or a change of location clears the choice.

At 1,055.5 s around (177.7, 192.8, 42.0) the renderer reported 2,503 entries, including 66 detached and 1,337 hidden. In a separate rendered Continue at the same return, 282 of 284 hidden entries belonged to character groups. A character can retain several passes for an eye, teeth or a face while the whole figure is hidden. [The eviction test](../../../../../tests/v3/journey-retention.test.ts) covers retiring long-hidden render entries without removing the characters or disposing their shared materials. The 2,500-entry alarm stays unchanged.

A separate 16-stop circuit used direct test travel to inspect retention. It peaked at 1,814 entries on the comparison build and 1,834 on the changed one. This is useful for checking a return to an old district, too light to establish savings at the pressure seen here. The circuit is excluded from the campaign count.

At the end of M6 the page held 2,061 MB and 106 listeners remained on the fight. The limit is 80.

In the next continuous walk the bot stayed on the stair from the market, changing to the tower route at 249.4 m. The same return point at (177.7, 192.8, 42.0) had 1,800 render entries at 1,072.6 s, including 73 detached and 1,366 hidden. The largest M3 sample was 1,836. These samples occur on a change of stage or after 15 seconds and may miss a higher frame. The run included both the character retirement in `6e5d061f3` and the door lifetime change in `7d3360b0`.

## Combat on a long-lived page

A desktop Continue from that exact M6 save at (170.80, 192.63, 59.88) had 29 listeners and ten opponents for 29 seconds. The continuous run finished in the same place with the same ten opponents and 106 listeners. On the next instrumented walk the two Zhen handlers still appeared twice at the start of M2. After leaving the train each of seven temporary lesson handlers still appeared alongside the permanent school.

Returning a borrowed move left 17 listeners in a small combat test instead of the baseline ten. Each retry against Zhen added a listener. Separate tests showed one callback each after the rail king, a stand and the guards left the encounter. In `e3c02eef` each temporary set now hands back its listeners, the encounter ends its own callbacks and removing a fighter drops the callbacks belonging to that fighter. The [regressions](../../../../../tests/v3/journey-combat.test.ts) compare counts with the original school and leave its moves usable. A [separate test](../../../../../tests/v3/journey-habits.test.ts) caught the same returned school recording each move in the save a second time. `66f0e013` registers each school only once while allowing an old one to be collected.

The [late encounter test](../../../../../tests/v3/journey-late.test.ts) interrupts 15 separate encounters on a fresh combat instance each. Before the repairs their listener counts exceeded the original school by 81 in aggregate. Ten borrowed move sets accounted for 70. `bb2c3b30` and `c015baa6` release the extra handlers. After the repair each encounter leaves the original school and the baseline listener count intact. This covers interruption, separate from playing out those whole missions.

## Reproducing the run

Build a disposable copy with the same [walk workflow](../../../../../.github/workflows/walk.yml) used for the other key pilots. Use `first-six` as the walk name, with the generated `vite.walk.config.ts`, films and `site/index.html`. The copy needs a fresh output folder for every run. Use the normal machine queue for the build and the entire walk.

```sh
NINE_EVIDENCE="$PWD/run-1" node tools/walk.mjs first-six site
```

This runs all six unless `NINE_THROUGH` requests a shorter diagnosis. The recording contains `journey.json` for input, falls, waits, combat and peaks, `draws.jsonl` for the scene and combat census, and [normal Continue strings](../../../../../tools/v3/journey-save.mjs) after each mission. It also attempts to capture the King and One Stair while active. The local machine used a separate low-priority slot for one drawless page at a time. Its wrapper disabled the GPU and WebGPU, checked load and memory pressure before starting and reserved 9 GB. Budget alarms are still printed by the walk itself. Keep that output with the recording.

To repeat just the camera and flight check, serve `site/next` at loopback, close any existing firstwalk session and run the [WebGPU probe](../../../../../tools/v3/journey-flight.mjs) from the rendering queue.

```sh
node tools/v3/journey-flight.mjs http://127.0.0.1:54102/one/ run-1/m3.json run-1-flight
```

The replay uses another profile. It copies only game save strings, presses the two title buttons and walks from the Red Door to the table. The report includes the trigger prompts, health, stamina, position, velocity, jump key state and floor contact. The images and report stay in the new folder.

## Retained normal playthrough

The first full run of `8bd27fa07` started in a blank profile at Dragon Gate and finished M6 in the same page. Its 148,333 observed frames took 2,475.1 seconds in game and 2,747 seconds by the wall clock. The player reached the lookout without turning, at 100 HP. The roof fight went from ten enemies to Ho in 62.6 game seconds. Both M4 flights ended on the intended landings. The only two fall-detector entries were the authored cable-car wreck.

**No accidental route falls. Two combat defeats.** The recorder's extra undefeated check failed at frame 28,726 on the Rail King and frame 62,354 on Kang's stair. The game brought Tao back to both fights. The bot did not resume a saved mission, change difficulty or leave the page. The [Kang pilot](../../../../../tests/one/kang-stair.ts) tries the first two warnings with a dodge and misreads every sixth blow before it learns. A victory on the first try would hide the retry case in these saves.

| Snapshot | Game seconds | Level | XP | Coins | Peak renderer entries in mission |
| --- | ---: | ---: | ---: | ---: | ---: |
| [M1](../../../../../tests/v3/journey/kept/m1.json) | 294.0 | 2 | 485 | 190 | 2,316 |
| [M2 at the Rail King](../../../../../tests/v3/journey/kept/m2-king.json) | 440.7 | 2 | 589 | 217 | |
| [M2](../../../../../tests/v3/journey/kept/m2.json) | 711.8 | 3 | 1,089 | 487 | 1,823 |
| [M3](../../../../../tests/v3/journey/kept/m3.json) | 1,211.0 | 4 | 2,160 | 875 | 2,055 |
| [M4](../../../../../tests/v3/journey/kept/m4.json) | 1,753.0 | 5 | 2,868 | 1,238 | 1,947 |
| [M5](../../../../../tests/v3/journey/kept/m5.json) | 1,977.4 | 6 | 2,970 | 1,544 | 1,959 |
| [M6 on the single stair](../../../../../tests/v3/journey/kept/m6-one-stair.json) | 2,351.5 | 6 | 3,962 | 1,706 | |
| [M6](../../../../../tests/v3/journey/kept/m6.json) | 2,475.1 | 7 | 4,282 | 2,082 | 1,859 |

Counting the observer, the final handoff held 52 fight listeners. In the first run the highest count during M6 was 55, in the second it was 53. The fixed-clock run skipped rasterisation and used no graphics device. Neither its reported page memory nor the peak object counts establish a live phone budget. Two stationary intervals of 65 and 21 seconds occurred around the return to Kang, and two of 58 and 79 seconds around One More Cut.

The [save filter](../../../../../tools/v3/journey-save.mjs) keeps the original storage strings for play, world and position, including the previous good copies. It omits machine preferences, counters outside the game and analytics. The `player` summary is read from those strings. Its `played` clock differs from the seconds above, which also include waiting on the page. The [reader check](../../../../../tests/v3/journey-kept.test.ts) reconstructs each snapshot, checks continuous progression and verifies the city, story and inventory records.

```sh
node tools/test.mjs tests/v3/journey-kept.test.ts tests/v3/journey-saves.test.ts
```

To repeat the roof test in a fresh profile, use the [cold train probe](coach.md#repeat-a-cold-read) with `COACH_SAVE=tests/v3/journey/kept/m2-king.json`. For the stair pilot, give [the stair probe](../../../../../tools/v3/stair-play.mjs) the M6 stair JSON as its second argument. The M6 completion save is the onward handoff.

## The rooms that outlived their fights

The first held build was `8bd27fa07`. Seven lesson callbacks appeared three times each after M6. The ordinary school should be the only one left. The total listener count rose from 36 at the M5 handoff to 52 after M6. The count alone did not identify what could be released. Repeating the actual start and stop on a live fight did.

| Place | Before each visit | After one visit on the old code | After each of three visits on the repair |
| --- | ---: | ---: | ---: |
| The exchange on the roof | 9 | 17 | 9 |
| The room as the house falls | 10 | 18 | 10 |

Each loaned set of moves retained seven listeners. One extra callback in the exchange held the opponent. The last callback in the house kept listening for a parry. The same house left a reference to its lamp and kept its dust rule in the city's shared test for darkness. [The M6 check](../../../../../tests/v3/journey-step.test.ts) exercises both interruptions and the return to the street. `2dafa349` closes those paths. The tests of the forty seconds, both stair choices, the existing exits and the number at the end ran with that change.

A second retention path appeared in the hearing warnings for M4 and M11. A warning had no stop method. Its three screen marks and both particle meshes could stay with the scene. `45dca72b` releases both buffers and materials, retires the mark and sound listeners and returns the last dimmed lamps and backdrop. The [transition test](../../../../../tests/v3/journey-ears.test.ts) interrupts a dark frame three times. It also gives another scene the lights, background and darkness rule first and checks they survive the previous room's exit. These are local component and mission tests. The five walks still use the original held build for comparison.


## One save across later pages

An [onward walk](../../../../../tools/walks/earned.mjs) takes a retained mission completion. It opens a new, empty browser profile, restores the allowed storage strings and chooses ordinary Continue. Before giving input, the [reload check](../../../../../tools/v3/journey-resume.mjs) compares the inventory, level, experience, coins, earlier outcomes, choices, flags, location and difficulty with that file. The player has to stand within three metres of the saved point on the same map. It writes a copy of the incoming handoff alongside every output. It makes no changes to the world marker, progress or difficulty.

Use the existing preparation steps on a disposable copy with `earned` in place of `first-six`. The initial directory in the last command must contain a fresh walk's real log and saves. A later page can cover a sequence of missions up to the time limit. Choose a new output directory each time. When finishing M20, also set `WAY` to `cut`, `turn` or `hand`. The choice tells only the keyboard controller which key to hold. The walk checks the actual choice in the quest log.

```sh
NINE_SAVE=tests/v3/journey/kept/m6.json NINE_TO=7 NINE_EVIDENCE=after-six node tools/walk.mjs earned site
node tools/v3/journey-line.mjs fresh-walk after-six
```

The [join audit](../../../../../tools/v3/journey-line.mjs) compares the complete incoming file with the previous outgoing one, including the old good copies. It requires successively earned completions and an advancing character clock. It reports a partial campaign as incomplete. It also returns a failing status for deaths, enemy losses or unexpected falls, even on a complete campaign. Running it on the first page alone found 148,333 frames through M6, the two known defeats and zero falls outside scenes. This is a controller record. It cannot establish how a human finds the route or score the game.

## Three independent starts and the next earned mission

The first three fresh profiles ran the same production snapshot `8bd27fa07`, a Normal campaign and the ordinary-key controller. Each reached M6 in one page. Scripted drops were classified separately. The extra undefeated check stayed red after the game’s normal combat retries.

| Profile | Observed frames | Wall seconds | Unexpected route falls | Combat defeats |
| --- | ---: | ---: | ---: | --- |
| 1 | 148,333 | 2,747 | 0 | M2 King, M3 Kang |
| 2 | 145,447 | 2,649 | 0 | M2 King, M3 Kang, M6 Free |
| 3 | 148,168 | 2,718 | 0 | M3 Wardrobe, M3 Kang |

The [five-run audit](../../../../../tools/v3/journey-five.mjs) needs five distinct input logs. It checks the aggregate fall allowance and reports the combat losses. Two walks still remain. These are controller observations without rendering. They do not certify visibility or human play.

A new profile on `e1f35fe5b` took the exact first profile’s incoming M6 strings and selected Continue. It entered Red Door at level 7 with 4,282 XP and 2,082 coins. M7 took 15,889 observed frames, 266.6 s of game time and 314 s wall time. No page errors, combat defeats or unexpected drops occurred. [Its retained M7 handoff](../../../../../tests/v3/journey/kept/m7.json) opens at level 8 with 4,788 XP and 2,570 coins.

### Temple Street

On the first M8 attempt, 225.8 to 229.6 seconds after the M7 handoff, four districts lost their look. Temple Yard, Coffin Stair, Hatless Street and the Well all failed in the same allocation of power circuits. The 35th district could get no group of seven. The 29th was already able to claim reserved market switches. A district still removing its meshes could also surrender its addresses before switching off its lamps.

`8d74f19d` consults actual wired streets until disconnection, keeps circuits 200–255 free for the market and hand lamps, and grows the CPU list in seven-float steps only if necessary. No lighting texture grows. The [circuit checks](../../../../../tests/v3/journey-circuits.test.ts) connect all published cards simultaneously, release them, reconnect in reverse and exercise a room reusing a switch through eight visits. The replay from the same M7 save, with only the four runtime files changed, passed all four former failures and reached Carry Kang at 240.4 s without a district warning.

Later in the original attempt the progress guard stopped the bot at 665.2 s during Hats. It stood at (174.346, 193.483, 58.715) while the arrow pointed at (174.5, 192, 59). The point lay within its 35 cm stopping circle horizontally and 1.48 m below its feet. The [pilot correction](../../../../../tests/v3/journey-step-off.test.ts) lets it take one pace along that same bearing when grounded over a lower waypoint after a stop. It leaves normal play, mission state and pathfinding unchanged.

The replay needed that extra pace seven times between 612.5 and 621.5 s. It reached the clear paving at 629.3 s and finished M8 at 1,056.8 s with zero falls or waits recorded. The [retained M8 save](../../../../../tests/v3/journey/kept/m8.json) holds level 9, 6,849 XP and 3,539 coins. This run predates the following change to the arrow.

The [reproduction with the actual mound triangles](../../../../../tests/v3/journey-mound.test.ts) found a player-facing problem too. By frame 16, the arrow pointed 32.4 cm away and 1.47 m below. It stayed there for the remainder of an eight-second stop. In `dab85d3b` the arrow carries that same bearing to the paving once the player stalls. It checks every half metre for a continuous descent, a clear path and the same floor. A controller following successive arrows went more than five metres without the extra pace. A second body walked the new bearing out and back. A wall, ledge, second deck and explicit goal below all kept the original target. The wider route checks passed 94 tests with one skipped. This is an isolated controller check. The longer campaign still needs to repeat that crossing on the changed runtime.

### Riverside and the Foundry

That page kept running through [M9](../../../../../tests/v3/journey/kept/m9.json) and [M10](../../../../../tests/v3/journey/kept/m10.json). It finished at level 11 with 7,896 XP, 4,889 coins and 348 HP. Across M8–10 the controller logged 98,988 frames in 1,652 seconds of play and 1,881 seconds on the clock. It recorded no falls, waits, combat defeats or page errors. The seven extra steps in Hats still count. The largest page reading was 2,132 MB in M8. On leaving the Foundry the page held 1,638 MB.

The first ordinary Continue after M10 stopped the audit at 2.9 seconds before any movement. The two reward IDs from the walking save came back in catalogue order. [The loader](../../../../../src/game/items.ts) does this intentionally. [The audit](../../../../../tools/v3/journey-resume.mjs) compares the same IDs including multiplicity while preserving all bag and claim positions. [These checks](../../../../../tests/v3/journey-resume.test.ts) use the real save and loader and reject missing or duplicated rewards and reordered gear. The game and the save stayed unchanged.

### M11 and the lamp

The retry on the unchanged M10 save matched every field at 3.5 s. A later controller failure in the second fork had a different cause. A fight took the hand back behind a bend it had already passed. The script kept aiming at the shaft through the east wall. A selection from the stopped input trace follows.

| Play seconds | Beat | World x, y, z | HP % | Enemies | Key events |
| --- | --- | --- | --- | --- | --- |
| 87.4 | forks | −155.8, 72.0, −95.8 | 100 | 0 | 322 |
| 102.7 | forks | −153.0, 72.0, −94.3 | 78 | 3 | 449 |
| 118.0 | forks | −149.5, 72.0, −93.4 | 79 | 0 | 561 |
| 133.3 | forks | −149.5, 72.0, −93.4 | 100 | 0 | 563 |
| 271.0 | forks | −149.5, 72.0, −93.4 | 100 | 0 | 563 |
| 287.2 | forks, guard stops | −149.5, 72.0, −93.4 | 100 | 0 | 563 |

The [physical reproduction](../../../../../tests/v3/journey-forks.test.ts) uses the actual drains. The old bearing cannot reach the shaft in eight seconds. The [hand](../../../../../tests/one/m11-keys.ts) can by first returning to the mouth of the right tunnel. It uses the same movement controls. No street or mission changed. A launch which still contained the earlier input bundle was stopped at the hatch.

The retry rebuilt the same campaign with only the [M11 hand](../../../../../tests/one/m11-keys.ts) from `194f9b8e`. All 6,162 output asset names were unchanged. Only `walk-10.js` changed in length. The hand left the fork at 115.2 s and cleared the iron door after a 102.8 s fight. M11 was complete at 275.0 s, without falls or waits. The fight ended at a different spot this time. The isolated body check above is the reproduction of the original shove.

| Earned handoff | Play seconds since Continue | Level | XP | Coins |
| --- | --- | --- | --- | --- |
| [M11](../../../../../tests/v3/journey/kept/m11.json) | 277.4 | 12 | 11,298 | 6,072 |
| [M12](../../../../../tests/v3/journey/kept/m12.json) | 508.4 | 13 | 11,298 | 6,822 |

M12 followed on the same page. The controller pressed Knock at (−64, 7.2, −93). The Captain Yip fight took 64.3 seconds and all 17 reported beats ran on their first try. The page recorded no falls or waits through M12.

### The relay, then the wards

The same M10 Continue reached the clinic and finished the next two missions on that page. No save edit, reload or controller recovery was needed. M13 used 866 key events and M14 used 910. The four long descents through the broken window were part of the scripted glide. The first went from y 357.02 to 288.03 over 7.85 seconds. The last ended on y 191.98.

| Earned handoff | Play seconds since Continue | Level | XP | Coins |
| --- | ---: | ---: | ---: | ---: |
| [M13](../../../../../tests/v3/journey/kept/m13.json) | 867.8 | 14 | 13,323 | 8,056 |
| [M14](../../../../../tests/v3/journey/kept/m14.json) | 1,089.4 | 15 | 13,839 | 9,064 |

The movement detector flagged two waits. The 40 seconds at (45.4, 328, −75.4) matched [the broadcast](../../../../../src/one/m13/bridge.ts). The 22 seconds at (0.3, 367.2, −39.4) fell inside [the desk and telephone exchange](../../../../../src/one/m13/studio.ts), which took 29.6 seconds. All 16 M13 and 11 M14 beats reported one try each. Across the four missions the page returned no errors, deaths, defeats or accidental falls. The 1,089 seconds of play used 1,159 seconds on the wall clock with drawing disabled. A separate browser then offered Continue at White Wards and read back the M14 position, level and currency.

### Back to the square and up to the ropes

Continue from the M14 exit offered White Wards, level 15. The walk followed the main arrow from the clinic to Dragon Gate Square, reached the doorstep at (1.0, 250.0, 93.1), then doubled back through West Market to the high village. There were nine street fights, all won. The controller pressed Open on the lift at (−176.1, 400.1, −94.1) and Go in to supper at (−177.9, 325.0, −64.3).

**One defeat.** In the dining room the fighter was at 4% health with two opponents left at 692.3 play seconds. The game reported `hero_down` at frame 41,008. The hand took the normal retry with 100% health and all four opponents back. At 736.5 s it reached the kitchen with 57% health. The [M15 save](../../../../../tests/v3/journey/kept/m15.json) arrived at 766.0 s on that same page, level 16 with 20,836 XP and 10,882 coins. The fall and wait detectors were clear. The run failed the no-defeat check.

The next stop in M16 was different. At 910.3 s the street led to (172.5, 395.1, −155.5). At 920.8 s the arrow rose to (178.6, 404.2, −154.2). At 930.9 and 941.3 s the hand had walked into the same wall at (174.5, 395.0, −155.4). At 956.3 s the progress guard stopped it back under the iron at (172.38, 395.12, −155.48), grounded at full health, with **Hook** on screen. The pilot used the ordinary door rule of less than 3.2 metres across and 3 metres up. It never pressed Q there. The 956 s segment failed completion and progress too. It reported no page error.

The [street pilot](../../../../../tools/v3/journey-street.mjs) from `8c9f8fe3` checks the actual Hook prompt, turns the view in small steps using the same camera input as the fight pilot and checks the marked ring against the raised arrow before pressing Q. The [two real iron fixtures](../../../../../tests/v3/journey-hook.test.ts) cover both roofs. On ordinary Continue from M15, at 156.1 s the hand withheld the key when the offer and arrow did not match. It pressed Q at 160.1 s from (173.2, 395.1, −155.5) with the ring at (174.5, 405.6, −155.5). At 162.8 s it stood at (175.9, 404.2, −155.5) with full health and pressed Go after the lift at 163.4 s. The game, combat difficulty and saved strings were unchanged.

### Return from the beach

The second climb back from Goodnight Bridge used the same ring at 528.5 s. The pilot landed at 531.1 s, took the second Hook from (199.4, 404.2, −152) at 538.7 s, then pressed Stand beside her at 547.6 s. This page finished M16 in 608 play seconds, 695 wall seconds and 36,281 animation frames with drawing disabled. There were eight Q presses. The 22 s still at (−209.9, 353.2, −174.7) covered the [wheel and change of light](../../../../../src/one/m16/shore.ts). The 29.78 s drop across the door transition moved the player 350 metres sideways. The fall detector recorded no accidental fall, and there was no defeat. The first fight on the ridge left the fighter at 6% at 196.1 s.

[The next save](../../../../../tests/v3/journey/kept/m16.json) arrived on Kite Roofs at level 17 with 24,228 XP and 12,324 coins. A fresh profile reopened it at (197.43, 410.46, −149.43), matched all Continue checks and offered Go up into the cloud.

### What the joins prove through M16

Running [journey-line](../../../../../tools/v3/journey-line.mjs) with `--interruptions` on the eight retained page logs returned **exit 1**. This is the failure report. Its 478,311 frames include the stopped M8 navigation attempt (39,769), M11 tunnel attempt (17,026) and first M16 approach (56,835, including the M15 exit). All three restarts used the preceding saved strings exactly. The three defeats were King, Kang and the dining room. The run recorded no lost opponents or accidental falls. No unbroken campaign is claimed.

The [M11 recording](../../../../../tests/v3/journey/kept/m11.json) also needs a warning. The counter had closed the quest, but `m11 amid` was still yes during warm-wall. M12 followed on the same page. The file is retained to show the timing fault. It is unsuitable as a between-mission Continue and [the strict reader](../../../../../tools/v3/journey-resume.mjs) rejects it. From `eff3f86c` the pilot waits for the exchange to finish and checks that the pending mission marker has cleared in storage. [Tests](../../../../../tests/v3/journey-line.test.ts) require the failure report to name the early recording. They forbid reopening it at a page boundary or replacing it with another slot.

The [warm-wall reload check](../../../../../tools/v3/journey-wall.mjs) reopens those exact strings on a fresh local profile, advances only that conversation with E and watches for Knock at the lower station. It also checks 812, one completed M11, normal difficulty and unchanged level, XP and coins. Run `node tools/v3/journey-wall.mjs http://127.0.0.1:54102/one/ NEW_DIRECTORY` against a local build. Syntax checked only. Whether closing the page during warm-wall strands the player remains unverified. The joined walk never closed the page there.

### The dance and the shield line

After pressing Go up into the cloud at 2.9 s the player reached the dance floor at 19.8 s with 77% health. The [rank of shields](../../../../../src/one/m17/rank.ts) took 70.2 s on the footbridge. The player held position at (227.9, 421.6, −96.7) and kept parrying. The input count rose from 274 to 314 across those samples. At 275 s the player reached General Mok with full health. His cut left the player at 93%. Each of the 19 M17 beats reported one try with 456 key presses for the full mission. Both fall and idle detectors were empty at 345.7 s.

The [Cloud Gardens exit](../../../../../tests/v3/journey/kept/m17.json) was recorded at 348.1 s with level 18, 24,228 XP and 13,542 coins. At 348.2 s the M18 arrow first pointed to the New Tower, 1,322 m away. This was the same page as the M16 Continue.

### The New Tower from Station Road

Through M18 the eight earlier pages plus this one account for 536,569 frames. The same three defeats, three stopped pages and early warm-wall recording keep the [failure report](../../../../../tools/v3/journey-line.mjs) red. This final two-mission segment completed normally with 58,258 frames, seven street fights won on the approach and no defeat, lost opponent, accidental fall or page error.

The tracker sent the player to Station Road. At 523.0 s, about 120 m from the west lock, the player reached (167.8, 250, 139.6). Over the next fifteen seconds the tracker pointed back and forth between z 132 and z 141. The pilot followed it twice across the eastern entrance. A street fight took the player onto Letter Walk. At 555.7 s the player stood at (151.9, 250.1, 105), already round the northern side of the locked tower. At 585.3 s the player pressed Look at the lock on the west landing.

That recording predates [the route correction](../../../../../src/districts/station-road-bridge/card.ts) in `0c03b086`. The district graph chose the south entrance at z 141. The floor search then sent the player north, back past that entrance. We kept the exit from the south grating onto the bridge, and gave the reverse direction a separate mark on the grating at (165.9, 250.04, 145.8). [The replay](../../../../../tests/v3/journey-tower.test.ts) checks the original thirteen positions and walks both ways to the west lock and the south grating. It also checks that the east gate opens only after M18. An earlier experiment moving both directions broke the return connection and changed the M3 stair choice. With separate marks the [M3 checks](../../../../../tests/v3/journey-arrow.test.ts) and [district connections](../../../../../tests/zone/on-foot.test.ts) hold again.

All 14 beats on the tower reported one try. The fighter reached the edge with 47% health. [The actual Knock checkpoint](../../../../../tests/v3/journey/kept/m18-knock.json) was written at 821.4 s with level 18, 32,379 XP and 14,276 coins. The two stationary periods were 45 seconds in Knock and 30 seconds in Next. The controller recorded 63.0 seconds for Knock, 30.1 for That Night, and 41.0 for Next. It left the tower and wrote [the M18 exit](../../../../../tests/v3/journey/kept/m18.json) at 973.7 s on the bridge at (57.5, 250.03, 143.4), level 19 with 32,379 XP and 15,600 coins. The page took 1,090 wall seconds with drawing disabled. View checks are separate.

### Six fights on the road back to Fei

The tenth page opened the [M18 exit](../../../../../tests/v3/journey/kept/m18.json) at (57.48, 250.03, 143.40), level 19 with 32,379 XP and 15,600 coins. This drawless run used the same build as the tower approach, before the Station Road direction change. The first arrow read 599 m. The player opened the door at (150.4, 250.1, 105), descended through Sparrow Town and spoke to Fei at 173.2 s on Red Door's terrace. Six street fights ended in wins with 18, 9, 5, 3, 18 and 9 blows. None knocked the player down.

At 182.5 s the [M19 downhill checkpoint](../../../../../tests/v3/journey/kept/m19-downhill.json) recorded the player at full health, level 19 with 36,034 XP and 16,285 coins. This is the active coach sequence. Use it as a coach checkpoint, outside the between-mission Continue test.

The coach arrived at 230.7 s with 49% health. In the valve hall the player went down at the water pair on frame 19,859. The ordinary retry reached the dark pair at 359.5 s and the last wheel at 386.9 s with 14% health. The player crossed the main, watched Every Screen and reached the [M19 exit](../../../../../tests/v3/journey/kept/m19.json) at 519.5 s with 18,746 coins. Level 20 stores the remaining 47,194 XP in `extra`. The [save test](../../../../../tests/v3/journey-kept.test.ts) compares lifetime experience across the level cap.

**The joined walk remains red.** Ten pages through M19 recorded 567,573 frames, four defeats, no logged falls, three stopped pages and the early M11 save. The last 31,004 frames include the valve retry. The archive stops before M20 and establishes neither ending. The earned rooftop camera check and warm-wall reload still need rendering evidence.
