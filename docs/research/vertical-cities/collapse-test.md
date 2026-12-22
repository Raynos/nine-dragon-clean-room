# Collapse test: does the city stand, and what falls if you blow a hole in it

A small offline tool. You give it a city as a list of structural pieces. It
follows the load of every piece down to the ground, drops what fails, passes
the load on, and repeats until things are still. It can also blow a hole and
show what comes down.

**This is a game-design check, not engineering.** It catches things that float,
hang from nothing, span too far, tip, slide, sway, buckle or crush. It must
never be used for a real building.

Every figure below is marked **S** (sourced, linked), **D** (derived from
sourced figures or read off the tool) or **J** (my judgement).

**This is the repaired tool.** A reviewer built 47 small cities to fool the
first version, and 35 of them did. All 47 are now part of its own tests, with
every fault fixed. [The list is below](#what-was-wrong-and-what-changed).
Every figure here was measured again with the repaired tool unless it says
otherwise. Older copies, and the faster C++ version, still have the faults: do
not trust a "stands" from those.

## What it says about the present city

I read the game's own lists of streets, building mass, piers and hangers and
turned them into pieces. I was kind: everything that touches counts as cast
together in one pour.

| Question | Answer |
|---|---|
| Decks and stairs that touch anything solid | 38 of 341 |
| Decks touching nothing solid, over 2 m from a building | 272 of 341 |
| Street blocks that fall, if no building could move | 1,777 of 1,877 |
| Building mass that does not go straight down to the ground | 8% |
| Furthest any bay sits out sideways | 100 m |

- **The streets hold up only each other.** All 341 decks and stairs form one
  web. The building mass is deliberately kept 2 m or more clear of every
  playable floor, so almost nothing under the web takes its load.
- **Tying them to the walls would not save them.** I then pretended every
  building was immovable and gave each deck a free bracket to anything near it.
  Reaching 3.5 m, 332 of 341 decks still lose pieces. Reaching 6 m, 291 do.
  A bracket at one edge does not carry a wide, thin deck.
- **The buildings creep sideways.** Each 5 m bay sticks out at most one bay past
  the bay below, but the steps add up. Near the top, the worst bays stand 100 m
  to the side of anything that goes straight down.
- **The block is too heavy for ordinary flats.** Built as normal concrete flats
  its worst foot carries 181% of what breaks it, the average foot 124%, and 99%
  of the block comes down. Built as a megastructure most of it stands: 2.6%
  breaks off over 94 rounds, then it settles. Its worst foot starts at 97%.

**What this misses.** About a dozen places in the game draw their own supports
by hand: the station shed, the main bridge, the stair landings, the platform
canopies. Those are not in the lists I read, and some do land on a wall. I did
not trace them one by one, so a few decks are better held than this says. The
free 6 m brackets above are my allowance for them. The high kite scaffold is
left out.

## How to use it

The tool lives outside the repo, in the planning scratch folder
`design-big/collapse/`. It needs Python with numpy, scipy and pillow, a C
compiler, ffmpeg, and node with Rapier for films. The solver uses Apple's
Accelerate library, so it runs on macOS only.

```
python collapse.py check city.json
python collapse.py blast city.json --at 10,4,0 --radius 8 --film out.mp4
python collapse.py path  city.json some-piece
python collapse.py check city.json --still out.jpg --load
python collapse.py format
python test_collapse.py        all the tests, a few seconds
python fooled.py some_case     one of the reviewer's cities
python sweep.py                the same cities drawn many other ways
```

- `check` says what falls, why, which pieces work too hard, and which pieces
  are a hand's width short of touching (nearly always a drawing slip).
- `path` follows one piece's weight down: piece, load, next piece, ground.
- `--load` colours by load: green easy, red breaking, purple no way down.
- `check` ends with code 0 if all stands, 1 if something falls, 2 if it ran out
  of rounds while things were still falling. It then says "still coming down, at
  least", because the share it prints is not the end. `--rounds` allows more
  than the usual 500.
- `--sudden`, `--after-wind` and `--after-crowd` change the blast settings
  explained [further down](#how-it-decides).
- `examples/` holds 28 small cities to copy from, 14 bad and 14 good, plus the
  tea house below.
- `build.py` has helpers: `rock`, `house`, `deck`, `pier`, `add`, `join`.

Read the result like this:

- **Nothing falls** is the least you can ask.
- **Nothing over 60%, and no joint broke on the way**, is a sound design.
- Between 60% and 100% it stands, with nothing to spare.
- Sound is not the same as blast proof. Run `blast` at every main support too.
- Read the warnings. Two pieces drawn in the same place, a bolt into soil and a
  joint that does not touch are all reported.

## The input format

Metres, kilonewtons. y is up, x east, z south, as in the game.

```json
{ "name": "tea house on a cliff", "base": -10, "wind": 1, "edge": 250,
  "pieces": [
    {"id": "rock", "kind": "ground", "mat": "rock",
     "foot": [0, -10, 0], "size": [80, 10, 80]},
    {"id": "pad", "kind": "foundation", "group": "tea",
     "foot": [0, 0, 0], "size": [11, 1, 11]},
    {"id": "house", "kind": "shell", "mat": "rc", "group": "tea",
     "foot": [0, 1, 0], "size": [10, 12, 10]},
    {"id": "way", "kind": "bridge",
     "from": [5, 7, 0], "to": [17, 7, 0], "size": [3, 0.5]},
    {"id": "far", "kind": "wall", "mat": "rc",
     "foot": [17, 0, 0], "size": [1.5, 6.5, 4]}
  ],
  "joints": [] }
```

**The city.** `base` is the underside of the world. `wind` 1 is a full Hong Kong
typhoon, 0 is still air. `edge` is half the width of the world: ground cut off
there is not a cliff.

**Where a piece is.** Upright pieces give `foot` (middle of the underside),
`top` (middle of the top face) or `mid` (centre), with `size` as
[x, height, z] and an optional `yaw` in degrees. Long pieces give `from` and
`to`, with `size` as [width, depth]. For beams, stairs, bridges and trusses
that line runs along the **top face**, so give the walking height. For cables
and arches it runs along the centre.

**Optional.**

| Name | What it does |
|---|---|
| `mat`, `group` | material; what it is cast together with |
| `live` | crowd, kPa |
| `street` | one name for every deck and house of a street |
| `weight` | kN/m3, instead of the material's own |
| `strength` | 1 is normal. On a building, 2 is twice the walls |
| `cell` | largest block it is cut into, m |
| `anchor` | true: bolted to rock. Soil cannot hold a bolt |
| `firm` | true, on ground: pretend it cannot move |
| `links` | true, on a slab: shear bars round its columns |
| `plate` | side of the end plates of a cable, m |
| `drag` | wind shape: 1.3 box, 1.0 well rounded, 0.75 round |
| `rise`, `parts` | for arches: height, and number of stones |

| Kind | Material (first is default) | Use for |
|---|---|---|
| ground | rock, rock_strong, rock_weak, soil, fill | hills, terraces |
| foundation | rc | pads, rafts, deep caissons |
| column | rc, rc_old, steel, brick, stone, timber | legs, stilts |
| wall | same as column | bearing walls, piers |
| retaining | same as column | holding back soil or fill |
| slab | same as column | decks, floors, plazas |
| beam | same as column | beams, brackets, ties |
| stair | same as column | stairs and ramps |
| bridge | box, or any above | bridges |
| truss | lattice | long bridges, ties between towers |
| arch | rc, stone, brick | arches |
| cable | strand | stays from tower to deck |
| shell | rc, rc_old, mega, steel, brick, timber | whole buildings |

A **shell** is a whole building as one lump, mostly air. `rc_old` is
walled-city concrete. `mega` is a building with big cores and giant columns.

**What counts as the earth.** Rock that goes straight down to `base`, and is no
more than twice as tall as it is wide, never moves. Any other rock (a shelf, a
bridge, a needle, a plate lying on soil) is cut into blocks and must carry
itself.

**So mark stand-in rock as firm.** If you test one district and draw thin posts
of rock under its feet to stand for the hill, give them `"firm": true`.
Otherwise the tool judges them as needles and they snap.

**How pieces join, unless you say otherwise.** They must touch: 0.02 m apart at
most.

| Two pieces | What happens |
|---|---|
| same `group`, or no group | cast together, carries bend |
| different groups, one on the other | rests: can lift, slide and tip |
| a deck let 0.1 m or more into a wall | held in its pocket, not stiff |
| different groups, side by side | **not joined** |
| bridge, truss or stair on something | pinned bearing |
| bridge, truss or stair into a side | pinned, slips out if pulled |
| anything on ground | rests, unless `anchor` |

- A group name joins nothing by itself. Two pieces that share one but do not
  touch are two structures.
- A bridge end pulled off its pins slides in its pocket until it is out, then
  drops. One that only butts the wall drops at once.
- A building about to go over may lean on a neighbour that touches it.

Say otherwise with `{"a": "x", "b": "y", "type": "fixed"}`. Types are `fixed`,
`pin`, `rest`, `none` and `anchor`. A joint you name reaches 0.10 m. **To hang
something you must say so.** A lamp drawn touching the underside of a bridge
falls.

### A street half full

Give every deck and house of one street or bridge the same `street` name. The
crowd then also stands on one half of its length, on one side, in the middle
third alone, and at both ends alone. Only pieces with a `live` of their own can
empty. A house has none: its people are in its weight. So it counts as always
full, and the tester says so. To let them leave, take them out of the weight:

- `live` = 2 kPa for each 3 m floor in one layer. A piece of height H is cut
  into ceil(H / cell - 0.25) equal layers, at least one, and `live` counts once
  a layer.
- `weight` = what it was, less `live` divided by the height of that layer. For
  concrete in 6 m layers: `live` 4, and `weight` 4.3 in place of 5.0.

The 2 kPa a floor is judgement, not measured.

### Is it an answer

`summary()` ends with `verdict`. Nothing fallen proves something only when it is
true. It is false when one of these is not zero:

- `stopped`: things still moved after the last round.
- `norest`: buildings whose feet never settled in a gust. Nothing is dropped for
  them. The log names them and the wind that did it.
- `sunk`: feet that had lifted and end more than 5 mm inside what they stood on.
  A seam that opens on the way may close again, under weight alone and in a
  gust, and then it carries. So this should stay at zero.

A verdict also needs every gust sum of the last look to have come to rest.
`gusts_open` counts those that found no end on the way, out of `gusts`. Nothing
falls because of them. But when it isn't zero, the number of fallen isn't exact.

`skids` is not a fault. It counts feet that touch and slide in a gust, with no
more grip than the weight on them gives. Look at a building that leans on many.

`repeatable` says whether the same drawing gives the same answer every time.
With several threads Apple's solver rounds its last digit differently from run
to run, and a building on a knife's edge then has two answers. The tool asks
for one thread, but that only counts before numpy is loaded. So import `core`
first, or set `VECLIB_MAXIMUM_THREADS=1` in the shell.

### Feet that push sideways

A resting foot holds sideways with 0.6 of the weight on it, and no more. Each
foot is judged by itself, in weight, crowd and wind. What one lets go, the rest
of the frame must carry. So the two feet of an arch no longer cancel out.

What holds a foot, tried on one frame whose feet push too hard:

- `"anchor": true` on the pad, or a join of type `anchor`: bolted to rock.
- A beam or raft cast to both feet: it carries the pull, and is checked for it.
- `fixed` on rock: holds like cast concrete. Use `anchor`, so bolts are listed.
- Not `firm`: that only keeps the ground itself from moving.
- On soil or fill nothing holds, whatever the joint is called.

A dry seam between two pieces does the same: it slides and goes on pressing. It
used to count as sheared and was taken away for good.

### Walls side by side, and long blocks that bend

A block gets shorter under its load, and it bends. The joints along its sides
feel that. Before, blocks were stiff and all the give sat in the joints at their
ends. Two walls side by side then held each other up or tore each other apart,
depending on where their level joints were drawn.

Two thin walls 184 m high, one of them loaded, how far the top moves:

| Level joints | Blocks stiff | Now |
|---|---|---|
| at the same height | 791 mm | 792 mm |
| 5 m apart | 281 mm | 793 mm |

Such a pair goes over. With stiff blocks and uneven joints it stood.

- In long pieces uneven joints still read a little strict: up to a fifth more
  push across the seam with pieces of 23 m, 1% with pieces of 5.75 m.
- A post that shortens now pulls on the rails fixed to its side. Joints like
  that can read higher than before, and that is real.
- It takes longer: about 6 times the computing on a street of frames, 9 times on
  the great arch in small blocks. 62,000 blocks need 2.6 GB of memory.
- `squeeze` in the summary: the most steps a sum took, and how many sums had not
  settled. The second number must be 0.
- Still open: the dam with slightly shaken figures has no answer yet. And 9 of
  the 382 test cities lose fewer blocks than before, which is not yet proven
  right. Until then, lock nothing on this version alone.

## How it decides

1. **Cut.** Pieces become blocks: 6 m for buildings, slabs, walls and
   bridges, 8 m for foundations, columns and loose rock. A block may be a
   quarter bigger than that, so a raft up to 10 m wide is one block. Where
   blocks touch, the real contact patch becomes a spring. A block also stretches
   and bends evenly along each of its three axes. This is a coarse form
   of the [applied element method][aem] used for demolition studies.
2. **Solve.** All blocks at once, for weight, wind from the west, wind from the
   north, and a crowd on one side only. The wind is asked with the streets full
   and with them empty. Load finds its own paths. Things that
   only rest may lift. Cables go slack. Leaning adds to itself. If a foot lifts
   in one gust, that gust is solved again with the foot off the ground.
3. **Judge.** Every joint is compared with its limits, and so is a cut through
   every block along each of its long sides: crushed, pulled apart, sheared,
   bent, buckled, punched through. Every separate structure is checked for
   tipping, sliding and swaying over. Anything with no way down goes at once.
4. **Drop.** The worst in each neighbourhood goes first. Its rubble lands on
   whatever is below, hits harder the further it fell, and stays as load.
5. **Repeat** until nothing moves. What is joined to what, and what shelters
   what from the wind, is worked out afresh every round.

**Ground.** Fill pushes on whatever holds it with 0.3 of the weight really above
that depth, however it was drawn, plus the push of any building standing on it.
Fill on the heel of a wall holds the wall down. Loose ground needs a wall
wherever a face is over 1.5 m upright. A slope may be drawn in steps up to 3 m
tall if, overall, it is no steeper than 35 degrees in fill or 40 in soil.

**A blast** removes every block within half the radius and weakens the rest out
to the full radius. The load the lost pieces carried is then thrown on their
neighbours, multiplied because it arrives suddenly: by 1.5 in frames, by 2 in
buildings that stand on their walls (brick, timber, walled city). **From then on
only a third of the typhoon blows and half the crowd is there.** A third of the
wind is [Hong Kong's figure][conc] for exceptional loads (S, clause 2.3.1.5).
That clause also takes a third of the crowd. I kept half, as the [US
code][ufc] does.

The films move the fallen blocks with Rapier. Rapier never decides what falls.

## The limits

| Limit | Value | |
|---|---|---|
| Rock, allowable pressure | 5,000 kPa (10,000 to 3,000) | [S][found] |
| Dense soil | 300 kPa | [S][found] |
| Made ground (fill) | 100 kPa | J |
| Ground gives way | 3 x allowable | J |
| Steepest slope with no wall | 35 degrees fill, 40 soil | D |
| Side push of fill | 0.3 of its weight | D |
| Fill weight | 18 to 21 kN/m3; tool uses 20 | [S][geo] |
| Loose ground, upright cut | 1.5 m | [S][osha] |
| Bolts, in rock only | 1,000 kPa of the foot | J |
| Concrete crush, C40 | 0.67 fcu = 26.8 MPa | [S][conc] |
| Concrete, walled city | half of that | J |
| Shear in a slab with no links | 0.92 MPa at 0.4 m deep | [D][conc] |
| Column height / thickness | 60 at most | [S][conc] |
| Wall height / thickness, braced | 40 to 45 | [S][conc] |
| The same, unbraced | 30 | [S][conc] |
| Slab span / depth | 7 out, 20 simple, 26 through | [S][conc] |
| Concrete weight | 24.5 kN/m3 | [S][load] |
| Brick, steel | 21.7, 77 kN/m3 | [S][load] |
| Crowd on plazas, footbridges | 5 kPa | [S][load] |
| Homes, offices | 2 and 3 kPa | [S][load] |
| Wind at 50, 200, 500 m | 2.56, 3.20, 3.70 kPa | [S][wind] |
| Wind shape factor, box | 1.3 | J |
| The same, round, up to 6 widths tall | 0.75 | [S][wind] |
| Everything out of plumb | 0.5% of weight sideways | [S][steel] |
| Truss footbridge | 15 to 60 m | [S][foot] |
| Box girder footbridge | 20 to 60 m | [S][foot] |
| Cable-stayed footbridge | from 40 m | [S][foot] |
| Sudden loss, frames | 1.5 | J |
| Sudden loss, bearing walls | 2 | [S][ufc] |
| Wind left after a blast | 1/3 | [S][conc] |
| Crowd left after a blast | 1/2 | [S][ufc] |
| Give under falling rubble | 0.3 m | J |
| Pins in a bridge bearing | 300 kPa of the patch | J |
| Working limit | 60% of breaking | J |

What each material breaks at, in MPa. Concrete crush is S; the rest are J.
Concrete pieces are taken as having one per cent of steel bars.

| Material | Crush | Pull | Shear | kN/m3 |
|---|---|---|---|---|
| rc | 26.8 | 5 | 2 | 24.5 |
| rc_old | 13.4 | 2.5 | 1 | 24.5 |
| rock, when not the earth | 20 | 0.5 | 1 | 26 |
| steel section | 46 | 46 | 16 | 10 |
| brick | 5 | 0.1 | 0.3 | 21.7 |
| stone | 15 | 0.1 | 0.5 | 27 |
| timber | 20 | 14 | 2.5 | 6 |
| box (bridge deck) | 14 | 6.5 | 0.9 | 11 |
| lattice (truss) | 5 | 5 | 0.7 | 1.1 |
| shell rc | 1.6 | 0.3 | 0.13 | 5.0 |
| shell rc_old | 0.54 | 0.1 | 0.045 | 5.2 |
| shell mega | 4.3 | 0.9 | 0.33 | 6.5 |
| shell steel | 1.4 | 1.4 | 0.16 | 3.0 |
| shell brick | 0.6 | 0.012 | 0.036 | 6.5 |
| shell timber | 0.3 | 0.2 | 0.04 | 2.2 |

Hollow things are spread over their whole outline, so a shell looks weak and
light. That is right: most of it is air.

- **Rock and stone are lighter here than in the code.** The Hong Kong loads code
  gives granite [29 kN/m3][load] (S). I use 26 for rock and 27 for masonry (J).
- **Slabs are weaker in shear than beams.** The 2 MPa for `rc` is for beams and
  walls with links. A plain slab gets the concrete code's formula, clause
  6.1.5.7, without its safety factor: 1.04 MPa in a deck 0.3 m thick (D). That
  is what lets a thin column punch through a plaza. `links` doubles the
  strength, as the code allows in slabs over 0.2 m.
- The push and slopes of fill come from its friction angle, 35 to 42 degrees in
  the Hong Kong guide to retaining walls, table 8. That gives a push of 0.20 to
  0.27. I rounded up.
- The sudden loss factor for frames sits between the two values in the [US
  code][ufc], table 3-5: 2 for bearing walls, close to 1.1 for tough frames.
- Falling rubble hits at its weight times 1 + sqrt(1 + 2 x drop / 0.3 m), and
  never harder than it takes to crush the falling block (D from the drop, J for
  the 0.3 m).
- A small thing landing on a building presses on a floor edge or a column, so
  the patch under it may take more than the average, up to four times. A thing
  as wide as the building gets no such help.
- A flat building is 5 kN per cubic metre with 6% of its plan as concrete, so
  it breaks at 1,600 kPa (D from the material figures and J for the share).
  A megastructure is 16%, a walled-city block 4%.
- Height, span and thinness outside normal practice is reported as **odd**. It
  is never the reason something falls.

## Does it tell the truth

| Test | Checks | Right |
|---|---|---|
| `test_collapse.py`, all of it | 130 | 130 |
| in it: planted junk and sound twins | 28 | 28 |
| in it: the reviewer's 47 cities and 28 twins | 75 | 75 |
| in it: sums by hand and the rest | 27 | 27 |
| `sweep.py`, cities drawn other ways | 214 | 214 |

I repaired the tool against the reviewer's cities, so passing them proves less
than it looks. `sweep.py` is the better evidence: it turns the cities, thickens
them, moves the cutting grid and shifts the gaps, and the answer must not jump.
It also shows 12 more whose right answer nobody has worked out. **A new trick
may still fool it.** "Falls" is the safer word of the two.

**Planted junk, each with a sound twin.** Every bad one falls, every good one
stands, and what should survive next to it does.

| Must fall | Must stand |
|---|---|
| floating building | same building on the ground |
| stair hanging from one deck | stair landing on both, with a prop |
| 123 m bridge, no piers | same bridge on four piers |
| tower wider at the top | tower wider at the bottom |
| deck on one thin column | deck on sixteen columns |
| ring of decks holding each other | same ring on twelve legs |
| fill cut upright | fill behind a wall with a toe |
| one tower 9 m wide, 120 m tall | four of them tied every 20 m |
| stone arch on thin posts | arch seated in rock |
| slab 14 m out from a wall | balcony 2 m out |
| tower on made ground | tower on caissons to rock |
| stilt house on two poles | stilt house, braced, tied to rock |
| deck stayed from one side | deck stayed both sides |
| floating rock with a house | rock on rock |

**Against sums done by hand.**

| Sum | Difference |
|---|---|
| Push of a 90 m building on the ground | 0.0% |
| Bend in the middle of a 30 m bridge | -0.1% |
| Bend at the root of a 3 m balcony | 0.0% |
| Sideways thrust of a stone arch | 0.0% |
| Height at which a thin post buckles | +1.0% |
| Pull in a 45 degree stay | -2.3% |
| Height at which wind crushes a tower's toe | -1.4% |
| Height at which wind tips a tower | -8.4% |

The last one is cautious on purpose: the hand sum forgets that a leaning tower
also carries its weight off centre. Sliding agrees too. A timber crib that 6 m
of fill just pushes away reads 111%, and 111% by hand. A thicker one that holds
reads 62%, and 63% by hand.

## What was wrong, and what changed

All thirty faults the reviewer listed were real. "Before" is the old reading.
Over 100% means it falls.

| Fault, and the city that shows it | Before | Now |
|---|---|---|
| 1 rock never broke: 1 m plank over 200 m | 4% | falls |
| 1 rock needles 1 m wide, 300 m tall | 14% | falls |
| 2 rock shelves, each 19 m further out | 22% | falls |
| 3 a 10 cm rock skin hid soft ground | 22% | falls |
| 4 a deck in a pocket, by cutting grid | either | 28% |
| 5 a shared name hid a tipping tower | 46% | falls |
| 6 wind shelter outlived the neighbours | 30% | falls |
| 7 5 cm of concrete, called a foundation | 8% | falls |
| 8 solid concrete on one timber house | 75% | 292% |
| 9 raft in one block, edge pressure in wind | 53% | 134% |
| 10 fill in six layers pushed too little | 51% | 247% |
| 11 a house behind the wall pushed nothing | 48% | 170% |
| 12 a wall let into the fill felt no push | 6% | 259% |
| 13 loose faces hidden by a turn, a gap, steps | stood | falls |
| 14 bolts held in soil | 79% | falls |
| 15 a bridge end off its seat stayed up | stood | drops |
| 16 a bridge 0.22 m short was joined | stood | drops |
| 17 the crowd was never on one side | 60% | 101% |
| 18 a short strut could not buckle | stood | 187% |
| 19 a sound 13 cm strut was sheared | 160% | 68% |
| 20 punching through slabs | 80% | 173% |
| 21 the pull of a stay on its wall | 5% | 182% |
| 22 one post drawn four times | 49% | 129% |
| 23 lost to a block dropped 1 m, 100 m | same | 6%, 10% |
| 24 stopped at 60 rounds, called it done | 39% lost | 64% lost |
| 25 a 30 degree soil slope in 2 m steps | slumped | stands |
| 26 a tower shaped like Highcliff | 201% | 96% |
| 27 a wall with fill on its heel | fell | 33% |
| 27 a block leaning on a stout house | fell | 56% |
| 27 slabs with 9 cm of air at each end | stood | falls |

- **28, blast settings nobody was told about.** The old tool kept a fifth of the
  typhoon and half the crowd after a blast. It is now a third and a half, and
  written above.
- **29, slips in this document.** The number of checks, the block sizes, the
  weight of rock, the clause for losing a support and the limit for unbraced
  walls are put right.
- **30, one sudden-loss factor for all.** Brick, timber and walled-city
  buildings now get 2.

**Two of the tests lean on judgement.** The sheltered block of fault 6 was drawn
85 m tall. There it now reads 99% with or without neighbours, so my test draws
it 95 m tall, where a hand sum puts its weight 4.3 m off centre on a base only
4 m to either side. So on the reviewer's own files, untouched, the tool agrees
with 46 of the 47. And [Highcliff][high] stands with just 4% to spare. The real
one is 252 m tall, 20 times its width, and was finished in 2003 (S). I drew it
12.6 m wide (D), as a megastructure of double strength (J). The page does not
give its true base or structure.

## Three spots from the present game

**1. The streets in the canyon.** All 341 decks and stairs, with the building
mass around them. With the buildings held still, 1,777 of 1,877 blocks fall.
With them free to move, 1,782.

**2. The railway.** Tried three ways.

| Railway | Falls |
|---|---|
| On the present decks | 114 of 121 blocks |
| Same piers, solid ground under each | 105 of 121 blocks |
| Two-legged portals, two piers in the bend | 0 of 129 |

Its spans are fine: 9 to 25 m. The supports are not. Seven street piers stand
1.3 to 8.3 m to the side of the track on one 0.96 m post, and those posts bend
too far. So do the two 0.5 m hangers. The track also turns nearly 90 degrees on
a 23 m gap with nothing under the bend.

The version that stands has legs 0.9 x 1.1 m either side of the track, 6.8 m
apart, with a crossbeam 1.5 m deep. Straight piers are 1.9 m thick, the deck is
2.4 m wide, and two piers stand in the bend. It is **not yet sound**: one leg
and the track on it work at 73%. Next try: end each span on a pier, so no short
piece of track straddles one.

**3. The Square.** Simplified: the same 50 x 32 m deck, half a metre thick,
with a lower deck and stair, between two 90 m towers. As drawn it drops. Drawn
as the roof of a market hall, on 35 columns 0.8 m thick, it stands at 65% of
breaking. A blast among the columns costs 21 blocks, 0.3% of the volume.

The films of these spots were made with the first version. Only the figures
were done again.

## How big a city it takes

| City | Pieces | Check | Blast, until still |
|---|---|---|---|
| 484 frames, 20 floors | 100,103 | 1.9 s | 159 s, 42 rounds |
| 1,225 frames, 8 floors | 102,868 | 5.5 s | 71 s, 11 rounds |
| Present game, solids merged | 67,796 | 158 s, to the end | not run |
| Its mass alone, as flats | 67,326 | 19 s, 72 rounds | not run |

- The aim was 100,000 pieces in under a minute. **A sound city meets it, in
  seconds. A blast followed to the end does not.** Other heavy jobs were running
  throughout: the first check in the table took 7 s another time.
- A blast on one tower or one street of a few hundred pieces takes well under
  a second.
- A check of 100,000 pieces needs 3 GB.
- What costs is **solid** city, not many pieces. Drawn as 136,977 loose 5 m
  blocks, the present game needed 62 GB in the first version. I did not repeat
  that. Draw solid mass as big shells and it is cheap.
- Films are slower than the sums. Allow a minute or more each.

## What it cannot do

- **Bolts are taken at your word.** `anchor` holds a foot up to the strength of
  bolted rock, whether bolts are drawn or not. Keep a hand sum for each one.
- **Round walls of straight pieces: the wall itself.** Neighbours overlap at
  each corner. What stands or ends there is counted once, but the wedge is still
  part of both pieces: about thickness / (2 x outer radius) too much area and
  weight. Draw each piece as long as the middle of the wall, and it goes away.
- **A street nobody named.** Half a street full is only asked for decks and
  houses that carry the same `street`.
- **Small blocks in walls and beams.** A joint is judged alone, so a wall with
  a doorway can fall in 1 m blocks and stand in 3 m ones. Hold it against the
  whole line through the wall.
- Reinforcement, welds, cracks, fire, earthquakes, fatigue.
- **Water.** It ignores water behind walls and under feet. The [foundation
  code][found] halves the pressure soil may take when it is flooded (S). Give
  walls drains, and test wet soil at half strength.
- **Wind from the side, twisting or diagonal.** Hong Kong asks for the first two
  on tall buildings. The tool blows only from the west and the north, and has no
  dampers. Trust it least on slim towers.
- **How strong whole buildings are.** The shell figures are my judgement, with
  no source to test them against.
- **What a stay or a bolt can really hold.** That depends on details the format
  has no place for. The figures for plates and bolts are judgement.
- **Leaning cliffs.** Rock that leans out 1 m in 10 stands. At 2 m in 10 over
  100 m it falls at 111% or more, where a rough hand sum gives 35%. So the tool
  is stricter here than nature.
- Hanging main cables. Stays must be straight, tower to deck.
- Soil that flows or slides deep down. It checks faces, slopes and pressure
  under feet, nothing deeper.
- Rows of buildings that share load. A block may lean on its neighbour to save
  itself from going over, and that is all. Walled-city blocks propped each
  other. Tie them if you want that.
- Rooms. A shell is a lump. Cut big openings by drawing separate shells.
- Small bangs. A blast works on whole blocks of 6 m or so. For less, set
  `cell` to 3 on that building.
- Blast radii in kilos of explosive. I found no source I could open.
- Heaps of the right size. Fallen blocks stay whole in the films, but real
  buildings are mostly air and squash flatter.

## Take this

**Towers, free standing on rock, full typhoon wind (D, read off the tool).**
First figure keeps under 60%, second is where it comes down. The raft is 15%
wider than the tower and bolted to the rock.

| Width | Flats | Walled city | Megastructure |
|---|---|---|---|
| 10 m | 85 / 106 m | 44 / 61 m | 132 / 155 m |
| 15 m | 108 / 146 m | 48 / 71 m | 181 / 230 m |
| 20 m | 121 / 169 m | 52 / 78 m | 213 / 282 m |
| 30 m | 138 / 199 m | 54 / 84 m | 242 / 336 m |
| 40 m | 149 / 222 m | 56 / 89 m | 269 / 384 m |
| 60 m | 157 / 245 m | 56 / 91 m | 293 / 440 m |

Towers 30 m wide and more come out 4 to 13% lower than the first version said.

**Two ways to fill 500 m.** No plain shaft up to 60 m wide gets there at all.

- A stepped megastructure: 110 m wide for 120 m, 80 for 110, 55 for 110, 35 for
  90, 20 for the last 64. Stands at 60%, right on the limit.
- **A rock hill 200 m high** with a megastructure on it, 60, 40 then 25 m wide.
  Works at 55%. On a 300 m hill, ordinary flats 40 then 25 m wide reach 446 m at
  45%. The hill also gives you streets on real ground, as Chongqing has.

**Decks and stairs (D, carrying a 5 kPa crowd, under 60%).** Slabs with columns
8 m or more apart got thicker, now that columns can punch through.

| Piece | Size that works |
|---|---|
| Slab, columns 4 m apart | 0.15 m |
| Slab, columns 6 m apart | 0.20 m |
| Slab, columns 8 m apart | 0.40 m |
| Slab, columns 10 m apart | 0.65 m, or put beams under it |
| Balcony 1.5 m out | 0.20 m at the wall |
| Walkway 2 m out | 0.30 m |
| Walkway 3 m out | 0.60 m |
| Walkway 4 m out | 1.05 m, or put brackets under it |
| 16 legs, 6 m tall, 18 m deck | 0.30 m |
| 16 legs, 12 m tall | 0.40 m |
| 16 legs, 20 m tall | 0.60 m |
| 16 legs, 30 m tall | 0.90 m |

**Bridges, 4 m wide (D).**

| Span | Box deck | Truss |
|---|---|---|
| 8 m | 0.25 m | use a box |
| 12 m | 0.40 m | use a box |
| 18 m | 0.65 m | 1.2 m, rail height |
| 24 m | 0.95 m | 1.2 m |
| 36 m | 1.75 m | 1.3 m |
| 48 m | use a truss | 1.7 m |
| 60 m | use a truss | 2.2 m |
| 80 m | stays or an arch | 3.1 m |

**Rules that hold anywhere.**

- Every deck names what it stands on. If you cannot name it, it falls.
- Join decks to buildings on purpose. A 9 cm gap is a gap.
- Let bridge ends half a metre into the wall. An end that only butts a wall
  drops when a thin tower sways.
- Eight legs or more under anything tall.
- Sit bridges on two legs either side, never one leg to one side.
- Put a pier in every bend.
- Seat arches in rock or against a heavy building.
- Give every stay an end plate, 0.8 m square or so, and something stout to pull
  on.
- Give a wall that holds fill a heel under that fill, and keep houses back from
  its edge. An 8 m wall held with a 35 m house 3 m back, at 61%. With the house
  1 m back it fell, at 132%.
- Tie thin towers in fours, every 20 m, with ties as wide as the tower. Then
  count the four as one building: they will fall together.

## Don't take this

- A web of decks that touch only each other.
- Bays that each step out "just one more". Add the steps up.
- Rock drawn as a shelf, a needle or a bridge to hold a city up.
- Tall frames 6 m apart working near their limit. In a grid of 25 at 85 to 96%,
  one blast took a whole row of five. At 62% it took three, at 52% one.
- Four fat legs because they look strong.
- Towers tied so tightly that one drags the rest down.
- Railings, trusses or pipes drawn as if they hold something, when nothing
  joins at the end.

## If one main support is blown out

The Hong Kong concrete code asks this very question. Unless a support is
specially protected, take each column or wall away in turn, and [only a limited
part near it may fall][conc] (clauses 2.2.2.3 and 6.4.2). The British rule puts
a number on it: [15% of the floor or 100 m2][ada], whichever is less, and no
further than the next storeys.

A 24 m square tower, 50 m of flats on 14 m legs, one corner leg blown. The thick
slab over the legs has shear links.

| Legs | Leg | Load before | Lost |
|---|---|---|---|
| 4 | 3.2 m | 88% | **100%** |
| 8 | 2.4 m | 40% | 0.2% |
| 12 | 1.8 m | 39% | 0.1% |
| 16 | 1.6 m | 36% | 0.1% |

**Fatter legs do not fix it.** Four legs of 6 m start at a comfortable 51% and
the whole tower still goes. What saves a building is a second way down, not a
thicker first one. Without the links, the four 3.2 m legs punch through the slab
before anyone sets a charge.

Whole buildings, blast at a bottom corner:

| Building | 3 m | 6 m | 9 m | 15 m |
|---|---|---|---|---|
| Flats 30 m wide, 60 tall | 0.4% | 0.9% | 0.9% | 2.5% |
| Flats 16 m wide, 60 tall | 1.1% | 2.6% | 2.6% | **99%** |
| Walled city 36 wide, 42 tall | 2.7% | 0.9% | 5.9% | 20% |
| Brick 14 m wide, 15 tall | 6.9% | 8.7% | 33% | **96%** |

Blasts remove whole blocks, so read these to the nearest few percent. That is
why a small one can look worse than a middling one. The biggest blasts now cost
brick and walled-city buildings about twice what the first version said. The
harder sudden loss is not the main reason: with 1.5 instead of 2, only the 9 m
blast on the walled-city block comes out much lighter, at 0.9%.

- **Four thin towers tied together:** cut one at the foot and all four go. The
  ties that held them up drag them down.
- **Six houses in a street joined by bridges:** one house and the bridges on
  both sides of it go, 17% of the row. The bridges slip off their pins, so the
  other five stand.
- **A narrow tall building** can lose everything to a big enough blast at one
  corner. So give a district several paths down, and let bridges slip.

For the game this is good news. Wide, many-legged buildings lose a bite and
stay up. Things that come down whole are ones you chose to stand on four legs.

## Sources

- [Hong Kong foundation code 2017][found], table 2.1
- [Hong Kong concrete code 2013][conc], clauses 2.2.2.3, 2.3.1.4, 2.3.1.5,
  6.1.5.7, 6.2.1.1 and 6.4.2, tables 6.15 and 7.3
- [Hong Kong loads code 2011][load], tables of imposed loads and densities
- [Hong Kong wind code 2019][wind], equation 3-2 and the shape factors
- [Hong Kong steel code 2011][steel], clauses 2.5.8 and 6.3.2
- [Hong Kong Geoguide 1, retaining walls][geo], table 8
- [Approved Document A, England][ada], paragraph 5.1d and diagram 24
- [US progressive collapse code, UFC 4-023-03][ufc], table 3-5
- [US excavation rules, 1926.652][osha]
- [Steel footbridge spans][foot]
- [Highcliff, in a museum show on slim towers][high]
- [Applied element method][aem]

**Not found.** Blast distances by charge weight (the FEMA 427 file would not
open as a PDF). A sourced weight or strength per cubic metre for whole
buildings; mine is judgement, checked against one published concrete-volume
survey I could only see in summary. Highcliff's true base width and structure.
What stays and rock bolts can hold at their ends. A source for how strongly
walled-city blocks propped each other. Retaining-wall base widths.

[found]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf
[conc]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf
[load]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf
[wind]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/WindEffects2019e.pdf
[steel]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/SUOS2011.pdf
[geo]: https://www.cedd.gov.hk/filemanager/eng/content_106/eg1_20200601.pdf
[ada]: https://assets.publishing.service.gov.uk/media/5a80437640f0b623026927b2/BR_PDF_AD_A_2013.pdf
[ufc]: https://www.wbdg.org/FFC/DOD/UFC/ufc_4_023_03_2009_c4.pdf
[osha]: https://www.osha.gov/laws-regs/regulations/standardnumber/1926/1926.652
[foot]: https://steelconstruction.info/Design_of_steel_footbridges
[high]: https://old.skyscraper.org/EXHIBITIONS/SKY_HIGH/nw_16.php
[aem]: https://en.wikipedia.org/wiki/Applied_element_method
