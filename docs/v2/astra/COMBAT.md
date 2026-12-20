# M7 combat fairness

## December 20, 2026

The West Market test starts the authored fish-pump confrontation through its normal prompt, walks through the Food Deck to the Car Deck entrance and invokes the camp’s encounter activation there. It samples distinct foes with an unfinished attack or a live projectile every tick. Warning time runs from the emitted tell to actual damage, in simulation seconds. Offscreen uses the fight camera’s horizontal visibility test at contact. Costly means damage above a quarter of full health.

| Player level | Ticks with both groups awake | Ticks with both groups attacking | Peak attackers | Ticks with a hostile shot | Hits | Shortest offscreen warning | Shortest costly warning |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 3 | 649 | 0 | 1 | 10 | 5 | 1.200 s | 1.200 s |
| 6 | 591 | 13 | 2 | 37 | 5 | 1.450 s | 1.200 s |

After the duel changes, the level-three camera happened to see every damaging strike. To keep checking the offscreen warning, this run turns away for the end of a locked swing before returning to the gunner. Both groups must still contribute, projectiles count until they land, and the original timing and overlap requirements apply.

### A cleaver on Covered Road

A player holding still could leave the fighter walking in a circle for at least eleven seconds. The short chop reaches from 0–2.5 m, the run starts at 3 m and the fighter used to orbit between them. The stair also exposed a difference between the maximum height for circling and for striking. One opponent now closes the gap and steps into view. Groups continue to use the flanks. The idle camera values an unobstructed line to the opponent even when the attacker is between the hero and the eye. Turning the camera by hand keeps priority.

The [distance tests](../../../v2/tests/combat/reach.test.ts) cover both sides, three gaps and the longer chop. The [street tests](../../../v2/tests/chapter/street-duels.test.ts) reproduce four starting places using real Square ground. All four reached a stationary target inside six seconds, without a rescue. The human test is whether the incoming attack is as legible on a small screen when you are moving.

### The first parry by touch

![Wind-up, perfect parry and counter using the actual touch controls](photos/first-parry.jpg)

In a fresh game, stage one Cleaver Boy at (−99, 250, −28.5) and face him from (−101, 250, −28). A held tick in Chrome let us tap the live touch buttons just before contact and step through the resulting exchange. Portrait 402 × 874, about 67 ms before the chop, gave a perfect parry and a counter for 32. Landscape 844 × 390, about 183 ms early, gave an ordinary parry and a counter for 35. Damage also depends on the hit, so these two values do not compare counter power. Both showed the matching hint and kept the status clear of the health bar. The minimap retained the objective while the large marker stayed out of the fight. This is a timing and presentation check in WebGL2 phone emulation. An uninterrupted attempt on a device remains open.

The Hawk stress test uses his authored first-phase moves, a visor gunner and a reinforcement actually called by a runner. The peak was two attackers, including 29 ticks with Hawk and an add attacking together. The 300-second mixed crowd and 600-second arena soak also passed. Across the soak, 52 hits and eight defeats occurred. The shortest warning was 0.600 s. Sampled contacts stayed inside the warning geometry within the test’s 0.15 m tolerance.

### Defeat and retry

Both fresh campaign routes completed using the controller’s normal movement and actions. Iron Han, Red Mask and Hawk each took one attempt in both runs. Pursuing Ma lost once to a cleaver on the 9:40 and three times to Gauge Yard’s Red Pole. Opening the gates lost to the same attacks and three more times to Red Pole during the escape. The separate replay from the wheel added one escape defeat. All 51 focused tests passed, including the interrupted-copy reset, save and reload during a wave, no second payout for the same guard, and Hawk’s staged health and verdict.

Before the fix, a surviving Gauge Yard blade retreated to its entrance and went idle. The copier could finish with zero awake foes and the wave could never advance. The raid controller now owns the attackers’ retreat and retry. The other regressions cover a 0.500 s stab after the camera turns, a projectile crossing thin cover via its hit radius, a bullet dealing 46 HP while a boss ending locked controls, and the Switch House rail retaining its attack reservation while charged.

### Difficulty and remaining evidence

The same ordinary pilot won all 120 isolated level-matched pack fights before and after, with mean winning times of 13–17 s. Mean health left was 60–75% after the fix. The level-four Painted Faces sample rose from 64% to 75%. Other pack means were unchanged at the listed precision. First attempts against ordinary elite variants stayed at 33/40 wins for Red Pole and Neon Hawk and 23/40 for Red Mask. After learning their moves the same pilot won 38/40, 40/40 and 38/40 respectively.

The isolated packs do not establish the target human loss rate of about 10%. The campaign evidence is two seeded controller routes and a replay. Rendered warning legibility, audible warning clarity and human loss rates on desktop and phone still need playtesting.

## Reproduce

```bash
pnpm v2:test tests/chapter/{fish-pump,defense,switch,surgery,hawk}.test.ts \
  tests/combat/{fairness,weapon-kit,han,rules}.test.ts --disableConsoleIntercept --maxWorkers=2
pnpm v2:test tests/combat/{crowd,soak,packs-low,packs-high,elite-neon-hawk,elite-red-mask,elite-red-pole}.test.ts \
  --disableConsoleIntercept --maxWorkers=2
CHAPTER_COMBAT=1 pnpm v2:test tests/chapter/journey.test.ts --disableConsoleIntercept --maxWorkers=1
```
