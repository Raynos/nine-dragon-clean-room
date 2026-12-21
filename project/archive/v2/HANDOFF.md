# Claude handoff · historical snapshot

[Playable levels 1–6 and current checks](../../../docs/v2/astra/BUILD.md) · [Recovery and remote branch history](../../../docs/v2/astra/RECOVERY.md)

> **Current V2 plans** · [City Megabuild](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) · [Levels 1–6](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) · [Graphics Maxx](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md)
>
> Historical record. Branch status below predates local integration.

Written 19 December 2026, 08:45, when the weekly limit stopped the work.
It is for whoever goes on, any model or person, with no memory of the
sessions before. Read this page, then [`SQUARE-ONE.md`](../../../docs/v2/SQUARE-ONE.md) and [`DEAD-DROP.md`](../../../docs/v2/DEAD-DROP.md).
Those three win over every older page.

## 1. Where we are, in one minute

**The game:** Nine Dragon City (九龍城), a single-player MMO zone in the
browser, for phone and desktop. You are the Courier, with a straw hat, a
red scarf and a sword. The city is the Kowloon Walled City grown 500 m
tall, with Cyberpunk 2077's machines, at noon.

**The job now:** slice 1, levels 1 to 6, to 9 out of 10 for polish. Then
stop, and Jake plays it.

**The turn it took today:** Jake played the live slice and rejected its
city. We had let the sun in by taking buildings away, and what was left
was a clean old town. So the city starts again. Much of the rest stays.

| Part                      | State                                      |
|---------------------------|--------------------------------------------|
| Target pictures           | Done: 60 places, 10 fights, 3 screens,     |
|                           | 7 upper Districts. Jake has not judged     |
|                           | the last 20                                |
| Story, Dead Drop          | Written as a plan. No lines, no voices,    |
|                           | nothing in the game                        |
| Fight                     | New feel and new bodies are live. The Hawk |
|                           | and the new screens wait on branches       |
| New city, layout          | Half done, its own check fails             |
| New city, look            | One 40 m street, about 4 out of 10         |
| New city, in the game     | Nothing. The live game is the old city     |

**Play it:** https://raynos.github.io/nine-dragon-clean-room/play/?city=1&new=1
(starts afresh and wipes the save). Every push to main that touches `v2/`
puts it online. Streets, quests, HUD and train there are the rejected ones.

## 2. The work in flight

Five branches, all pushed. The first is merged; the other four are not.

| Branch           | What is in it                  | State             |
|------------------|--------------------------------|-------------------|
| `wip/bodies`     | Foes flinch, fly, fall and     | Merged, live      |
| 4b7c11d          | break; finishers; parry clips  |                   |
| `wip/fight`      | Hit star, closer camera on a   | Compiles, suite   |
| cba2822          | phone, the Hawk as a boss      | not run           |
| `wip/hud`        | HUD, bag, map, gear, loot, a   | Compiles, suite   |
| 84ba954          | counter that buys and sells    | not run           |
| `wip/stack-plan` | The six places in numbers, the | Own check: 764    |
| f59cc56          | train's doors and walls        | faults            |
| `wip/look`       | The street kit, effects, a     | Not tested        |
| 3ccfc96          | brightness tool                |                   |

### What each still needs

**wip/fight.** Look at the Hawk at 402x874, 874x402 and 1440x900; nobody
has seen him on a screen. A simple bot beats him 16 times in 20. Write his
tests. Finishers: no knock, end at 1.4 s, the two stand 1.25 m apart. Then
encounters as data, camps that fill again (`fights/camp-carp-yard.jpg` is
the model), three skills and one ultimate, and four new kinds of foe:
shield, grenade, drone, heavy.

**wip/bodies.** Next are the clothes: the Golden Carp, the bosses and the
Courier like the paintings, with the steel case on the left forearm.

**wip/hud.** Its last full run, at c4cf065, had 3 failures in the subtitle
tests; 2 still failed later, and the last edits for them are untested.
Not looked at yet: the Parry picture, the bow and swap buttons on a wide
phone, coins behind the counter. Gear does not show on the body. Next: the
contract board, street events, skill buttons.

**wip/stack-plan.** [`STACK-PLAN.md`](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md), its pictures and [`city-plan.json`](../../../docs/v2/city-plan.json)
there still show the OLD plan with a well in the middle. Do not show or
build them. Only `docs/v2/stack-plan.data.mjs` and the checker have the new
canyon. Many of the faults read so far are one fault repeated for each
metre: stairs lying over their own bridge, and gaps that line up into drops
of 29 to 49 m. Group them by piece, move the pieces, get to 0, draw again,
show Jake. Settled:

- the site is built straight on x and z; the sun is [-0.470, 0.866, 0.171];
- three gratings in floors may let the sun through;
- one crooked canyon, 14 to 22 m wide, about 150 m long, two bends,
  bridges every 8 to 14 m of height;
- main legs 40 to 70 m, the Square about 50 x 32 m, 30,000 m2 in the three
  places at the start, 60 to 120 s on foot in a mission.

**wip/look.** `v2/look/shots/canyon-pair-2.jpg` shows the engine beside its
painting. Floor, signs and cables are good. Missing, in order: walls three
times as dense and as tall (10 to 14 kinds of bay), lit open shops with
people in them, 25 people in the street, bridges and the train across,
big screens, a far end that towers. Frame rate was 28 to 30 there, so the
cost needs a look too. Jake sees it when it is an honest 7.

## 3. What to do next, in this order

1. **Done: `wip/bodies` is merged.** 1,466 tests passed before the old
   city's were taken out, and a bot played 200 s with no error. Nobody has
   looked closely at the new falls and finishers in the live game yet.
2. **Merge `wip/fight`, then `wip/look`, then `wip/hud`.** Run the suite
   and let the bot play before each push. Expect a conflict in
   `v2/src/combat/view.ts`: keep the fight's events and hit star, and the
   look's pooled effects.
   The branches still hold old-city tests that main has deleted. If git
   asks, they stay deleted.
3. **Finish the stack plan** to 0 faults, then show Jake two pictures: the
   side view and the map.
4. **The 40 m street** to 7 out of 10, beside its painting, on the phone.
5. **The Square and the Station in grey**, from the plan. Walk them. Give
   pictures to fresh viewers with no marker: 9 of 10 turns right.
6. **Paint over real grey screenshots**, for the 18 places whose painting
   no longer fits the plan ([`STACK-PLAN.md`](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-opus-stack-PLAN.md), section 8; check the list
   again once the plan is done).
7. **Mission 1, whole:** street, people, the killing at the noodle counter
   as a played scene, the fight, voices, HUD. To 9 before mission 2 starts.
8. Missions 2 to 8 the same way, each with its place, camps, board, shop
   and rares.
9. **Three fresh reviewers**, never the builders. Polish 9, the rest 8 or
   more. Then stop for Jake.

## 4. What Jake has decided

- **The walled city comes first, the sun is cut into it.** Never lower,
  thin out or space out buildings for light. Never murky either: a day
  picture has a mean grey of 31 to 42% and 3 to 15% nearly black. Measure:
  `python3 v2/tools/paint/brightness.py <pictures>`.
- **No hole in the middle** with the places round it. And one can always
  get back up from wherever one falls.
- **Equal content above and below 250 m:** 31 Districts, 3 + 14 + 14, with
  20% margin. Never reach it by cutting or merging below.
- **It is an MMO zone:** minimap always on, camps to grind, rares, loot,
  contracts, shops.
- **Dead Drop:** a serious story, about half of the time fighting.
- **HUD and fight** learn from the best sibling rooms: Signal Dunes for the
  layout, Showcase Zone for stagger and weight.
- **Never paint or generate the whole city.** One place at a time: painting,
  grey, walk, painting over the grey, build.
- **English for all story, side quests and scenes**, all of it voiced.
  Mandarin only for street talk and fight shouts. No Cantonese. Signs are
  in Traditional characters. Credits say "Built with Fish Audio".
- **Few tests.** Those of the rejected city are deleted. Test what stays;
  do not port the old ones.
- **The upper city is locked** in slice 1, with short looks at it at about
  levels 3, 7 and 10.
- **The train needs a lot of work.** Its walls, doors and leaves are
  rebuilt on `wip/stack-plan`; missing are the chime, stops called out,
  passengers, a driver, sitting down, and a worn look.

Ask Jake before cutting anything that Jake asked for. Say plainly when a
number of things goes down.

## 5. How Jake likes to work

- Jake reads on a phone: short, plain messages, pictures first.
- Jake often dictates, so a strange word is usually a misheard one.
- Do not wait for answers on small things. Ask only real decisions.
- There is one progress page, https://claude.ai/artifact/VKcMm8EWccyJgjANR2Cdzc.
  Never make a second one. Its source is `docs/board/`; build it with
  `node docs/board/build.mjs <folder>`. It is public. It does not show the
  last 20 paintings or the new fight yet.
- Graphics went to Fable, at most 2 at once; everything else to Opus, at
  most 3. That was a choice for those models. With another one, ask.
- Only Jake can judge: sound by ear, how it plays on a real iPhone, how
  fast the camera turns, whether a fight is fun.

**Waiting on Jake, nothing blocked by it:**

1. Which of the seven new upper Districts to keep: Cable Cross, Rooftop
   Town (the weakest, we think), Rain Works, Sky Docks, Studio Nine, Glass
   Market, Visor Barracks. Pictures: `docs/mockups/day/upper/`.
2. Do the hits feel heavy enough in the live game?
3. The two open questions on the progress page: the acting in the first
   scene, and the mist.

## 6. The bench

```
pnpm install
pnpm v2                  develop
pnpm v2:test             the tests of V2
pnpm v2:build            types and the build
```

- `@types/node` is missing from `package.json`, so a clean copy shows only
  errors about `process`, `Buffer` and `import.meta.dirname`. Add it.
- **A bot that plays:** build, serve, then `node v2/tools/bench.mjs
  "<address>/?city=1&new=1&bot=1&tier=phone&touch=1&mute=1" --slow 2
  --secs 300 --shot <folder>`. It writes frame times and pictures. Look at
  the pictures: green tests have hidden ugly things more than once.
- **Address flags:** `new=1` fresh, `go=1` skip the cover, `bot=1`,
  `tier=phone`, `touch=1`, `mute=1`, `gl=1` WebGL, `quest=<id>`,
  `?place=<id>&dress=1` one place, `?arena=1` the fight alone,
  `?scene=dont-go` the first scene.
- **Painting:** `v2/tools/paint/paint.sh <folder> <jobs>` runs the Codex
  tool on each subfolder with a `prompt.txt`, and optionally `source.png`
  (the place) and `master.png` (the look). All 84 prompts are in
  `docs/mockups/day/prompts/`. Name only the gang that is in the scene, or
  the others turn up too.
- **Limits:** 30 frames a second on a phone, 60 on desktop, under 250
  draws and one million triangles on a phone.
- Look at 402x874, 874x402 and 1440x900, every time. [`POLISH.md`](../../../docs/v2/POLISH.md) has the
  checks.
- Branch work lives in worktrees under `.claude/worktrees/` on Jake's
  machine. On another one, use the `wip/` branches.

## 7. Traps we fell into

- A brief that leaves out a decision gets it broken. The hole in the middle
  came back because nobody had written it down. Put section 4 in every
  brief.
- "More light" became "fewer buildings". Ask for slots, not for space.
- We built wide: eight quests that work and none that is great. Finish one.
- Tests passed on a city nobody wanted. Show Jake early.
- Over all the sibling rooms the best score is 7.10 overall and 6.67 for
  polish. Nine is further than anybody has been; only making less, and
  finishing it, gets there.

## 8. Which page says what

| Page                   | Good for                        | Trust        |
|------------------------|---------------------------------|--------------|
| [`SQUARE-ONE.md`](../../../docs/v2/SQUARE-ONE.md)        | The new city's rules and order  | Yes          |
| [`DEAD-DROP.md`](../../../docs/v2/DEAD-DROP.md)         | Story, missions, fight, HUD,    | Yes          |
|                        | grinding                        |              |
| [`MASTER-PLAN.md`](MASTER-PLAN.md)       | 31 Districts, six slices        | Yes          |
| [`POLISH.md`](../../../docs/v2/POLISH.md)            | Checks before anything is done  | Yes          |
| [`CUTSCENES.md`](../../../docs/v2/CUTSCENES.md)         | How scenes and voices work      | The how, yes |
| [`SLICE-1-PLAN.md`](SLICE-1-PLAN.md)      | What 9 out of 10 means, part 2  | Only part 2  |
| [`CITY-DESIGN.md`](../../../docs/v2/CITY-DESIGN.md)       | Paint, grey, walk, paint again  | The method   |
| [`DISTRICTS.md`](../../../docs/v2/DISTRICTS.md)         | Foes, people, ideas for places  | As ideas     |
| [`CITY-PLAN.md`](CITY-PLAN.md)         | The old layout                  | No           |
| [`QUESTS.md`](QUESTS.md),           | What the live game still plays  | No           |
| [`FIRST-TEN.md`](FIRST-TEN.md)         |                                 |              |
| [`NEXT.md`](../v1/NEXT.md) | The very first game, V1 | No |
| [`HOW-TO-GRAPHICS-BIBLE.md`](../../../docs/HOW-TO-GRAPHICS-BIBLE.md) | Graphics techniques with code and cost | Yes |
