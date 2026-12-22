# The whole city in minutes: `fastcore.py`

The repaired tester in `../collapse`, with a quicker way to solve its sums. Every rule is
still read from `../collapse/core.py`. A mend there is a mend here.

```
export PATH=$PWD/../collapse/venv/bin:$PATH THREADS=5
python ../collapse-fast/fastcore.py parts.py run       # from city/: any program
                                                       # that says "import core"
python both.py --city FOLDER       # both testers on every test city, and yours
python own.py                      # both against five sums worked out by hand
python test_keep.py breaks         # random attacks on the solver, and nine
                                   # planted faults that it must notice
python causes.py ALL OUT layers=4  # what falls first in the city in folder ALL,
                                   # and what is only pulled down with it
```

Compared on 22 December, block by block and round by round:

| What                        | Same blocks fall | Also in the same round |
|-----------------------------|------------------|------------------------|
| 386 test cities             | 386              | 384                    |
| 11 runs of `city/parts.py`  | 11               | 11                     |
| a whole city, 94,411 blocks | yes              | yes, 263 rounds        |

Loads differ by at most 1e-5 of breaking strength. The two cities whose rounds
differ are ties: the repaired tester itself gives more than one order for them. That
whole city took 333 s, and 1,459 s in the repaired tester (5 threads, taken while others
worked). A small part gains little.

`passed.json` holds the fingerprint of the files that `both.py` last found the same. If
one has changed since, every answer carries "NOT COMPARED" among its input errors, and
no short cut that leans on how `core.py` is written is taken. Run `both.py` then.
All eleven sets have to pass in one run of `both.py`: 1,121 cities, 4 min 26 s and
0.44 GB on a quiet machine (22 December 2026), about 15 min on a crowded one.

A run stopped by its limit on rounds has "NOT FINISHED" among its input errors and is no
verdict. `keep.c` is the solver. `both.py` ends with 1 if anything differs: run it after
every change to `keep.c`, `fastcore.py` or `core.py`.

What it can't do better than the repaired tester: whatever that one gets wrong, this one
gets wrong too. Neither joins a cable thinner than about 7 cm: it is an input error.

# The old one: `stand`

**Not for verdicts.** This program still has every fault in `TESTER-FAULTS.md`. Of 376
test cities it calls 130 sounder than the repaired tester in `../collapse` does. Use
`fastcore.py` above. `both.py` shows every difference.

`both.py` compares core.py and fastcore.py in eleven sets of small cities: who falls and
when, every load, the sums of every round and every gust, and whether the run is an
answer. New ones: joints that slide or give way, frames whose legs push apart, feet that
lift and come down again, houses on many legs, walls cast together, a round tower, the
great arch and the dam.

Where feet lift or slide, an answer can hang on the last digit. There fastcore.py runs
three times and must give the same bits. core.py runs with loads changed by a trillionth;
if it then disagrees with itself, the case is listed as torn and does not count as the
same. It is said on which side the fast tester is: on the kinder one it passes only if it
says itself that its run is no answer. That is so for one case now, row 7 of the leaning
blocks: 30 of 31 fall there, 0 here, and neither run is an answer.

`planted.py` puts 19 known faults into copies and asks whether `both.py` sees each.

`shaking.py` puts the weights of a part off by a thousandth, five times after one reading of
the city, and says whether it stands every time. A single run with verdict True is not
enough: row 7 gives 0 fallen and verdict True in 1 shaken run of 5, and falls in others.

`shaken.py` shakes the check cases nearest to a limit, and row 7, twenty times each, and
compares core.py and fastcore.py shake by shake: in the last digit, with the load moved
to the limit, and against a fastcore.py spoilt on purpose, which must show as kinder. On
22 December, with core.py 30b28315, 436 of 440 shakes were the same. Three were kinder,
none of them called an answer by fastcore.py, and one was harder.

Run core.py with VECLIB_MAXIMUM_THREADS=1. Without it Apple's solver gives other last
digits each time; THREADS=1 does not help.

`causes.py` ends itself above `most=` GB (16 if you say nothing), also while it reads
the city, and names the line it was in. Its head says whether the run is an answer: `NO
VERDICT` names each building whose feet find no rest in a gust, with the wind, and each
foot sunk into the ground. It then ends with 3. Feet that slide are counted too.

It also ends itself once more than 1,500 blocks are down (`stop=N`, 0 for never), or at
once when you put an empty file `stop` into OUT, and writes its table all the same. Such
a run is NO VERDICT. Gusts are looked at only once everything else has come to rest, so
causes that only a gust brings out can be missing; the head says so. `OUT/rounds.jsonl`
gets a line each round while it runs: the blocks that fell, why and where, and the
joints that broke.

Beside the table it writes `feet.txt` (and `feet.json`): every foot that only rests, its
sideways push over its weight, and the wind that does it. `slide.py` says how to read it.

A part cut out with `parts=` must hold all it leans on. If not, `causes.py` and
`pushes.py` name what is missing and stop before the run, without a table. `open=1`
lets `causes.py` go on, for a look only. `near=` warns and goes on.

Tests which parts of a city stand and which fall. A city is a list of pieces
(houses, slabs, stairs, columns, cables, ground) in JSON. The answer says what
falls, when and why, and how hard everything else works. It is the fast version
of an older Python tester. macOS on Apple silicon,
C++, nothing to install but the Xcode command line tools.

```
./build.sh
./stand check city.json --report out.json
./stand blast city.json --at x,y,z --radius 8
./stand path  city.json piece-id
```

It runs at background priority on at most 4 threads (`--threads`,
`--foreground`) and ends with 0 if the city stands, 1 if something falls, 2 if
the input cannot be read. `./stand --help` lists the rest.

From Python, with the same input as a dict:

```python
import stand
r = stand.run(city, blast=((10, 4, 0), 8))
r.summary()['fell'], r.report(), r.near_miss, r.odd, r.err
```

An answer is kept in `~/Library/Caches/stand-collapse` under a hash of the
city, the question and the program, so asking again costs nothing. `--again`
works it out afresh. The last 60 answers are kept.

## The input

```json
{"name": "a deck", "base": -10, "wind": 1, "edge": 250,
 "pieces": [
  {"id": "rock", "kind": "ground", "mat": "rock",
   "foot": [0, -10, 0], "size": [100, 10, 100]},
  {"id": "leg", "kind": "column", "foot": [0, 0, 0], "size": [1, 8, 1]},
  {"id": "deck", "kind": "slab", "top": [0, 8.4, 0], "size": [4, 0.4, 4]}],
 "joints": [{"a": "deck", "b": "leg", "type": "fixed"}]}
```

Metres and kN, y up. `base` is the underside of the world, `wind` 1 a full
typhoon, `edge` half the width of the world.

- Upright pieces: `foot`, `top` or `mid` (middle of the underside, the top face
  or the whole), `size` [x, height, z], and `yaw` in degrees.
- Long pieces: `from`, `to` and `size` [width, depth]. The line is the middle of
  the top face. A cable has one size, its thickness. An arch also has a `rise`.
- Kinds: ground, foundation, column, wall, retaining, slab, beam, stair, bridge,
  truss, arch, cable, shell. A shell is a whole building, mostly air.
- If wanted: `mat`, `live` (kPa of people), `weight` (kN a cubic metre),
  `strength`, `cell` (biggest block), `anchor` (bolted to rock),
  `gust` [x, z] (its share of the wind this tool would put on it, 1 if left out).
- `"firm": true` on ground makes it immovable, to test part of a city alone.

Pieces join if they touch or are within 10 cm:

- same group, or no group: cast together
- different groups, one on the other: rests, and can lift, slide and tip
- different groups, side by side: not joined
- bridge, truss, stair: rests on bearings, pinned where an end meets a side
- `joints` says otherwise: fixed, pin, rest, none or anchor

To hang one thing from another you must say fixed or pin. `build.py` helps to
write cities, and `cases.py` and `known.py` are full of small ones.

## How it works

Every piece is cut into stiff blocks joined by springs. Each round finds the
push in every joint under weight and wind, breaks what is over its limit, drops
what has no way to the ground, lands the rubble, and goes round again until
nothing moves. Limits: crushing, tearing, sliding, bending, buckling, tipping,
swaying over, sagging more than a metre.

What makes it light:

- The ground does not move, so buildings that meet only at the ground are
  separate sums. Each is solved again only if something in it changed.
- Limits are looked at again only where the loads changed.
- One thread a structure. Apple's solver takes every core it can, and burns
  about twice the time to finish a third sooner.
- Everything is in one compiled program, with no Python in the rounds.

Tried and dropped, because they cost more than they saved: solving step by step
with coarser copies of the city (did not settle), and correcting the last exact
solve instead of making a new one (7 to 20 steps where 1 or 2 would pay).

## Against the old tester

CPU seconds, wall seconds and peak memory on an 18-core M5 Pro. The old tester
had 12 threads, or 4 for the new city. The new one had 4.

| City                      | Old                    | New                    |
|---------------------------|------------------------|------------------------|
| 64 frames, one blown up   | 21.5 s, 10.7 s, 0.4 GB | 1.1 s, 0.7 s, 0.2 GB   |
| Whole game city, plain rc | 89.5 s, 12.7 s, 2.4 GB | 24.0 s, 24.3 s, 2.1 GB |
| Whole game city, strong   | 334 s, 67 s, 1.9 GB    | 141 s, 147 s, 1.7 GB   |
| New city, all 36,339      | 129 s, 65 s            | 62 s, 29 s             |

- A city of separate buildings with one damaged took 20 times less work,
  because only the damaged one is solved again.
- The present game city is one lump of 67,000 blocks, and there the new tester
  does no less work. It costs less because it uses one thread a structure. Held
  to 4 threads, the old one took 37.1 s and 13.0 s on the plain rc city. The new
  one takes longer by the clock on such a lump.
- An unchanged city is answered from the cache, for nothing.

The answers:

- 65 small cities (planted junk and sound twins, blown-up towers, blocks and
  streets, 36 frames): the same blocks fall in the same rounds, loads within
  0.7 per cent.
- Whole game city, plain rc: the same blocks fall (all of them), first loads the
  same to 0.01 per cent.
- New city, four parts alone (lantern, well, prow, dam): the same blocks, the
  same loads.
- **Cities of many loose structures differ.** The old tester solves the whole
  city as one. If one piece anywhere sways over, it leaves out the extra load of
  leaning for every building, and a deck turning on its edge delays the sums of
  all the others. The new tester judges each structure by itself. That is right:
  buildings that do not touch should not affect each other. `--together` copies
  the old way, and with it the first three below match block for block. In the
  last, 6 pieces (17 blocks, all under `land.well`) still differ, unexplained.

  | Blocks that fall         | Old    | New    |
  |--------------------------|--------|--------|
  | 64 frames, one blown up  | 1,195  | 1,196  |
  | New city, upper          | 4,724  | 4,966  |
  | New city, lower          | 6,663  | 6,629  |
  | New city, all            | 12,511 | 10,997 |

- Whole game city, strong: the same 9,233 of 69,202 blocks fall within 60
  rounds, 15 of them in another round, first loads the same to 0.01 per cent.
  Rubble falling exactly on the line between two blocks goes to the same one as
  in the old tester. Before that was so, 795 blocks differed.

## What is left

- Explain those 6 pieces: `python realcity.py +together all` in the work folder.
- A lump of tens of thousands of blocks still takes an exact solve of the whole
  lump every round, about 1 CPU second each. Nothing tried made that cheaper.
  Fewer, bigger pieces would.
- The strong game city is still moving after 60 rounds in both testers. Longer
  runs have not been compared.
- Films were tried on one small tower only.

## Should designers switch now?

Yes, through `stand.py`. On the whole new city expect about 12 per cent fewer
fallen blocks than the old tester gives, for the reason above. Until the 6 pieces
are explained, run the old one once more before a final verdict on that city.

## Checks

```
python check.py          every check, about 10 s; needs numpy
python check.py stair    only those with "stair" in the name
```

It plants junk that must fall, each beside a sound twin that must stand: houses
stepping out past their foot, decks on sticks or on one edge, floating blocks,
rings of decks that hold up only each other. Then it compares seven results
with sums done by hand, blows holes in towers, and tests the program itself.

## Pictures

```
./stand blast city.json --at 10,4,0 --state run.bin
python film.py city.json run.bin out.jpg --load
RAPIER=node_modules/@dimforge/rapier3d-compat \
  python film.py city.json run.bin out.mp4 --blast 10,4,0,8
```

Only drawn on request. A film costs far more than the test itself.

## What it cannot do

- It is a check for game design, not engineering. Nothing here says a real
  building is safe.
- No earthquakes, fire, water or slow settling. Wind is a steady push from four
  sides.
- Blocks are stiff and only their joints give, so a thin plate is as good as its
  blocks are small. `cell` on a piece sets their size.
- Falling is judged by loads, not by motion. Rubble lands straight below, or to
  one side of what tips. The films move the pieces, but decide nothing.
- `--coarse 2` cuts shells into bigger blocks. It is quicker and rougher: use it
  to look for trouble, not to pass a city. It cannot merge pieces, so a city
  already made of small cubes gains nothing.
- Close to a limit a hair's difference decides. Rubble that falls exactly on the
  line between two blocks goes to one of them by a fixed but arbitrary rule, and
  in a long collapse that can change which pieces go in the end.
- It stops after 60 rounds (`--rounds`), and says so if things still moved.

## What falls first, and is it real

- `python causes.py ALL_FOLDER OUT` lists the first causes of every fall in a city, by building, and what became of each since the run before. `WIND=0` before it leaves the wind out: what falls then is certain. Use one OUT for each setting.
- `python lines.py ALL_FOLDER OUT [fine=1]` reads whole cuts through walls, columns and beams at the first loads. `python lines.py` alone checks it against sums by hand.
- `python blocksizes.py` shows how the tester's verdict on simple walls changes with the size of the blocks. Right is 100% of the sum by hand; a plain wall comes down at 100, 60, 51 and 43% of it in blocks of 6, 3, 2 and 1 m.

A whole line changes no verdict. Over 100% the overload is real. Under it the overload is a peak in one place; that puts the fall in doubt, and never says that the piece stands.
The ten traps of such a sum are listed at the top of `lines.py`, each with what was done about it. Not covered: a cut close under a point load, and bending out of a wall's face where blocks are longer than four thicknesses. Feet that lift in a gust or under a one-sided crowd are read again from core.py's own gust sums. Under a wall on a thin slab the pressure is read over a short stretch, but never shorter than a block.
Beside an opening the words "piers stand by themselves here" mean: each pier is read alone, and up to 20% over 100 may be no more than uneven sharing. Don't thicken a wall for that.
Not judged at all: floors on columns, footings, walls whose openings don't stand over each other, whole buildings, brick, stone, rock, pins, rests, bolts, buckling and punching.

## Proposal: let sound concrete share its load (`borrow.py`, not proved, loaded by nothing)

core.py breaks a wall joint by joint, so small blocks bring down sound walls. `borrow.py` asks instead whether any spread of forces balances every block and overloads no joint and no block. If it finds one and the check at the end agrees, the piece holds.
It is asked only about peaks: where a whole line through the piece (`lines.py`) is over 100%, or the piece has already lost a block or a joint, core.py's answer stays. Shear does not stretch, so a stiff pier that is too weak is not saved by the ones beside it, and the free middle of a long beam does not save its end.
Only concrete with bars and steel, cast together, may share. Brick, stone, timber, rock, pins, rests and walls that only touch never do: `python borrow.py leave` checks that not one figure of theirs changes.
It won't save what is drawn wrong. In the joined city of 22 December without wind, none of the 224 first causes was only a peak: 50 had a whole line over 100%, and 174 can't be judged by a line.
`python borrow.py` runs the sums by hand, among them walls that must fall though the average looks fine; `python borrow.py sets` runs all test cities with and without it, and says how often it was asked: 47 times in 366 cities, so the sums by hand are the real proof. `python borrow.py suite` runs the repaired tester's own checks with it.
It stays on the safe side, and where it is stricter than the sum by hand there is a reason: under a wide joint the pressure runs in a straight line from edge to edge, so the shear up the middle of a short pier peaks at 1.5 times the mean (doorways, wide openings); and right over a post the slab's own cut is judged as well as the punching ring (floor in 1 m blocks, 76%).

## Is the leaning load counted? (`leaning.py`)

What leans gets extra load from its own weight. Since 65e525fe core.py judges
each connected building by itself. A building that is going over, or that swings
back harder each time, is judged without that load, and its blocks are marked in
`r.unleaned`. `causes.py` prints how many standing blocks are marked, by owner:
those are not proved to stand. `python leaning.py check` puts a mast beside a
hung weight: it must fall as it does alone.

## Cause or victim? (`causes.py`, `pushes.py`)

The table has two columns for time: the round in which a piece was first past its
limit, and the round in which it fell. A cause is a piece that was past its limit
and on which nothing had fallen before it fell itself. A joint that tore before
anything hit it stays a cause, also if its piece falls later. What was weak but had
something fall on it first is listed apart, with what fell on it and when. Tables
from before 22 December, 10:30, lack this: they called whole streets causes that a
bridge had fallen on.

What starts to fall after the city first came to rest goes in a gust, and the
table says so. With `stop=` a run ends itself past so many blocks down and still
writes its table; its head says that causes by gusts can be missing.
`python causes.py check` drops a mast on a table, which must come out as the
victim. The head of each table gives the blocks before and after each rest, and
before and after the largest single round.

Each run keeps the forces of its first sum in OUT/pushes.npz.
`python pushes.py show OUT PIECE` prints weight, wind, neighbours and every joint
of a piece; `compare` sets two runs side by side, say a part alone and the city.

## A group alone, but with the city's wind (`citywind.py`)

Alone, a group gets its wind by its own outline. In the city a neighbour within 3 m
shelters its outer rows, and then more is left for the inner ones. A whole building
gets no more, but single pieces do, up to seven times as much. So "stands alone" is
said only of a run with the city's wind:

    python citywind.py ALL_FOLDER STORM_FOLDER 'PARTS' ['PARTS' ...]

core.py itself runs each group twice, with its own wind and with the city's. The
forces come from the pushes.npz of a storm run of the same city. `file` writes them
out for other scripts, and `onto()` puts them on a group that is already cut. What
leans on a group and what falls on it is still missing.

## Feet over a cliff (`cliffs.py`)

The tester leaves out the rock under the part of a foot that is over air and
takes the rest as firm. It does not know that a rock edge can break away.
`python cliffs.py ALL_FOLDER [OUT.json] [storm=RUN]` lists every foot on rock
with a part over air, and every foot too near an edge for its load. It needs no
tester: 360 MB, one to three minutes for a whole city. It finds the west feet of
the high bridges as they were in 37b419c1, a third over air. Too near is a foot
whose slice of rock would need to hold together with more than 0.5 MPa. That
figure is taken for sound granite, not measured; the head of the file says how.

On every new join: `before=` the last city's JSON gives what is new, worse and
gone since then. The list "mend before the district opens" follows the
coordinator's rule: more than a third over air, or more than 1 MPa.

## The rock round the main tower's shaft (`ring.py`)

`cliffs.py` takes each foot as if it stood at a straight cliff. Round a closed
shaft the rock also holds as a ring. `python ring.py` works out the shaft as a
body of rotation, once by hand, once firm and once with rock that may yield, and
gives the same for a straight cliff beside it. `ring.py check` holds it against
closed solutions.

`causes.py` also writes three tables (`strikes.py`):

- `strikes.tsv`: which building comes down on which, and what was hit there.
- `torn.tsv`: joints that broke though both sides still stand, by district. Where
  nothing fell this means "stands, but weak". core.py's own report leaves them
  out, because it only reads joints that still hold at the end.
- `first85.tsv`: every piece over 85% in the first sum, by district. That is the
  bar for the Red Door and its neighbours.

## Stars in a joint's name (`stars.py`)

core.py can't read `floor2.one on d.block.6.b.*`: the line does nothing, and the
contact counts as cast. `teststand.py` writes such lines and works them out in
`touching()`; whoever skips that gets a stiffer building than drawn. Before every
storm on a file: `python stars.py FILE.json`, which ends with an error if there is
one. In a program: `import stars; stars.guard(core)`. `causes.py` has it.

## The rock round the shaft in three dimensions (`ring3.py`)

ring.py's sum with the supper hall on one side only. NO RESULT FOR THE TOWER YET.
Coarse blocks make the rock look stronger: a wall 20 m high needs 41 kPa in blocks
of 2.5 m, 50 in 1.25 m, 59 drawn on to none; the textbook says 57. So always run
two sizes (`fine=1` and `fine=1.5`) and draw the line on.
