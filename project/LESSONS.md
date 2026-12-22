# The twelve lessons, for whoever builds a mission

A boss does the move to him, and by that he has it. The very next thing in his way asks for it.
Later it answers one blow of Zhen's. All of it can be played at `/moves/`; `?bot=1` plays it by
itself, and `?lesson=inch&part=next` begins at one part (`boss`, `next` or `zhen`).

## Switching them on

```ts
const school = schoolOf(visit, safe);      // src/moves/school.ts. safe(): may he swap a move here?
const moves = new Moves(fight, school);    // src/moves/moves.ts
fight.moves = moves;
heavier(moves, audio);                     // src/moves/weight.ts: how a lesson's blow sounds
const hints = new Hints(moveHints(moves, () => ({ on: input.device, keys: settings.keys })), school);
const dragged = drags(fight, hints);       // both from src/moves/hints.ts
// each tick, after the fight's own:  hints.tick(M.tick); dragged();
```

`src/moves/page/main.ts` does all of this and is the example to copy.

- **He learns by himself.** `schoolOf` hears the quests: when the step named in
  `story/lessons.json` (`after` is the mission, `beat` the step) is done, he has the lesson. So
  end the step at the moment the boss is beaten, and put the thing that asks for it in the next.
- **In the middle of a fight** (Lady Sung and Siu are beaten with their own lesson):
  `school.teach('false-cut')`. Doing the step afterwards changes nothing.
- **A district's head:** `headFight(fight, visit, foe, id)` in `src/zone/heads.ts`.
- **The button** is shown by the hints: after six seconds in which he could have used it, or at
  the next chance once he has been hit twice where it would have spared him that. Once in his
  life, for second forms and finishers too. Say nothing else about it. The line at the foot of `/moves/` is for that page only.

## What comes back

- `moves.on(e)`: `did` (he used it, on `e.foe`), `lands` (and the blow it opened got home;
  `e.first` the first time), `full` (the Draw or the Listen is ready), `stance`.
- `school.onLearn(e)`: he has just learned `e.move`. `school.does(id)`: can he do it now?
- The Draw and the Listen are held. The ring is in `heavier`; the gleam on the blade is
  `src/moves/page/glint.ts`, and a mission wants it too.

## What the place must have

Measured on the practice ground (`src/moves/page/course.ts`), where every one of them works.
Give more room if you like, not less, unless you have tried it.

| Lesson    | The place                                                      |
|-----------|----------------------------------------------------------------|
| Slide     | A gate that ends 0.95 m over the floor, 0.9 m deep, across the |
|           | whole passage. Flat floor on both sides. The press counts from |
|           | 2.4 m before it, and he goes at most 7 m                       |
| Stop      | A plank 1.8 m wide and 10 m long, over nothing. No rail        |
| Listen    | Dark, flat, 5 m clear on every side. The dark is only a look:  |
|           | the blow itself must say `unseen: true`                        |
| Inch      | A live strip 1 m deep, right across. They stand 0.7 m behind   |
|           | it. The strip must hurt: 8% of his health, and he is thrown    |
|           | back the way he came                                           |
| Wrap,     | Flat floor, 6 m or more. At least 3.4 m clear to one side of   |
| False Cut,| the two of them, if the camera is to stand there               |
| Break,    |                                                                |
| Turn,     |                                                                |
| Change    |                                                                |
| Pull      | Flat floor from him to 1.7 m behind them, 9 m at most, and     |
|           | nothing between                                                |
| Drop      | A ledge 3.6 m up, with them at its foot. 2.5 m of air is the   |
|           | least. Give him a way back up                                  |
| Draw      | Flat floor, 6 m or more                                        |

## Who must stand there

The next thing in his way has to be shut to everything but the lesson, or he will not notice
that he has it. The twelve who do that are in `ASKERS`, `src/moves/page/people.ts`. What each is
shut to is its `covers`. The bosses beside them (`TEACHERS`) are practice bodies that do the move
to him twice; the real bosses come with their own rows.

A person with a mind of their own can answer to a lesson. All of these may be left out:

| In the mind    | Called when                                               |
|----------------|-----------------------------------------------------------|
| `rooted`       | true: no lesson moves them off their feet                 |
| `under()`      | he went under their blow (Slide)                          |
| `stopped()`    | their blow was stopped dead (Stop, Listen)                |
| `wrapped(s)`   | their sword is held for so long (Wrap)                    |
| `fooled()`     | they went for a cut that never came (False Cut)           |
| `broken()`     | they hit him, and his heavy blow came on (Break)          |
| `turned(s)`    | they are sent round, their back to him (Turn, Pull)       |
| `drawn()`      | a Draw is on its way to them                              |

`src/moves/zhen.ts` is somebody who has them all.

## Second forms and finishers

The other heads teach these: `headFight` gives him the move when the head is beaten. A finisher
is his from then on. A second form does nothing until it is in its lesson's place:
`school.wear('inch', 'short')`, only where `safe()` says yes, and `null` gives the lesson back.
On the page: `?lesson=yoke&part=next`. The people are in `src/moves/page/heads.ts`.

| Move      | Its moment, and what the place must have                       |
|-----------|----------------------------------------------------------------|
| Yoke      | Three light cuts, then heavy. Four or more round him, within   |
|           | 3.1 m, and flat floor on every side                            |
| Rise      | Heavy within 0.35 s of a dodge. 5 m of flat floor, nothing low |
|           | overhead: they go up 2 m and more                              |
| Snuff     | A cut at somebody who is not `awake`. Do not `wake()` them, and|
|           | stand them with their backs to the way in                      |
| Wedge     | Heavy, with a wall within 1.1 m behind them, or behind them and|
|           | a little to one side                                           |
| Short     | A light cut at arm's length or nearer. 2 m of floor behind them|
| Toss      | Parry a thing that was thrown (`strike: 'shot'`), then lean.   |
|           | Somebody else than the thrower, in the open, within 30 m, and  |
|           | both in one picture: nobody throws from outside it             |
| Joint     | A light cut within 0.9 s of a heavy blow that missed him       |
| Half Step | A dodge in the last 0.4 s before a blow. 1.5 m to each side    |
| Swerve    | A dodge out of a heavy blow. 2.5 m to each side                |
| Relay     | The second cut at somebody up to 7.6 m off, and flat floor all |
|           | the way there                                                  |
| Stoop     | From the open umbrella, 2 m or more over them, and up to 1.7 m |
|           | out for each metre of height. Never from a wall-run            |

Two more things in the mind: `bared(s)`, nothing guards them for so long, and `lifted()`, the
Rise has them off the floor. Without `bared`, somebody with a mind of their own still guards.

**Nobody is safe for no reason.** What does not work on somebody is answered, where he can see
it. The man with the boat hook steps back out of a cut, takes a heavy blow on the shaft, and
strikes back half a second later. The man who waits turns inside the hook's pull and strikes.
Who is beaten stays where he fell, the head himself included.

## How to know that it works

`tests/moves/needs.test.ts` puts six players into each lesson: one who has the move and uses it,
the same hands without it, one who fights well and never uses it, two who only step out of every
blow (one always to his right, one to his left) and cut, and one who mashes. The first must win, and the others must need twice as long at least. If a move makes no difference, change
what the other one does, not the numbers. `forms-needs.test.ts` plays fifteen more ways against
the second forms and the finishers, none of them with a pause for breath: a new way that somebody
finds goes into its list, `WAYS`.

That is about one blow of Zhen's at a time. That a whole duel can be won with parry and dodge
alone is promised by the plan and proven by P21, which waits for P5. It is not proven here.

## Not there yet

- No screen for swapping a lesson for its second form. `school.wear(lesson, form)` does it.
- The camera loses him in the Slide's alley. It is mended in `src/combat/framing.ts`, not here.
