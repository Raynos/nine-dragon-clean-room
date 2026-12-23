# Nine Dragon: the open zone

> **State:** open, 2026-12-23, 12:20. This is the plan being built. It replaces the
> [Both Hands mega build](2026-12-22-opus-both-hands-mega-build-PLAN.md), which stays as
> the reference for its rows, budgets and numbers. Where the two differ, this one counts.

**The zone is the game.** One city of 24 districts that you walk, climb and glide through
without a break. The main quest runs through it. Missions no longer hand you from one to
the next: you find them in the streets, and when one ends you are still standing there.

**One city, nothing beside it** (the owner, 23 December, 11:00). The game is one cube of
500 x 500 x 500 m. There are no levels of their own, no separate set pieces, no list of saves
and no dead code. The title has one button, Play, and it leads back to where he last stood.
Set pieces, rooms, dungeons and events stand inside the city and begin without a load. The
audit of the same day compared the game with the eight siblings and with the first Nine
Dragon. Its finding: the city already is one zone, but the main quest was never in it, and
half the districts can't be walked to.

## Where it stands

The lead updates this table with every delivery. "Live" means it can be played from the
public game's own address. Nothing else counts as delivered.

| Part                       | State                                           |
|----------------------------|-------------------------------------------------|
| Free places                | The city, and nothing else. The stair street    |
|                            | and five more small places are gone (3a239418)  |
| Way in from the title      | Live: Play puts him back on the spot where he   |
|                            | stood. Older saves are wiped once. Tried on the |
|                            | public game with an old save, on a computer;    |
|                            | not on a real phone                             |
| Newcomer's test            | 312 s: never dull by its count, but 100 of 156  |
|                            | s with nobody to fight near, level 2 just       |
|                            | missed. Gangs come back sooner since; not       |
|                            | tested again. Defeats are not known: the test   |
|                            | player reads the blows from inside the game. A  |
|                            | fairer one is being built                       |
| The city as one world      | Join 878defec is public: 14,470 homes reached   |
|                            | on foot, every gang has a floor. A new start in |
|                            | the square takes 7.1 s (it was 12 to 17), the   |
|                            | first journey 6.6 s (9.5); goal under 6 each    |
|                            | time. It held far too much memory: 5.7 GB in    |
|                            | the square, more after each journey. After the  |
|                            | mends 4.0 GB, and 5.3 the second time; goal 2.5 |
| Districts open             | 24 of 24 open from the first minute; levels say |
|                            | how hard each is. On foot one reaches 11 from   |
|                            | the start square: The New Tower, Night Market,  |
|                            | West Market, Station Road, The Well, Kitchen    |
|                            | Line, Hum Street, The Four Towers, Hanging      |
|                            | Village, White Wards and Goodnight Bridge. The  |
|                            | other 12 only by travel stop; Red Door's way    |
|                            | comes first, missions 3 to 7 need it. The       |
|                            | count: `node tools/zone/bar.mjs`                |
| Main quest                 | Not in the city yet, so not offered. All 20     |
|                            | were built as levels of their own, and what is  |
|                            | good in them moves into the streets, one commit |
|                            | each, on the runner the side stories use        |
|                            | (`src/zone/stories/run.ts`). Order: 1, 3, 4, 5, |
|                            | 2, 6, 7; beside it 12, 16, 14, 10, then 9, 17,  |
|                            | 15, 11, 13, then 19, 20, 18. 8 waits for the    |
|                            | owner                                           |
| Missions begun in a street | None. Mission 1 in the city is written and      |
|                            | being played through, not on main yet           |
| Side stories               | 16 of 30 can be met, 12 of them finished. Each  |
|                            | begins at its level while its mission is not in |
|                            | the city. Seven Doors and A Place in the Queue  |
|                            | stood in the stair street and are out until     |
|                            | they stand at Red Door. Four stop on the way    |
|                            | until missions 9, 13, 18 and 20: The Wall, The  |
|                            | Man in the Tank, The Odds, The Windows Still    |
|                            | Dark. Shut: Put Out That Light, The Dark Tour,  |
|                            | The Eleventh Guard, The Red Scarf. The rest are |
|                            | not built. The script has none for Night        |
|                            | Market, Drowned Market and Black Streets        |
| Shops and food             | Live: two smiths, tailor, noodles, tea, trader  |
| Activities                 | Live: the roof race (finished by keys and by    |
|                            | touch) and the bead table. Cards, dice and a    |
|                            | porters' race are not public                    |
| Bosses of the open city    | Luk in West Market and Tsang in Station Road    |
|                            | live, and since 05:30 Mrs Yiu at The Well       |
|                            | (walked by keys, won 3 of 3). A beaten one is   |
|                            | back after 30 minutes of play                   |
| Finds and viewpoints       | Live in the open places                         |
| Screen                     | Live: bars, maps, loot, levels, log, shop, what |
|                            | to do against a blow, the map of the whole city |
|                            | and travel stops                                |

## What the player gets

**First ten minutes.** Play, and he stands on Dragon Gate Square. Mission 1 begins there,
and from then on the screen always names a next goal. Within a minute there is someone to
talk to, something to fight, something to buy and something high up to reach.

**An hour.** Follow the main quest or leave it. Take a side story, clear a camp, sell what
dropped, eat, race over the roofs, look behind a curtain on a balcony. A new place has its
own look, people, trouble and boss.

**The whole.** Levels 1 to 20, from the middle of the city down to the river, then up to
the highest roof. As much to do above the start as below it.

## Decisions of the owner, 22 December 2026

1. The open zone comes first. All 24 districts get built.
2. The zone is the heart of the game, and the main quest is in it.
3. Missing today and wanted: side quests, mobs to grind, shops, things to explore,
   activities without fighting.
4. Everything at once, with short waits and no long test runs.
5. No bare grey city in view.
6. The art branch is there to be used.

Still in force: the locked story and its words, six districts at a time, equal content
above and below, a laptop first, one public address, and Opus 5.6 for all work with Codex
for art and second opinions.

## What changes against the old plan

| Before                            | Now                                      |
|-----------------------------------|------------------------------------------|
| The zone waits for a locked city  | The zone starts today                    |
| The city must pass every strength | Nothing falls in the open zone. Only a   |
| test first                        | planned fall, mission 6's, must be proven|
| Missions first, zone after        | Zone first, missions placed in it        |
| Districts in grey, then finished  | A district opens when it is dressed and  |
|                                   | has things to do                         |
| Done on a test page               | Done when it is live and was played      |

## The bar

Best scores of the sibling games, as Driftwood's plan listed them on 7 December. Nine
Dragon hasn't been scored in its new form.

| Group            | Best sibling | Our bar |
|------------------|-------------:|--------:|
| Picture          |         7.17 |     8.0 |
| World            |         7.58 |     8.0 |
| Moment to moment |         7.50 |     8.0 |
| Bodies, things   |         6.88 |     7.5 |
| Screen           |         7.40 |     8.0 |
| Finish           |         6.67 |     7.5 |

Someone who didn't build it gives the score. The worst thing on the screen sets it, so the
worst thing gets mended first.

## When a district is open

**Open** is the first bar. A player may walk in once all of this is true:

- Every street he can walk is dressed. Nothing bare or grey is in view, near or far.
- Two ways in on foot, and a stop on the map to travel to. One exception: First Station has
  one way, the warm wall. It's meant to be hard to find, and its second, mission 11's path,
  isn't cut into the city yet and comes with the next join.
- Two camps that refill, one patrol and one elite or rare.
- One side story, two contracts, one shop and one place to eat. One exception: the script
  has no side story for the Night Market, so it gets a small evening happening instead.
- One thing to do without fighting.
- One viewpoint and six finds.
- People who live there by the hour, all with proper heads.
- Its missions begin and end in its streets.
- Its frames keep to the [budget](#budgets), and the save keeps everything.

**Finished** is the second bar: its own boss, 40 rooms, its hidden climb and the rest of
the [zone chapter's checklist](../../research/v2-for-real/plan/zone.md#33-a-finished-district).
All 24 open comes before any is polished to the end, except the first four.

## Phases

**Phase 0, tonight: one street that is a real zone.** Mission 3's stair street gets the way
in from the title, the first side story, shop, race, viewpoint and finds.

**Phase 1: the city as the world.** The real city loads in the game with fights, screen and
saves. The first six districts open, the ones the early missions use. Missions 1 to 6 begin
and end in the streets.

**Phase 2: three waves of six.** As many above the start as the wave has below, wherever the
numbers allow. High places may hold enemies that are far too strong for a newcomer. The map
says so, and he may go anyway.

| Wave | Districts                                                         |
|-----:|-------------------------------------------------------------------|
|    1 | Red Door, Dragon Gate Square, West Market, Station Road, Kitchen  |
|      | Line, and the streets of the Night Market                         |
|    2 | Drowned Market, Hum Street, The Well; White Wards, Hanging        |
|      | Village, The New Tower                                            |
|    3 | Coffin Row, Temple Street, Riverside; Kite Roofs, The Four        |
|      | Towers, Cloud Gardens                                             |
|    4 | The Foundry, Black Streets, First Station, Sparrow Town;          |
|      | Goodnight Bridge, Engine Row                                      |

Wave 1 is phase 1, waves 2 to 4 are phase 2.

**Phase 3: finish.** Bosses, rooms, dungeons, events, voices, films and the last missions,
until every district meets the second bar.

**Phase 4: proof.** The whole main quest played from a new save to the end by keys, a
stranger's hour in each district, a review by someone who didn't build it, then the archive.

## The world and what is in it

State is Open, Built, Live, Waits or Done. Built means it is there but not yet proven live.
Live, for a district, means it is open and was played on the public game by someone who
didn't build it, but lacks something from the ["open" list](#when-a-district-is-open).

| Row  | Work                                        | Needs     | State  |
|------|---------------------------------------------|-----------|--------|
| O1   | Free street with camps, elite, contracts    | –         | Done   |
| O2   | One Play button, back to where he stood     | O1        | Done   |
| O3   | Parts found by folder, so all can build     | O1        | Done   |
| O4   | The real city as ground in the game         | O3        | Built  |
| O5   | Streets, camps and people load as he goes   | O4        | Built  |
| O6   | Travel stops and a map with every place     | O4        | Done   |
| O7   | Mobs: 98 camps, 55 patrols, elites, 14 rares| O3        | Open   |
| O8   | Side stories: 30, from talk to pay          | O3        | Open   |
| O9   | Shops, food, tailor, dealer, mending        | O3        | Open   |
| O10  | Activities: races, tables, games, arenas    | O3        | Open   |
| O11  | Finds, viewpoints, hidden climbs, rooms     | O3        | Open   |
| O12  | People who live by the hour, and crowds     | O3        | Open   |
| O13  | Screen: signs, quest log, shop, place names | –         | Built  |
| O14  | Talk lens that works anywhere in a street   | O3        | Built  |
| O15  | Events that change a street                 | O5, O8    | Open   |
| O16  | Three dungeons                              | O5, O7    | Open   |
| O17  | After level 20: rematches, hard camps       | D1        | Waits  |

## The 24 districts

Boss names are the locked story's. Art names in the
[list by district](2026-12-22-opus-art-by-district.md) say what the art branch has for each.

| Row  | District and boss                   | Levels | Needs     | State  |
|------|-------------------------------------|--------|-----------|--------|
| D1   | Dragon Gate Square, home, no boss   | 1–3    | O4        | Done   |
| D2   | West Market (Luk)                   | 1–3    | O4        | Done   |
| D3   | Kitchen Line (Rail King)            | 1–3    | O4        | Live   |
| D4   | Red Door (Kang)                     | 1–3    | O1        | Live   |
| D5   | Drowned Market (Madam Rain)         | 4–6    | D1, D4    | Live   |
| D6   | Hum Street (Foreman Wu)             | 4–6    | D1, D4    | Live   |
| D7   | The Well (Mrs Yiu)                  | 4–6    | D1, D4    | Live   |
| D8   | Coffin Row (Chow)                   | 7–9    | D5–D7     | Live   |
| D9   | Temple Street (Brother Shek)        | 7–9    | D5–D7     | Live   |
| D10  | Riverside (Lady Sung)               | 7–9    | D5–D7     | Live   |
| D11  | The Foundry (Master Lo)             | 10–12  | D8–D10    | Live   |
| D12  | Black Streets (Fok)                 | 10–12  | D8–D10    | Live   |
| D13  | First Station (Captain Yip)         | 10–12  | D8–D10    | Live   |
| D14  | Night Market (Pui's fire watch)     | 19–20  | O4        | Live   |
| D15  | White Wards (Doctor Lin)            | 13–15  | D1, D4    | Live   |
| D16  | Hanging Village (Old Sze)           | 13–15  | D1, D4    | Live   |
| D17  | Sparrow Town (Szeto)                | 13–15  | D8–D10    | Live   |
| D18  | Kite Roofs (Siu)                    | 16–18  | D5–D7     | Live   |
| D19  | The Four Towers (Yeung)             | 16–18  | D5–D7     | Live   |
| D20  | Cloud Gardens (General Mok)         | 16–18  | D5–D7     | Live   |
| D21  | The New Tower (Mak)                 | 16–18  | D1, D4    | Live   |
| D22  | Goodnight Bridge (Tsui)             | 19–20  | D8–D10    | Live   |
| D23  | Engine Row (Fung)                   | 19–20  | D8–D10    | Live   |
| D24  | Station Road (Tsang)                | 1–3    | O4        | Live   |

The needs keep the waves apart. A helper with free hands may prepare the next wave: its
card, its art and its places on the city's own floors.

## The main quest

Twenty missions, words and order as [written](../../research/v2-for-real/story-v2/missions/).
Each begins at a person or a door in the world, plays where the story sets it, and ends with
the player standing in the street. A mission counts only when it plays in the city: its old
level goes in the same commit. So on 23 December every state went back to Open, also those
that were Done as a level. Their words, talks, fights and films are there to be moved.

| Row  | Mission                   | Begins at          | Needs     | State  |
|------|---------------------------|--------------------|-----------|--------|
| M1   | One Hand                  | The start square   | O2        | Open   |
| M2   | The Rent                  | The east wall      | O4, D3    | Open   |
| M3   | The Door                  | Red Door's terrace | O2, D4    | Open   |
| M4   | The Show                  | The theatre table  | O4, D4    | Open   |
| M5   | Nine O'Clock              | The theatre table  | M4        | Open   |
| M6   | One More Cut              | Red Door's steps   | M5        | Open   |
| M7   | Six Hundred and Eleven    | The heap           | M6        | Open   |
| M8   | The Burying               | Temple Street      | M7, D9    | Waits  |
| M9   | Goodnight                 | The burial stair   | M8, D10   | Open   |
| M10  | The Gate                  | The foundry gate   | M9, D11   | Open   |
| M11  | The Count                 | Behind the gate    | M10, D12  | Open   |
| M12  | The First Station         | The back door      | M11, D13  | Open   |
| M13  | Nobody Believes a Screen  | The station        | M12, D24  | Open   |
| M14  | Left Arm                  | The clinic ring    | M13, D15  | Open   |
| M15  | Supper                    | The start square   | M14, D16  | Open   |
| M16  | Their Windows             | The kite ridge     | M15, D18  | Open   |
| M17  | The Cut                   | The rich tower     | M16, D20  | Open   |
| M18  | Quiet                     | The New Tower      | M17, D21  | Waits  |
| M19  | The Last Day              | Red Door's frame   | M18       | Open   |
| M20  | Both Hands                | The last street    | M19, D23  | Open   |

The three endings, Kang's death and Shing's end aren't settled by a helper. They wait for
the owner.

## The look and the art branch

The branch `art` holds 1,567 finished things for these places. Nine sets of them are in the
game's own form already, in `src/look/catalogue/`.

| Row  | Work                                        | Needs     | State  |
|------|---------------------------------------------|-----------|--------|
| A1   | Bring in the art for wave 1, set by set     | –         | Built  |
| A2   | Bring in the art for waves 2 to 4           | A1        | Open   |
| A3   | Far city: towers and houses for every view  | –         | Open   |
| A4   | Enemy bodies, armour and motion, all kinds  | –         | Open   |
| A5   | Heads for everyone who speaks               | –         | Open   |
| A6   | Light: faces readable, day, evening, night  | –         | Open   |
| A7   | Sound and music for each district           | D1        | Open   |

- Their maker calls every thing a prototype. Look at it in the game's light before using it,
  and read its notes for what it was made from. No clear source, no use.
- They are heavy as they come. `tools/look/catalogue/make.mjs` turns a list into our form.
- Take from the branch with `git show`. Never merge it, and never check it out here.

## Lanes

One owner per place in the code. Everybody else adds a file of their own beside it.

| Lane            | Owns                                      | Rows          |
|-----------------|-------------------------------------------|---------------|
| Zone            | `src/zone/open*`, mobs, contracts         | O1–O3, O7     |
| World           | The city in the game, streaming, travel   | O4–O6         |
| Page            | Title, menus, mission starts and ends     | O2, M rows    |
| Screen          | `src/mmo`                                 | O13           |
| Stories         | Side stories                              | O8            |
| Trade           | Shops and food                            | O9            |
| Activities      | Races, games, arenas                      | O10           |
| Explore         | Finds, rooms, street life                 | O11, O12      |
| Art             | The art branch and the catalogue          | A1, A2        |
| Districts, six  | One district each, its look and places    | D rows        |
| Missions        | Missions 2 to 6, then the next            | M rows        |
| Bodies, motion, | Enemies, people, heads, light, far city   | A3–A6         |
| heads, light    |                                           |               |
| Film            | Scenes, duels, the talk lens              | O14, M rows   |
| Fights          | Bosses and how the fights play            | M and D rows  |
| Checker         | Plays the public game, trusts nobody      | Phase 4       |
| Machine         | Speed, the line for runs, publishing      | Budgets       |

The city's structure lanes finish tonight's joined city, because its floors are the ground
of the zone. After that they become district lanes. Strength runs continue only for mission
6's fall, and never ahead of the zone.

## Budgets

The [old plan's budgets](2026-12-22-opus-both-hands-mega-build-PLAN.md#budgets) stand. The
short form: 60 frames a second on a laptop, at most 395 draws and 2.8 million triangles in
the busiest frame, at most 8 MB for each new district. Two versions are compared by turns
inside one page, never by stopping everyone's work.

## Proof

- **A row is Done** when it is live, someone other than its builder played it on the public
  game by keys, and a picture shows it.
- **Small tests for rules,** such as pay, saves and prices. No run over two minutes.
- **The save is sacred.** A new build never loses a level, a thing or a quest step.
- **The checker plays every day's build** as a newcomer would and writes down when it gets
  dull. That line decides what is built next.
- **The owner's word** beats every score here.

## Risks, worst first

1. **Dressing 24 districts is most of the work.** Two walked streets are dressed so far.
   Nobody has timed a whole district. Time D4 and D1, then say how long the rest takes.
2. **The city in the game may be too slow** with fights, people and dressed streets at once.
   O4 measures that first, before six teams build on it.
3. **Six teams can make six of the same.** Each district's card comes first, and no two may
   match on more than two lines.
4. **Things that exist only on test pages.** That is how it got here. The table at the top
   counts live things only.
5. **The public site has a size limit.** The machine lane watches it as art comes in.

## Log

- **22 December, 15:50.** Written after the owner played the game and found no zone in it.
  The first free street went live at 15:42.
