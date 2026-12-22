# The player

**[M]** measured or read in code. **[C]** calculated. **[E]** estimate. **[G]**
guess. M1 to M20 are the main missions, one per level. Row numbers match the
[build plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md).

## 1. What the player gets

You are Ren Tao: a straight sword, a hook, an umbrella, and legs that dash and
jump twice. Cuts land in front of you, bite, and throw people back. You run
along walls, catch ledges, fight on cable cars and fall hundreds of metres in
control. Fall that far and catch nothing, and you die. Every boss you beat teaches you a move. Five times you meet Zhen, who
fights with one hand, and she tests what you have learned.

## 2. What exists today

**Keep:**

- Parry, counter, finisher, launch, air chain, hook pull and throw:
  `src/combat/fighter.ts`.
- Hit-stop lengths, dodge rules and the 0.30 s press memory:
  `src/combat/data.ts`.
- Fair warnings, never two blows at once: `src/foes/director.ts`.
- Boss fights in parts, as data: `src/combat/boss.ts`.
- Hook, glide, dive, double jump: `src/actors/mover.ts`. Their numbers:
  `src/metrics.ts`.
- Lifts and trains you can stand on: `src/core/rides.ts`. Fights aboard:
  `src/combat/train.ts`.
- Return to safe ground: `src/core/rescue.ts`. It already remembers the last safe
  spot, and never one on a moving platform.
- Body, cloth and limb solver, with unused climb and ladder poses: `src/hero/`.
- Test rooms: `?arena=1` for fights, `?course=1` for movement.

**Change or remove:**

- **The sword passes behind him.** As the first cut hits an enemy 1.8 m away,
  the tip points 112° off target and the blade is 1.86 m from him. The third
  cut goes 0.16 m under the floor. [M]
- Three sword clips play about a dozen moves, squeezed to fit by `onClip()` in
  `src/game/courier.ts`. Delete it.
- He can turn 180° in one frame. The step-in runs at a flat 17 m/s and stops
  dead.
- Hit-stop freezes the whole fight. Freeze only the two fighters, or
  multiplayer is blocked.
- Skills unlock by level. Bosses must teach them.
- Park the firework launcher and rail rifle: not on the chosen list.
- The crossbow's charged bolt jumps between foes as a bolt of current
  (`src/combat/data.ts`). Make it a heavy bolt that pierces. The blue and green
  blade trails (`src/combat/view.ts`) become a plain blur of steel.

**Missing:** ledge catch, climbing, wall-running, a cable car that runs, player
hacking, gauntlets, a heavy blade, difficulty settings, Zhen.

## 3. The design

### How a hit feels

| What           | Build this                | From     | Today          |
|----------------|---------------------------|----------|----------------|
| Light hits at  | .15, .15, .24 s           | Showcase | .10, .10, .17  |
| Next cut at    | .33, .33, .50 s           | ours     | same           |
| Fastest blade  | at the hit or just after  | Showcase | in the wind-up |
| Hit-stop       | 67, 67, 100; heavy 150 ms | ours     | same           |
| Step-in        | 3 m, eased, keeps 30%     | Showcase | flat, dead end |
| Turn to target | 4 to 5 frames             | Showcase | 1 frame        |
| Dodge out      | any time but mid-heavy    | ours     | same           |
| Perfect dodge  | time at 35% for .35 s     | both     | no slow-down   |
| First enemy    | dies in 5 light cuts      | Showcase | about 10       |

- **Being hit** (Showcase): below 9.5% of full health he flinches and keeps
  control. From 9.5% he staggers for 0.25 s. From 22% he goes down for 1.2 s,
  and can roll out after 0.42 s.
- **Camera:** a heavy hit narrows the view by 2.5° and shakes twice as hard as
  a light one. The camera slides up to 1.05 m sideways so he does not hide the
  enemy. Locked on, it turns at up to 6.8 rad/s, or 3.5 with reduced motion.
- **Contact shows:** two or three bright frames of sparks where metal meets
  metal, stylish blood, no gore.
- **Real skill, real weight.** Everything is what a brilliant fighter could do in
  a great martial arts film. The hook and the leg implants explain the big jumps.
  No blade glows, nothing arcs, and no move needs magic to make sense.
- **Indoors** the 6.6 m dodge and the air dash stop short at walls and furniture,
  after about 2.5 m. [E] Rooms are often only 4 x 6 m.

### Weapons

A family ships when it has its own stance, three light clips, a heavy, an air
cut, and **one job nothing else does**: about eight clips. [E] Parry, dodge and
lessons are shared. Starting values [G]:

| Family      | First hit | Reach | Its one job                        |
|-------------|-----------|-------|------------------------------------|
| Sword       | .15 s     | 2.6 m | Best parry and counter             |
| Spear       | .18 s     | 4.0 m | Narrow line; holds a crowd off     |
| Crossbow    | charge .6 | 70 m  | Drones, perches; weak under 3 m    |
| Gauntlets   | .10 s     | 1.6 m | Breaks guards; grabs and throws    |
| Twin blades | .08 s     | 1.9 m | Never stops moving; slips past     |
| Heavy blade | .40 s     | 3.0 m | Wide; a light hit cannot stop it   |

Sword, crossbow and twin blades exist but need new clips. The guandao becomes
the spear. Gauntlets reuse the throw. The heavy blade copies Signal Dunes' maul
(110 to 140 ms stops). He carries one melee and one ranged weapon.

### Dash, double jump, hacking

- Both leg moves work **from the opening**, and never upgrade. The ground dash
  is today's dodge. In the air he gets one: 8 m in 0.25 s. [G]
- **Hacking** arrives with the crew's hacker. Hold interact on a machine within
  20 m for 0.8 s; a hit breaks it; 12 s to recharge. [G] Three uses: a drone
  fights for you for 10 s, a turret turns round, a lift or gate obeys.

### Moving through a tall city

| Move        | Numbers                             | State  |
|-------------|-------------------------------------|--------|
| Run, sprint | 6.3, 9.6 m/s                        | keep   |
| Double jump | 4.0 m high, 15.1 m across           | keep   |
| Ledge catch | lip within .5 m of hands; .45 s up  | new    |
| Wall-run    | 1.0 s: 8 m along or 2.5 m up        | new    |
| Climb       | 2.2 m/s, on marked holds            | new    |
| Hook        | 15 m reach, up to 32 m/s            | keep   |
| Umbrella    | 11.5 m/s forward, 2.6 m/s down      | retune |
| Train, lift | 20, 8 m/s                           | keep   |
| Cable car   | 7 m/s, sways 2°, a roof to fight on | new    |
| Escalator   | adds .75 m/s                        | new    |

- **No new buttons.** Jumping at a wall at speed starts a wall-run, one per
  wall until he lands or hooks. Ledges catch by themselves.
- **Climbing** costs 8 stamina a second: about 27 m on a full bar. [C] Tall
  faces need a ledge every 24 m.
- **Ledge catch changes the city.** The highest ledge he can reach goes from
  4.5 m [M] to about 6 m [E], or about 8.5 m with a wall-run first [C]. So a
  closed route needs 9 m of bare wall and no hook point within 15 m, until P6
  measures the true number.
- **The umbrella is too strong.** A full bar carries him 460 m, nearly the
  whole cube. [C] Double its cost: 230 m across, 52 m down.
- **The hook must hold moving things,** such as trains. Today's anchors stand
  still.

**Falling.** From top to middle, 250 m takes 8.7 s at today's 30 m/s limit. [C]
He can steer throughout.

**Big falls kill.** The owner's rule. The heights are [G] until P7 measures them.
Count from the last thing that held him: ground, hook, umbrella, ledge or wall.
Speed cannot decide it, because he is at top speed after 11 m. [C]

| Falls      | On to bare ground                                        |
|------------|----------------------------------------------------------|
| To 7 m     | Lands clean [C]                                          |
| 7 to 25 m  | **Only hurts.** A 0.42 s stagger; 5% of health at 7 m, up |
|            | to 40% at 25 m. Never the last tenth                     |
| Over 25 m  | **Kills,** unless something below breaks the fall        |
| Over 70 m  | Kills through awnings too                                |

**What saves him:**

- **The hook,** on any hold in reach. The count starts again.
- **The umbrella,** opened 8 m or more above the ground. The count starts again.
- **A ledge.** His hands catch by themselves in the first 5 m of a fall. After that,
  press jump as it passes; it costs 10% of health.
- **Awnings, stall roofs, big signs, nets.** Each breaks and takes 15 m off, three
  at most. In mission 1 he falls 60 m through three signs and lands as if from 15.
- **Deep water,** over his head (2.2 m), from any height. He comes up unhurt at
  the nearest edge. Shallower water is ground.
- **Not** the double jump, the air dash or a wall-run. After 7 m of falling, his
  legs have nothing to push on.

**He sees it coming.** At a walk he stops at a deadly edge, one arm out, and the
camera leans over to show the bottom. Only a run or a jump takes him off. In the
air, the mark on his landing has three shapes as well as colours: a ring for clean,
a broken ring for hurt, a cross for death. The wind rises with it.

**The last moment.** 20 m above a deadly landing, time slows to 40%, once in each
fall. He has 1.7 s, or 1.0 s for the umbrella. [C] The best hold lights up, and
both buttons show. The umbrella opens even on an empty bar, but only to land.

**Dying is quick.** The screen cuts to black as he hits; no body is shown. He is
back in control within 3 s, at the last safe spot near where he left the ground,
not at the bottom. Health is what it was when he left, and at least half. Coins,
finds, mission step and beaten foes all stay. In a fight, foes hold off for 2 s. If
he left something moving, he is back on it, or at its next stop.

**Easy** opens the umbrella for him at the last moment, or fires the hook if he has
no umbrella yet. **Kang gives him the umbrella in mission 3,** so before that every
deadly drop needs a hold or an awning on the way down.

**Everyone else falls by the same rule.** A guard or boss thrown over 25 m with
nothing to catch them dies. The story makes the exceptions:

- Company crews who work high up clip on a line. Thrown, they hang and climb back.
- Before mission 6 nobody dies this way: whoever he can throw off a deadly edge
  wears a line.
- A boss the story still needs fights where there is a rail, a line or a floor
  within 25 m.
- In the five fights with Zhen, and on Old Sze's rope, the hook or the line brings
  him back by itself.

**Camera in a fall.** [G] After a 4 m drop it looks 40° down over 0.5 s, pulls
back from 4.3 to 6.5 m, widens by 8° and marks his landing. The look stick
always wins, for 1.1 s. After a hook it looks at the landing, as in Signal
Dunes.

### Growth, levels 1 to 20

**Lessons.** The twelve key bosses teach twelve core lessons. Each uses an
existing button and answers something Zhen does. **The
[story bible](../story-v2/both-hands-bible.md) decides who teaches, when, and the
name. This chapter decides what the button does.** Lessons marked * are new here,
so P15 and P16 must find what feels right.

| M  | Boss          | Lesson      | How                    | Against Zhen     |
|----|---------------|-------------|------------------------|------------------|
| 2  | The Rail King | Slide       | dash into a blow       | ends at her open |
|    |               |             |                        | side             |
| 3  | Kang          | Stop        | stand still, hold      | her heavy thrust |
|    |               |             | parry                  |                  |
| 4  | Madam Rain    | Listen *    | stand still and hold   | cuts hidden by   |
|    |               |             | block for 1 s; it stops| her robe; her    |
|    |               |             | a blow he cannot see   | second blade     |
| 5  | Foreman Wu    | Inch        | attack from the very   | lands before she |
|    |               |             | end of his reach       | turns            |
| 8  | Brother Shek  | Wrap        | parry, then heavy      | locks a sword    |
|    |               |             |                        | for 1 s          |
| 9  | Lady Sung     | False Cut * | let a heavy go into a  | draws out her    |
|    |               |             | light                  | parry            |
| 10 | Master Lo     | Break       | heavy ignores one      | goes through her |
|    |               |             | light blow             | guard            |
| 12 | Captain Yip   | Turn *      | parry, then lean the   | turns her half   |
|    |               |             | stick                  | round            |
| 14 | Doctor Lin    | Change *    | second cut, other hand | comes from her   |
|    |               |             |                        | left             |
| 15 | Old Sze       | Pull        | Hook Reversal, exists  | pulls him past   |
|    |               |             |                        | her              |
| 16 | Siu           | Drop        | attack from a wall-run | comes from above |
|    |               |             | or a fall              |                  |
| 17 | General Mok   | Draw        | fully charged heavy    | punishes her     |
|    |               |             |                        | pauses           |

General Mok's fight also teaches him to hold a parry for a second blow. That is how
he lives through her left hand.

**This works from 12 to 24 bosses.** Any other district boss teaches a second form
of a core lesson, swapped at safe places, or a finisher. The old Rising Cut skill
goes to one of them. He knows four lessons at fight 2, seven at fight 3, and all
twelve at fights 4 and 5. [C] Plain parry and dodge can still win every duel.

**Seven hidden masters.** Three teach sword forms; four teach one other family
each. Optional, fought to first touch.

**Gear.** Keep the slots, grades and effects in `src/game/items.ts`, with
today's 13% a level and 22% a weapon grade. Only bosses and masters teach
moves.

| Setting        | Easy       | Normal    | Hard                  |
|----------------|------------|-----------|-----------------------|
| Damage taken   | 60%        | 100%      | 135%                  |
| Warnings       | 25% longer | as made   | 15% shorter, min .5 s |
| Parry window   | .30 s      | .24 s     | .18 s                 |
| Attack at once | 1          | 1, then 2 | 2                     |
| Deadly falls   | saves him  | manual    | manual                |

Change it any time; story, lessons and loot stay the same. [G]

### Animation

Five things the siblings do better. The blade is in front at the hit. Hips turn
before the arm. Feet step, up to 1.07 m apart against our 0.51 m. [M] Moves
have their own clips. New moves start from the pose last shown, blending in
over 0.07 s and out over 0.18 s.

**One clip format for everyone:** 0 to 1 is wind-up, 1 to 2 strike, 2 to 3
recovery (Signal Dunes), so picture and hit stay together. Seven keys or more
per cut, on Showcase's `track()` curve. Port its `combatFeet()`, `planted()`
and `lungeK`.

**One test for every clip, hero, enemy and Zhen:** at the hit the blade is
within the enemy's radius plus 0.25 m; nothing goes under the floor; a planted
foot slides under 3 cm; no joint jumps between frames. A person also looks at a
strip of frames.

Clips needed [E]: hero 50, each enemy family 6, Zhen 26.

### Five fights with Zhen

**One hand.** Her left arm is tied behind her, so **her left is her open
side.**

- Her sword covers everything except 60° to 180° round to her left.
- She turns at 3.2 rad/s, half that for 0.7 s after her own blow. [G]
- Running round her at 2.5 m gives only 2.5 rad/s, so circling fails. A dash
  past her left shoulder reaches the open side with 8° to spare at a random
  moment, and 59° just after her blow. [C] **Wait, then commit.**
- One sword must come back before it strikes again: 0.45 s or more between
  blows. Warnings are 0.50 s, and 0.70 s for the long thrust. [G]
- She blocks with one straight arm, half turned, barely moving. He strains; she
  does not.
- **The point of her sword lifts just before she strikes, in every fight.** It is
  the start of every warning, and she never lifts it for a feint. The last duel is
  won by reading it.
- **She never steps back,** in any fight, until he stops her left hand in the first
  stage of the last one. Nothing may push her back before that.

| Fight | Level    | What it asks             | How it ends               |
|-------|----------|--------------------------|---------------------------|
| 1     | 1        | nothing works            | 60 to 90 s, then he falls |
| 2     | 6        | find the open side       | he cuts her robe          |
| 3     | 10       | reach it on the move     | he cuts her cheek; she    |
|       |          |                          | wins                      |
| 4     | 18       | beat the one hand        | he wins; the knot slips   |
| 5     | 20       | unlearn the open side    | his choice                |

The levels follow the story bible. In fight 1 she has no
health bar, so nobody thinks they failed. The defeat itself is the cutscene. In
fight 3 she breaks off to catch a falling worker.

**Both hands.** Fight 5 opens with her untying the sash herself (C10) and
drawing the second sword. The one-handed game ended at fight 4. At about 60%
health her runs of pairs get longer.

1. **The open side is gone.** Going left, the habit of the whole game, is now
   wrong.
2. **Blows come in pairs,** 0.25 to 0.35 s apart.
3. **The opening is a moment, not a place:** 0.6 s after each run of pairs,
   when both blades are forward. The Wrap makes one early, on the second blow of a
   pair. Attacks from above land.
4. **Her shape changes:** square on, swords low and wide, sash streaming, no
   smile.

Her first left-hand blow gives a slow 0.9 s warning and cannot kill.

## 4. Work rows

One sitting each. **Yes** means the owner must approve.

- **P1 Blade.** Clip format, its test, three light cuts. Needs: nothing.
  Beside: P6. Done: test passes on all three.
- **P2 Body.** Feet, step-in, turning, heavy, short dodge indoors. Needs: P1.
  Beside: P6. Done: filmed beside Showcase. **Yes.**
- **P3 Blends.** Also find the known stuck-hand fault. Needs: P2. Beside:
  P4–P8. Done: ten-minute bot fight, no joint jump.
- **P4 Being hit.** Three reactions, lights, blood, two-fighter freeze. Needs:
  P2. Beside: P3, P5–P8. Done: each reaction shown in the arena.
- **P5 Zhen, one hand, grey room.** Stand-in body, ten clips. Needs: P2.
  Beside: P3, P4, P6–P8. Done: a bot attacking her front lands nothing; one
  dashing left after her blow does. **Yes.**
- **P6 Ledge, wall-run, air dash.** Needs: nothing. Beside: P1. Done: bot and
  person climb a 100 m grey tower; the highest reach with every move chained is
  measured.
- **P7 Climb, falls, fall camera, dying.** Needs: P6. Beside: P3–P5. Two sittings.
  Done: a 250 m drop with the landing in view and no wall crossed. On bare ground
  24 m hurts and 26 m kills, ten times in ten. Each save works from 60, 120 and 250
  m. A slip from any marked climb only hurts. The last moment comes in 20 deadly
  falls out of 20. After 20 deaths he is back within 3 s, within 10 m of where he
  left the ground, with nothing lost. A thrown guard dies, and one on a line
  hangs. **Yes.** The lead freezes the
  numbers as soon as the proof passes, before any detailed street. A later no
  redoes them and the streets they touch.
- **P8 Cable car, escalator, moving hook points.** Needs: P6. Beside: P3–P5.
  Done: ten foes fought on a moving roof; nobody slides off. The opening's
  twenty guards come in waves, ten at once at most, six on a phone.
- **P9–P13 Twin blades, crossbow, spear, gauntlets, heavy blade.** One row
  each. Needs: P3. Beside: each other. Done: clip test; beats the sword at its
  one job.
- **P14 Teaching.** Bosses give lessons; second forms; saves. Needs: P2.
  Beside: P9–P13. Done: tests with 12, 18 and 24 bosses.
- **P15, P16 First six lessons (M2–M9), last six (M10–M17).** Needs: P6, P14.
  Beside: P9–P13. Done: each beats its named Zhen attack.
- **P17 Hacking.** Needs: P4. Beside: P9–P16. Done: drone, turret and gate in
  one yard.
- **P18 Difficulty.** Needs: P4. Beside: P9–P17. Done: the bot wins least on
  Hard; no two blows kill from full health.
- **P19a–P19g Enemy clips,** a row for each of the zone chapter's seven families.
  Needs: P3. Beside: all later rows. Done: clip test and frame strips.
- **P20 Zhen in motion.** Her finished body (L18) on P5's moves: robe, sash, hair
  and tassel follow. Needs: P5, L18. Beside: P9–P19. Done: no cloth through skin,
  beside the approved picture. **Yes.**
- **P21 Both hands, grey room.** Needs: P5, P16. Beside: P20. Done: the fight 4
  bot loses; one that waits out the pairs wins. **Yes.**
- **P22–P26 Fights 1 to 5 in place,** a row each. Needs: their city places,
  P20, P8 for 1, P15 for 2 and 3, P16 for 4, P21 for 5. Beside: each other.
  Done: bot and person finish.
- **P27a–P27g The seven masters,** a row each. Needs: P9–P14, and T7, which writes them.
  Beside: P22–P26. Done: each master beaten.
- **P28 Gear.** Needs: P9–P13, Z1. Done: pack fights stay at 13 to 17 s.
- **P30 One control sheet, and prompts.** Needs: P7. Done: every action has a key, a
  gamepad button and a thumb place, with no clashes. A prompt shows only if he has not
  found the move in six seconds, and never twice.
- **P29 Phone.** Parked until there is a real phone. Needs: P7, P16. Done: fight 2
  won by thumb.

**Fill in once known:** what other bosses and lieutenants teach; where masters
hide; tallest bare walls. While she saves the worker he cannot strike: the story
bible settles that.

## 5. Look first

**P1 and P2, the first two rows of the build.** The arena exists, so they
need no city, story or new engine. The owner fights three guards, plays
Showcase, and says which feels better. Next: P5, the one-handed duel in the
same room, and P7, the grey tower.

## 6. Risks

1. **The duel is a trick, not a fight.** If "dash left" solves her, five fights
   become one. Test: P5, before any art. If every win looks the same, change
   her rules.
2. **Clips pass and still look stiff.** Test: P2 beside Showcase, by eye.
3. **Movement changes after the city is laid out.** Test: the numbers are frozen when P7
   passes its proof, whatever the owner has answered.
4. **The camera fails indoors, on roofs or in falls.** Test: P7, plus P8 in the
   smallest allowed room.
5. **Too much for thumbs.** Test: P5 on a phone, when there is one.
6. **Deaths feel cheap.** Test: P7. If a new player cannot say what would have saved
   them, the warning is wrong, not the player.

## 7. Questions for the owner

The build uses the recommended answers until the owner overrules one.

Answered on 22 December: big falls kill (part 3).

1. **May the hook reach 25 m during a fast fall?** The owner set 15 m.
   Recommended: yes, only then.
2. **Do awnings, nets and deep water save him?** The owner named the hook, the umbrella and
   a ledge. Recommended: yes.
3. **Does he have dash and double jump in the opening?** Recommended: yes.
4. **Does the umbrella come from Kang in mission 3?** Recommended: yes, as the
   mission draft has it.
