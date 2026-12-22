# The next collapse tester: handover

22 December 2026. Every run uses the tester in `../collapse`, which is commit
30b28315. It stays frozen. This folder holds what a newer version needs. Nothing
here is used by any run.

The newer version is commit 9e70ee4c, taken back out by aa997c72, plus
`mend.patch`. Its blocks stretch and bend; in the frozen one they are stiff.

## What it does better

- **Ends of beams cast in at both ends.** The frozen one sees too little bend
  there when the beam is cut coarsely: nothing in 1 block, about 74% in 2, 93%
  in 4, 98% in 8. The new one sees 99 to 101% at every sensible cut.
- **Beams that rest on two supports.** The frozen one lets them sag 52% of the
  hand sum in 2 blocks, 79% in 4, 89% in 8. The new one is within 10% from 2 on.
- **Uneven joints** no longer hold a wall up that should fall.

It is slower: 6 to 9 times on most things, up to 17 times on finely cut pads.

## What passes, with the mend

- `handset.py`, 22 of 22 hand sums: cantilever, beam on two supports, free post
  at 50, 90 and 110% of its buckling load. The frozen one gets 18, the new one
  without the mend 14. Without it a cantilever sags twice too far, and a post at
  half its buckling load falls.
- `test_collapse.py`, 178 of 178. Both arches and the dam lose nothing. So does
  the dam shaken five times.
- 382 test cities: 372 lose the same blocks in both versions. The other ten fall
  in both and differ in how much. Cut finer, both come to the new count, except
  for the pad of `post_four_times`.
- 36 posts at 1.5 times their buckling load, alone or in a swaying tower: all
  fall.

## What does not pass

`wild.py` draws random buildings and looks for the load at which each one falls,
cut as it comes and cut fine. I had expected the coarse cut within 15% of the
fine one. It isn't, where a post is missing. How many stand more than 15%
too long, and the worst:

| Buildings                   | Frozen        | New, mended    |
|-----------------------------|---------------|----------------|
| 18 with every post          | 0             | 3, 1.2 times   |
| 34 with one or two missing  | 6, 3.0 times  | 9, 4.5 times   |

**So both versions can wrongly say "stands", the new one more often.** Beams
in one or two blocks are too stiff to sag over the gap. The posts beside it then
get too little load: 218 kN in place of 333 in building 36. On the five I cut in
steps, four blocks a beam brought the frozen one within 15% of its fine cut. The
new one was still between 33% too low and 19% too high there.

"Fine" is the best I have, not a hand sum. Two of the five (34 and 60) still
jump about between 4 blocks, 6 blocks and the fine cut.

**Until that is mended:** where a post or wall stands on a beam or floor with
nothing under that spot, cut that beam or floor into four blocks or more.

## What is needed before switching

1. The missing posts above: either cut such beams finer by itself, or refuse a
   verdict on them.
2. `post_four_times`: posts and tank always fall, but how much of the pad chips
   off is not known. Both versions agree at 0.5 m and differ at 0.35 m.
3. Random feet: 6 of 371 cities differ from the frozen version. Not traced.
4. Not attacked yet: gusts on feet that lift, brittle walls, turned joints.
5. `collapse-fast/` has to follow: movements change when the solver needs no
   step, and `solver_factor` and `solver_solve` take more arguments.
6. Every locked group has to be run again.

Then: `git revert aa997c72`, `git apply mend.patch`, put `handset.py` in
`../collapse` and call it from `test_collapse.py`, run everything above.

## Left from the list, in either version

- Sliding with bolts elsewhere, too strict: a building with bolts higher up is
  judged by its loose feet alone. The stair flight waits for this.
- Bolts by number; a fixed sideways push on a piece, for the lake on the dam.
- A piece that breaks only through a dry joint should be judged again sliding.
- One fall anywhere counts as a jolt for every joint in the city. Should it only
  count in the connected body? Not looked at.
- `borrow.py` and `lines.py` have not been attacked.

## Open fault: what topples passes through walls (22 December)

In `core.py` 30b28315, `land()`. When a part "tips" or "sways over", it is
swung along an arc and set down at five points of that arc. Nobody asks
whether a wall stands in between. Two things go wrong:

- **Too strict:** rubble lands on floors behind a wall that still stands.
- **Too kind:** that wall gets no blow at all. So a 0 does not show that a
  house stands when its neighbour topples on to it.

What lay on the toppling piece swings along too, all of it.

Seen at the Red Door, fall 1, floors cut in four. Three pieces of the house
were set down up to 6 m behind the tall neighbour's party wall, about 40 m
below its top. They broke 11 blocks of `d.nexttall.homes.2`, `.3` and
`.4.floor2a`. With the floors cut in three or in five nothing toppled that
way, and nothing broke.

By hand, for the wall: 197 kN that come down 4 m on to something that gives
0.3 m strike with about 2,600 kN. That is rough. Pushed sideways on one spot
near storey 5, the tall house held 2,600 kN and came down at 5,000 kN in five
runs of six.

Not mended: `core.py` stays as it is for now. A mend would stop the arc at the
first standing wall, give that wall the blow, and let the rubble fall at its
foot. What lies on a toppling piece should stay behind. Until then, take the
blow from the game's falling bodies: they do hit the wall.
