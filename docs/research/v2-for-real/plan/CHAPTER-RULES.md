# Rules for the chapters of the final build plan

**For the chapter writers only.** The builder follows "Which file wins" in the plan.

The final plan is a handoff. A new agent on another machine, with none of our
conversation, will build the game from it for weeks. Each chapter is written on
its own, then one editor joins them.

## What rules

1. `../story-v2/BOTH-HANDS-BRIEF.md` for story and characters.
2. `../CITY-BRIEF.md` for the ground, the slice and the districts.
3. `../DECISIONS.md` for everything else. Later sections beat earlier ones.
4. The approved pictures in `docs/mockups/both-hands/`, files ending `-approved`.

The older plan `docs/plans/NINE-DRAGON-CITY-SAGA/2026-12-21-opus-v2-for-real-PLAN.md`
is out of date. Mine it for facts, not for direction.

## Still open, so do not assume it

- The shape of the city: one hillside, several hills, or a valley.
- The number of districts, from about 12 to 24.
- The full story. The brief is settled; the scenes are not written.

Write so that your chapter holds whichever way these go, and list what must be
filled in once they are known.

## Planning only

No game code, commits, pushes, branches or worktrees. Read the code to learn what
exists; prove a claim with a small throwaway test outside the repo if you must.

## What a chapter holds

At most 2,500 words, in plain language:

1. **What the player gets,** in one paragraph.
2. **What exists today** that is worth keeping, with file paths, and what must
   go. Check the code; do not trust older documents.
3. **The design,** with real numbers.
4. **Work rows.** Each row: a short id, what is built, what it depends on, what
   can run beside it, how we know it is done (something a person can see or a
   test can measure), and whether the owner must say yes. A row is a piece one
   agent can finish in one sitting.
5. **Look first:** the smallest early thing the owner can play or see, and when.
6. **Risks,** worst first, each with the test that settles it early.
7. **Open questions** only the owner can answer, each with a recommended answer.

Say what is measured, what is estimated and what is a guess. Markdown tables must
fit in 80 columns. No quotes from the owner, private names, machine paths or
addresses: the repository is public.
