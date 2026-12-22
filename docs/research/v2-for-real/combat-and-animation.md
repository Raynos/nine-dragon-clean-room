# Why Nine Dragon's fighting feels worse, and what to take from the others

21 December 2026. Nine Dragon at `02565040`; the eight siblings at their
`origin/main` of 18 December. Nothing in any repository was changed.

## The answer

1. **The Courier's sword cuts behind him.** In both light cuts the blade never
   passes in front of his body. In the third cut and the heavy it drops behind
   his back and goes through the floor. The hit still counts, so sparks appear
   on a man 1.8 m in front while the sword points at the ground behind.
2. **The rules are not the problem.** Hit-stop, shake, input buffer, attacker
   limits and stagger match or beat the best sibling. The body does not show
   what the rules do.
3. **The timing is upside down.** The blade is fastest in the wind-up and
   slows into the hit. The best sibling is fastest at the hit.
4. **The legs do nothing.** No attack moves the feet. Step-ins slide him at
   17 m/s with his legs in a sprint, then stop dead in one tick.
5. **The first repair is small.** Four added poses and one number put the
   blade through the enemy in a scratch copy. Do that, then let the owner compare.

See it: `(scratch, not kept) combat/vid/nd-big.jpg`
(eight frames of one cut, from today's public build).

## 1. Which siblings are best

Scores are from each room's newest review, out of 10.

| Room         | Review | Combat | Hero   | Combat | Enemy  |
|              |        | fun M7 | motion | anim.  | anim.  |
|              |        |        | A2     | A3     | A5     |
|--------------|--------|-------:|-------:|-------:|-------:|
| Showcase     | R3     |  **7** |      7 |      6 |      7 |
| Mossgate     | R3     |      6 |      7 |      7 |      7 |
| Signal Dunes | R2     |      6 |      6 |      7 |      7 |
| Brasscap     | R2     |      6 |      6 |      7 |      7 |
| Sky Reach    | R2     |      6 |      7 |      6 |      6 |
| Pine Hollow  | R2     |      6 |      6 |      6 |      6 |
| Driftwood    | R2     |      5 |      6 |      6 |      6 |
| Nalati       | R2     |      5 |      5 |      5 |      6 |
| Nine Dragon, |        |        |        |        |        |
| old V1       | R1     |      5 |      7 |      7 |      6 |
| Nine Dragon, |        |        |        |        |        |
| early V2     | slice  |      5 |      6 |      5 |      5 |

The current Nine Dragon build has no review. The early V2 row is one reviewer
working from stills.

**Combat: Showcase, then Signal Dunes and Mossgate.** Showcase has the only 7
("hits are crunchy"; a heavy that "holds before contact and lands a visible
stagger"). One of two reviewers also gave Signal Dunes and Mossgate a 7.

**Animation: Mossgate, then Signal Dunes and Brasscap.** Mossgate is the only
room with 7 for hero motion, combat animation and enemy animation together.

**Take the code from Showcase and Signal Dunes.** Both use a posed skeleton
like ours, so the ideas carry over. Showcase's weakness, by its own review, is
a swing that looks small beside its effects. Do not copy its effects.

## 2. What I measured

I ran Nine Dragon's real fight code and real Courier body at 60 frames a
second against a standing enemy. I ran Showcase's pose code on its own clock.

**Where the blade is when the hit lands.** 0° is straight at the enemy.

| Attack               | Blade     | Blade to  | With the  |
|                      | direction | enemy,    | scratch   |
|                      | at hit    | now       | fix       |
|----------------------|----------:|----------:|----------:|
| Jian cut             |      112° |    1.86 m |    1.09 m |
| Jian back cut        |     -117° |    2.07 m |    1.29 m |
| Jian thrust          |       30° |    1.29 m |    0.40 m |
| Jian heavy           |       31° |    1.35 m |    0.41 m |
| Butterfly left       |      115° |    1.49 m |    0.54 m |
| Butterfly right      |     -119° |    1.68 m |    0.68 m |
| Showcase light 1     |       38° |         – |         – |
| Showcase light 2     |      -42° |         – |         – |
| Showcase light 3     |       -4° |         – |         – |

- The jian enemy stood 1.8 m away, the butterfly one 1.4 m.
- One frame before its hit, Showcase light 1 is at 1°. It lands as the blade
  crosses the enemy.
- With the scratch fix, the jian cut's closest approach is 0.39 m, one frame
  before the hit is shown. Before it, the closest was 0.97 m, on the first
  frame of the wind-up.
- The thrust and heavy put the tip 0.13 to 0.16 m under the floor at the hit.

**Blade travel per frame, first light cut, metres.**

| Game     | Wind-up and strike             | After the hit       |
|----------|--------------------------------|---------------------|
| Nine     | 1.01 1.22 .80 .51 .55 .46      | .15 (stop) .12 .08  |
| Dragon   |                                | .03                 |
| Showcase | .22 .67 .95 .66 .23 .57 1.07   | .83 .66 .41 .20     |
|          | 1.07 1.25 1.05                 | .10                 |

**Why it happens.** `slash1` has a pose with the blade behind the right
shoulder, then one with it at the left hip. Those two directions are almost
opposite. The blend takes the shortest turn, which goes round his back
(`src/hero/anim/clips.ts:150-177`, `Limb.lerp` in `src/hero/anim/pose.ts`).
`slash2`, `slash3` and `counter` have the same fault. Enemy chops and sweeps
and the second finisher go round the front correctly.

Then `onClip` (`src/game/courier.ts:37`) squeezes a 0.17 s wind-up into about
0.05 s, and calls it a hit after the blade has already slowed down.

## 3. The numbers side by side

Nine Dragon is the jian unless noted. Times in seconds.

| What              | Nine Dragon   | Showcase      | Signal Dunes  |
|-------------------|---------------|---------------|---------------|
| Light: press to   | .10           | .15           | .11 to .13    |
| hit               |               |               |               |
| Light: hit window | .07           | one moment    | .10           |
| Light: next swing | .33           | .31           | recovery .22, |
|                   |               |               | cancel at .12 |
| Third: to hit     | .17           | .26           | .20           |
| Heavy: to hit     | .36           | .38 plus a    | .12 after a   |
|                   |               | held charge   | charge pose   |
| Hit-stop, light   | .067          | .055          | .045          |
| Hit-stop, heavy   | .150          | .110          | .090          |
| Extra on a kill   | +.050         | at least .090 | +.060         |
| Shake, light      | about .06°    | about .08°    | .08 (own      |
|                   |               |               | scale)        |
| Shake, heavy      | about .17°    | about .36°    | .30           |
| Zoom, heavy       | -2.4°         | -2.5°         | not checked   |
| Knockback, light  | 2.6 m/s       | 2.5           | 1.5           |
| Knockback, heavy  | 8 m/s         | 9             | 6             |
| Input buffer      | .30           | .20           | .12; dodge .3 |
| Dodge out of a    | almost always | yes, except a | not checked   |
| swing             |               | loosed heavy  |               |
| Step-in           | 3 m at 17 m/s | 3 m at 15 m/s | .5 to 1 m     |
|                   | flat, dead    | easing down,  |               |
|                   | stop          | keeps 30%     |               |
| Turn to target    | one tick, up  | one tick, but | 9 m, 70° each |
|                   | to 180°       | looks first   | side          |
|                   |               | where camera  |               |
|                   |               | points        |               |
| Blend into a move | .05 of clip   | .08 from the  | .065 from the |
|                   | time, from    | last pose     | last pose     |
|                   | the idle pose |               | shown         |
| Blend out         | .16           | .16           | .20           |
| Feet in an attack | none          | .4 to .9 m;   | posed in the  |
|                   |               | stance 1.04 m | clip          |
| Widest stance     | .51 m         | 1.07 m        | not measured  |
| Poses per swing   | 5 or 6        | 7 on a curve  | 7             |
| Melee clips, hero | 3 for 12      | 13            | 36            |
|                   | sword moves   |               |               |

Enemies:

| What              | Nine Dragon           | Showcase              |
|-------------------|-----------------------|-----------------------|
| First enemy's     | .65 (running .75)     | .50 (leap .55)        |
| warning           |                       |                       |
| Its recovery      | .75, running .95      | .50, leap .60         |
| Attackers at once | 1 to level 3, then 2  | 1 at levels 1 to 3,   |
|                   |                       | then 2                |
| Gap between       | .9 falling to .35     | .25 to .70 per enemy  |
| attacks           |                       |                       |
| Light cuts to     | about 10              | about 4 to 5          |
| kill the first    |                       |                       |
| Light cuts        | stagger it on the 3rd | never; only a heavy   |
| Enemy step-in     | up to 3.4 m in .14 s, | charge at 18 m/s over |
|                   | walk switched off     | .75 s, body leaning   |
| Hit reaction      | bends away from the   | flash, lean, stagger, |
|                   | blow, .8 s, a step    | broken                |
| Death             | five ways to fall,    | bursts into crates    |
|                   | lies 3.2 s            |                       |
| Cloth             | simulated scarf and   | ribbon and coat tails |
|                   | coat                  | on simple springs     |

Nine Dragon sources: `src/combat/data.ts`, `feel.ts`, `fighter.ts`,
`balance.ts`; `src/actors/camera.ts`; `src/foes/data.ts`, `director.ts`,
`foe.ts`; `src/combat/bodies.ts`. Showcase: `src/data/moves.ts`,
`src/data/enemies.ts`, `src/systems/combat.ts`, `mobs.ts`,
`src/entities/humanoid/anim.ts`, `src/entities/player.ts`,
`src/core/camera.ts`. Signal Dunes: `src/rpg/moves.ts`,
`src/combat/tuning.ts`, `src/entities/humanoidMoves.ts`, `humanoidAnim.ts`.

## 4. What it looks like

- **Nine Dragon today** (recorded from the public arena page). At the hit the
  white trail is on the camera's side of the Courier, low and left. The sparks
  are on two men in front of him. He sinks into a crouch in about four frames.
  One enemy stands frozen on one leg, still in his running pose.
- **Showcase today** (recorded from its public page). The Courier's opposite
  number, Rook, faces the robot with his arms through it as it breaks. The
  blade itself is thin and hard to see. The effects carry a lot.
- **Signal Dunes** clip. The cut reads from the shoulders, and the front foot
  is out in a wide stance.
- **Old Nine Dragon V1** clip. A struck man turned solid white for a moment and
  the blade's arc filled the space in front. It read more strongly than V2.

Strips are in `(scratch, not kept) combat/vid/`:
`nd-swing.jpg`, `show-swing.jpg`, `signal-scim.jpg`, `nd-v1.jpg`.

**The pictures the owner flagged**

| Picture            | What I found                                         |
|--------------------|------------------------------------------------------|
| 10, attack and     | With no direction pressed, a swing may pick a man    |
| camera             | behind and turn the Courier 180° in one tick. That   |
|                    | matches the picture; I did not replay the moment     |
| 18, cutscene pose  | First-person arms and bow drawn over the scene.      |
|                    | Fixed in `83aefdc3`, eight minutes after his shot    |
| 11 to 16, hand     | One cause was fixed in the same commit. NEXT.md says |
| stuck up           | another may remain. Still open                       |
| 19 and 20, Hawk    | Both rebuilt in `9fb48375`, an hour after his shots. |
| and crossbow       | He has not judged the new ones                       |

All of these fixes are on the public page now.

## 5. Causes, ranked by what a player feels

### 1. The sword cuts behind him. Size S

- **Change:** add a pose with the blade straight ahead in the middle of
  `slash1` and `slash2`, two over the head in `slash3`, and one in `counter`.
  Move through those poses at a steady speed. In `onClip`, set the hit to the
  moment the blade crosses the front (`MET` .62 to about .50).
- **Port or values:** neither. Our own clips. Signal Dunes does the same thing
  in `scim_1`: steady speed through the hit.
- **Files:** `src/hero/anim/clips.ts`, `src/game/courier.ts`, a new test in
  `tests/hero/`.
- **Test to keep:** at the hit, the blade is within the enemy's radius plus
  0.25 m, for every sword move.
- **In two minutes:** pause on any hit. The sword is in the man.

The scratch version is in
`(scratch, not kept) combat/proto/src/hero/anim/clips.ts`,
lines 154, 164, 175 and 176. It covers the three cuts and not the counter. I
checked it by numbers and have not looked at it drawn.

### 2. No readable wind-up, no follow-through. Size S to M

- **Change:** raise the jian's light wind-up from .10 to .15 and the third from
  .17 to .24. Give the coil five or six frames. Make the frames either side of
  the hit the fastest. Let the blade carry on at full speed for five frames
  after the stop. Leave the butterfly swords quick, at .06 to .08.
- **Port or values:** Showcase's values. Port its curve function `track()` if
  the added poses still look jerky.
- **Files:** `src/combat/data.ts`, `src/game/courier.ts`,
  `src/hero/anim/clips.ts`, timing tests in `tests/combat/moves.test.ts`.
- **Cost:** hits land .05 s later. Showcase, the only 7, is at .15.
- **In two minutes:** with the sound off, you can tell cut one, cut two and the
  thrust apart.

### 3. The legs and the slide. Size M

- **Change:** put a front-foot lunge under every swing. While stepping in, hide
  the speed from the running legs and hold the lunge. Ease the step from fast
  to slow and keep a third of the speed at the end.
- **Port or values:** port the idea and code of `combatFeet()` and `planted()`
  (Showcase `anim.ts:669-733`), and `lungeK` and `startLunge` (`player.ts:238`
  and `:347`).
- **Files:** `src/hero/anim/animator.ts`, `clips.ts` (the leg weight of 0 in
  `applyAction`), `src/game/courier.ts`, `src/combat/fighter.ts:428-438`.
- **In two minutes:** attack from 4 m away. He lunges in and plants a foot. He
  does not skate.

### 4. He snaps round, and poses break. Size M, part unknown

- **Change:** with no direction pressed, prefer enemies the camera is looking
  at, and keep the current target. Allow a man behind only within 1.2 m. Turn
  over four or five frames. Start each move from the last pose shown.
- **Then** reproduce the stuck hand. Log weapon, move, grip and parry while
  swapping weapons, dodging and falling. Its cause is not known.
- **Port or values:** Showcase's target scoring (`combat.ts:252` and `:286`),
  its turn rate of 22, and Signal Dunes' `restartFade()`.
- **Files:** `src/combat/fighter.ts:187` and `:324`, `animator.ts`,
  `courier.ts`, `src/hero/weapons/rack.ts`.
- **In two minutes:** fight three men without touching the camera. He never
  flips to face you, and his hands come down afterwards.

### 5. Enemies soak up cuts and slide. Size M

- **Change:** cut the Cleaver Boy's health from 1.25 to about .75, so six cuts
  kill him. Spread enemy step-ins over about .3 s with a stride. Put a struck
  enemy's raised foot down.
- **Port or values:** values only.
- **Files:** `src/foes/data.ts`, `src/foes/foe.ts`, `src/combat/bodies.ts`,
  `tests/combat/fairness.test.ts`.
- **In two minutes:** two Cleaver Boys go down in two or three strings each,
  and nobody stands on one leg.

### 6. Three clips do the work of twelve moves. Size L

- **Change:** make new clips in this order: the heavy, four butterfly cuts, the
  rising cut and launch, then the air cuts. The heavy is now the third light
  played slower.
- **Port or values:** new clips. Use Showcase's `swordHeavy` and `swordRise`
  and Signal Dunes' `dag_1` to `dag_5` as timing guides.
- **Files:** `clips.ts`, `src/hero/state.ts`, the `SWING` table in
  `courier.ts`.
- **In two minutes:** swap to the butterfly swords. They look like another
  weapon.

### 7. The hit does not light up. Size S

- **Change:** do this after 1 to 3, because the trail will then be in front by
  itself. Put sparks where the blade meets the body. Make a struck man flash
  for two or three frames, as V1 did. Double the heavy's shake.
- **Port or values:** Showcase's `bladeContact()`; V1's look.
- **Files:** `src/combat/view.ts`, `feel.ts`, `bodies.ts`.
- **In two minutes:** you can count your hits without reading the numbers.

### Not a cause

I expected these to explain it, and they do not:

- Hit-stop is longer than Showcase's.
- Light-hit shake is nearly the same in both games.
- The attacker limit is the same at levels 1 to 3.
- Chained cuts do not flash back to the idle pose when in reach.

## 6. Order of work, and when the owner looks

| Step | Work           | the owner sees                             |
|------|----------------|---------------------------------------|
| 1    | Causes 1 and 2 | The test fight in section 8           |
| 2    | Causes 3 and 4 | The same fight, plus a man behind him |
| 3    | Cause 5        | Level 1 to 3 fights in the real game  |
| 4    | Causes 6 and 7 | Both weapons, then a boss             |

Stop after step 1 if he sees no difference. In that case the cause is not the
one I found, and the later steps should not go ahead on my word.

## 7. What Nine Dragon already does better, and must keep

- **Parry, counter and finisher.** The slow-motion and the paired finisher
  poses. The owner asked for "precise boss parries".
- **Fair warnings.** Every attack is drawn on the ground first. Enemies out of
  view wait longer, and two never strike at the same moment.
- **Vertical fighting.** Launches, air chains, hook pulls and throws, and drop
  strikes from above.
- **Light cuts that stagger.** Three light cuts interrupt a Cleaver Boy. In
  Showcase light cuts never do.
- **Hit-stop lengths and the .3 s input buffer.**
- **The walk.** Feet stay planted; he leans, brakes and lands with weight.
- **Bodies that react.** Enemies bend away from the blow and fall five ways.
- **The scarf and coat.**

## 8. One test fight, back to back

Sword only, two minutes each. Use a private window so saves are not touched.

1. **Showcase:** https://showcase.wildshard.io/showcase/?dev
   Press DEV at the top left, then "B1 Fields". Fight the crate robots on the
   right of the road.
2. **Nine Dragon:**
   https://raynos.github.io/nine-dragon-clean-room/play/?arena=1&lv=3&set=carp
   Two Cleaver Boys walk up. "Restart" brings them back.

Both allow one attacker at a time. The Nine Dragon page is a plain grey yard,
so it tests the fighting and not the city.

Ask the owner three things: Which sword would you rather swing? Did you see the
blade hit? Which body moved better? Play it today for a baseline, then again
after step 1. Step 1 passes if he sees the blade hit. The whole plan passes if
he picks Nine Dragon, or cannot choose.

## 9. Verified and inferred

**Verified by running or reading:** the blade positions and speeds, the feet,
the 180° turn, the slide, all values in section 3, the review scores, the dates
of the two fixes, and that both test pages open and play.

**Inferred:**

- That the blade fault is the largest part of what the owner feels. It is the
  clearest difference I found, but he has not said it in those words.
- That picture 10 shows the 180° turn.
- That .15 s will feel better than .10 s here.
- "About 4 to 5 cuts" in Showcase, from its health table and the damage
  numbers on screen.

**Not checked:**

- The scratch fix drawn on screen.
- The guandao, which uses separate code.
- Feel on a phone.
- The boss fights.
- Whether the stuck hand still happens.
