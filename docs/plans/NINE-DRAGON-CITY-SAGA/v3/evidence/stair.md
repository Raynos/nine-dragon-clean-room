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
