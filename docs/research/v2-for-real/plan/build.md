# How the build runs

**[M]** measured, **[C]** read in the code, **[E]** estimate, **[G]** guess.
Rows: B build, P player, L look, Z zone, M main missions, D district shares, T talk,
S sound, R residents, F film, K the story kit, G the city, W the written story. The numbers match the
[build plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md),
which holds the full list, the order and what the owner sees.

## 1. What the player gets

A city that opens on a phone, stands up wherever you look, and grows every day.
The owner walks it from day one, and nothing is dressed until its shape is
right. Four earlier cities were finished first and looked at after.

## 2. What exists today

The game holds 107,000 lines [M]. Its city and story go; the engine stays.

| `src/` folder             |  Lines | Verdict                           |
|---------------------------|-------:|-----------------------------------|
| `core`, `actors`,         | 10,290 | **Keep.** Nothing in them points  |
| `combat`, `scene`, `heads`|        | at the old city [M]               |
| `hero`, `foes`            | 13,718 | **Keep.** Untie 4 files           |
| `look`, `render`          | 16,005 | **Keep.** Replace `city.ts`,      |
|                           |        | `place.ts`, `placed.ts`; untie 8  |
| `town`, `ui`, `audio`     | 13,868 | **Keep.** Untie 20 files          |
| `game`, `quests`          |  8,138 | **Split.** 22 files name old      |
|                           |        | missions or places                |
| `ground`                  |  1,684 | Keep `feel`, `flat-nav`, `bake`   |
| `cityscape`, `places`,    | 37,011 | **Delete** once the new page      |
| `chapter`                 |        | runs without them                 |
| `city`, `world`           |  5,952 | **Delete first**                  |

- **The two rejected cities** (`?old=1`, `?stack=0`) still ship 4.15 MB, and
  0.28 MB of them loads on every visit [M]. The live game boots from
  `src/world/page.ts`, trains use `open-rides.ts`, and saves, maps and sound use
  helpers in `src/city`. Move those first.
- **First load, fresh build** [M]. The laptop run stopped at the last loading
  step, so its figures are minimums.

|          |  Laptop |   Phone |
|----------|--------:|--------:|
| Files    |     103 |      67 |
| As sent  |  6.4 MB |  3.9 MB |
| Unpacked | 12.7 MB | 10.2 MB |

- The live host compresses; older reports measured without it [M]. About 1.7 of
  5.6 MB of scripts are old city and story [M].
- **Streaming exists and is well tested** (`src/core/stream.ts`), but
  `src/ground/city.ts` loads everything at once [C].
- **Tests:** 3,090. Only 515, in 76 files, never touch the old city or story
  [M]. Keep those; delete the rest with the code they pin down.
- **Tools stay.** The 39 MB of old voices go.

**Freeze, do not carry.** Tag today's game and let the site build `play/` from
the tag. The new game appears at `next/`. Old code can then go without breaking
the public game.

## 3. The design

### The foundation

**One plan file** (`engine-big.md`, section 2). Only ground streets have
heights. Everything else names what it rests on. Each district is its own file;
one compile step joins them and feeds everything from drawing to collapse.

**The stand-or-fall prototype has the old hole in it** [M]. It passed a
ten-storey block that widens 5 m a storey, ending 45 m past its foot, and twelve
houses stepping out roof by roof, ending 55 m past. The rejected city passed the
same way; its test repeats the rule (`tests/stack-skyline.test.ts`). **The fix is
row B4a and comes before any plan is compiled:** carry side reach upward and limit the **total**, to 2.5 m in concrete, 5 m in
steel, none in brick. A first version told both from an honest tower in under
1 ms [M]. Use spare strength 2; the prototype says 1.6.

**A second check, by another agent, never reads the plan.** It drops rays under
every finished floor. Over 0.5 m of air fails, unless a named bridge is there.

**Developer explosives** sit in their own file behind a build setting. That
build is never published; the owner gets films. A test searches the player's
build for the weapon.

**Streaming:** 64 m cells, one physics body per building, routes in tiles, far
cells joined, and a list of what is visible from where. **Rooms** are whole bays
of a building, added one storey a frame at about 30 m, with routes ready-made. The
interiors study said 16 m; 30 m is used, because he can move at 32 m/s.

**Saves:** three, as in Z3. Each system registers its own part, so the engine
names no mission. A place is a street name first; the exact point counts only if
that cell is unchanged. Fallen pieces take one bit each. A new save name leaves
old saves alone.

**Budgets.** `engine-big.md` left out people; they are added here. People means
everyone: Ren Tao, foes, bosses and residents.

| Draws / thousand triangles | Laptop      | Phone     |
|----------------------------|------------:|----------:|
| City, rooms, rubble [E]    | 315 / 2,350 | 190 / 800 |
| People [E]                 |    80 / 450 |  35 / 130 |
| **Limit, busy frame**      | 395 / 2,800 | 225 / 930 |
| Today, busy frame          | 337 / 2,300 | 212 / 985 |

| Other limits          | Laptop      | Phone       |
|-----------------------|------------:|------------:|
| Frames a second       |          60 |          30 |
| 99% of frames under   |       25 ms |       50 ms |
| Memory in all [G]     |      2.5 GB |        1 GB |
| Sent before the menu  |      6.5 MB |        4 MB |
| Before the first step |       25 MB |       15 MB |
| Each new district [G] |        8 MB |        5 MB |
| The whole game [G]    |      350 MB |      200 MB |

**With people in, the total does not fit an ordinary laptop yet.** Issuing 337 draws
took 8.9 ms on a fast Mac [M]. At the same cost each, 395 take 10.4 ms there and
21 ms at half speed [C], against 16.7 ms for the whole frame.

| Milliseconds [C]        | Draws | A fall, rooms | Sum | Limit |
|-------------------------|------:|--------------:|----:|------:|
| Fast Mac                |  10.4 |       4 to 10 | 14 to 20 | 16.7 |
| Laptop at half speed    |    21 |        5 to 8 | 26 to 29 | 16.7 |
| Phone at half speed     |    14 |             5 |  19 |  33.3 |
| Phone at quarter speed  |    29 |             9 |  38 |  33.3 |

Game logic comes on top and has not been timed alone. So B9b to B9d must bring 395 draws to
12 ms at half speed with game logic counted, about 60% off, not half. Even then a falling tower leaves
almost nothing spare. If they fall short, cut in this order: far figures, lamp
shadows, rubble pieces, then 30 frames a second on plain laptops while something
falls. Shadows can double the draws [M], and the city line does not say whether it
counts them: B9a lists shadow and mirror passes apart. The graphics chip has
room: the look chapter counts people and still ends at 14.0 of 16.7 ms [G].

### Order, lanes and agents

**The whole zone in rough grey first, then districts one at a time.** Three
stand in a line: the next gets detailed grey and room sheets, the current one is
finished, the last gets its fixes.

| Lane             | Helpers | Owns                                    |
|------------------|--------:|-----------------------------------------|
| Ground           |       2 | `core`, `ground`; new `plan`, `fall`    |
| City             |       2 | One folder each in new `districts/`     |
| Player           |       2 | `hero`, `actors`, `combat`, `foes`      |
| Story and zone   |       2 | `quests`, `game`; new `story/`          |
| Look             |       2 | `look`, `render`; new `kit/`; bodies    |
| People and sound |       1 | `town`, `audio`, `scene`, `heads`, `ui` |
| Checkers         |       1 | Nothing; they never edit                |
| **Total**        |  **12** | Plus the lead: plan, looks, shared files|

Start with eight: one each in City, Player, Story and Look, two in Ground. After
B11a one Ground helper moves to City. Go to twelve only if a
full check stays under 15 minutes. Today's tests took 5.6 on a busy 18-core Mac,
and three files failed only by running out of time [M].

**Parallel from the start:** sword, movement, talk box, listening page, face
sheets, quest rules, surfaces. **Never parallel:** the stand-or-fall fix, then the
plan format, then the grey city, then street detail. Movement numbers (P6, P7) are
frozen before any street is laid out in detail.

**One folder, one `main`, no worktrees:**

1. **Every file has one owner.** To change another's, send a message.
2. **Adding never edits a shared file.** Districts, rooms, foes and missions are
   found by folder, as voice clips already are. In the last build `play.ts`,
   `game.ts` and `page.ts` changed 82, 66 and 48 times [M]. Split those first.
3. **`ship` is the only way to commit.** It refuses paths outside the lane,
   commits only the named ones and pushes. A trial of that git command left a
   neighbour's half-done work alone [M].
4. **Banned for helpers:** `add -A`, `stash`, `reset`, `checkout`, `restore`,
   `clean`, `pull`.
5. **`try` tests your files on the last commit** in a throwaway export, so a
   neighbour's half-written file cannot break you. Nobody edits there. Export
   9 s, types 7 s, build 42 s [M].
6. **Shared formats change in three commits:** add new, move users, remove old.
7. **One lock for timing.** While held, no build, test or capture starts.

**The green loop** is a script: take the newest commit, run the checks, publish
`next/` only if they pass. Today game changes publish on push, untested [C]. The
lane that broke it fixes it first.

### Showing work

**One page, updated in place:** `next/looks/`. A look is a link that opens at
the right spot, up to six pictures, a film under a minute, and one
question, put with the question tool. At most three wait.

**Answers go in `project/looks.json`:** question, commit, answer and what
changes, in the lead's words. The repository is public, so never quote. Read
the answer back before acting. Silence, tests and judges are never a yes.

**The build waits for one answer: the owner's yes to the city.** Levels and finished
districts wait for it, and nothing else does. While any other look waits, work pushes
straight on with that shape, with no limit on how far ahead. If the answer is no, the
work is redone. Early looks keep the waste small: each question is put as soon as there
is something to see. When two jobs are equal, do
the one that survives either answer.

| Look                        | Form           | Redone after a no       |
|-----------------------------|----------------|-------------------------|
| 1 Shape of the whole city   | Pictures, film | The drawings only       |
| 2 Sword                     | Link, beside   | Clips                   |
|                             | Showcase       |                         |
| 3 Climb and fall            | Link           | Numbers, and streets    |
|                             |                | they touch              |
| 4 Whole grey city           | Link to walk   | The parts named         |
| 5 Talk, music, voices       | Link           | That screen or piece    |
| 6 Falling tower             | Film           | Its feel, not the check |
| 7 Street of picture 01      | Link, pairs    | Light and surfaces      |
| 8 Faces and bodies, each    | Pairs, film    | That person             |
| 9 One-handed duel           | Link           | Her rules               |
| 10 Stair street with camps  | Link           | Quest rules, foes       |
| 11 Hours, and a power cut   | Film, link     | Light, timing           |
| 12 Films, each              | Film           | That scene, once        |
| 13 Each district, grey      | Film, link     | Its streets             |
| 14 Each district, finished  | Film, link,    | What is named           |
|                             | pairs          |                         |
| 15 The big views            | Pairs          | That view               |
| 16 Dungeons, ways out, foes | Link           | That place or foe       |
| 17 Both hands; the falling  | Link           | Rules and feel          |
| block; the ballroom duel    |                |                         |
| 18 The whole story          | Link           | What is named           |

**After a no:** say what you heard, change one spot, show before and after, then
spread it. Rows name their look, so a script lists what reopens. Two noes end an
idea: bring two or three others. Reports open with anything dropped or merged.

### Proof

**The maker never passes their own work.** A checker gets the link and the
question, not the maker's story. Three fresh viewers answer open questions, such
as "what holds this up?" They must first fault pictures of the rejected cities.
They can keep a row open, never stop the build. Only the
owner says yes.

| Worth having                          | Gave false comfort            |
|---------------------------------------|-------------------------------|
| Compile refuses 12 broken plans       | A support rule per storey     |
| Air under finished shapes             | A test repeating its own code |
| Real hero walks each street both ways | Routes blind to walls         |
| Every drawn door opens                | Fixed coordinates in tests    |
| Speed, memory, size, on devices       | Counting green tests          |
| No weapon in the player's build       | Our own marks out of 10       |
| Save, reload, same street             | "Percent done"                |

A check counts once it has failed a broken example. It reports with a picture of
its worst case. The quick set takes three minutes [G]; the full set runs hourly.

**Pictures.** L1's fixed cameras match the approved mockups. Finished streets
are shown as pairs, game beside mockup, plus random frames. Viewers name the
biggest difference; the maker fixes that first.

**Speed.** The laptop comes first. A ten-minute walk is timed daily on a quiet
machine, at full and half speed, and once at the phone's settings and quarter speed.
Report busy and worst frames, not averages. There are no phones to test on for now,
so every phone figure is an estimate. Nothing waits for one.

### Models

**Opus 5.6 does all the work.** Never start a Fable helper, even if an older document
says to. Only the effort changes:

| Work                                            | Effort |
|-------------------------------------------------|--------|
| Lead, foundation, city, look, fights, story,    | High   |
| judging pictures, a row that failed once        |        |
| Rooms after the first ten, later weapons, foes  | Medium |
| and jobs from a settled sheet, deletions,       |        |
| captures, publishing                            |        |
| Ticking rows, moving documents                  | Low    |

Name the effort in every brief. A helper on medium or low who meets an open choice
stops and reports. A second reading is done by a fresh helper who has not seen the
work. No new pictures unless the owner asks.

### When the lead forgets

Helpers finish one row and end. Only the lead lasts for weeks. It keeps
`NEXT.md` under 60 lines: last green commit, who runs what, looks waiting, new
decisions, next three moves. It updates this at least hourly.

After a cut, read the rules, `NEXT.md`, `looks.json`, open rows and the last 30
commits. Then **ask each running helper for one line before starting anyone**.
Files beat memory. Message helpers to change course; never stop them. An hourly
timer wakes the lead, in case all have died.

### The first days

[The plan](../../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md)
opens with stage one: which rows may start, in what order, and who owns them. It changes
as the work does, so it is kept only there.

When stage two opens, one helper brings the city in (B4d, B4c), then four build it in
grey (B7), the hero walks all of it, and the laptop test (B11a) follows.

**After that, in order:**

1. The whole grey city stands and can be walked. Looks 1 and 4 are out.
2. A half-speed laptop holds the grey city, with people in it, while a tower falls.
3. One street and one head look like their pictures.
4. The duel is fun in grey.
5. First district finished, every room. A stranger plays an hour unaided.
6. The first districts done: levels 1 to 6 in one go, and the block falls. Outside
   reviewers.
7. The way down to the power station; lights go out.
8. The climb, the last duel, the ending.
9. The whole story, on a laptop. Switch over. The phone version follows when there
   is a phone to test on.

These are reached by proof, not by an answer. An open look never holds one back.

## 4. Work rows

| Id  | Build                | Needs    | Done when               | Look |
|-----|----------------------|----------|-------------------------|------|
| B0  | The machine: every   | –        | Each tool has made one  | –   |
|     | tool, tested         |          | test file here          |     |
| B1  | Freeze `play/`, open | –        | Old game's files are    | –   |
|     | `next/`              |          | unchanged; the site job |     |
|     |                      |          | fetches the tag         |     |
| B2  | `ship`, `try`, green | –        | Four helpers commit at  | –   |
|     | loop, looks page     |          | once, nothing lost      |     |
| B3  | Delete two old cities| B1, B6,  | 4.15 MB lighter, plays  | –   |
|     |                      | B12      | the same                |     |
| B4a | Fix the stand-or-    | –        | The 45 m and 55 m       | –   |
|     | fall check           |          | step-outs are refused;  |     |
|     |                      |          | honest towers pass      |     |
| B4b | Plan file, compile;  | B4a      | 12 broken plans refused;| –   |
|     | round, arched, in    |          | five real shapes stand, |     |
|     | rock; 0 to 500 m     |          | and fall when cut       |     |
| B4d | Bring in the skeleton| B4b, G8  | Every piece in, or on a | –   |
|     |                      |          | list with a reason      |     |
| B4c | The zone as data,    | B4d      | It compiles, stands and | –   |
|     | and its film         |          | is on film              |     |
| B5  | Air check            | B4b      | Fails the frozen city   | –   |
| B6  | New page: hero on    | B1       | Walks beside walls on   | –   |
|     | slopes; no old code  |          | 3–30% leans             |     |
| B7a–| Grey zone, 4 rows    | B4c, B5, | Hero walks all of it    | 4   |
| B7d |                      | B6       |                         |     |
| B8a–| Cells, routes, rooms,| B6       | Memory returns after    | –   |
| B8d | far view, 4 rows     |          | leaving; no pauses. The |     |
|     |                      |          | spot he fell from stays |     |
|     |                      |          | loaded till he lands    |     |
| B9a | Time every part of a | –        | Six parts timed apart,  | –   |
|     | frame, today's game  |          | full and half speed     |     |
| B9b–| Share materials; join| B9a, B6  | 395 draws and logic in  | –   |
| B9d | cells; move logic off|          | 12 ms at half speed,    |     |
|     | the main thread      |          | every pass counted      |     |
| B10a| Collapse, crushing,  | B4a, B8a | 300 blasts match the    | 6   |
| –c  | explosives, 3 rows   |          | slow check; no weapon   |     |
|     |                      |          | in the player's build   |     |
| B11a| Laptop test, crowd   | B7–B10,  | Ten minutes, tower and  | –   |
|     | included             | R1       | 40 rooms, at half speed |     |
| B11c| Laptop test in the   | D4       | At 1920 x 1200, three   | –   |
|     | first finished one   |          | browsers, noon and rain |     |
| B11b| Phone test. Parked   | B11a     | The same on two phones, | –   |
|     |                      |          | no reload               |     |
| B12 | Saves; engine names  | Z3       | A mission is added with | –   |
|     | no mission           |          | no engine edit. Reload  |     |
|     |                      |          | anywhere, same place    |     |
| B13 | The moving room:     | B10a, P5 | Two fight and two are   | 17  |
|     | play while it falls  |          | led out, 50 m down;     |     |
|     |                      |          | nobody left in the air  |     |
| B14 | Delete the last old  | B3       | Nothing imports it      | –   |
|     | city and story       |          |                         |     |
| B15 | Switch over          | All      | Milestone 9             | 18  |
| B16 | Room sheets and      | B4b      | Refuses blocked doors,  | –   |
|     | their checker        |          | lost rooms, near copies |     |
| B17 | Fix code that sees   | B6       | Every place listed in   | –   |
|     | only x and z         |          | `engine-big.md` works   |     |
|     |                      |          | on two levels 3 m apart |     |
| B18 | Outside review of    | M6, Z17  | Fresh reviewers, no     | –   |
|     | levels 1 to 6        |          | plan, no earlier score  |     |
| B19 | Epic's files, credit | B2       | `ship` refuses them;    | –   |
|     | and player terms     |          | the site still has them |     |
| B20 | Map, and finding the | B7, B8b  | A stranger finds a goal | –   |
|     | way                  |          | on another level        |     |
| B21 | Ready for strangers  | Z16      | Credits, crash report,  | –   |
|     |                      |          | a way back, total size  |     |
| B22 | Owner's page; go,    | B2       | Changed within an hour  | –   |
|     | pause or stop        |          | of a look; pause works  |     |

B8a to B8d start on the engine study's own test blocks and are measured again on the
grey zone. B3 and B14 are one job, in one quiet hour.
Side by side: B0, B1, B2 and B4a; B5 and B6; B8, B9b, B12, B16 and B17. **B11a passes
before any district is finished.** B11b is parked until there is a real phone, and
nothing waits for it. District steps are
the zone chapter's a to g. If two sittings on B6 cannot stop the hero jamming on
leans, level the streets and tell the owner.

Whatever these chapters name and `main` no longer has lies on the tag:
`git show dead-drop:<path>`. That goes for `src/world/page.ts`,
`src/ground/city.ts`, `src/game/way.ts`, `src/game/courier.ts` and
`tests/stack-skyline.test.ts` too.

**B19 matters early.** Files made from Epic's person never go into this public
repository, but the site is built by GitHub from this repository. So they need a
private home, and the build machine must add them when it publishes. Epic's credit
line, player terms and form are due before the game earns money.

## 5. Look first

**The finished city, as soon as it stands (G8):** its pictures, and a film with a person
for scale. A no costs only the drawings.

## 6. Risks, worst first

1. **The build runs far ahead of a shape the owner then turns down.** That is the
   agreed price of never stopping. *Test:* looks 1 and 4 go out before any art.
2. **Checks go green over a bad city, again.** *Test:* B5 fails the frozen city.
3. **Ordinary devices cannot hold it.** The sums say not yet. *Test:* B9a, then B11a.
4. **Twelve helpers in one folder break each other.** *Test:* B2's trial.
5. **The lead drifts after a memory cut.** *Test:* the drill: on the second day a new
   lead takes over from the files alone.
6. **The repository swells;** its history is 3.1 GB [M]. *Test:* `ship` refuses
   files over 2 MB.

## 7. Questions for the owner

Answered on 22 December: the build never stops for an answer, so districts may run
ahead without a cap. The build uses the recommended answers below until the owner
overrules one.

Also answered: no phones for now, and only levels and finished districts wait for the yes
to the city.

1. **Will only the build Mac write to `main` during the build?** Recommended:
   yes.
2. **The looks page would be public, spoilers included. Is that fine?**
   Recommended: yes.

## 8. Fill in later

- **City layout:** the four grey parts and their joins; camera spots.
- **District count:** how often the line runs, and in what order.
- **Story:** the level 6 block, and which places its missions need first.
