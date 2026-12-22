# Break report: the Both Hands build plan

Written on 22 December, reading the plan as the agent who starts tomorrow. The plan
itself was not edited. The final city layout, the story fixes and the character heads
are known and in progress, so they are left out.

**Severity.** *Blocks*: the first two days cannot go as written. *Days*: it will cost
days of rework. *Minor*: a quick fix, or a small loss.

**Marks.** [M] I measured or ran it. [C] I read it in the code or the documents. [S] my
sum. [G] a guess.

## The short answer

The order is mostly sound. I put all 250 rows and their needs into a graph: no row
depends on itself, and every need names a real row [M]. The plan breaks in five places:

1. **The plan-file format cannot describe this city.** It knows straight-sided boxes.
   The city is round towers, arches, leaning legs and halls in rock (finding 1).
2. **No step dresses the streets.** Each district has about 750 m of street front, and
   no sitting is set aside to finish it (finding 21).
3. **Grey missions wait for finished art.** Mission 1 waits for 68 other rows, a
   finished Zhen among them (finding 12).
4. **The people budget is broken before the crowd is added,** and the draw target
   leaves no room for game logic (findings 39 and 40).
5. **Map, menus, controls and first-use prompts have no rows** (findings 22 and 23).

---

## 1. The first day

The day-one table names 21 rows, because B7 comes in four.

| Row    | Can start?       | Inputs there?          | Can "done" be checked? |
|--------|------------------|------------------------|------------------------|
| B1     | Yes              | Yes                    | Yes (finding 5)        |
| B2     | Yes              | Yes                    | Not by three people (4)|
| B4a    | Yes              | Yes, once committed    | Yes                    |
| B3     | Yes, but clashes | Yes                    | Yes (3)                |
| B4b    | After B4a        | Format too small (1)   | Yes, but too easy (1)  |
| P1     | Yes              | Yes, `?arena=1`        | Yes                    |
| P6     | Yes              | Yes, `?course=1`       | Yes                    |
| T1     | Yes              | Yes                    | Yes                    |
| S1     | Not on a new     | Music tools missing (7)| Only by the owner      |
|        | machine          |                        |                        |
| L1     | Yes              | No plain laptop (2)    | **No** (2)             |
| L15    | Yes              | Yes, once committed    | No: wrong test (6)     |
| Z2     | Yes              | Yes                    | Yes                    |
| B4c    | After B4b        | No importer (1)        | Yes                    |
| B5     | After B4b        | Yes, today's city      | Yes                    |
| B6     | After B3, B4b    | "Map" undefined (22)   | Half: slopes only      |
| P2     | After P1         | Showcase is elsewhere  | No pass mark (8)       |
|        |                  | (8)                    |                        |
| P7     | After P6         | Yes                    | Yes, a very good test  |
| B7a–d  | After B4c, B5,   | The split into four is | Yes                    |
|        | B6               | already on the list    |                        |

Every existing code file that the plan and its chapters name is there [M], except
these: the prototype in `docs/research/v2-for-real/sketch/engine/` and the approved
pictures are not in the game's repository yet, as the plan says. `project/looks.json`,
`ship` and `try` are still to be made.

**1. The plan file cannot hold the city. Blocks.** *B4b, B4c, and
`sketch/engine/graph.ts`.* A building is `foot: [x0, z0, x1, z1]` on a grid of square
bays. A bridge runs only along x or z. The ground is one height for each x and z, so a
hall in rock cannot exist [C]. The skeleton has round towers 30 to 50 m in radius with
streets curling inside, legs that lean in from a tower's rim, stone arches, curved
walls, bridges at an angle and a station hall below -203 m. B4b's proof, "Twelve broken
plans are refused", passes without any of them. B4c then has two hours to do the
impossible. The tempting way out is raw heights with no check, which is how the last
city went wrong. The skeleton is also Python that places pieces by coordinates, and no
row turns that into a plan file.
*Change:* add to B4b: "Also: ring-shaped buildings, spans along any line, arches, raking
legs, streets round the inside of a ring, and halls cut in rock with a roof that can
fail." New row **B4d, Import the skeleton**, needs B4b and the layout; B4c needs it. New
proof for B4b: "The main tower, the great arch, the train's leaning legs, the Red Door
block and the station hall compile from the skeleton's own files, and each falls when
its support is removed." Move look 1 from hour 6 to when that passes.

**2. L1 can never pass. Blocks.** *Look, proof of L1:* "every cost is timed on a plain
laptop". The plan's own gaps say "Real numbers from an ordinary laptop. Nobody has any."
L3, L5, L16b and L16c need L1; L4 needs L3; every district needs L4 to finish. "Never
stuck on a person" covers people, not machines. The look chapter allows "a slowed one",
but slowing Chrome slows only the processor, and L1's costs are the graphics chip's [C].
*Change:* "L1: scored against the nine pictures, and every cost timed on the build Mac at
1920 x 1200, with the laptop column marked as a guess." Add to "What is needed from you":
"One evening with an ordinary laptop, before milestone 5."

**3. B3 cuts through every lane at hour 2. Days.** *Day one, "2 to 4".* About 24 source
files outside the two old folders import from them [M]: in `audio`, `foes`, `game`,
`ground`, `look`, `quests`, `town` and `chapter`. The live game starts in
`src/world/page.ts`, which B3 deletes. In the same two hours other lanes start work in
`audio`, `look` and `quests`, under the rule "Every file has one owner". And once B1
builds `play/` from a tag, B3 makes nobody's download lighter.
*Change:* take B3 out of B6's needs, since the new page uses no old code. Do B3 and B14
together, after B6, in one quiet hour with no other helper running. Or do B3 alone in
hours 0 to 2.

**4. B2's proof needs four helpers when there are two. Minor.** *Day one, "You and two
helpers only"; B2, "Four helpers commit at once and nothing is lost."* Also add the thing
B2 is for: *Change:* "Four short-lived test helpers commit at once and nothing is lost. A
commit that fails the checks is not published." Today every push publishes, untested [C].

**5. The publisher cannot see a tag. Minor.** *B1; build chapter, "let the site build
`play/` from the tag".* `.github/workflows/pages.yml` checks out only the newest commit,
with no tags [C]. *Change:* add to B1: "The publish job fetches the tag." Also say that
`next/` is a web address, not a folder of source.

**6. L15 is judged as if it were a head. Minor.** *Proof, "L15, L17–L20f: Twelve face
distances agree within 3%".* L15 is a sheet of drawings; there is nothing to compare it
with. *Change:* "L15: front, three-quarter and side agree with each other on twelve
distances within 3%, and fresh judges match each sheet to its approved picture."

**7. No row sets up the machine. Days.** S1 and S2 say they need nothing. The people
chapter's tools "All run locally": two large voice and music models, effects models and a
layer splitter. Faces need Blender and the head tool. The game needs Node 24 and pnpm 10,
and that is written only in today's `NEXT.md`, which B1 replaces. "A new agent builds it
on the other machine."
*Change:* new row **B0, The machine**, first of all: "Every tool, model and browser the
rows name is installed and has made one test file. Versions, licences and commands are
written down." S1, S2 and L16b need B0.

**8. The game we must match is not here. Minor.** *P2, "Filmed beside Showcase"; "Everything
you need is in this repository."* Showcase and Signal Dunes are separate projects, and no
link is given. DECISIONS says the bar is both together; P2 names one. Being filmed is
not a pass. *Change:* give both links in "Start here". P2: "Filmed beside Showcase and
Signal Dunes. Three judges who do not know which is which rate ours no worse on weight
and footwork."

**9. Nine rows, seven pairs of hands. Minor.** *Hours 2 to 4.* The build chapter gives one
helper each to City, Player, Story, Look and People, two to Ground, one checker. So one
Player helper has P1 and P6, one Look helper has L1 and L15, one People helper has T1 and
S1, and City has nothing. *Change:* give the idle City helper P6, and start L15 and S1 at
hour 4.

**10. The first instruction fails. Minor.** *"Check that every file it links to is in the
last commit."* From `docs/plans/`, all 22 of the plan's links point outside `docs/` [M].
They are right only from `docs/plans/NINE-DRAGON-CITY-SAGA/`, where the chapters look for
it. *Change:* file the plan there before the lock, and test every link.

**11. Minus 250 metres is "out of the world". Days.** The skeleton counts from -250 to 250.
Today's `src/core/safe-ground.ts` treats anything below -12 as the void, so the whole
under city would count as outside the world [C]. The engine study says to
"Keep 0 to 500 m in the data"; the plan never repeats it. *Change:* add to B4b: "Data
runs 0 to 500 m. Only screens and documents show -250 to 250. One function converts."

## 2. Order

**12. Missions cannot be played in grey early. Days.** *Main missions:* "The first sitting
makes it playable in grey". But the needs apply to the whole row. M1 needs F4, which needs
P22 and L18, which need finished heads, robes and hair. Followed all the way down, M1 needs
**68 rows** and M6 **83** [M]. So nobody plays a mission until the art is done.
*Change:* give each M row two needs, a and b. For M1a: "B6, P5, P8, K1, K10, K11, T1, a
grey night market. Stand-in bodies, and C1 to C3 as captions." Make "M1 in grey, from the
cable car to the wreck" part of milestone 4.

**13. Five films are missing from the missions that play them. Days.** M1 plays C1 and C2,
M9 plays C6, M12 plays C9 and M20 plays C12. None of those rows needs F8a, F8b, F8e, F8f
or F8g, even through other rows [M]. No milestone names any F8 row. *Change:* add F8a and
F8b to M1, F8e to M9, F8f to M12, F8g to M20. Put F8a and F8b in milestone 6, F8e and F8f
in 7, the rest in 8.

**14. Milestone 6 leaves out rows it needs. Days.** It lists "K1–K13", and K18 to K27 wait
until milestone 8. But every mission needs K18, K20, K22a and K23, and M3, M4 and M5 also
need K15 and K21. Z17, which B18 needs, is missing too. *Change:* milestone 6 becomes
"D2–D7, M1–M6, K1–K13, K15, K18, K20, K21, K22a, K23, F1–F6, F8a, F8b, Z17, B18".

**15. M7 starts inside the fallen block. Days.** The draft gives "three fast minutes down
through a building lying on its side". That is Z17, "The fallen block as a place", and M7
does not need it. A heap recorded from physics (F5) will not hold a shop, a stair and rows
of seats a player can walk through. *Change:* M7 needs Z17. Z17's work becomes "The wreck
as a designed place, set inside the recorded heap".

**16. District rows hide what they need. Days.** Every D row lists only the city, rooms,
speed and L4. To meet the zone chapter's checklist it also needs the rows below. For
districts 8 to 24 that means a helper starts step b and finds no foes to place.

| Step          | Also needs                                         |
|---------------|----------------------------------------------------|
| b camps       | P19, L21b or L21c; Z8, Z9 from level 7             |
| c head        | L17, for a body made the new way                   |
| d side stories| Z10 for the event; K24; R3                         |
| e rooms       | L23, the furniture                                 |
| f finish      | R2 for people with a daily route; L5 to L9; S4     |

*Change:* put this table under "Nine sittings each". Apart from B15's "all", nothing
depends on P19, S4, S5, S7, R4, Z11 or Z12 today, so they could all be skipped without
any row noticing.

**17. Z7 is the first district under another name. Days.** Z7, one sitting, is "First
share in grey, one hour". An hour of play means a boss, camps and side stories. D1 waits
for Z7, but Z7's content is D1's steps a to d, which the plan counts as four sittings.
And D1, "The start", is one of the three places with no sheet and has no head written.
*Change:* make Z7 "D4, steps a to d, in grey, four sittings". D4 is Red Door: it has a
sheet, a written boss (Kang), and Z5's stair street already belongs to it.

**18. B17, B12 and B19 are in no milestone. Days.** Nothing needs B17, "Fix code that sees
only x and z". In a city ten levels deep that code stops foes appearing because of foes on
another level, and picks the wrong lift stop. *Change:* Z7 needs B17; put it in milestone
2 with B12. L16e needs B19: B19 is what makes the commit tool refuse Epic's files, and
L16e is the first row that puts the chosen head into the game.

**19. B15 can never start. Minor.** It needs "all", which includes three parked rows.
*Change:* "all but the parked rows".

**20. Three rows build a clock. Minor.** Z3 ("Three saves and a clock"), R2 ("Clock, homes,
jobs") and L8 ("Four hours"). *Change:* Z3 owns the clock. R2 and L8 need Z3.

## 3. Missing work

**21. Nobody finishes the streets. Days: the biggest hole in the plan.** *Nine sittings
each.* Step a makes "detailed grey streets". Step f is "Climbs, finds, people, sound and
polish". Surfaces, fronts, signs, lamps, wet ground and clutter on the street itself are
in no step. The skeleton counts room for 1,800 doors at one every 10 m: 18 km of front, or
**750 m a share** [S]. L4 spends a whole sitting on 50 m. At that rate one share is 15
sittings, not a slice of one.
*Change:* new step **g, Dress the streets**: "Fronts, signs, light, wet ground and clutter
on every walked street, from the L24 parts." Start with four sittings a share [G], which
takes the plan from 468 sittings to 564. Time D4 before any other share is dressed.

**22. No map and no way-finding. Days.** B6 says "New page: hero, map, slopes"; its proof
tests slopes only. The engine study found that levels closer than 4.5 m "look like one" on
the small map. The code that guides the player to a goal (`src/game/way.ts`) is built on
the old city [C]. In a city with ten streets above one spot, this is the first thing a
newcomer will miss, and Z7 asks that one plays "for an hour and asks nothing".
*Change:* new row **B20, Map and guidance**, needs B7 and B8b: "From ten random spots a
newcomer finds a goal on another level, using the map and the on-screen marker, without
asking." Z7 needs B20.

**23. No menus, controls or first-use prompts. Days.** No row covers menus, settings,
gamepad, key choices or teaching the controls. Today's game has rebinding, a gamepad
reader, settings, a bag and a quest log [C], but the new game adds climbing,
wall-running, six weapon families, twelve lessons with swaps, hacking, three saves and
difficulty. M1's draft wants a prompt "only if he has not found it in six seconds, and
never twice".
*Change:* two rows. **P30, One control sheet:** "Every action has a key, a gamepad
button and a thumb place, with no clashes. Prompts follow M1's rule. A newcomer finishes
M1 without help." Needs P7; M1a needs it. **T6, Menus:** "Title, three saves, pause,
settings, gear, lessons, quest log, scenes seen, credits. All work by keyboard, gamepad
and touch in a small window." Needs Z1 and Z3; milestone 5.

**24. Saving is never tested. Days.** B12's proof is "A mission is added with no engine
edit". Nothing tests a reload in the middle of a mission, a fight, a moving cable car, or a
falling block. *Change:* add to B12: "Closing the page at any goal of any mission and
opening it again gives the same goal, street and belongings. Tested on M1 and M6 first."

**25. Subtitles and skipping have no proof. Minor.** DECISIONS: "Everything can be
skipped, and everything spoken has subtitles." *Change:* add to T2: "The build fails if any
voice clip has no caption, or any scene or talk cannot be skipped to the same result."

**26. Most sounds have no row. Days.** S5 is weapons, S4 is city beds, S7 is "Story
voices". Missing: footsteps by surface, hook, umbrella, trains, lifts, doors, the falling
block, menus, foes' shouts, street chatter, Shing's shows and the voices of thirty side
stories. *Change:* **S8, World and body sounds**, needs S1. **S9, Every other voice**, needs
S2 and the side stories as data. M6 needs S8.

**27. Speed is tested only in grey. Days.** B11a passes on grey streets with a stand-in
crowd, "before any district is finished". Surfaces, real lights, signs and robes come
after it. No screen size is given, and no browser. Slowing Chrome does not slow the
graphics chip, so B11a cannot see the look chapter's 14 ms at all. *Change:* new row
**B11c**: "B11a again in the first finished district, at 1920 x 1200, in Chrome, Safari and
Firefox, at noon and at night in rain." The second district cannot finish before it.

**28. The plan needs about 45 strangers and hopes for five people. Days.** Every D row (24)
and every M row (20) needs a stranger, and so does Z7 [S]. A person is new only once. As
written, nearly every row ends "open". *Change:* "A fresh helper that has seen no plan,
playing through the browser, closes the row. The five people play milestones 5, 6 and 9."

**29. The first enemy in the game does not exist. Days.** M1 has twenty baton guards. The
zone chapter's 22 kinds have none, and its company guards start at level 3. The mission
writer noticed: "M1 needs a plain baton guard." *Change:* add the baton guard to Z4,
making nine kinds for levels 1 to 6, and to P19b and L21b. M1a needs Z4.

**30. Nobody is asked to write the other half of the cast. Days.** Twelve heads and seven
masters are "still to be written", and no row writes them. Step c would invent, build,
dress and test a boss in one sitting. *Change:* **T7, Twelve heads and seven masters on
paper**: "Who they are, one fight idea with a cause, what they teach, how they differ from
the other 23." Needs the list. Every step c needs it.

**31. Tests and release are one line each. Days, later on.** The build chapter keeps 515
of 3,090 tests and deletes the rest with the old city. No row writes new ones, and the
first bot to play the whole story is Z16, near the end. B15 only switches the page.
*Change:* add to every M row: "Its bot run joins the hourly checks." New row **B21,
Ready for strangers**, before B15: credits for every tool and scan that asks for one, a
page that says what machine it needs, a report when the game crashes, a way back to the
old game in one step, and the total size of the site.

**32. Gaps in "Before the lock". Days.**

- The tool that tests the skeleton (`collapse.py`) "lives outside the repo". Without it
  nobody can repeat the city's proof. Add it to the list. Say plainly that it and B4a are
  two different checks, and that B4a decides.
- Private names or machine paths are in these [M]: `city-design.md`, `engine.md`,
  `combat-and-animation.md`, `player-and-looks.md`, `sketch/hill.py`, `sketch/sheet3.py`,
  the five files in `story/`, and `vertical-cities/README.md`.
- `collapse-test.md` still has two unfilled blanks, `WEB_KIND` and `MASS_LOSS`.

## 4. Contradictions

**33. The plan softens the owner's rule on falls. Minor, but the owner's to settle.**
*"What is settled": "The hook, the umbrella, a ledge or an awning saves him."* DECISIONS
says "no hook, umbrella or ledge kills". Awnings and nets, and deep water "from any
height", were added by the player chapter. They may be good ideas. *Change:* take the
awning out of "What is settled", and add a default: "Do awnings, nets and deep water also
save him? Yes."

**34. Ten thousand doors against two rulings. Minor, the owner's to settle.** *K21: "This is
the one place where rooms repeat on purpose."* DECISIONS: "No generated or copy-paste rooms
in the finished game", and "A door that cannot open must not look as if it can." The story
needs the sameness, but nobody asked. *Change:* add it to the defaults.

**35. A ruling credited to the owner that is not on file. Minor.** *"Settled decisions":
"Opus 5.6 does all the work."* It is not in DECISIONS, where "The full list is". *Change:*
add it there, or move it to the defaults.

**36. Three missions fail their own proof on paper. Minor.** *"It takes 15 to 20 minutes, or
26 for M20."* The drafts give M1 14 minutes, "short on purpose", and M16 and M17 21 each.
*Change:* "Within two minutes of the time its draft gives."

**37. The start gets a third of a share. Days.** *District shares:* the start's three
districts "are one share", while Goodnight Bridge and Engine Row "are two each". So the
first three districts anyone sees hold about 13 rooms each, and Engine Row, a bare ridge
with six wind engines, holds 80. DECISIONS wants "roughly 40 a district". *Change:* two
shares for the start and one for Engine Row, and move one share's content in the zone
chapter's count from levels 19–20 to 1–3.

**38. Small ones. Minor.**

- Hold to skip is "half a second" in talk and "0.8 s" in scenes, both in the people
  chapter. Use one.
- The player chapter's risk 3 says "P7 approved first"; the plan freezes the numbers at
  the proof. Fix the chapter.
- `CHAPTER-RULES.md` ranks the documents in a different order from "Which file wins".
  Mark it "for the chapter writers only".
- "154 do not depend on the city's shape": I count 158, leaving out B15 [M].

## 5. Numbers

**39. Frame time: the target is too loose. Days.** The sums in "Budgets" are right [S]: 395
draws at 0.026 ms is 10.4 ms, and 21 at half speed. Three things are wrong around them.

- *Game logic.* "Nobody has timed it alone." There is a hint in
  `docs/v2/astra/PERFORMANCE.md`: in today's slow frames, game ticks took half as long as
  drawing. That would be about 9 ms at half speed [S]. Added to B9's 8 ms, a **quiet** frame
  is 17 of 16.7 ms, with no crowd and nothing falling. It comes from slow frames only, so
  it is probably too high. It is still a warning.
- *Shadows.* Today's 337 draws include shadow and mirror passes [C]. If the 395 do not,
  the real number is nearer 790, which is 42 ms at half speed [S].
- *Method.* The worst risk in the plan is one sitting with no method. Yet the numbers show
  where to look: plain boxes in the engine study cost 0.004 ms a draw at full speed, and
  the real game costs 0.026, six times as much [S]. The cost is in what each draw carries,
  more than in how many there are.

*Change:* "395" becomes "395 with every pass counted". Split B9: **B9a**, today, needs
nothing: "Main, shadow, mirror, game logic, physics and crowd timed apart on today's
game, full and half speed." **B9b**, share materials and buffers. **B9c**, join cells and
merge bodies. **B9d**, move logic or physics off the main thread, if B9a says so. The
target becomes "drawing and logic together in 12 ms at half speed". Start B9a at hour 0.

**40. The people budget is spent before the crowd arrives. Days.** *"People: 80 / 450".*

| Who                              | Thousand triangles [S] |
|----------------------------------|-----------------------:|
| 24 near bodies at 12,000         |                    288 |
| Ren Tao and Zhen at 40,000       |                     80 |
| 2,000 shapes at 40               |                     80 |
| **So far**                       |                **448** |
| 250 figures at a tenth of a body |                    300 |
| **Total**                        |                **748** |

Draws fail too: a foe's body costs four today [C], so 24 cost 96, before Ren Tao. And
K16b's nine thousand at supper take 360,000, which leaves room for Ren Tao and four
others. *Change:* near bodies at 6,000 triangles past 10 m, figures at 300, one draw a
body for residents. Set R1's proof at "80 draws and 450,000 triangles, shadows included,
counted by the renderer".

**41. Memory allows two named people. Four sit down to supper. Minor.** *"Two named people
on stage, 130 MB".* M15 seats Ren Tao, Mrs Fong, Yun and Fei: about 248 MB on the laptop
and 60 on the phone, against 35 [S]. *Change:* only the speaker and the listener keep full
pictures; everyone else on stage uses quarter size.

**42. Nobody adds up the download. Days.** The plan limits what comes "before the menu"
and each district. It never gives a total, or a limit between the menu and the first step.
Districts are 24 x 8 = 192 MB. Two takes of an hour of voices add about 47 MB at today's
rate. 45 minutes of music in three layers adds about 97 MB at 96 kbit/s [S; the layers and
rate are my guess]. That is some 340 MB. And the opening shows the whole valley, Ren Tao,
Zhen and a moving cable car at once: the heaviest load in the game comes first, with "no
loading screens". *Change:* add two lines to the limits: "Sent before the first step: 25 MB"
[G] and "Whole game: 350 MB". Test both in B11c.

**43. L4 may spend the whole graphics budget. Minor.** *"inside 14 ms".* 14.0 ms is the
total for everything, with 1.5 for people and 1.7 held back for falling buildings. L4 has
neither. *Change:* "inside 10.8 ms".

**44. Look 1 is a film the commit tool refuses. Minor, but on day one.** The build chapter
has `ship` refuse "files over 2 MB" and wants films "under a minute" on the looks page. A
minute in 2 MB is 0.27 Mbit/s, which is unwatchable [S]. *Change:* name a home for films
outside the repository's history, and let B2 test it with one real film.

**45. Rooms. Days if wrong.** Ten designed rooms a sitting, 96 sittings in all, is the
largest single block of work, and nobody has made even one that way. *Change:* time the
first ten in D4, then correct step e before the other 23 shares are planned.

**What holds [S].** 250 rows and 468 sittings. 17 open rows that need nothing. All 24
shares, 20 missions, 30 side stories, 60 jobs, 84 camps and 1,000 rooms add up. The
experience table and both of its totals are right. The umbrella, climb, fall and
last-moment times are right. The missions' own times add up to 6 hours 4 minutes, close
enough to "about 6½". The graphics budget adds to 14.0 ms.

**What the prototype really does [M].** I ran it. It passes the block that widens to 45 m
and the houses that step out to 55 m, exactly as the plan warns. All ten of its own broken
plans are refused. B4a is well aimed; it is only too narrow.

## 6. What fails first

**1. The city is squeezed into boxes, or let in without the check.** *Noticed:* at B4c,
when most of the skeleton is refused, or when somebody reaches for the prototype's
"keep" switch, which builds a refused house anyway. *Prevent:* findings 1 and 11. Add:
"`keep` is for the developer's blast test. A build that uses it is never published."

**2. Drawing cannot be cut by 60%, and every district waits.** B11a stands before all 24
finishes. *Noticed:* B9a's first table, if it is made on day one; otherwise only at
B11a. *Prevent:* finding 39, and decide the fallback now. Add a default: "If B9 misses,
plain laptops run at 30 frames a second and the build goes on? Yes."

**3. The first finished district takes three times its budget and still looks grey.**
*Noticed:* D4 passes nine sittings, or its random frames score under L4's 11 of 20.
*Prevent:* findings 16, 17 and 21, and one rule: "No second share is dressed until the
first has been timed and the other 23 re-planned from it."

**4. The parts are done and no mission can be played.** Rows pass one by one while M1 waits
for 68 of them. *Noticed:* milestone 4 is reported, and nobody can play from the cable car
to the wreck. *Prevent:* findings 12, 13, 14, 23 and 29. Add a rule: "M1 is played in
grey as soon as P5 and P8 pass, whatever else is missing."

**5. Everything is nearly done.** Rows wait for a stranger, a Chinese speaker, a plain
laptop or an answer, and "Open" hides which. *Noticed:* the number of rows with work
finished but State still Open grows for three days running. *Prevent:* findings 2 and 28,
and a third State beside Open and Done: "Built, waiting for ...", counted in every report.

## The owner must decide

1. Do awnings, nets and deep water also save him from a deadly fall? (33)
2. May the empty tower repeat its rooms, and have doors that can only be knocked on? (34)
3. If drawing cannot be cut enough, does a plain laptop run at 30, or does the city get
   thinner? (39)
4. Can an ordinary laptop be borrowed for one evening? (2)
5. Is the start worth two shares, with Engine Row down to one? (37)

## What I checked, and what I did not

**Checked.** The plan, all six chapters, DECISIONS, the brief, the bible, One city, the
city brief, the skeleton and the engine study, in full. The needs of all 250 rows, by
script. Every link and every named code file. The stand-or-fall prototype, by running a
copy. The sums above.

**Read in part.** The missions: M1, the start and the falling block of M6, the start of M7
and M15, all their lengths, and the editors' notes for M1 to M10. The upper and under city
sheets, the side stories, the reviews and the interiors study: headings and searches.

**Not checked.** I did not run the game, its tests or any timing. Every speed figure is
from the documents. I did not open the approved pictures. I did not check licences or
prices. I did not judge the story.
