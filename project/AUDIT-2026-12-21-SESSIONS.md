# Audit of the sessions, commits and steering

21 December 2026 · Claude Opus 5.6 · covers the Claude and Codex sessions
for this repo on the MacBook and the Mac mini.

## The answer

**The city has been rejected on its shape four times, and the fourth fix
repeats the method that failed.** Each city was made by a generator or by
cutting space out of solid blocks, then judged by checkers. Jake judged each
one by standing in it, and saw the problem within minutes.

| City | Built by | Commits before | Verdict |
|---|---|---:|---|
| Nine slabs round a hole | Claude Fable | 80 | "a really bad idea" |
| Generated maze | Claude | 168 | "chaotic mess" |
| Sunny city | Claude | 361 overnight | "back to square one" |
| Stack city | Codex Astra | 556 | "makes no sense" |

The counts are commits to `main` in the stretch before each verdict. The
second starts when autonomous building was approved, the third at the
previous complaint, the fourth when the Codex build began.

## What was read

| Where | What |
|---|---|
| Mac mini, Claude | 2 working sessions, 1 empty one, 41 subagent logs |
| Mac mini, Codex | 1 main session of 34 hours and its helper sessions |
| Mac mini, Codex art | 9 one-image concept sessions, 26 November |
| MacBook, Claude | 4 short review or hook checks on the older shard repo |
| MacBook, Codex | none |
| Git | 1,365 commits on `main`, 451 more on `art` |

Jake's messages in the working sessions were read in full or nearly so, with
a trimmed version of the replies in the three main sessions. Subagent logs
were counted, not read. Commits were read through their subjects, dates and
sizes, not diff by diff. The 34 maintenance commits from 30 November to
17 December came from sessions in other project folders, and only two of
them were traced to an exact session.

## Findings about the game

1. **The checks cannot see the fault.** The layout checker reported zero
   faults over 8,454 sampled drops and 2,997 tests passed. Jake then found
   towers hanging in the air in his next playtest. No check asks whether a
   street has ground under it or whether a view makes sense.
2. **The last repair is local.** After the playtest, supports, soffits and
   service buildings were added. The survey went from 12 loose pieces to one.
   In `docs/v2/astra/photos/city/market-after.webp` large blocks still step
   out over empty air. Nobody has walked the result: CS5 to CS8 are open.
3. **The game and the approved mockups are different kinds of place.**
   `docs/mockups/day/canyon-half-sun.jpg` is one continuous street between
   two walls, with bridges across. The game is wide paved decks at many
   heights with fenced holes in them.
4. **The pockets work.** Jake likes the small districts, and the stairs and
   alleys at small scale. He said the failure is the view across the city.
5. **Dead Drop has no outside score.** The last review was 5.0 out of 10, on
   the discarded sunny city. The 85% and 89% figures were Codex's own.
6. **The 10× phone target is not met.** Cold menu in desktop Chrome went from
   5.54 s to 2.48 s. Peak renderer memory went from 2,226 to 1,218 MiB. On
   the iPhone simulator a first visit still took about 46 s. No real phone
   run is recorded since the reload Jake hit on 20 December.
7. **What is solid.** Eight missions play to both endings, 823 lines have two
   takes each, and the live site matches `main` at `02565040`. In this audit
   the typecheck and all 3,090 tests passed.

## Findings about the steering

| Jake asked for | What happened |
|---|---|
| No hole in the middle | Came back in the next stack plan |
| Mockups per district, not the city | Ten whole-city paintings came first |
| Mockups repainted over the real grey | Not started until he asked again |
| 24 districts | Six merged away, reported only as "18" |
| More light at 250 m | Buildings were removed, which broke the design |
| One progress page | Three artifacts before he objected |
| Questions through the ask tool | Had to be repeated in both tools |
| Compare with Cyberpunk, blind | Not seen in Codex's messages |

- **He was asked to look too late.** 361 commits landed overnight, and 507 in
  the Codex build before he first opened it.
- **Short steers were over-applied.** "More light" removed the walled city.
  "Dense" had earlier become "night everywhere".
- **His own process idea was sound.** Grey, then mockup over grey, then
  build, one district at a time. It only got going on a city that was then
  dropped.

## Housekeeping

- None of the 582 commits of the Codex stretch names the model that made it.
- The repo is about 2 GB on GitHub, which every fresh clone pays for.
- Codex kept its backup of the deleted work branches on the mini, in
  `~/.codex/nine-dragon-recovery.QbGMO3Ex`. No second copy was found.
- The mini also holds 12 GB in `~/.codex/nine-dragon-v2-review` and about
  2,500 temporary files in `/private/tmp`.
- A pattern scan of tracked files found no keys or tailnet names.

## What the next plan must do

1. Start from ground: a hillside and a street network that stand up in one
   drawing before any building exists.
2. Keep the pockets, missions, voices and combat. Replace what joins them.
3. Put Jake in the grey city, at eye level and looking far, before any art.
4. Make the first gate a yes from Jake, never a test count.
