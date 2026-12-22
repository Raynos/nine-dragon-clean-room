# Finish the plan

For the lead who carries on the planning on the Mac mini, from 22 December, about 02:30.

**Your job is to finish the plan, not to build the game.** No game code. The owner starts
the build himself, later, with the kick-off message at the end of the build plan. When
everything below is done, show him the city, ask for his yes, and stop.

## Read first

1. [DECISIONS.md](DECISIONS.md). Later sections win.
2. [HANDOFF.md](HANDOFF.md), for what is done, the traps, and what the owner likes.
3. For the city: [ONE-CITY.md](ONE-CITY.md), then `big/city/SKELETON.md`, `UPPER.md` and
   `UNDER-CITY.md`. Each has a part called "Where this stands".
4. For the story: `story-v2/FOUNDATIONS.md`, which wins over the bible and the missions,
   then `story-v2/STORY-FIXES.md`.

## What is left

Run the lanes side by side, one Opus 5.6 helper each at xhigh effort.

| Lane       | Work                                                         |
|------------|--------------------------------------------------------------|
| Skeleton   | The start ledge and the whole railway fall at normal load:   |
|            | fix those first. The Drum with the New Tower on top, the     |
|            | main tower and the Gauge lose small parts, and all three     |
|            | fail at twice the load. A shorter New Tower does not help.   |
|            | Then the Red Door block's fall without hitting its           |
|            | neighbours. Follow "Next steps" in SKELETON.md               |
| Upper city | Finish its districts, tested, with their homes on the arch   |
| Under city | The same: no district is finished, The Well is not begun,    |
|            | and every wall of streets fails at twice the load. Street    |
|            | level must be bright enough to read                          |
| Join       | After those: one city, one whole-city collapse test, and     |
|            | every item under "Done means" in ONE-CITY.md                 |
| Missions   | All twenty are second drafts. One helper reads them in one   |
|            | go as a player and makes them agree: each file's "For the    |
|            | editor" list, the plants in side-stories.md, NAMES.md and    |
|            | FOUNDATIONS.md. M6 to M15 most need the read                 |
| Review     | After the missions: Codex Astra reads the whole story again, |
|            | as a player and for holes. Fix what it finds, once           |
| Plan       | Last: fold the final city, story and research into the build |
|            | plan, fill its "FILL IN" gaps, and settle its table of city  |
|            | against missions. Keep its parser passing                    |

**Research is still running on the other Mac.** It will arrive in
`docs/research/vertical-cities/` as `gap-*.md` files and `CITY-KIT.md`. Pull often. Don't
wait for it and don't redo it.

## The city's tools

They are in `big/tools/`. They are set up and tried on the Mac mini: read `README.md`,
then draw and test from there. Work in that folder and commit it, not in a temporary copy.
One person owns each of `city/`, `upper/` and `under/`. The tester has changes the under
city needs, in `under/patch_ts.py` and `under/scene.py`: see UNDER-CITY.md.

**Read [TESTER-FAULTS.md](big/TESTER-FAULTS.md) before you trust any test.** Both testers
pass some junk that should fall. A repair is under way. No part counts as standing until it
passes the repaired tester.

**Use the fast collapse tester**, through `stand.py` in `big/tools/collapse-fast/`. It is
about twice as fast on the new city. Run the old one once more before the final verdict: the
two count differently on the whole city (10,997 blocks fall in the new, 12,511 in the old).
The README there says why. That is about three blocks in ten of an early draft of the whole
city, so the Join lane is real work.

## Small things still open

- Dragon Gate Square, where the player starts, has no boss. The other 23 districts have one.
  Ask the owner.
- Ren Tao's head: the free one goes ahead unless the owner says he wants Epic's.
- Guesses in the build plan the owner has not seen: awnings, nets and water save you from a
  fall; the empty tower may repeat its rooms; 30 frames a second on a plain laptop.
- In M16 Tao tells Zhen only "Go and knock." That is on purpose. Don't put the truth back.
- The names, signs and shouts need a native speaker. Nobody has checked them.
- The owner's picture page is public and spoils the story. Nothing made from Epic's person
  goes on it.

## Rules

- Show the owner pictures early: the first good one of each thing, opened or sent, with one
  plain sentence. Say honestly what falls down.
- Ask with the question tool, one question at a time, with a recommendation.
- Never stop a running helper unless the owner says so. Prefer plain helpers to workflows.
- Commit small steps to `main` and push. No force pushes, branches or worktrees.
- The repository is public: no private names, quotes, machine paths or addresses, and
  nothing made from Epic's person.
- Leave the unfinished build files from the earlier lead alone. The build lead needs them.

## Done means

1. The whole city stands in one test, and the owner has said yes to its pictures.
2. All twenty missions are second drafts that agree with FOUNDATIONS.md, and the second
   review has nothing left that breaks the story.
3. The build plan has no gaps, its first line says stage two is open, and HANDOFF.md says
   lanes 2 and 3 are finished.
4. You have told the owner, in three sentences, that he can start the build, and given him
   the one line to paste.
