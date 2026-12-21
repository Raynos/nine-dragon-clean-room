# Slice 1, The Sunny City: levels 1 to 6 at nine out of ten

> **Current V2 plans** · [City Megabuild](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-city-megabuild-master-PLAN.md) · [Levels 1–6](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-levels-1-6-PLAN.md) · [Graphics Maxx](../../../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md)
>
> The visual bar in section 2 is still useful.

**Overridden on 19 December 2026 by [`SQUARE-ONE.md`](../../../docs/v2/SQUARE-ONE.md): the city starts
again from the original paintings, the first zone first. The slice is
still levels 1 to 6.**

Day one's plan. It says what is in, what nine out of ten means, and in
what order we build. The whole game is in [`MASTER-PLAN.md`](MASTER-PLAN.md).

## 1. What is in it

**The shape:** one to two hours is the aim; nobody has timed it. You
arrive in sunlight, chase Chief Engineer Ma down through six Districts,
and come home to a city that has started to crack.

**The look:** sun after rain. Blue sky and tall white clouds, wet stone
that mirrors them, pale tile, vermilion and jade, plants on every
balcony, neon glowing in the shade. Target: the painted square,
`docs/mockups/daylight/c-after-rain.jpg`. The sky turns gold for the
last quest.

**One quest, one place, one move, one thing to film:**

| # | Quest               | Where          | Move    | Film this     |
|---|---------------------|----------------|---------|---------------|
| 1 | The Covered Road    | Square         | Hook    | The road opens|
|   |                     |                |         | on the square |
| 2 | Doors That Stick    | Station        | Dodge   | A thief, over |
|   |                     |                |         | a moving train|
| 3 | Every Lantern Leans | West Market    | Double  | Lanterns over |
|   |                     |                | jump    | the canopies  |
| 4 | The Nineteenth Step | Eighteen Steps | Sprint  | A race down   |
|   |                     |                |         | 18 flights    |
| 5 | Weighing the Kitchen| Taiping Ward   | Glide   | The blackout  |
|   |                     |                |         | in the court  |
| 6 | Rats Go Up          | Dragon Vein    | Climb   | Steam, and the|
|   |                     |                |         | Neon Hawk     |
| 7 | The Plumb Line      | Dragon Vein    | Drop    | Ma, quietly   |
| 8 | Everyone Looks Up   | Square, golden | Ride    | The lift hangs|

**Kept small on purpose:**

- Foes: Cleaver Boy, Toll Shooter, Runner, Visor Blade; two elites, the
  Red Pole and the Neon Hawk. The other seven wait for later slices.
- Weapons: one sword, one crossbow, and the hook.
- People with names and faces: eight. Siu Ling, Old Yeung, Auntie Seven,
  Conductor Pang, Lantern-maker Yee, Mr. Ho, Dr. Fong, Ma.
- Side quests: the cat, the kite-maker's roof (the first look at the
  upper city) and the tooth. The others go in only once these pass.
- Four scenes: arrival, "Don't go up there", the plumb line, the lift
  that sticks.

## 1b. Read, not solved

Jake, 18 December, after playing: "City is still confusing chaos in the
first 10 minutes", "a vertical maze", "it feels like first 10 minutes is
on the old city we rejected". It was. The game ran on the generated
city while the new one was being drawn. So the generated city leaves
this slice, and every District of it is built by hand to these rules:

1. **One level.** Square, Station and West Market stand at 262 m. You go
   down only in three big clear ways: the great stair, the Water Gate,
   the Vein. You come up by one lift.
2. **The next landmark stands at the end of the road.** Temple, tower
   with a hole, turning sign, red lanterns, noodle awning, brass dial.
3. **Roads are 8 m or wider, straight or with one bend.** No alleys in
   the first ten minutes.
4. **Nothing you can walk into leads nowhere.** Four ways out of the
   Square, one in each side, each looking like where it goes.
5. **Height is for the eye and the hook.** Every hook climb ends at a
   view and a way back down to the same road.

**The test:** three strangers with no marker on the screen, shown only
what the player sees, pick the right way at 9 of every 10 turns.

## 2. What nine out of ten means

Six is "it works, and you can see where it stops working". Nine is "you
stop looking for the edges". Each line below is seen in a real browser
at 402x874, 874x402 and 1440x900, with a picture or a count as proof.

| Area    | At six                   | At nine                       |
|---------|--------------------------|-------------------------------|
| Start   | A black screen, then a   | The city alive behind the     |
|         | menu                     | title; one tap; you are       |
|         |                          | moving within ten seconds     |
| Light   | Right in one good view   | Right in all 40 pictures      |
|         |                          | taken at random spots         |
| Walls   | Good at 10 m, a smear    | Holds at one metre; wear      |
|         | up close                 | where hands and feet go       |
| Camera  | In a wall now and then   | 0 frames in a wall in a       |
|         |                          | 30-minute bot run             |
| Moving  | Works, snags on kerbs    | No stop over 0.2 s on any     |
|         |                          | route; feet stay planted      |
| Hits    | A number and a flash     | Stop, sound, spark, a body    |
|         |                          | that reacts; each weapon its  |
|         |                          | own feel with eyes shut       |
| Fights  | Fair on paper            | Fresh players lose about one  |
|         |                          | in ten and say why they lost  |
| People  | Stand and loop           | Do a job, look up, step       |
|         |                          | aside, remember what you did  |
| Faces   | Fine from five metres    | Hold in a close shot for the  |
|         |                          | length of a line              |
| Screen  | All there, all at once   | Quiet. One thing at a time.   |
|         |                          | One skin from title to death  |
| Words   | Mostly right             | Every marker, count and       |
|         |                          | button name true              |
| Sound   | Plays                    | Every place known by ear; no  |
|         |                          | action silent; nothing loops  |
|         |                          | where you can hear it         |
| Speed   | Usually smooth           | Never over 50 ms in a frame   |
|         |                          | after loading, on a real phone|
| Failing | Back 200 m, start over   | Back within 60 m, in 3 s, with|
|         |                          | your progress                 |
| Edges   | Walls that just stop     | 100 random turns on the spot: |
|         |                          | nothing bare, floating, cloned|

**The score.** Three fresh reviewers, who are not told our target, play
the slice on the same 56-point sheet as the other rooms. Polish averages
9 and no single polish point is under 8; every other category is 8 or
more. No room has done this, so we expect to fail it the first times.

**The three rules that get us there:**

1. **Finish the area before widening it.** Nothing new starts in an area
   while one of its checks fails.
2. **Cut before you lower the bar.** If a thing cannot reach nine, it
   leaves the slice. A missing side quest costs less than a bad one.
3. **Half of the work is the second look.** Every piece gets at least
   three rounds after it first works: fix the biggest fault a fresh eye
   names, look again.

## 3. The order, with gates

A step that fails its gate three times gets a new idea, written down.
Steps on different lines run side by side.

### Gate A: the sunny square, one perfect view

| Step                                         | Who    |
|----------------------------------------------|--------|
| Cut the city open so the sun gets in         | Planner|
| Sun, sky, clouds, wet stone, pale tile, haze | Look   |
| The square rebuilt by hand to the opened plan| City   |
| Thirty people in groups, kites, train, drones| People |

**Passes when:** 40% of the open ground is in sun and 30% of the view is
sky; a fresh critic puts our square level with Signal Dunes' best or
better; it holds the phone budget with thirty people; and Jake likes it.
**No other District gets real materials before this.**

### Gate B: the first ten minutes at nine

On the new ground only: Covered Road, Square, Train Street, Station,
quests 1 and 2. The public game ends there, saying so, until the next
District is as good. Nobody is sent into the old streets again.

| Step                                          | Who    |
|-----------------------------------------------|--------|
| Covered Road and Square by hand, in grey      | City   |
| Train Street and Station by hand, in grey     | Planner|
| The game moved onto them; strangers' test     | Lead   |
| Fight camera, hits, hints, buttons, train     | Game   |
| Five action moments on the route              | Game   |
| Siu Ling, Yeung, Seven, Pang, Carp Boys bodied| Courier|
| "Don't go up there" in sunlight; the arrival  | Courier|
| Title, loading, HUD, shop, pause in one skin  | Look   |
| A sound for every action and every place      | Game   |

**Passes when:** all of section 2 is ticked for these ten minutes; three
fresh reviewers give polish 8 or more; and one real person has played it
on a phone without help. **This is the standard for the rest.**

### Gate C: six Districts you want to walk in

Built in grey while A and B run, in the order they are played: West
Market, Eighteen Steps, Taiping Ward (round 2 is in), Dragon Vein. Each:
grey, walked, painted over, corrected, painted again.

**Passes when:** each has its light numbers, its heart, two ways out that
strangers find, no trap and no snag; and the six join up.

### Gate D: the six dressed, one at a time

In quest order, each to the square's level before the next starts:
Station, Market, Steps, Taiping, Vein. Each arrives with its quest, its
film-this moment, its people, its sounds and its faces already in it.

**Passes when:** a critic cannot say which of the six was made last.

### Gate E: the whole slice

Every quest from a fresh save to the gold sky; levels, money and shop
balanced by what players actually do; saves, death, settings and
Continue tested on every step; then review, fix the lowest, review.

**Passes when:** the score in section 2 is met twice running. Then the
comparison with the best rooms, the trailer, and stop for Jake.

## 4. The night run

For a long stretch without Jake:

- **Must come out of it:** the opened city plan, the first true daylight
  in the square, the fight camera and the five moments, Taiping Ward
  walked and painted again, Eighteen Steps in grey.
- **Only if those pass:** people in the square, the sunlit first scene,
  West Market in grey, the title and HUD skin.
- A first rough picture comes to the lead before detail work starts.
- Every merge: types, all tests, and the first ten minutes watched from
  start to end at phone size. If it breaks, nothing else lands first.
- The public site and the progress page are updated at every merge.
- The morning report says what passed, what failed, and what to play.

## 5. Where we stand against it

19 December 2026, noon, main at 4518451. The first fresh review (of
3af762f) is in [`reviews/r1-first-slice.md`](reviews/r1-first-slice.md).

| Piece             | Now                                         |
|-------------------|---------------------------------------------|
| Score             | First fresh review 5.0: graphics 5.7, world |
|                   | 5.5, people 5.4, play 4.8, interface 3.7,   |
|                   | polish 5.0. Target 8, polish 9              |
| Story             | Quests 1 to 8 play to the written ending    |
| Six Districts     | Built by hand, dressed, lived in; all in    |
| Sunlit look       | About 6 of 10 against the painting          |
| Finding the way   | 3 fresh viewers: 54, 54, 55 of 58; on the   |
|                   | 30 real turns 28, 27, 28 (bar 27)           |
| Bodies            | Every foe and every named person            |
| Faces, acting     | 6.5 and 5.5 of 10                           |
| Action moments    | Five, with the chase on the train's roof    |
| Fight camera      | Hero in the last boss' picture 99.8% (bot)  |
| Speed             | 560 s at 2x slow: 1 frame over 50 ms; 540 s |
|                   | at 4x slow: 13. In a browser on a Mac       |
| Settings          | In: left hand, keys, captions, sound, shake |
| Sound             | In the game; nobody has judged it by ear    |
| Real iPhone       | Not since the new streets                   |
| A real player     | None yet                                    |

| Gate | State                                                    |
|------|----------------------------------------------------------|
| A    | Open: the look against Signal Dunes' best is not judged  |
| B    | Open: three reviews and one real player                  |
| C    | Passed                                                   |
| D    | Open: all six dressed once, at about 6 of 10             |
| E    | Open: first review 5.0; its 15 worst faults being fixed  |

## 6. What only Jake can do

- Say whether the painted square is the right sunny city.
- Play the first ten minutes on the iPhone at gate B: is it smooth, and
  where did it get boring, confusing or annoying?
- Say go for slice 2.
