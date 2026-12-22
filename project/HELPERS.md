# Rules for every helper

Read this first, then your row in
[the plan](../docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-22-opus-both-hands-mega-build-PLAN.md)
(its line in the table **and** its line under Proof), then the chapter the plan names for it.

## Before you start

- The first word of [OWNER.md](OWNER.md) must be `go`.
- Your brief names your row and your files. Everything else belongs to somebody else. To
  change another lane's file, ask its owner or the lead.
- A row marked Waits is shut. Do not start it, guess at it, or make a stand-in city. If you
  need ground to stand on, use a plain test ground or the engine study's test blocks.

## One folder, one `main`

- No branches, worktrees, force pushes or pull requests.
- **Never** `git add -A`, `add .`, `commit -a`, bare `git commit`, `stash`, `reset`,
  `checkout`, `restore`, `clean` or `pull`. Other people's half-done work is in this folder.
- Commit with `ship`, and with nothing else. Name every file, new, changed or deleted:

  ```sh
  node tools/ship.mjs -m "Refuse houses that step out past their foot (B4a)" -- tools/a.mjs tests/a.test.ts
  ```

  It waits its turn, brings in the server's commits, checks your files, commits only those
  files and pushes. No `git add` is needed. If it refuses, nothing was committed and your
  files are as they were: put right what it says and run it again. `--dry-run` only checks.
- If it says a file was **left alone**, the server changed a file that somebody is still
  working on. Its owner ships it as usual, and `ship` joins the two versions.
- Once it says **Pushed as**, your commit is on the server. Never ship it a second time, whatever
  it says after that.
- Before a new row: `node tools/may-start.mjs B6`. It fetches the owner's newest word and reads
  the row's State and Needs in the plan. Add `--lead-says-go` only if the lead or your brief
  says to build on work that has landed but not passed. If `ship` or this says pause, start no
  new row. If it says stop, end there.
- Everybody runs `tools/ship.mjs` and `tools/ship/` from this folder. Change them in a copy, test
  them there, then copy them in and ship them in the same step.
- Small commits, each one checked. The subject is a plain sentence that starts with a verb
  and ends with the row, or with `(plan)` for the lead's own papers. `ship` adds the
  `Assisted-by` line. No co-author line.
- No file over 2 MB. Films go up as release files, never into the history:
  `node tools/film.mjs <film.mp4> b10c-tower-falls` prints the address. Anyone can open it.
- The repository is public. No private names, quotes, addresses or machine paths. Nothing
  made from Epic's person, ever: `ship` knows those files by their insides. A new model needs a
  `SOURCE.txt` in its folder, or one above, with a line such as
  `Made from: MPFB's person, public domain`.

## Sharing the Mac

- About fifteen helpers share 18 cores. **Run tests only with**
  `node tools/test.mjs tests/a.test.ts`, never with `npx vitest`. Four runs go at once on the
  whole Mac; the others wait in line, first come first served, and are told how long the last
  ten took. A fifth slot is for up to 3 files and ends after 3 minutes: name few files and you
  get it by yourself. For something longer add `--minutes 10`. A run that says nothing for 5
  minutes is ended.
- `node tools/test.mjs --for src/a.ts` names the tests that reach a file, the nearest first.
  Run the near ones. The whole suite is the green loop's job.
- Start your own long jobs with `nice -n 9`, but never the city's testers.
- To test your files without everybody else's half-done work, name them:
  `node tools/try.mjs src/a.ts tests/a.test.ts`. It checks types, then the tests you named.
- Use the port in your brief, and name your browser session after your row, such as
  `nine-dragon-b6`. Close your server and browser when you finish. Touch nobody else's.
- A browser closes when its picture is taken: `agent-browser --session <yours> close`, never
  `--all`. Each one holds 1 to 3 GB, and a Mac short of memory spoils every
  timing. Open it again when you want to look again.
- Do not trust a timing taken while others are working. Take it under the timing lock:
  `node tools/timing.mjs -- <command>`. Put `--busy` before the `--` for a long build, test or
  capture, so that it waits for a timing to end.
- Heavy runs wait in one line until they fit into this Mac's memory, the whole city first, then
  strength runs, pages and films, type checks and tests; `mini-run.sh`, `try.mjs`, `test.mjs` and
  `timing.mjs` do it by themselves, and under 15 GB of free disk no pages or films get in. Start any
  other run over 2 GB with `python3 tools/ship/room.py run --gb 4 --kind strength -- <command>`
  (`whole`, `strength`, `pages` or `types`), and see who is in with `python3 tools/ship/room.py list`.
  Ask for what the run needs: far above that it is stopped. All the rules are in `project/TOOLS.md`.
- Who waits in that line does something else meanwhile (drawing, hand sums, reading pictures) and
  never starts past it. A small test may go in beside the whole city's run: put `NEED_GB=1.5` before
  `mini-run.sh`, which ends it above 2 GB; `test.mjs` with up to 3 files does it by itself.
- Timing the graphics chip needs a quiet window. Never open one yourself: while it waits, nobody
  else gets on. Send the lead rows' helper one command that ends by itself, with its length and the
  browser session to keep. They ask the lead, and put several into one window of five minutes at
  most (`tools/quiet-window.mjs`). It holds everybody's browsers, tests and testers where they are, then lets them go on. If your
  browser stands still for a few minutes, that is why: wait, and do not end it.
- Scratch files go in your own scratch folder, never in the repository.

## Code

- New work must not import `src/city`, `src/world`, `src/cityscape`, `src/places` or
  `src/chapter`. They are the old city and story, and they will be deleted.
- Adding never edits a shared file. Things are found by folder.
- Every new check must first fail something known to be broken. Keep that broken example as
  a test.
- The plan's numbers are defaults. If you measure something different, say so in your
  report and use the measured one.

## When you finish

Nobody passes their own work, so do not mark your row Done. End with a short report to the
lead:

1. What works, and the commit.
2. How to check each line of the proof: the exact command or link.
3. What you measured, with numbers.
4. What is wrong, missing or guessed. Say it plainly.

## For the lead

- `node tools/green.mjs --watch` checks every new commit on `main`: types, all tests that do not
  need the old city, and the pages. The publish job runs the types and the site's own tests and
  opens every changed page, and publishes nothing if one fails. All the other tests run beside
  it (`tests.yml`) and do not hold it back. Whoever broke it fixes it first.
- **A look** is one small file, `project/looks/<row>-<name>.json`, with its pictures beside it.
  Copy one that is there. It shows at
  [next/looks/](https://raynos.github.io/nine-dragon-clean-room/next/looks/), and the owner's
  page lists it by itself. Its state is `waiting` with a question (at most three), `try` for
  something to play with, or `shown`. Nobody else's file needs a change.
- **The owner's page** is [OWNER.md](OWNER.md), shown at
  [next/owner/](https://raynos.github.io/nine-dragon-clean-room/next/owner/): what works, one
  link, what is next, what went wrong, under 150 words. It changes there as soon as it is
  shipped.
- To add a check for every commit, add a file to `tools/ship/checks/`.
- `node tools/links.mjs --web` opens every link in the plan and its chapters.
