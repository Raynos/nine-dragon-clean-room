# V2 Nine Dragon City, for real

> **State:** in progress, 2026-12-21: Planning only. Nothing here is built. The first hill drawing was too tame, so the city is being redrawn (VR3).

## Direction set on 21 December, which overrides anything older below

- **Go far taller.** Keep the hill, streets and stairs as the skeleton. Put many
  levels above and many below, in the spirit of Chongqing, Kowloon Walled City
  and Night City. The first drawing cut the stacking. The new one must raise it.
- **Keep how real the first film looks.** The owner watched it and liked it. Houses on
  the ground, streets with walls, whole floors. Build the height on to that.
- **Everything fits a 500 x 500 x 500 m cube,** and uses its full height.
- **24 districts,** not 31. [The district list](../../v2/DISTRICTS.md) is the
  starting point.
- **It must stand by its own physics.** A floating building, or a stair or
  bridge with no support, has to fall in a test before anybody builds it.
- **It must be destructible in the game,** with explosive weapons for
  developers only. The city stands on its own or collapses on its own.
- **Plan first, then build.** No game code until the owner says the plan is locked.
  Then a new build agent does the whole build on the Mac mini, starting from
  this file. This file must be enough for an agent that has read nothing else.

Being written now: `docs/research/v2-for-real/big/` (the city) and
`docs/research/v2-for-real/engine-big.md` (levels, collapse and cost). The city
sections, limits and rows below describe the first drawing until those land.

---

**Stop building a stack. Build a hill.** Rock on one side, a filled-in gorge on
the other, and three streets across the slope. One long stair runs down the
middle, with one bridge beside it. Houses rise from the ground. Only named
bridges and the railway have air under them.

The city is the main character, so it goes first. Fighting and story run beside
it. Nothing gets finished art until the owner has walked the whole city in grey.

![The new city in rough boxes](../../research/v2-for-real/look-1.jpg)

**The question now:** is this the right shape for the city?

- **Yes:** we build a rough version of the whole city that you can walk.
- **No:** say what is wrong, in any words. We redraw it. No game code is lost.

**What you would lose:**

- Under half of today's street area, by a rough count, and about half the
  stacking: 23% of the floor has another floor above it, against 48% today.
- The Market's round hall.
- The Square's own train platform. Its stop moves one short street away.
- The Laundry Deck, the Dry Channel, the kite scaffold stairs and Track Edge.
- Dead Drop as it is, with its 823 recorded lines.
- The 24 contracts, six side stories and two small dungeons are parked. They
  come back one district at a time, if they fit.
- The 10× phone target. It is out of reach. See the phone section below.

**What stays:** walking, climbing and landing anywhere in the six districts,
small upper-city pockets you can reach early, 31 districts in the end, and the
hero, parries, finishers, map, bag and saves.

**Your looks.** Each one is a yes or no.

| Look | What you open | Minutes |
| --- | --- | ---: |
| City 1 | One picture and a one-minute film | 3 |
| City 2 | The whole city in rough boxes, walkable | 10 |
| City 3 | The whole city in proper grey, real hero | 20 |
| City 4 | Ten paintings over the real grey | 10 |
| City 5 | One finished street and its long view | 15 |
| City 6 | The first district, with its mission | 30 |
| Fight | Our fight, then Showcase's | 5 |
| Story 1 | Three one-page pitches | 5 |
| Story 2 | The first ten minutes, rough voices | 10 |

---

# For the agents

## Why the last four failed

Each city was generated or carved out of solid blocks, then judged by checks
that asked whether a route could be walked. The owner judged by looking, after 80,
168, 361 and 556 commits. Similar gates existed last time and were skipped. The
[audit](../../../project/AUDIT-2026-12-21-SESSIONS.md) has the details.

In the present city, 89% of the street area has 3 m or more of air under it.
The support check lets every storey step out one more bay, so an upside-down
staircase passes. No local repair reaches that.

## The city in six rules

1. Follow any house down and you reach ground, a roof or a stone wall.
2. Every street has a wall with doors on at least one side.
3. The floor is whole. No fenced holes.
4. One street leads to one lit thing.
5. Past a rail there is more city, never another empty deck.
6. Far things are rows of streets climbing a hill.

**What the city wants:** to stay standing, and to fit in one more family. Those
two wants fight. The view from the Square's rail changes at every level.

The design, streets and legal pieces are in
[City design](../../research/v2-for-real/city-design.md). It comes from a rough
sketch and its sizes are estimates. The first district is **Dragon Gate Square
with the Eighteen Steps**. All 31 districts have a proposed height, and only
the six opening districts have streets drawn.

## Limits before each look

Both numbers bind, whichever comes first. The hours are agent working time. All
are proposals.

| Look | Commits | Hours |
| --- | ---: | ---: |
| City 1 | 0, no game code | 2 |
| City 2 | 10 | 3 |
| City 3 | 50 | 8 |
| City 4 | 0, paintings only | 3 |
| City 5 | 100 | 10 |
| City 6 | 200 | 20 |
| Fight | 15 | 3 |
| Story 1 and 2 | 0, no final voice | 3 each |
| All side work between two looks | 40 | 6 |

- **Only the owner's own words count as a yes.** Silence is not a yes. "Build it to
  completion" means "go to the next look".
- **After a no:** two redos under the same limit. Then the idea changes, and we
  talk first.

## Progress

| Row | Work | State | Check |
| --- | --- | --- | --- |
| VR1 | Audit the sessions, commits and steering | Done | VR1 note |
| VR2 | Design the hill, then have it reviewed | Done | VR2 note |
| VR3 | City 1: picture and film, the owner's yes | Open | VR3 note |
| VR4 | Gate file and a check on `main` | Open | VR4 note |
| VR5 | City 2: rough whole city, walkable, on a phone | Open | VR5 note |
| VR6 | Stop the hero sticking to walls on hills | Open | VR6 note |
| VR7 | Delete the two older cities | Open | VR7 note |
| VR8 | One plan file makes ground, houses and paths | Open | VR8 note |
| VR9 | Climbing, camera and paths in narrow lanes | Open | VR9 note |
| VR10 | City 3: whole grey city, the owner's yes | Open | VR10 note |
| VR11 | Sword hits the enemy, timing fixed | Open | VR11 note |
| VR12 | Fight look: ours, then Showcase's | Open | VR12 note |
| VR13 | Legs, turning, enemy health, new swings | Open | VR13 note |
| VR14 | Enemy line-up, then redo the weak ones | Open | VR14 note |
| VR15 | Story corpus from the best games | Done | VR15 note |
| VR16 | Three pitches, a critic, a rewrite | Done | VR16 note |
| VR17 | Story 1: the owner picks one or none | Open | VR17 note |
| VR18 | Story 2: script with rough voices | Open | VR18 note |
| VR19 | Make the story easy to swap in the code | Open | VR19 note |
| VR20 | Smaller first download | Open | VR20 note |
| VR21 | City 4: paint over the real grey | Open | VR21 note |
| VR22 | People, traffic, rooms and sound | Open | VR22 note |
| VR23 | City 5: one finished street | Open | VR23 note |
| VR24 | Load and unload districts, no phone reload | Open | VR24 note |
| VR25 | City 6: first district, the owner's yes | Open | VR25 note |
| VR26 | Bring back side quests, camps and puzzles | Open | VR26 note |
| VR27 | The other five districts, one at a time | Open | VR27 note |
| VR28 | Switch over, keep saves, delete the old city | Open | VR28 note |
| VR29 | Outside review of levels 1 to 6 | Open | VR29 note |

### Notes on the rows

- **VR1:** [Audit](../../../project/AUDIT-2026-12-21-SESSIONS.md).
- **VR2:** [City design](../../research/v2-for-real/city-design.md). A fresh
  reviewer found the first picture used too wide a lens and left out the best
  far view. Both are fixed in the picture above.
- **VR3:** the first picture went to the owner on 21 December, before the review.
  The corrected one, with a 59-second film at the game's own lens, followed the
  same day.
- **VR4:** goes in before any game code. It fails when city art, missions or
  final voice change while their look is open. It holds the owner's quoted words.
- **VR5:** the sketch's ground and boxes on the existing grey page, thrown away
  afterwards. Fill it with stand-in detail and measure the three widest views
  on a real phone, at 60 m and 110 m. Later looks must stay inside the result.
- **VR6:** walks beside walls on slopes up to 30%, with every test green. No
  finished fix exists yet. After 10 commits without one, flatten the streets
  and tell the owner. VR10 waits for this.
- **VR7:** `?old=1` and `?stack=0` go. The live game plays unchanged.
- **VR8:** the code refuses a house that is not on the ground. Bridge House,
  South Bridge, a roof street, a lift and a sun slot must each work in a test,
  because the first format could not describe them. Without roof streets the
  stacking falls.
- **VR9:** four streets are only 5 to 6 m wide and the camera sits 4 to 5 m
  back. Walls are 40 to 90 m tall and need real climbing routes.
- **VR10:** before the owner looks, fresh players walk it with no marker and get
  nine of ten turns right. Fresh viewers find nothing floating in 24 frames.
- **VR11:** the blade is within the enemy's radius plus 0.25 m at the hit, for
  every sword move, and someone has looked at the frames.
- **VR12:** The owner sees the blade hit. If he feels no difference, stop and look
  for another cause.
- **VR13:** waits for VR12. He steps into hits, stops flipping round, and the
  stuck hand is found.
- **VR14:** one picture of every enemy, with Hawk and the crossbow. The owner says
  keep or redo for each. Redo only those.
- **VR15:** [Cyberpunk](../../research/story/cyberpunk-2077.md),
  [FF7 Remake](../../research/story/ff7-remake.md),
  [MMOs and others](../../research/story/mmo-and-others.md).
- **VR16:** [three pitches](../../research/v2-for-real/story-pitches.md), scored
  twice by the same critic and rewritten. The last small fixes were not scored
  again. A native speaker must check the Mandarin.
- **VR17:** the pitches are with the owner. "None" is a fine answer.
- **VR18:** no final voice until this and VR10 both have a yes.
- **VR19:** the old missions still play after the change.
- **VR20:** 4 MiB before the menu. Can start now, since both cities share it.
- **VR21:** eight of ten paintings accepted. Walls and stairs may not move.
- **VR22:** first district only. Decide which of the 41 art-branch models stay.
  Default: keep each one that beats what it replaces, side by side.
- **VR23:** compared blind with real Cyberpunk shots, kept out of the repo.
- **VR24:** in control within 10 seconds and no reload in five minutes, on a
  real phone.
- **VR25:** The owner asks for the next district.
- **VR26:** each camp, puzzle and side job belongs to the main trouble.
- **VR27:** a short paint look and a short play look for each. The second one
  touches the first.
- **VR28:** the new opening plays start to finish. Old saves keep level, money
  and gear, and start in the Square.
- **VR29:** fresh reviewers, with no plan and no earlier score.

## What can start, and what waits

| After | Work that may start |
| --- | --- |
| Now | Redraws for VR3 or VR17 if he says no |
| the owner says go | VR4, then VR6, VR7, VR11, VR14's picture, VR20 |
| City 1 yes | VR5 |
| City 2 yes | VR8, VR9, VR10 |
| City 3 yes | VR21, VR22, VR24 |
| Fight yes | VR13 |
| Story 1 yes | VR18, VR19 |

## The sword

The sword swings behind the hero. The hit counts, but the blade is on the wrong
side of him, and it is slow at the hit instead of fast. Findings are in
[Combat and animation](../../research/v2-for-real/combat-and-animation.md).

The first repair is a few added poses plus a timing change per swing. The
reviewer measured six sword attacks. With the poses and the hit counted at 0.42
of the swing instead of 0.62, all six reach the enemy. The third cut needs
about 0.50 to look right. The counter needs its own pose. It has been measured
and nobody has seen it drawn.

## Story

The corpus says why Dead Drop falls flat. The villain is met in mission 7 of 8,
21 people speak, and Shan dies before we have done anything for them. The new
story gets about five people who matter, one want, one turn, two choices that
pay off and one loss that hurts.

## Graphics

The big push comes in VR23, on ground that will not be thrown away, using the
[graphics bible](../../HOW-TO-GRAPHICS-BIBLE.md). By eye, the game shows almost
none of the screens, machines and implants in the approved paintings. Detail
goes on the lowest three storeys and on the roofs you look down on. The biggest
risk is sameness: tall walls with thin shops and few people read as blank
blocks.

## Phone

| What | Now | Fair goal | 10× target |
| --- | ---: | ---: | ---: |
| Menu, slowed desktop Chrome | 17 s | 8 s | 3 s |
| Menu, simulated iPhone, first visit | 39–46 s | not set | 5 s |
| Memory with graphics, MiB | 1,683 | 1,000 | 290 |

An empty three.js page already uses 321 MiB before graphics memory. The goals
are estimates. No real phone run is recorded since the reload on 20 December.

## Rules for work between looks

- **Say it back.** For a short steer: what I heard, what changes, what stays.
  Change one place, show before and after, then spread it.
- **"More light" never removes a building.** Cut slots and offer light levels.
- **Anything dropped or merged goes at the top of the next report**, by name.
- **Progress is three counts:** built, seen by fresh viewers, accepted by the owner.
  Never one percentage. Today: 0 accepted.
- **Outside judges can stop a look. They can never pass one.** Test them first
  on the city screenshots the owner rejected.
- **The live game stays up.** Shared fixes such as the sword may land there.
  Nobody polishes the old city. All work goes on `main` behind its own link.

## Questions only the owner can answer

| Question | Used until he answers |
| --- | --- |
| Is this the right city shape? | Nothing. The city waits |
| Is a tighter city right? | Yes, if City 2 feels big enough |
| What made the story whack? | All of it is open |
| Keep "What the Fort Holds" for levels 7–20? | Open, with Chief Ma |
| Which current places would you miss? | Covered Road, Steps, stalls |
| How much weekly allowance for this? | A quarter of what is left |

## If the shape gets a yes

This plan becomes the master. The current master and its six work plans move to
the archive with their open rows listed by name, so nothing is dropped quietly.
See [Engine](../../research/v2-for-real/engine.md) and
[Player and looks](../../research/v2-for-real/player-and-looks.md).
