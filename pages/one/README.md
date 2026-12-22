# The missions on one page: what fits into what

Owner of this folder: the page helper. Nobody else edits here. You write a file
of your own where you always work, export one function, and send its name.
Types: `pages/one/types.ts`. Order of beats: `src/one/m1.ts`.

**One of everything, and it is the page's:** renderer, loop, camera, keys, hero
(`Carrier`), sound, save, black. A part never makes its own, never calls
`requestAnimationFrame`, never listens to keys, never writes to the page's DOM.

## A mission is one file

`src/one/mN-play.ts` or `src/one/mN/index.ts`, with `export const mission` in
the shape of `Mission` (`types.ts`). The page finds it by its name: `?m=N`, and
`?m=N&at=<beat>&new=1` to begin at a beat. Mission 1 is `pages/one/m1.ts`.

- `beats`: the list for the runner, as `src/one/m1.ts`. `starts`: by beat, what
  is played. Steps must be those of `story/quests/mN.json`, in their order.
- `places`: by name, `{ build, mark? }` (he stands at `start` unless `mark` says
  otherwise), or `{ open(host) }` for a place that brings its own game.
- `scenes`: by beat, the scene of `story/lines/mN.json`. `streets`, `parts`,
  `dusk`, `opened`, `before`, `after`, `ends` if you need them.
- Light: the market's (night, inside), unless the place's `lights` say more:
  `{ place: 'car' }` is out in the evening, `{ clock: 14 }` another hour.
- At the end of the last beat "Next mission" stands there, if there is one.

## Mission 1's two places, both standing still

| Place    | Zero point                                        | He is      |
|----------|---------------------------------------------------|------------|
| `car`    | floor of his car, in its middle. Roof at y 2.9    | inside, on |
| `market` | the floor where he lies after the fall            | in wreck   |

Metres, y up. **His car stands still and the gorge goes by it**, towards -z:
`drift.gone` is how far (m), `drift.speed` how fast (2.5; 0 when it stops).
+z is ahead, +x the side of the far car. That car hangs 12 m off, middle at
x 17.2. Pylon n stands at z = 60 n - `drift.gone`, its beam at y 8. Rides are
named `roof` (his) and `far`. The river is at y -250; nothing is drawn beyond
400 m.

## A place gives (`PlaceParts`)

- `look`: shapes, awnings, goods, as `pages/parts/stage.ts` takes them. Finished
  surfaces only. `movers` for what goes by; they read `drift`.
- `ground`: boxes he can stand on or hit, hooks, ledges, rides. Every box that
  is walked on is drawn, and the other way round.
- `solids` and `lamps` for the light. `marks`: named points with a facing.
- `lens`: boxes the camera stays out of, if they are not in `ground`.

## A beat gives (`Beat`): one function, `(c) => Playing`

`c.game` has it all: `hero fight cam scene rides deck drift marks light`, and
`put talk cue sound wears`. Words, goal and buttons are the page's: you only
say `cue('first-clean-block')`. `c.fresh`: he comes in here after a retry or a
reload, so put everybody in place. Not fresh: leave all as it stands.

- `tick(dt)` 60 times a second, right after the fight's: `'on'`, `'done'` or
  `'lost'`.
- `draw?(dt, between)` once a picture.
- `lens?(dt)`: the camera, for a film. Null: the player's own.
- `scenes` (a `ScenePlayer`): the page draws its black, title, words and press.
- `offer?`: a button that would help. The page shows it after six seconds.
- `use?()`: a thing the use key works on: `{ at, word, press() }`.
- `hands?`: `'all'` (default), `'walk'` or `'none'`.
- `skip?()` for a film or a talk. The next tick says `'done'`.
- `black?`: the picture is black, `true` or with a line of the script on it.
- `count?`: a number in the corner. `prompt?`: a button shown at once, to press
  or, with `hold` (s) and `far` (0 to 1), to hold. Both read once a picture.
- `stop()` takes away everything it added. Foes that lie or hang may stay.

**What he chose:** `game.mark('cart', 'cut')`, one of the `marks` of the quest
file; the first counts. `game.chose('cart')` is null until then, and after
`?at=` or "Play again". `game.count(line)` and `game.click(line)` are Kang's
counter; `game.enter(scene)` opens lines in the middle of a beat.
**Ground that moves:** set `game.moves` and `game.aboard`, and clear them in
`stop()`; ground that has changed: `game.ways?.look(box)`.

**Ready-made beats**, `src/one/plain.ts`: `black`, `talk`, `waits`, `walks`.
Those that stand in for something still missing go into `mission.plain`:

    starts: { cut: black('Three days later.'), door: walks('door', 'Knock') }

**Retry:** say `'lost'`, no more. `mission.retry` names the scene whose `retry`
line is said then. The page goes black, calls `stop()`, and
starts the beat again with `fresh`. **Beaten:** the page sees that itself. Off
the car he comes back on to it at once, which is not losing. **Save:** none of
your business; the runner keeps the beat. **Health** is `game.fight.fighter`.

## Cost, to start from (laptop, whole page 16 ms)

Place 6 ms and 250 draws; everybody in it 4 ms; light and film 5 ms; rules 1 ms.
These are guesses until the first measurement at 12:30.

## To hand over

One message to the page helper: file, name of the function, beats it is for,
what is missing. It must run on `?at=<beat>` on this page before it counts.
