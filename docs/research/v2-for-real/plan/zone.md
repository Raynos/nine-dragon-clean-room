# The zone

The [story bible](../story-v2/both-hands-bible.md) owns the plot, and
[the brief](../story-v2/BOTH-HANDS-BRIEF.md) sets the tone of every line: serious,
with a joke only now and then. The districts are being laid out under
[one city](../ONE-CITY.md). Row numbers match the
[build plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md).

**[M]** measured or counted, **[S]** worked out by sum, **[E]** estimate.

## 1. What the player gets

You start in the middle of the city, fight down to the bottom by level 12, then
climb to the highest roof by level 20. The main story takes about 6½ hours and
never asks you to grind. Everything else takes about 29 more [E]. Each district
has a boss, and clearing the boss's camps changes that fight. People you help
turn up again, higher in the city.

## 2. What exists today

**Keep**

| What | Where |
| --- | --- |
| Quest steps and flags | `src/quests/log.ts`, `types.ts` |
| Camps that return; who may attack | `src/foes/dens.ts`, `director.ts` |
| 13 kinds of foe, 18 variants [M] | `src/foes/data.ts`, `variants.ts` |
| Rares that come by the clock | `src/chapter/hunts.ts` |
| Gear, prices, drops | `src/game/items.ts` |
| Fight sums to level 20 | `src/combat/balance.ts` |
| Movement course, to size climbs | `src/course/course.ts` |

The old city is gone from `main`. Read its parts on the tag:

- quest steps: `git show dead-drop:src/quests/log.ts`, and `types.ts` beside it.
  New: `src/zone/quest.ts` and `quests.ts`
- rares by the clock: `git show dead-drop:src/chapter/hunts.ts`
- what a save holds: `git show dead-drop:src/game/state.ts`
- prices and pay: `git show dead-drop:src/chapter/economy.ts`

**Change**

- Levels stop at 6 (`src/game/progress.ts`).
- **Good blades fade to nothing.** The best blade adds 20% at level 1, 11% at
  16 and 0% at 20 [M]: `balance.ts` caps weapon strength at 5.
- A choice can change later lines but not later steps.
- Drones look airborne but walk the floor (`src/combat/devices.ts`).
- The save is one lump with a field for each old mission
  (`src/game/state.ts`).

**Go**

- The 8 missions, 6 side stories and 24 contracts in `src/chapter/`.
- The hopping dead, unless the owner keeps them (part 7).

**What the sibling rooms do well**

| Room | Take | Avoid |
| --- | --- | --- |
| Cratefall | Side quests, no kill counts | Elites with only more health |
| Mossgate | A test plays the story alone | Story stuck on lucky drops |
| Brasscap | A boss on a moving train | Empty waits |
| Pine Hollow | Lost events mark the street | Alerts in a boss fight |
| Driftwood | People with daily routes | An elite on the first path |
| Sky Reach | A map showing the next stair | Story stuck on lucky drops |
| Signal Dunes | Notices wait during fights | Early walks over old ground |
| Nalati | Its special ride comes early | One button, two actions |

No side quest in seven of them has a choice that changes the outcome
[M].

## 3. The design

### 3.1 Twenty-four shares

The content is cut into **24 shares, one for each of 24 districts**, about 1½ hours
each [E]. [The story](../story-v2/bosses-and-zone.md) says which district is at which
level, and the plan's rows D1 to D24 follow it.

Every share but Dragon Gate Square has a **head**, the district's one great boss. The
square is home and has none. Its place goes to the Carp, the second dungeon, which has a
head but isn't a share. Twelve key bosses carry the story and teach the moves in the
[player chapter](player.md); the other twelve heads carry no plot.

| Levels | Key bosses, by mission                  | Other heads |
| ------ | --------------------------------------- | ----------: |
| 1–3    | The Rail King (2), Kang (3)             |           2 |
| 4–6    | Madam Rain (4), Foreman Wu (5)          |           1 |
| 7–9    | Brother Shek (8), Lady Sung (9)         |           1 |
| 10–12  | Master Lo (10), Captain Yip (12)        |           1 |
| 13–15  | Doctor Lin (14), Old Sze (15)           |           2 |
| 16–18  | Siu (16), General Mok (17)              |           2 |
| 19–20  | None: Mrs Fong, Shing and Zhen's fights |           3 |

**The first districts** are the ones the opening missions use, M1 to M6. Those
levels have eight shares: five at 1 to 3 (Dragon Gate Square, West Market, Station Road,
Kitchen Line and Red Door) and three at 4 to 6. The Night Market makes nine. Tao lands
there in M1, so its streets are finished early, but its camps and its head wait for
levels 19 and 20.

### 3.2 The count

| Levels | 1–3 | 4–6 | 7–9 | 10–12 | 13–15 | 16–18 | 19–20 | All |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| Shares | 5 | 3 | 3 | 3 | 3 | 4 | 3 | 24 |
| Main missions | 3 | 3 | 3 | 3 | 3 | 3 | 2 | 20 |
| Side stories | 4 | 4 | 4 | 4 | 5 | 5 | 4 | 30 |
| Short jobs | 12 | 7 | 7 | 7 | 14 | 12 | 8 | 67 |
| Heads | 4 | 3 | 3 | 3 | 4 | 4 | 3 | 24 |
| Camps | 12 | 10 | 11 | 11 | 19 | 19 | 16 | 98 |
| Wandering groups | 8 | 6 | 6 | 6 | 11 | 10 | 8 | 55 |
| Elites | 2 | 2 | 2 | 3 | 4 | 4 | 4 | 21 |
| Dungeons | – | – | – | 1 | 1 | – | 1 | 3 |
| Hidden climbs | 5 | 3 | 3 | 3 | 3 | 4 | 3 | 24 |
| Secret rooms | 30 | 18 | 18 | 18 | 18 | 24 | 18 | 144 |
| Small finds | 25 | 15 | 15 | 15 | 15 | 20 | 15 | 120 |

- **Every band** also has two named rares, one big event and one hidden sword
  master: 14, 7 and 7 in all.
- **The first streets are full,** because the start's three districts have a share each.
  Dragon Gate Square brings 40 rooms, shops, a climb and finds, but no head and no camps.
- **Only shares, climbs, secret rooms and small finds follow the districts.** Camps, heads,
  stories, jobs and pay are counted by level, so the experience table below holds.
- **The Carp** has three of the 19 camps at levels 13 to 15 and two or three of the 14 jobs,
  because those levels have three shares and four heads.
- **Above and below the start** hold about the same. [Part 3.9](#39-above-and-below-the-start)
  has the count by real height. This table has its camps, jobs, groups and elites in it. Safe visits to
  the top come at levels 3, 7 and 10.
- **Foes standing:** about 395 in camps, 115 wandering [E]. The siblings have
  148 to 373 [M].
- **Dungeons:** the drains and the first power station at the bottom (12), a palace
  restaurant on arches up the valley wall (15), the tower under the last roof
  (20). The first two bosses count as heads: Captain Yip, then a lieutenant.
- **Counters:** 240 you can buy or talk at from the street, ten a share, as the
  interiors study says. 72 of them sell food.
- **City life:** 3 gambling houses, 10 roof races, 4 glide
  runs, 2 arenas, 3 flats to buy.
- **A side story** has one person, a choice with two good reasons, and a street
  that looks different afterwards. People met below get a short second scene
  above.
- **A big event** leaves a mark whether you win, lose or walk on.
- **The dark follows the story:** the streets under the river are sealed from the
  start, the riverside goes dark from the end of mission 9, a district at a time,
  and all of the lower city at mission 19. Six of the 13–15 camps are company crews there.

### 3.3 A finished district

First, a **district card**. No two districts may match on more than two lines:

1. its shape, in one word a child could draw;
2. how you move through it;
3. its colour of light and its landmark;
4. the trade people live by;
5. who runs it, how they fight, and what makes each trick possible;
6. what losing power does here;
7. one thing to do that exists nowhere else;
8. what looks different after you win.

**A share is done when it has:**

| Piece | Number |
| --- | --- |
| Head, with an entrance and a fight in three parts | 1 |
| Camps; three each take something from the head's fight | 3 or 4 |
| Side stories; short jobs | 1 or 2; 2 or 3 |
| Finished rooms | 40 |
| Named people with a daily route | 3 |
| Hidden climb with a view and a prize | 1 |
| Ways up; ways down | 2; 2 |
| Street trouble, such as a theft | 1 |
| Stories and jobs with no fighting | 1 in 4 |

A stranger then plays it for an hour without asking what to do, finds no fake
door, and can say afterwards who ran it.

**One share, about 90 minutes [E]:** first view (5), main mission (17), side
story (15), camps (11), jobs (10), head (6), elites, rares and wanderers (8),
events and dungeons (7), rooms, climbs and city life (11).

**Climbs and falls.** Falls over 25 m kill (see [the player](player.md)), so every
route here follows these rules:

- **Marked climbs and hidden climbs:** a ledge, floor or net at most 24 m below
  every hold. A slip hurts and never kills.
- **A brave line** may cross deadly air if a hold, an awning or deep water is within
  reach all the way.
- **Two ways down** in each share: one on foot, and one fast, with its saves in
  plain view.
- **Glide runs:** somewhere to land every 200 m. One full bar carries 230.
- **Roof races:** gaps of 11 m at most, over a drop of 25 m at most.
- **Safe visits to the top** at levels 3, 7 and 10 start once he has the umbrella,
  from mission 3.
- **Foes** never step off a deadly edge by themselves. Droppers fall 25 m at most.

### 3.4 Levels, money and gear

- Experience for a level = one plain foe's pay × (15 + 30 × level). The bracket
  is the "foes' worth": the plain foes needed.
- Each main mission is worth one level. Half is for finishing. Half is a **fight
  purse** split among its foes, however many the writers use.
- Whatever you miss is topped up at the end. Today's code does this for levels 1
  to 6 (`src/chapter/economy.ts`).
- Mission foes rise to your level. Street foes do not.
- Mission coins are 40 + 20 × level, plus what its foes carry.

| Level | Foe pays | Foes' worth | To next level | Total | Mission coins |
| --: | --: | --: | --: | --: | --: |
| 1 | 20 | 45 | 900 | 900 | 91 |
| 2 | 23 | 75 | 1,725 | 2,625 | 130 |
| 3 | 26 | 105 | 2,730 | 5,355 | 174 |
| 4 | 30 | 135 | 4,050 | 9,405 | 221 |
| 5 | 35 | 165 | 5,775 | 15,180 | 272 |
| 6 | 40 | 195 | 7,800 | 22,980 | 328 |
| 7 | 46 | 225 | 10,350 | 33,330 | 388 |
| 8 | 53 | 255 | 13,515 | 46,845 | 452 |
| 9 | 61 | 285 | 17,385 | 64,230 | 520 |
| 10 | 70 | 315 | 22,050 | 86,280 | 593 |
| 11 | 81 | 345 | 27,945 | 114,225 | 670 |
| 12 | 93 | 375 | 34,875 | 149,100 | 750 |
| 13 | 107 | 405 | 43,335 | 192,435 | 836 |
| 14 | 123 | 435 | 53,505 | 245,940 | 925 |
| 15 | 142 | 465 | 66,030 | 311,970 | 1,018 |
| 16 | 163 | 495 | 80,685 | 392,655 | 1,116 |
| 17 | 187 | 525 | 98,175 | 490,830 | 1,218 |
| 18 | 215 | 555 | 119,325 | 610,155 | 1,324 |
| 19 | 248 | 585 | 145,080 | 755,235 | 1,434 |
| 20 | 285 | – | – | 755,235 | 1,364 |

**Check [S]:** the coins add up to 13,824 and the foes' worth to 5,985. In the
open street, whose camps are back in under a minute, a quick player beats some 16
a minute: level 2 after 2 minutes, 3 after 6 to 7, 4 after 13, and 20 after 6 h 14 of
camps alone. (Changed on 22 Dec 2026; it was 24 + 6 × level.)

**Other pay:** elite 5 foes' worth, rare 8, head 12 (all 3 today). Side story
10% of a level, job 2%, event 3%, a contract of the street 2% and more coins.
A foe one level below the hero pays 80%, two 30%, three 15%, more 5%.

| How you play | Level after 3, 6, 9, 12, 15, 18 missions [S] |
| --- | --- |
| Main story only | 4, 7, 10, 13, 16, 19 |
| Half of the rest | 4, 7, 10, 13, 16, 19 |
| Everything once | 4, 8, 11, 14, 17, 20 |

**Gear**

- The fight sums assume no gear. Raise the cap so the best blade still adds 10%
  at level 20.
- The story gives one piece every second mission, filling each of the five slots
  twice: Fine to level 8, Master after.
- An hour of camps at level 10 gives about 2,900 coins and 40 drops, three of
  them Master [S]. A shop asks about 340.
- The best grade falls only from elites, rares and heads.
- Flats cost 2,000, 6,000 and 20,000. The story alone can pay for two.

### 3.5 Who you fight

Twenty-three kinds are enough. Fourteen have working rules today and need new
bodies; eight are new. Levels 1 to 6 need nine in all, with the plain baton guard.

| Family | Levels | Kinds, and how each fights |
| --- | --- | --- |
| Street gangs | 1–6, | Cleaver: slow chops. Toll gun: one heavy shot. |
| | 13–15 | Runner: fetches help. Docker: shoulder charge |
| Company | 1–20 | Baton guard, from level 1: plain, one at a time. |
| | | From 3: shield: get behind him. Rifle: sweeping burst. |
| guards | | Marksman: laser sight. Grenade man: blinking fuse |
| Machines | 7–20 | Watcher drone: marks you. Gun drone: hovers, |
| | | strafes. Hound: chases. Loader: slow, crushing |
| Rail and | 7–12 | Hook man: cargo hook on a winch line, drags you |
| works crews | | in. Torch man: a welder's flame, weak tank |
| The cut-off | 8–14 | Dropper: falls on you. Slinger: shoots from |
| | | ledges. Lamp breaker: kills the light |
| Hired blades | 5–20 | Spear: owns the middle distance. Twin knives: |
| | | slips light cuts. Dash sword: three quick steps |
| Zhen's | 14–20 | Student: one hand, one of her cuts. Senior: |
| students | | links two |

- **Why they fight:** gangs are paid to empty homes, and the cut-off lost their
  power. Hired blades guard what the company owns, and from mission 15 want the
  price on his head.
- **They look like people who live and work here:** jackets, boots, work clothes,
  real tools. Every trick has a cause the player can see.
- **By district:** five or six kinds each. Neighbours share half at most.
- **In one fight:** four kinds at most. One attacks at a time to level 3, then
  two, as today.
- A kind counts only if it asks the player for something no other kind does.
  Elites and rares are these kinds with their own moves.

### 3.6 A thousand places

This is the 24 shares alone. Part 3.9 adds 160 above.

| Main use | Per share | City | Who uses it |
| --- | ---: | ---: | --- |
| Way between levels | 10 | 240 | Missions, chases, races |
| Fight | 7 | 168 | Half the camps, all heads, elites |
| Shop or food | 8 | 192 | Selling, gossip, jobs |
| Home | 9 | 216 | Side stories; people who react |
| Secret | 6 | 144 | Fixed prizes, clues to masters |
| Set aside | – | 48 | 32 dungeon rooms, 7 masters, 3 |
| | | | gambling houses, 3 flats, 2 |
| | | | arenas, the hideout |

A side story uses at least two rooms, and no room serves two open quests. One
room in four holds loot. The save keeps only what changed, about 25 bytes a room
[M].

### 3.7 Ways out, and other players later

Four ways leave at 0 m, in the middle of each side: **rail, road, cable car and
an old stone stair over a pass**. Each is a finished place with a guard, a
counter and one job. The company has shut all four; the story decides when they
open. Until a neighbour exists, each ends at a departure board with no service.

To keep online play possible:

- **Three saves:** my hero; my version of the city (choices, taken items, the
  fallen block); the shared city (camps, events, rares, time).
- The shared city runs on a clock, not on one player's position.
- Drops and quest foes belong to each player.
- All four ways in are safe at level 1 and lead to the start.

### 3.8 After level 20

- All 24 heads and three dungeons again, each with one new rule.
- Arena waves, and two great hunts: one at the very bottom, one in open sky.
- Each game night, the company's last crews try to darken one district. Hold
  it, or it stays dark until morning.
- Extra experience buys **marks** that improve gear.
- No daily chores. None of it depends on the ending chosen.

### 3.9 Above and below the start

**The rule:** as much to do above the start as below it. Up to 20% less is fine. The upper
city is filled up to the mark; nothing below is cut, moved or merged for it.

**Counted by real height,** from the city's own files, not by level:

| Side | Districts | Which |
| --- | ---: | --- |
| Start, at 0 m | 3 | Dragon Gate Square, West Market, Station Road |
| Below | 13 | Night Market, The Well, Drowned Market, |
| | | Kitchen Line, Red Door, Temple Street, |
| | | Coffin Row, Hum Street, Riverside, The |
| | | Foundry, Sparrow Town, Black Streets, First |
| | | Station |
| Above | 8 | White Wards, The New Tower, Hanging Village, |
| | | Goodnight Bridge, The Four Towers, Kite |
| | | Roofs, Cloud Gardens, Engine Row |

West Market and Station Road also climb the walls over the start. That is extra, and the
count doesn't lean on it. The Carp is above, inside Hanging Village.

| What | Start | Below | Above, before | Added | Above, after |
| --- | --: | --: | --: | --: | --: |
| Places to enter | 120 | 520 | 320 | 160 | 480 |
| Secret rooms | 18 | 78 | 48 | 24 | 72 |
| Small finds | 15 | 65 | 40 | 20 | 60 |
| Hidden climbs | 3 | 13 | 8 | 5 | 13 |
| Camps | 6 | 48 | 30 | 14 | 44 |
| Wandering groups [E] | 5 | 26 | 17 | 7 | 24 |
| Elites [E] | 1 | 10 | 7 | 3 | 10 |
| Short jobs [E] | 7 | 31 | 22 | 7 | 29 |
| Side stories | 7 | 14 | 8 | 1 | 9 |
| Roof races | 1 | 3 | 4 | 2 | 6 |
| Glide runs | 0 | 1 | 3 | – | 3 |
| Arenas | 0 | 1 | 1 | – | 1 |
| Dungeons | 0 | 1 | 2 | – | 2 |
| Dungeon rooms | 0 | 8 | 16 | 8 | 24 |
| Heads | 2 | 13 | 9 | fixed | 9 |
| Rares | 2 | 8 | 4 | fixed | 4 |
| Sword masters | 1 | 3 | 3 | fixed | 3 |
| Big events | 1 | 3 | 3 | fixed | 3 |
| Mission minutes [E] | 30 | 175 | 135 | fixed | 135 |
| **All, in hours of play [E]** | | **16½** | **12** | **3** | **15** |

So the upper side goes from about 72% of the lower side to about 92%. Districts, heads,
rares and missions stay as the locked story has them. They are why the rest above has to be
a little fuller.

**Hours** count 3 minutes a camp, 4 a job, 12 a side story, 6 a head, 11 for 40 places,
4 a hidden climb, 30 for 8 dungeon rooms, and the missions as written [E].

**What is added, and where**

| District | Places | Camps | Climbs | Jobs |
| --- | --: | --: | --: | --: |
| The Four Towers | 40 | 2 | 1 | 1 |
| The New Tower, below floor 40 | 40 | 1 | 1 | 1 |
| White Wards | 40 | 3 | 1 | 1 |
| Hanging Village | 40 | 2 | 1 | 1 |
| Kite Roofs | – | 1 | – | – |
| Cloud Gardens | – | 1 | – | 1 |
| Goodnight Bridge | – | 2 | 1 | 1 |
| Engine Row | – | 2 | – | 1 |

- **A second set of 40 places** has its own secret rooms (6) and finds (5), and its own card:
  a different trade and light from the first set.
- **The Carp and the tower under the last roof** go from 8 rooms to 12 each.
- **Elites and wandering groups:** one more elite in each band from 13 up, and 3, 2 and 2 more
  groups.
- **The two races** run from the Four Towers to Kite Roofs, and down from Engine Row.
- **One side story gets its place above:** Half a House, on a covered bridge across the upper
  gorge. Its text doesn't change. The others stay where the story has them, so side stories
  alone stay further apart than 20%.
- **Pay still adds up [S].** Checked with the 14 camps, 7 jobs, 3 elites and 7 groups in: all
  three simulated players reach the levels of part 3.4. By band the camps are 5, 5 and 4, the
  jobs 3, 2 and 2, for levels 13–15, 16–18 and 19–20.
- **The table in part 3.2 has the camps, jobs, groups and elites in it already.** The places,
  secret rooms, finds and climbs come on top of its 24 shares.
- **It costs about 35 more sittings.** The owner can overrule it: less above, or none.

## 4. Work rows

| Id | Build | Needs | Done when | Owner |
| --- | --- | --- | --- | --- |
| Z1 | Levels, pay, gear cap | – | Three simulated players | – |
| | | | match 3.4 within 5% | |
| Z2 | Quests whose steps depend | – | Test plays both endings; | – |
| | on a choice, with a level | | the street differs after | |
| | floor | | reload | |
| Z3 | Three saves and a clock | – | Two heroes load into one | – |
| | | | city | |
| Z4 | Nine kinds, levels 1–6, | – | Told apart at 20 m, | Yes |
| | today's bodies first | | sound off | |
| Z5 | Stair street (part 5) | Z2, Z4, | Owner feels the camps | Yes |
| | | B7, B17 | change the boss | |
| Z6 | Share as data; build | Z2 | A half-filled share is | – |
| | refuses an unfinished one | | refused, with reasons | |
| Z7 | Red Door in grey: D4, | Z1, Z5, | Stranger plays an hour, | Yes |
| | steps a to d | Z6, B20 | asks nothing | |
| Z8 | Machines: flight, hound, | Z4 | Drone crosses a gap no | Yes |
| | loader | | man can | |
| Z9a, | Ten other kinds, two rows | Z4 | Each passes today's | – |
| Z9b | | | time-to-kill test | |
| Z10 | Event engine, first event | Z3, B7 | Win, lose and ignore | – |
| | | | leave three streets | |
| Z11 | Food, gambling, races | Z6 | A bad night cannot cost | – |
| | | | gear or story | |
| Z12 | Arenas, flats | Z4, Z6 | A flat shows your finds | – |
| Z13a | Dungeons, one row each | Z8, Z9, | 25–35 minutes at level | Yes |
| –c | | B7 | | |
| Z14 | Four ways out | B7 | No side ends at an unseen | Yes |
| | | | wall | |
| Z15 | After level 20 | Z10, Z13 | Three things worth an | – |
| | | | hour each | |
| Z16 | Story-only run, 1 to 20 | M20b | No camps cleared, no | Yes |
| | | | wait for a level | |
| Z17 | The wreck, designed, set | M6a, | New paths, fights and | – |
| | in the recorded heap | F5 | secrets; nothing lost in it | |
| Z18 | Two hideouts: before and | T5 | Three visits, three | – |
| | after the block falls | | different rooms | |

**Side by side:** Z1 to Z4 now; Z8 to Z12 with the shares; the three Z13 rows
together.

**Main missions are rows M1a to M20b:** a is playable in grey, b is finished with
voice, sound and film.

**Shares are rows D1 to D24,** thirteen sittings each: **a** card and detailed grey;
**b** camps, elites and wanderers; **c** the head: fight, body, entrance, lesson;
**d** side stories, jobs and the band's event; **e** 40 rooms, in four sittings;
**f** climbs, finds, people, sound and polish; **g** dress the streets, in four sittings:
fronts, signs, light, wet ground and clutter on every walked one. Steps d and e run
together. The plan says what each step needs. D4 is timed before any other is dressed.

Grey streets, camps and room sheets of later shares may run far ahead, side by
side, once Z7's test passes. The finishing passes, f and g, take one district at a time. The
owner looks after a and after f. Nobody waits for the answer: the next share goes on
in the same shape, and is redone if the answer is no.

## 5. Look first

**The stair street, 15 minutes.** One grey stair street in the rain, about 90 m
long: Kang with his iron door bar at one end, three camps and one side story with
two endings. It is the heart of mission 3, so nothing is thrown away. Play it
twice: straight at the boss, then with two camps cleared. It waits for the real Red
Door street in grey (B7). Nobody makes a stand-in for it.

## 6. Risks, worst first

1. **Shares turn into copies.** Test: build the second beside the first. If a
   stranger mixes them up, fix the card before a third.
2. **A stacked city wakes too much.** Camps load within 60 m in every
   direction. Test: six camps on one ten-level spot; measure frame time on a
   laptop at half speed.
3. **The way down gets gloomy.** Each band needs one mission that breaks out to
   a long view. Test: walk levels 7 to 12 in grey.
4. **Skipped foes break the sums.** Test: a bot that runs past fights still
   finishes the story.
5. **The pace is a guess.** Test: time three people in Z7, then change one
   number.

**To fill in later.** City: which way out is on which side. Story: when the gates
open.

## 7. Questions for the owner

Answered on 22 December: one great boss per district, and none in the start square. The build uses the recommended answers below until the owner overrules one.

1. **Do the hopping dead go?** The zone brief asks for them, but they do not
   suit the new, realistic tone. Recommended: drop them.
2. **Must every kind of foe have a rare version, as the zone brief says?**
   Recommended: no. Fourteen named rares.
3. **After any ending, does the player keep the whole city?** Recommended: yes.
   The ending changes people, lights and who rules, never the ground.
