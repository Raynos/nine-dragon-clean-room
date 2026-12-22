# Collapse test: does the city stand, and what falls if you blow a hole in it

A small offline tool. You give it a city as a list of structural pieces. It
follows the load of every piece down to the ground, drops what fails, passes
the load on, and repeats until things are still. It can also blow a hole and
show what comes down.

**This is a game-design check, not engineering.** It catches things that float,
hang from nothing, span too far, tip, sway or crush. It must never be used for
a real building.

Every figure below is marked **S** (sourced, linked), **D** (derived from
sourced figures or read off the tool) or **J** (my judgement).

## What it says about the present city

I read the game's own lists of streets, building mass, piers and hangers and
turned them into pieces. I was kind: everything that touches counts as cast
together in one pour.

| Question | Answer |
|---|---|
| Decks and stairs that touch anything solid | 40 of 341 |
| Decks touching nothing solid, over 2 m from a building | 270 of 341 |
| Street blocks that fall, if no building could move | 1,745 of 1,877 |
| Building mass that does not go straight down to the ground | 8% |
| Furthest any bay sits out sideways | 100 m |

- **The streets hold up only each other.** All 341 decks and stairs form one
  web. The building mass is deliberately kept 2 m or more clear of every
  playable floor, so almost nothing under the web takes its load.
- **Tying them to the walls would not save them.** I then pretended every
  building was immovable and gave each deck a free bracket to anything near it.
  Reaching 3.5 m, 323 of 341 decks still lose pieces. Reaching 6 m, 240 do.
  A bracket at one edge does not carry a wide, thin deck.
- **The buildings creep sideways.** Each 5 m bay sticks out at most one bay past
  the bay below, but the steps add up. Near the top, the worst bays stand 100 m
  to the side of anything that goes straight down.
- **The block is too heavy for ordinary flats.** Built as normal concrete flats
  it crushes its own feet and all of it comes down in four rounds. Built as a
  megastructure most of it stands: 2.7% breaks off over 74 rounds, then it
  settles. Its worst foot starts at 91% of breaking.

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
python test_collapse.py
```

- `check` says what falls, why, which pieces work too hard, and which pieces
  are a hand's width short of touching (nearly always a drawing slip).
- `path` follows one piece's weight down: piece, load, next piece, ground.
- `--load` colours by load: green easy, red breaking, purple no way down.
- `examples/` holds 28 small cities to copy from, 14 bad and 14 good, plus the
  tea house below.
- `build.py` has helpers: `rock`, `house`, `deck`, `pier`, `add`, `join`.

Read the result like this:

- **Nothing falls** is the least you can ask.
- **Nothing over 60%, and no joint broke on the way**, is a sound design.
- Between 60% and 100% it stands, with nothing to spare.
- Sound is not the same as blast proof. Run `blast` at every main support too.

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

**The city.** `base` is the underside of the world; ground that reaches it is
held by the earth. `wind` 1 is a full Hong Kong typhoon, 0 is still air. `edge`
is half the width of the world: ground cut off there is not a cliff.

**Where a piece is.** Upright pieces give `foot` (middle of the underside),
`top` (middle of the top face) or `mid` (centre), with `size` as
[x, height, z] and an optional `yaw` in degrees. Long pieces give `from` and
`to`, with `size` as [width, depth]. For beams, stairs, bridges and trusses
that line runs along the **top face**, so give the walking height. For cables
and arches it runs along the centre.

**Optional.** `mat`, `group`, `live` (crowd, kPa), `weight` (kN/m3), `strength`
(1 is normal), `cell` (largest block it is cut into, m), `rise` and `parts` for
arches, `anchor: true` for bolted to rock.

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

**How pieces join, unless you say otherwise.** They must touch, or come within
0.10 m.

| Two pieces | What happens |
|---|---|
| same `group`, or no group | cast together, carries bend |
| different groups, one on the other | rests: can lift and tip |
| different groups, side by side | **not joined** |
| bridge, truss or stair on something | pinned bearing |
| bridge, truss or stair into a side | pinned, slips out if pulled |
| anything on ground | rests, unless `anchor` |

Say otherwise with `{"a": "x", "b": "y", "type": "fixed"}`. Types are `fixed`,
`pin`, `rest`, `none` and `anchor`. **To hang something you must say so.** A
lamp drawn touching the underside of a bridge falls.

To test one district by itself, mark the ground or buildings round it as
`ground` pieces with `"firm": true`. They then never move.

## How it decides

1. **Cut.** Pieces become stiff blocks, 6 m or smaller. Where blocks touch, the
   real contact patch becomes a spring. This is a coarse form of the
   [applied element method][aem] used for demolition studies.
2. **Solve.** All blocks at once, for weight, wind from the west and wind from
   the north. The sum is exact, so load finds its own paths. Things that only
   rest may lift. Cables go slack. Leaning adds to itself.
3. **Judge.** Every joint and every block is compared with its limit: crushed,
   pulled apart, sheared, bent too far. Every building is checked for tipping
   and for swaying over. Anything with no way down goes at once.
4. **Drop.** The worst in each neighbourhood goes first. Its rubble lands on
   whatever is below, hits at twice its weight, and stays as load.
5. **Repeat** until nothing moves.

A **blast** removes every block within half the radius and weakens the rest out
to the full radius. The load the lost pieces carried is then thrown on their
neighbours at 1.5 times, because it arrives suddenly.

The films move the fallen blocks with Rapier. Rapier never decides what falls.

## The limits

| Limit | Value | |
|---|---|---|
| Rock, allowable pressure | 5,000 kPa (10,000 to 3,000) | [S][found] |
| Dense soil | 300 kPa | [S][found] |
| Made ground (fill) | 100 kPa | J |
| Ground gives way | 3 x allowable | J |
| Concrete crush, C40 | 0.67 fcu = 26.8 MPa | [S][conc] |
| Concrete, walled city | half of that | J |
| Column height / thickness | 60 at most | [S][conc] |
| Concrete wall height / thickness | 40 to 45 | [S][conc] |
| Slab span / depth | 7 out, 20 simple, 26 through | [S][conc] |
| Concrete weight | 24.5 kN/m3 | [S][load] |
| Brick, steel, granite | 21.7, 77, 29 kN/m3 | [S][load] |
| Fill weight | 18 to 21 kN/m3 | [S][geo] |
| Side push of fill | 0.3 of its weight | D |
| Crowd on plazas, footbridges | 5 kPa | [S][load] |
| Homes, offices | 2 and 3 kPa | [S][load] |
| Wind at 50, 200, 500 m | 2.56, 3.20, 3.70 kPa | [S][wind] |
| Shape factor for wind | 1.3 | J |
| Everything out of plumb | 0.5% of weight sideways | [S][steel] |
| Truss footbridge | 15 to 60 m | [S][foot] |
| Box girder footbridge | 20 to 60 m | [S][foot] |
| Cable-stayed footbridge | from 40 m | [S][foot] |
| Loose ground, upright cut | 1.5 m | [S][osha] |
| Sudden loss factor | 1.5 | J |
| Pins in a bridge bearing | 300 kPa of the patch | J |
| Working limit | 60% of breaking | J |

What each material breaks at, in MPa. Concrete crush is S; the rest are J, set
low on purpose. Concrete pieces are taken as having one per cent of steel bars.

| Material | Crush | Pull | Shear | kN/m3 |
|---|---|---|---|---|
| rc | 26.8 | 5 | 2 | 24.5 |
| rc_old | 13.4 | 2.5 | 1 | 24.5 |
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

Hollow things are spread over their whole outline, so a shell looks weak and
light. That is right: most of it is air.

- The fill push comes from its friction angle, 35 to 42 degrees in the same
  Hong Kong guide, which gives 0.20 to 0.27. I rounded up.
- The sudden loss factor sits between the [US progressive collapse
  code][ufc]'s values: 2 for bearing walls, close to 1.1 for tough frames.
- A flat building is 5 kN per cubic metre with 6% of its plan as concrete, so
  it breaks at 1,600 kPa (D from the material figures and J for the share).
  A megastructure is 16%, a walled-city block 4%.
- Height, span and thinness outside normal practice is reported as **odd**. It
  is never the reason something falls.

## Does it tell the truth

`test_collapse.py` runs 54 checks, all passing.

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
| Height at which wind tips a tower | -8.4% |

The last one is cautious on purpose: the hand sum forgets that a leaning tower
also carries its weight off centre.

## Three spots from the present game

**1. The streets in the canyon.** All 341 decks and stairs, with the building
mass around them. With the buildings held still, 1,745 of 1,877 blocks fall. In
the film, made slightly earlier with the buildings free to move, it is 1,761.
The web tears in the middle and drops into the canyon.

**2. The railway.** Tried three ways.

| Railway | Falls |
|---|---|
| On the present decks | 113 of 121 blocks |
| Same piers, solid ground under each | 76 of 121 blocks |
| Two-legged portals, two piers in the bend | 0 of 129 |

Its spans are fine: 9 to 25 m. The supports are not. Seven street piers stand
1.3 to 8.3 m to the side of the track on one 0.96 m post. Five of those posts
snap in the first round, and the two 0.5 m hangers fail after them.
The track also turns nearly 90 degrees on a 23 m gap with nothing under the
bend.

The version that stands has legs 0.9 x 1.1 m either side of the track, 6.8 m
apart, with a crossbeam 1.5 m deep. Straight piers are 1.9 m thick, the deck is
2.4 m wide, and two piers stand in the bend. It is **not yet sound**: it settles
at 70%, and two thin edges of bearing slip in a typhoon. Next try: end each
span on a pier, so no short piece of track straddles one.

**3. The Square.** Simplified: the same 50 x 32 m deck, half a metre thick,
with a lower deck and stair, between two 90 m towers. As drawn it drops. Drawn
as the roof of a market hall, on 35 columns 0.8 m thick, it stands at 65% of
breaking. A 14 m blast among the columns takes out 17 of 1,618 blocks, 0.2% of
the volume.

## How big a city it takes

| City | Pieces | Check | Blast, until still |
|---|---|---|---|
| 484 frames, 20 floors | 100,103 | 2.6 s | 140 s, 37 rounds |
| 1,225 frames, 8 floors | 102,868 | 2.2 s | 214 s, 14 rounds |
| Present game, solids merged | 67,796 | 4 s a round | not run |
| Present game, all 5 m blocks | 136,977 | 135 s a round | not run |

- The aim was 100,000 pieces in under a minute. **The check meets it easily, in
  two to three seconds. The blast does not, on a busy machine.** Other heavy
  jobs were running for the first two rows. An earlier version did the first
  blast in 36 s when there was less going on. I could not get a quiet machine
  to repeat it.
- A blast on one tower or one street of a few hundred pieces takes well under
  a second.
- The machine has 18 cores and 128 GB. 100,000 pieces need 5 GB.
- What costs is **solid** city, not many pieces. The last row needed 62 GB.
  Draw solid mass as one big shell and it is cheap.
- Films are slower than the sums. Allow a minute or more each.

## What it cannot do

- Reinforcement, welds, bolts, cracks, fire, water, earthquakes, fatigue.
- Hanging main cables. Stays must be straight, tower to deck.
- Soil that flows or slides deep down. It only checks upright faces and
  pressure under feet. Earth sitting on the heel of a wall is not counted, so
  make walls heavier or anchor them.
- Buildings that merely lean on each other. Walled-city blocks really did prop
  each other. Here you must tie them, or they stand alone.
- Rooms. A shell is a lump. Cut big openings by drawing separate shells.
- Small bangs. A blast works on whole blocks of up to 6 m. For less, set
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
| 10 m | 86 / 101 m | 44 / 61 m | 127 / 144 m |
| 15 m | 107 / 148 m | 52 / 74 m | 176 / 222 m |
| 20 m | 121 / 171 m | 55 / 82 m | 211 / 289 m |
| 30 m | 144 / 212 m | 60 / 91 m | 257 / 368 m |
| 40 m | 156 / 237 m | 61 / 96 m | 290 / 429 m |
| 60 m | 169 / 267 m | 64 / 101 m | 327 / 502 m |

**Two ways to fill 500 m.** No plain shaft up to 60 m wide gets there under 60%.

- A stepped megastructure: 110 m wide for 120 m, 80 for 110, 55 for 110, 35 for
  90, 20 for the last 64. Stands at 63%, a touch over the limit.
- **A rock hill 200 m high** with a megastructure on it, 60, 40 then 25 m wide.
  Works at 57%. On a 300 m hill, ordinary flats 40 then 25 m wide reach 446 m at
  38%. The hill also gives you streets on real ground, as Chongqing has.

**Decks and stairs (D, carrying a 5 kPa crowd, under 60%).**

| Piece | Size that works |
|---|---|
| Slab, columns 4 m apart | 0.15 m |
| Slab, columns 6 m apart | 0.20 m |
| Slab, columns 8 m apart | 0.35 m |
| Slab, columns 10 m apart | 0.45 m |
| Balcony 1.5 m out | 0.20 m at the wall |
| Walkway 2 m out | 0.30 m |
| Walkway 3 m out | 0.55 m |
| Walkway 4 m out | 0.85 m, or put brackets under it |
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
- Join decks to buildings on purpose. Anything over 0.1 m is a gap.
- Eight legs or more under anything tall.
- Sit bridges on two legs either side, never one leg to one side.
- Put a pier in every bend.
- Seat arches in rock or against a heavy building.
- Tie thin towers in fours, every 20 m, with ties as wide as the tower. Then
  count the four as one building: they will fall together.

## Don't take this

- A web of decks that touch only each other.
- Bays that each step out "just one more". Add the steps up.
- Tall frames 6 m apart working near their limit. At 96% one blast took three
  buildings in a row. Under 60% the same blast took one.
- Four fat legs because they look strong.
- Towers tied so tightly that one drags the rest down.
- Railings, trusses or pipes drawn as if they hold something, when nothing
  joins at the end.

## If one main support is blown out

The Hong Kong concrete code asks this very question. Unless a support is
specially protected, take each column or wall away in turn, and [only a limited
part near it may fall][conc] (clauses 2.1.4 and 6.4.2). The British rule puts a
number on it: [15% of the floor or 100 m2][ada], whichever is less, and no
further than the next storeys.

A 24 m square tower, 50 m of flats on 14 m legs, one corner leg blown:

| Legs | Leg | Load before | Lost |
|---|---|---|---|
| 4 | 3.2 m | 88% | **100%** |
| 8 | 2.4 m | 46% | 0.2% |
| 12 | 1.8 m | 50% | 0.1% |
| 16 | 1.6 m | 41% | 0.1% |

**Fatter legs do not fix it.** Four legs of 6 m start at a comfortable 51% and
the tower still loses 98%. What saves a building is a second way down, not a
thicker first one.

Whole buildings, blast at a bottom corner:

| Building | 3 m | 6 m | 9 m | 15 m |
|---|---|---|---|---|
| Flats 30 m wide, 60 tall | 0.4% | 0.9% | 0.9% | 2.7% |
| Flats 16 m wide, 60 tall | 1.1% | 2.6% | 2.6% | **100%** |
| Walled city 36 wide, 42 tall | 2.7% | 0.9% | 0.9% | 11% |
| Brick 14 m wide, 15 tall | 6.9% | 8.7% | 33% | 43% |

Blasts remove whole blocks, so read these to the nearest few percent. That is
why a small one can look worse than a middling one.

- **Four thin towers tied together:** cut one at the foot and all four go. The
  ties that held them up drag them down.
- **Six houses in a street joined by bridges:** one house and its own bridges
  go, 22% of the row. The bridges slip off their pins, so the rest stand.
- **A narrow tall building** can lose everything to a big enough blast at one
  corner. So give a district several paths down, and let bridges slip.

For the game this is good news. Wide, many-legged buildings lose a bite and
stay up. Things that come down whole are ones you chose to stand on four legs.

## Sources

- [Hong Kong foundation code 2017][found], table 2.1
- [Hong Kong concrete code 2013][conc], clauses 2.1.4, 2.3.1.4, 6.4, table 7.3
- [Hong Kong loads code 2011][load], tables of imposed loads and densities
- [Hong Kong wind code 2019][wind], equation 3-2
- [Hong Kong steel code 2011][steel], clauses 2.5.8 and 6.3.2
- [Hong Kong Geoguide 1, retaining walls][geo], table 8
- [Approved Document A, England][ada], paragraph 5.1d and diagram 24
- [US progressive collapse code, UFC 4-023-03][ufc], table 3-5
- [US excavation rules, 1926.652][osha]
- [Steel footbridge spans][foot]
- [Applied element method][aem]

**Not found.** Blast distances by charge weight (the FEMA 427 file would not
open as a PDF). A sourced weight per cubic metre for whole buildings; mine is
judgement, checked against one published concrete-volume survey I could only
see in summary. A source for how strongly walled-city blocks propped each
other. Retaining-wall base widths.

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
[aem]: https://en.wikipedia.org/wiki/Applied_element_method
