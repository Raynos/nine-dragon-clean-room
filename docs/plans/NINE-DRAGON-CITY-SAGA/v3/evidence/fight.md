# The ten on the roof and the missing opponent

[B09 and B11](../REVIEW.md#the-thirteen-repairs) · [Combat](../PLAY.md#combat-worth-coming-back-for) · [Input probe](../../../../../tools/v3/fight.mjs)

## V02 · Before repairs

Two fresh Chrome profiles played the local production build of `8a68d5ad6`, city `878defec`, on normal difficulty. The probe steered towards the middle of the boarding mouth, jumped through the hatch, fought the three and the five, hooked across, pulled the brake and hooked back. It walked towards the nearest clipped guard, tapped a light cut about twice a second in reach and tried to parry late tells. It used the regular controls, with full drawing and an unaltered clock. Both runs saw all ten, then Ho, then the film. No runtime exceptions or lost-opponent reports.

| Layout | Ten to Ho, game clock | Wall time | Swings | Contacts doing damage | Blocked contacts | Longest gap between damage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 720 | 82.62 s | 88.32 s | 114 | 90 | 122 | 12.43 s |
| Touch emulation 390 × 844 | 78.45 s | 82.60 s | 103 | 89 | 93 | 11.78 s |

One swing can hit several guards. The blade, hook and camera could all select men still waiting their turn. Those men blocked every passing cut, even from behind. As the car started back, the ten also dropped towards fixed points in the world. In the moving-car test the last guard clipped on **6.52 m** from his assigned place along the roof.

The automated runs did not reproduce the reviewer's full 371 seconds. They did reproduce a miss of the two-minute target. With the ordinary bot, portrait framing, the first return lamp, seed 27 and 0.95 s between presses, the ten took **125.78 s**, including 19.10 s without dealing damage. There were 114 blocked contacts. At 0.68 s the same setup took 106.82 s. Leaving the blade down lost the fight in 33.98 s. These checks use the real Line, deck, rails, fighter, director and ten, with no refills or rescues. They are separate from fresh players or tests on phones.

### Opponents out of reach

Repeated the [city regression](../../../../../tests/foes/out-of-reach-city.test.ts) from `442d352ae`. On the Red Door stair a docker at (138.79, 188.3, 21.86) remained apart from the player at (142.2, 183.5, 19.6) for the entire 100 s control with recovery disabled. With recovery on he arrived after 8 s. The local correction put him straight onto another tread. On a flat floor with a waist-high wall and the grid ending just before his feet, the same correction moved a guard **0.89 m in one frame** in sight. With a complete grid he walked around the same wall, moving at most 0.087 m per frame.

Eight of the 14 deliberate two-flight separations in the city used the minute exit. They were M3 above, M7 both, M9 above, M20 both and M10 both. M10 below took 65 s. Each is a route defect. A separate isolated floor eight metres above a guard produced one logged exit, zero credit and zero XP.

## V04 · When the last guard cannot reach Tao

The [focused cases](../../../../../tests/v3/fight-reach.test.ts) keep ordinary movement, collisions, hit reactions and gravity on. A man standing just outside the surveyed floor now takes a step over real ground. The search samples the floor every 25 cm, checks the line at chest height and asks for a path from the other side. A pursuer in sight can run to a clear flank. To use the old hidden entrance he must first leave sight himself. If no entrance exists the original minute exit logs the position and removes him once, without XP.

| Reproduction | Before | After |
| --- | --- | --- |
| Waist-high wall, grid stopping 1.25 m short of the guard | 0.89 m jump in sight | Walked 3.02 m to the side, first attack at 7.70 s. Largest step 0.086 m. |
| Same wall, whole grid | Largest step 0.087 m | First attack at 1.23 s. Largest step 0.087 m. |
| Same floor with a four-metre hole in the routes | Guard disappeared from view | Walked to the flank and reached the player at 25.22 s. Largest step 0.087 m. |
| Baton standing over the player | Wound up a swing 2.07 m above him | Took the drop and came within striking height before swinging. |
| Missing home floor | Could reappear in front of the player or grant credit after 12 s | Used a loaded route from behind the camera. An isolated floor at the destination gave one logged departure after a minute, no credit and no XP. |

The ordinary guard on a landing used to stop with his body still resting on the lip, turn back and repeat. His next step now follows the path along the lower tread, with a floor check. A guard behind a closed door uses the opening beside it. In the hidden-route test he first walks behind a wall and returns from behind the camera. The test checks both ends of that move.

With the city under the existing test the Red Door docker again stayed apart for 100 s without recovery. With it he reached the player in 9 s. The M10 torch man below reached him in 5 s and M13 above in 23 s. **Nine route defects remain** in the 14 deliberate separations. M3 above, M7 both, M9 above, M20 both and M10 above took the 60 s exit. M5 below and M14 below took 61 s including the fall. Those last two previously ended with early credit for an absent floor and a man placed beside the player respectively. The upper room in the M14 test is unloaded. These artificial separations measure recovery and cannot establish the rate in normal play.

The control used the unmodified cases from `442d352ae`. The two lost-opponent files and the production recovery code were unchanged from that commit when measured. The six focused files ran 43 tests, including the existing rule for a man knocked away from a real home.

```sh
TRACE=1 node tools/test.mjs tests/v3/fight-reach.test.ts tests/foes/out-of-reach.test.ts tests/foes/out-of-reach-city.test.ts tests/foes/comes-again.test.ts tests/foes/too-early.test.ts tests/foes/turns.test.ts -- --silent=false
```

An [additional Red Door run](../../../../../tests/v3/fight-city.test.ts) used the whole loaded city with the player standing still. No refills or position resets. The docker walked 11.59 m, including 6.29 m with an unobstructed sightline inside the player's field of view. The largest single frame of travel was 0.099 m. He reached the stair below and landed a real hit at 11.20 s. The player had 206 HP left.

```sh
TRACE=1 node tools/test.mjs --minutes 5 tests/v3/fight-city.test.ts -- --silent=false
```

## V04 · Return to the car

All ten still drop from the pylon and clip on. Their landing points travel with the roof. The two at the hatch go first, then three take the open roof. In the next pair the first man braces his baton as he crosses. He can cover the other guard only by standing between Tao and that guard. A side step or a heavy cut beats the baton. A stopped cut names the baton using the existing contact word and hint. The last three give ground when their lead breaks. A man already swinging finishes his blow first.

The two rear guards of the middle groups stay on their lines after a throw. A man stranded on a platform beyond the end is hauled back to fight with his current wounds. In the [stranded reserve test](../../../../../tests/v3/fight.test.ts) the tenth man was put there at 3.18 s, his line took his weight at 15.18 s, and he stood on the car again at 18.33 s. He still had to fight. No health values, damage amounts, difficulty or story outcomes were changed.

With normal difficulty and the ordinary hand, the two lamp landings gave these times in seconds. The last column uses the first lamp and seed 27. The test runs at the game's tick rate with a moving car and the real camera.

| Layout | Lamp 0 | Lamp 1 | 0.68 s between presses |
| --- | ---: | ---: | ---: |
| Desktop | 60.72 | 57.20 | 76.97 |
| Portrait | 62.25 | 63.83 | 76.33 |
| Landscape | 60.53 | 64.05 | 76.32 |

The slow portrait input that originally took 125.78 s finished in **86.57 s**, with 14 blocked contacts and 3.50 s as the longest gap between damage. The passive player lost after 28.38 s. The six regular runs had ten clips each, no landing drift at centimetre precision, two guards fighting at most, one committed attack at most, all three next groups stepping out before the last man was down, and no yields away from the line. The braced baton crossed 1.69 to 2.18 m. The checks include Ho going over by himself and the authored result of Zhen's duel.

```sh
TRACE=1 node tools/test.mjs tests/foes/m1.test.ts tests/v3/fight.test.ts tests/duel/zhen.test.ts tests/one/one-hand-street.test.ts tests/one/one-hand-lessons.test.ts -- --silent=false
```

### The guard at the rail

The first landscape run still showed three nameplates and an arrow for a reserve. Reserves continue to move, clip on and count towards the ten. Their names, arrows and map dots now wait until they step forward. The moving-car test checks the HUD's own roster and visibility rules.

The first frontal stop says **Baton**. A second gives the current heavy input in the existing hint box. In the two [answer runs](../../../../../tests/v3/fight.test.ts) the player reacted after 0.25 s. Right click on desktop and holding Cut on portrait both drove a heavy blow through that same guard. The fights finished in 56.28 and 58.22 seconds. The box clears on a successful answer, gives other story instructions priority and keeps the ordinary three-contact rule for foes without a bound action.

### Zhen's first reply

Continuing the portrait save after Ho caught a second problem. Zhen met **122 consecutive cuts** and never lifted her point to strike. Tao had 100 HP when the scene ended. In the [car reproduction](../../../../../tests/v3/fight-duel.test.ts) he swung 123 times with the real portrait camera. Both swords were in view from the side. The director measured from Tao's feet and classified her as behind him. She spent 51.57 s waiting to attack. Each contact paused her for a moment, restarting the 2.2 s wait. The longest uninterrupted request lasted 0.53 s. A bot that aims its own camera straight at her misses the problem.

In this first duel a sword within three metres and in front of the camera's direction now counts as close. She still needs a clear line, a free attack slot and a full warning. Her blade now names the guard at contact. Repeated cuts give the parry input for a short cut or the dodge input for a thrust. No cue gives away how the duel ends.

| Actual car and camera | Before | After |
| --- | --- | --- |
| Repeated light cuts, portrait | No warnings, no hits taken | 19 warnings and 19 hits, minimum 10 HP |
| Repeated light cuts, landscape and desktop | 19 warnings and 19 hits | 19 warnings and 19 hits, minimum 10 HP |
| Timed parries, portrait and desktop | Unmeasured | 29 warnings and 14 clean parries, no hits taken |

All five runs had three opening touches. The first warning came at 3.72 s. Three clean parries earned the change of guard. In all five the blades locked after a minute and the scripted end fired once. The combat log calls that event `gave_up`. There were 130 passing tests in the following twelve files, including the other duels and the market after the fall.

```sh
TRACE=1 node tools/test.mjs tests/v3/fight.test.ts tests/v3/fight-duel.test.ts tests/foes/m1.test.ts tests/duel/zhen.test.ts tests/duel/one.test.ts tests/duel/both.test.ts tests/duel/fourth.test.ts tests/play/weak-cuts.test.ts tests/one/one-hand-street.test.ts tests/one/one-hand-lessons.test.ts tests/kit/wreck.test.ts tests/v3/readability-fights.test.ts -- --silent=false --reporter=verbose
```

### Rendered runs after staging the ten

The same fresh-start probe played from the street to the film after Ho. Each run saw ten guards clip on, at most two available targets and one committed attack at a time. There were no withdrawals or runtime exceptions. These are separate Chrome runs on the shared machine. The two touch sizes use emulation.

| Layout | Ten to Ho | Wall time | Swings | Damaging contacts | Stops with a reason | Longest gap between damage | HP lost to blows |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop 1280 × 720 | 64.92 s | 69.09 s | 93 | 74 | 7 of 7 | 4.97 s | 7 |
| Portrait 390 × 844 | 57.87 s | 62.68 s | 66 | 68 | 6 of 6 | 3.12 s | 0 |
| Landscape 844 × 390 | 58.78 s | 61.58 s | 87 | 75 | 7 of 7 | 2.82 s | 7 |

The desktop build included the moving-roof changes in progress. Both touch runs included `c8a5f676b`. All three preceded the nameplate and first-duel fixes in `7827e2ee3`. The portrait trace sampled as many as seven plates. The moving-car tests above cover the subsequent fix. The earlier portrait continuation reached the wreck after the silent duel. A browser repeat of the corrected duel through the wreck remains outstanding.

### Repeat the browser probe

Serve the matching built game on 54111. Run each layout separately in an unused profile and give it a fresh output directory. Preserve the same browser profile between the first two commands for Continue. The probe writes screenshots, first samples at changes of beat, one-second samples and the event log. It closes its own named browser. Summaries measure from the first sample of the ten to the next beat, including travel and the last quiet second.

```sh
node tools/v3/fight.mjs "$out/portrait" portrait
node tools/v3/fight.mjs "$out/duel" portrait --duel
node tools/v3/fight.mjs --report "$out/portrait" "$out/duel"
```

## V10 · The same cut in three fittings

The [mechanical comparison](../../../../../tests/v3/fight-fittings.test.ts) uses a level-six fighter, a level-six opponent, the same blade and the same plate coat. It reads real contact events and the travel of the collision body. The fittings come through `wornOf`. The smith, entitlement gate, Arc, item cards and save handling belong to the bow work.

| Fitting | Planted parry | Dodge on flat ground | Maximum HP | Light cut at a man 6.25 m beyond a clean landing |
| --- | --- | ---: | ---: | --- |
| Standard | Frontal counter | 5.05 m | 208 | Miss |
| Guard | Turns the man 135° for a counter to his back | 3.79 m | 208 | Miss |
| Runner | Frontal counter | 5.05 m | 196 | 4.40 m step and one hit |
| Arc | Frontal counter | 5.05 m | 208 | Miss |

Before the changes the Guard never turned him, the dodge went the full distance and the Runner stepped 0.32 m and missed. The turn now works on an immediate reply as well as one after 0.35 s. Moving into the parry or parrying a man fixed to a post gives no turn. Both dodge lengths took 25 ticks with the same 17 protected samples and 18 stamina cost. The short dodge also stayed on a narrow 17-tread flight at three angles and two start times.

Runner gives the next light cut up to 1.4 m more travel during the first 0.85 s after landing. It needs a target. An early release, changing fittings or waiting 1.2 s lost the opportunity. A gap or a wall stopped the step entirely. Landing without cutting never adds motion.

A cut pressed as a bullet turned used to disappear while the guard stayed up and the reflected shot landed. It now fires once after the two hit stops, 0.45 s after the parry in this case. A dodge cancels it. The ordinary blade buffer and the time allowed for a parry are unchanged.

```sh
TRACE=1 node tools/test.mjs tests/v3/fight-fittings.test.ts tests/v3/bow-combat.test.ts tests/v3/bow-fittings.test.ts tests/combat/moves.test.ts tests/combat/parry.test.ts tests/combat/step-in.test.ts tests/combat/dodge-way.test.ts tests/combat/counter-beside.test.ts tests/combat/skills.test.ts tests/move/stair-hands.test.ts tests/move/dodge-down-a-stair.test.ts tests/move/off-the-roof.test.ts tests/foes/hired-and-zhen.test.ts tests/zone/strong.test.ts -- --silent=false
```

## V10 · Five opponents who stop a blow

In the [contact tests](../../../../../tests/v3/fight-heads.test.ts) a level-matched player pressed attack twice on a training floor. Each pair met a real guard. Before the changes none of the five pairs gave an action on the second stop. The first two blows took the same amounts of health before and after the change.

| Opponent | Earlier contact | Current contact | Action after two stops in this position | Damage |
| --- | --- | --- | --- | --- |
| Yeung | No reason | Cup guard | Parry his cuts to rock his tea | 34, 32 |
| Fung | No reason | Felt you | Move with the wind, then pause | 63, 60 |
| Tsang | Blocked | Gloves up | Dodge three punches up close | 2, 2 |
| Tsui | On the card | On the card | Use a heavy blow, absent from this wall | 11, 10 |
| Fok | Too dark | Too dark | Set the lamp down and move away | 14, 13 |

Each answer resolved to desktop, touch and gamepad controls. A story instruction replaced the advice on all five, and the advice expired behind it. These are binding and combat checks. They do not measure legibility on a physical screen.

The tests also exercise later states, including an extinguished lamp, a lit window, the stopped wheel, the bell, the uppercut, a spill and an open guard. Some checks select the round directly and ask the opponent how a blow would land. In a separate three-round fight with Tsui, light attacks, dodges and parries reached the last-blow rule without taking the optional close finisher. Two familiar blows brought up Heavy. Pressing it ended the fight and cleared the hint.

```sh
node tools/test.mjs tests/v3/fight-heads.test.ts
```
