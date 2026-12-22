# Handoff to the new lead

Written at about 2 in the morning on 22 December. Other helpers were still working, so look at
the files before you believe this page.

## Who has what right now

**Lane 4, the heads, is handed over (02:15).** L16b and L16c are done as tests outside
the game: read `plan/faces.md`. The free head goes ahead for Ren Tao, unless the owner
says otherwise; Epic's stays in reserve for Zhen. The files are in `nine-dragon-private/`,
a folder beside this repository: `free-head/` may be cleaned and used here, `epic/` may
never be committed.

**Lanes 2 and 3 are still being worked on by the design session** on another Mac:
the city and the story. It commits each piece here when it is finished
and says so on this page. Do not start those rows until this section says the design
session has handed them over. Pull before you start work and often after that.
**The new lead starts with lane 1.** City tests may run on the build Mac now and then, so
take timings when it is quiet.

**The planning goes on first (02:30).** [FINISH-THE-PLAN.md](FINISH-THE-PLAN.md) is the
brief for the lead who finishes lanes 2 and 3 on the Mac mini. The build comes after it, and
the owner starts it himself.

## Read in this order

1. [The plan](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md),
   down to the end of "The one page". Stage one is your work for now.
2. [DECISIONS](DECISIONS.md), then
   [the brief](story-v2/BOTH-HANDS-BRIEF.md) from "The bible rules now" to its end. Later
   sections win.
3. [The skeleton](big/city/SKELETON.md) and [One city](ONE-CITY.md), before lane 2.
4. [The story fixes](story-v2/STORY-FIXES.md) and [the reviews](story-v2/reviews/), before
   lane 3.
5. [Faces](plan/faces.md), before lane 4.
6. A chapter in [plan/](plan/) when you start its first row.

## Done

- The plan and its five chapters agree, and an outside reader has tried to break them.
- The owner has settled the story, the look, the tone, falls that kill, one merged city,
  and the use of Epic's person for faces.
- The story bible, first drafts of all twenty missions and the side stories, and one
  outside review, which gave 8.4 out of 10.
- The city's shape on paper: skeleton, upper half, under half, and 24 district names.
- A collapse tester. Its notes say how it checks itself; run those checks first.

## Half done

| What                  | Where                         | What is left        |
|-----------------------|-------------------------------|---------------------|
| City, lane 2          | `big/`                        | G1 to G9            |
| Story, lane 3         | `story-v2/`                   | W1 to W5            |
| Two test heads, lane 4| `plan/faces.md`, rows F2, F3  | L16b to L16d        |

To tell what a lane has finished, read the "Done if" at the start of its proofs in the
plan.

Already drafted, but nobody else has read it: `story-v2/bosses-and-zone.md` holds T7's other
bosses, the seven masters, the rares and the events. `story-v2/NAMES.md` holds every name,
sign and shout.

## Known to fail

- **The city does not stand yet (02:25).** The great arch stands at twice its load, and the
  west tower and the street at 0 m stand at normal load. The start ledge and the whole
  railway fall. The main tower, the Gauge and the Drum with the New Tower lose small parts
  at normal load and fail at twice. Read "Where this stands" in `big/city/SKELETON.md`,
  `UPPER.md` and `UNDER-CITY.md` before you touch anything.
- **The upper city was tested on solid stand-ins**, never on the real skeleton. No district
  of the under city is finished. The whole city has never been tested as one.
- **The city plans and the missions disagree** in about ten places. The table is near the
  end of the plan.
- **The story's facts are settled** in `story-v2/FOUNDATIONS.md`, but the rewritten
  missions have not been read against each other yet, or reviewed a second time.
- **The game is too slow for a plain laptop** by the sums. Nobody has timed one.
- **Today's public game** is the older city and story. Leave it playable.

## Traps

- **Never commit anything made from Epic's person.** This repository is public. Test heads
  included.
- **No private names, quotes, machine paths or addresses** in any file here.
- The city's tools are Python, C and C++. They need their own Python with numpy, scipy and
  pillow. Films also need Node and rapier.
- The city's tester and the game's stand-or-fall check (B4a) are two different things.
  B4a decides what goes into the game.
- No phones to test on yet. Phone rows are parked.

## What the owner likes

- Short replies in plain words. Lead with the answer.
- Pictures and playable links early, not reports about them.
- Questions through the question tool, one at a time, with a recommendation.
- Helpers that are running are never stopped. Message them, or add another.
- No more painted mockups. Show the real thing.
- Honest news. If it falls down, say so.
- Work that carries on while they think.

## Left by an earlier lead

A first lead ran for five minutes and was stopped at 02:15. It committed `project/OWNER.md`
and `project/HELPERS.md`. On the build Mac it left unfinished, uncommitted work for B1:
`tools/site.mjs`, `pages/` and `vite.pages.config.ts`. Read those, then finish them or start
B1 again. Node 24 is under nvm and may not be on your PATH.
