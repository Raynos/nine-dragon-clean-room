# Mission 6 · The only stair

[B11](../REVIEW.md#the-thirteen-repairs) · [Stair requirement](../PLAY.md#repair-the-path-under-the-player) · [Replay](../../../../../tests/v3/stair.test.ts)

## V02 · Before repairs

**Open on `72610018f`.** On Normal, 19 of 30 players cleared the stair in three tries. Only 15 did it without a fall or a lost guard. The second pair of shields accounted for 39 of the 51 defeats. Four defeats came against the first pair and eight against the sergeant. Successful attempts took a median 45.6 seconds and left a median 19% health.

| Normal | First clear on try 1 | Try 2 | Try 3 | Still blocked | Through by 3 |
| --- | ---: | ---: | ---: | ---: | ---: |
| December 26 replay | 6 | 8 | 5 | 11 | 19 |
| No fall, five guards beaten by the player | 6 | 5 | 4 | 15 | 15 |

The first count follows the old checker. The second rejects any winning attempt where a floor went out from under the player or the house put them back (seeds 12 and 13), or where the game removed a lost guard (9 and 20). Both counts stop at the first exit. Seeds 0, 1, 5, 6, 7, 8, 10, 18, 23, 24 and 26 never reached it.

### Reproduction

Run `STAIR_TRACE=1 node tools/test.mjs --minutes 9 tests/v3/stair.test.ts -- --disable-console-intercept=true`. Each line gives the seed and the attempts in order. The finish is the low landing after two drops, just as the route turns onto the gallery to the old floors. The earlier forty-second exchange and the decisions on the roof are separate beats.

The original temporary dice test was absent from the tree. The December checker’s recorded commands supplied its fight seeds (`m6 fall 0` through `m6 fall 29`), input formula and settings. We use the mission’s Faller with the same delayed perception. Within 5.4 m it misses a quarter of the warnings, drawn once per warning from fight time and guard position. For those noticed it waits over 350 ms. It still has to finish a cut before it can parry. The stair shove takes 850 ms. Level 7, tier 2, first entry at 85% health, regular city damage cap of 22%, then the city’s retry multipliers of 0.85 and 0.70.

This replay calls the mission’s `one-stair` beat and its real fight directly, omitting the runner’s wait between deaths. The fight clock and random sequence continue between attempts. It stops at three tries where the old run allowed five. The first three counts agree exactly. The earlier trial with a single attacker and a further 0.6 s pause reached 24 of 30 by three according to the checker’s log. That was an experiment outside the shipped game.

## V03 · After repairs

**All 30 cleared both drops in at most two tries on Normal.** With the same player and settings as the baseline in `1bc20f67e`, 26 got through first time. Seeds 5, 11, 12 and 26 lost to the sergeant and got through on their second attempt. The player defeated all 150 guards across the winning attempts. No falls, lost guards, overlapping attackers or timeouts in the 34 attempts. The regression now requires 27 clean exits by three.

The next 30 seeds, 30–59, gave 26 clean first clears and four on the second attempt. Three losses came at the sergeant and one at the second pair. Set `STAIR_MORE=1` to run this extra group alongside the original 30.

| Winning attempts | Median time | Median health left | Median hits taken | Median parries |
| --- | ---: | ---: | ---: | ---: |
| Original 30 seeds after tuning | 50.4 s | 30% | 4 | 5 |

Seven finished below a quarter of their health. The two controls on seeds 0 and 17 show what the player earns by reacting. The attentive Faller parried eight blows in each run and finished in 38.7 and 39.6 s. Cutting without blocking lost both fights to the first pair after 12.6 s. A trial with longer warnings (1.10 s shove, 1.05 s poke) gave 28 first clears with 66% median health at the exit. The final one-second rhythm keeps the fight closer.

### What changed

The [stair shields](../../../../../src/kit/bouts/house.ts) still lock together and press forward. On Normal each leaves the other's 0.8 s recovery free for an answer. A parry leaves the full 1.25 s that the shield opens. Hard still allows overlapping attacks. Both short attacks give one second of warning, long enough to finish a cut and raise a blade. The sergeant shares the shove timing. His 1.65 s charge, damage, health and the five-guard sequence are unchanged.

A shove across the three-metre landing could leave the player hanging off its edge, out of reach for the rest of a run. The short shove now pushes at 8 m/s. During a drop, following the old light led some players within 20 cm of the breaking outer steps. The orange light now lines up with the middle of the permanent treads on the inside. The steps still break and standing on one still hurts.

On a fresh start at the stair, [the first shield gets the Stop call](../../../../../src/one/m6/fall.ts) that a continuous descent heard in the open room. Slide waits until the charge is close enough and within the last 0.75 s. An earlier press spent the dodge before the slide was possible.

### The drop from the corridor

Coming from the corridor in the built game gave a frame full of wallpaper. A checkpoint start on the landing skipped the problem. The new test follows the actual fight, moving house and camera from the corridor through the first half second of a warning. At 30 pictures per second, on all three aspect ratios, the camera was still passing through walls for seven of the eight pictures on the way down. A ray from the camera pivot to the eye hit something more than 30 cm before the lens in one picture.

The camera now leaves corridor mode as the player's feet clear the 28 cm floor. It dips under the leaning wall and draws in to 1.3 m through the 2.33 m opening. The spring extends on landing. The existing 30 cm lower shoulder and 0.15 rad tilt ease away after the second drop. The same replay with 16∶10, 402∶874 and 874∶402 framing found zero blocked rays, zero frames in corridor mode under the floor and no frame on the landing with the player hidden. Set `STAIR_LENS=1` on the test command for the per-frame trace.

A second obstruction showed up on a phone in landscape. When the top landing sank, the camera could move behind the neighbours’ end wall and leave just the charge indicator visible. A solid-only ray missed it. The mission now limits how far the lens reaches towards that wall, leaving 45 cm in front of its inner face. The regression uses the recorded position, 5.44 m arm and heading. A trial adding a camera-only physics body changed the fights and left only 19 clean wins. We dropped that approach. The final adjustment leaves the physics world intact and all 34 attempts match the earlier combat trace.

### Built game on touch

The [touch replay](../../../../../tools/v3/stair-play.mjs) starts at an earned, active `one-stair` save on the ordinary game page. The level 6 character played through the doorway, roof, cart and corridor from the Red Door save. Run `node tools/v3/stair-play.mjs http://127.0.0.1:54104/one/ beat-one-stair.json new-folder landscape` with the built page served there and the earned browser storage under `kept`. The script observes visible threats, waits before guarding, misses every fourth ordinary warning and uses the onscreen controls. It records the actual fight and touch events and a camera trace in `walk.json`.

The first trial defeated all four shields but repeated the dodge four times on one charge and fell. The final replay responds once per warning. At 874 × 402 and 2× scale on Normal it reached `old-floors` first try in 62.5 s of mission time. It registered 48 trusted touch presses, 35 cuts, ten parries including seven Stops, two hits taken, both drops, five direct kills and no fall. Both the shield and charge captures show the threat. The lens log found no hidden player, obstruction or blow from offscreen. Closest arm was 1.40 m.

This was a scripted novice-style check with browser touch emulation. A human novice and physical phone remain untested. The successful run saw both calls and used the parry against the charge. It did not execute a Slide.

### Story and continuity

All 69 checks in `tests/one/m6.test.ts`, `tests/one/m6-save.test.ts`, `tests/one/one-more-cut.test.ts` and `tests/kit/apart.test.ts` passed together. The two complete mission runs took 48 and 44 seconds on the stair. They retained the forty seconds in the doorway, the separate roof and cart choices, the quiet floor, the children and the final count of 611. Reopening retained all four choice combinations. The headless checks exercise progression through the existing fallback for absent c7 and c8 frames. They do not assess the films.
