# What stands and what falls: structure for a city designer

How far things can span, stick out, lean and climb before a real one would come
down, and how real ones did come down. It is written so that a designer can draw
pieces that stand, and a program can reject pieces that would not.

**This is not engineering advice.** The numbers are rules of thumb for judging a
game map. They leave out most of what an engineer must check. Nothing real
should be built, altered or judged safe from this page.

**How to read the marks.** [S] sourced: I read it in the linked source.
[E] excerpt: I saw it only in a search result or a second-hand page, so treat it
as a lead. [D] derived: my arithmetic, with the inputs given. [J] judgement: my
opinion. Short codes such as [HKC] are links, listed at the end.

**What this adds.** [Kowloon structure](kowloon-structure.md) and
[Chongqing buildings](chongqing-buildings.md) cover those places.
[Destructible worlds](destructible-worlds.md) covers how games run a collapse.
This study supplies the real limits those three can be checked against. The code
figures come mostly from Hong Kong and Shenzhen, which build this kind of city.

## The ten most useful findings

1. **"Something is next to it" is not support.** A check that only asks whether
   a neighbour is held up will pass an upside-down staircase. Real rules follow
   the weight to the ground, then limit each piece on the way. So measure every
   overhang from the last column that reaches the ground, not from the storey
   below [J].
2. **A bare balcony slab stops at about 1.2 m.** Hong Kong's concrete code gives
   slab thicknesses only up to a 1.2 m reach, 175 mm thick. Past that it wants
   beams [S][HKC]. A whole upper floor hanging out more than 4 m makes a tall
   building officially "irregular" in Jiangsu's code [S][JS].
3. **Depth is what makes a span believable.** A beam is about 1/15 of its span
   [J]. A light roof truss is 1/10 to 1/15 [S][SCT], but a truss that carries
   homes must be deeper: about 1/8 under three storeys [D]. A 28 m bridge house
   therefore needs a truss one full storey deep. Thin slabs crossing wide gaps
   are what look fake.
4. **A 500 m stack of homes is the wrong idea; a hill with towers is right.**
   Shenzhen's tables stop at 280 m, for giant frames [S][SZT]. That is where
   the ready rules end, not where building ends: the same city has a 599 m
   tower [S][PA], designed as a one-off. A column under 150 storeys on an 8 m
   grid would be about 2.7 m square [D]. Let rock do most of the climbing and
   let towers of 10 to 60 storeys stand on it.
5. **One plain retaining wall is 6 to 12 m high, not 24 m.** Anchored walls go
   to 15 m a tier in Shenzhen's slope code [S][SZS]. A 24 m face should be rock
   that leans back, or two or three tiers with benches. The lowest tier has to
   be the strongest, because it also carries the ones above.
6. **A street on a roof weighs nearly as much as two floors of homes** [D].
   Crowds count for 5 kPa against 2 kPa in a flat [S][HKL], and paving and soil
   come on top. The building below must show it: closer columns, deeper beams.
7. **Towers may lean on each other only by strong, deliberate links.** In
   Chongqing the 300 m sky bridge on four towers rests on bearings. It stays
   put in wind and can *slide* up to about 450 mm in a big earthquake
   [S][RAF]. Tying it solidly was studied and dropped. A thin walkway braces
   nothing.
8. **Engineers already have a "blow out one support" test.** Britain's rule
   takes away one column or one length of wall at a time. The collapse may
   cover 15% of that storey or 100 m2, whichever is less, and may not pass the
   next storeys [S][ADA]. That is a ready-made pass mark for the game.
9. **What stops a collapse is a gap or a solid wall.** At Skyline Plaza it ran
   through a whole car park and stopped at a building that was structurally
   separate [S][SKY]. At Surfside it stopped at a concrete wall and where the
   floor tore free [S][SUR]. Put those lines in on purpose.
10. **The hill is a structure too.** At Po Shan Road in 1972 about 80,000 tons
    of hillside moved in 7 to 10 seconds and knocked a 13-storey block off its
    foundations [S][VAIL]. Holding walls matter more than any tower.

## 1. Limits for a game check

**Pass** means nobody needs to explain it. Between **Pass** and **Stop** it
needs its own drawing and a visible reason: a truss, a prop, a thick wall. Past
**Stop** the check fails. Where a source gives a limit, "Stop" uses it. The rest
is [J], based on the source named. **These are game limits, not safe limits.**

### Spans (distance between two real supports)

| Piece                 | Pass    | Stop  | Least depth  | From       |
|-----------------------|---------|-------|--------------|------------|
| Cast concrete floor   | 6 m     | 8 m   | span / 25    | [SC] S, J  |
| Stressed flat floor   | 10 m    | 14 m  | 0.2 to 0.5 m | [CQ] S     |
| Concrete beam         | 10 m    | 12 m  | span / 15    | [HKC], J   |
| Steel floor beam      | 12 m    | 18 m  | span / 15    | [SC], J    |
| Truss carrying homes  | 30 m    | 45 m  | span / 8     | D, J       |
| Truss, roof only      | 60 m    | 100 m | span / 10-15 | [SCT] S    |
| Brick or stone vault  | 8 m     | 37 m  | span / 12    | J, see 2   |
| Road bridge beams     | 25 m    | 45 m  | span / 20    | J          |
| Footbridge, beams     | 25 m    | 30 m  | span / 30    | [SCF] S    |
| Footbridge, truss     | 45 m    | 60 m  | about 3 m    | [SCF] S    |
| Rope footbridge       | 80 m    | 120 m | sag span/20  | [TBM] S    |

### Overhangs (from the last column line that reaches the ground)

| Piece                    | Pass   | Stop   | Needs           | From     |
|--------------------------|--------|--------|-----------------|----------|
| Balcony, bare slab       | 1.0 m  | 1.2 m  | 150 to 175 mm   | [HKC] S  |
| Balcony on beams         | 1.5 m  | 2.5 m  | beam reach / 7  | [HKC], J |
| Upper storeys over lane  | 1.5 m  | 4 m    | beams each floor| [JS], J  |
| Sky room on trusses      | 6 m    | 12 m   | storey-deep     | [JS], J  |
| Any overhang             | -      | half the bay behind |    | J        |
| Floor against one below  | 1.0 x  | 1.1 x wider |            | [JS] S   |

Jiangsu's code calls anything that sticks out more than 12 m a special case
that needs its own expert review [S][JS]. The "half the bay behind" rule is only
a balance check of mine. Hong Kong's code has a similar line, but it limits when
a drawing in the code may be used, not how far a building may stick out.

### Columns, walls and towers

| Piece                       | Pass       | Stop       | From         |
|-----------------------------|------------|------------|--------------|
| Column grid, homes          | 4 to 8 m   | 9 m        | J            |
| Column, held at both ends   | 15 : 1     | 60 : 1     | [HKC] S      |
| Concrete wall, held at top  | 15 : 1     | 40 : 1     | [HKC] S      |
| Concrete wall, free at top  | 4.5 : 1    | 13 : 1     | [HKC], D     |
| Brick house, 3 storeys      | 9 m high   | 12 m high  | [ADA] S      |
| Frame block, height : width | 4 : 1      | 7 : 1      | [SZT], J     |
| Tower with walls            | 6 : 1      | 8 : 1      | [SZT], J     |
| Tower with core and frame   | 7 : 1      | 12 : 1     | [SZT], J     |
| Lone landmark needle        | 12 : 1     | 20 : 1     | [SKM], J     |
| Frame block, height         | 50 m       | 70 m       | [SZT], J     |
| Tower with walls, height    | 120 m      | 150 m      | [SZT] S      |
| Core and frame, height      | 130 m      | 180 m      | [SZT] S      |
| Tube inside a tube, height  | 150 m      | 230 m      | [SZT] S      |
| Giant-frame tower, height   | 180 m      | 280 m      | [SZT] S      |

The ratios are height to thickness, or height to width. The code's own ratios
use an "effective" height. For a wall that is free at its top that is 2.2 times
the real height, so I divided by 2.2 [D].

Shenzhen's figures are for its own earthquake level (7 degrees). In the last
four rows "Pass" is its ordinary class of tower and "Stop" the taller class with
stricter rules. Kowloon's small towers come out at 5 to 7 : 1, and one only 4 m
wide at nearly 10 : 1, on frames alone [D, sizes in [Kowloon
structure](kowloon-structure.md) section 2, 2.8 m a storey]. I set the frame
"Stop" at 7 : 1. They had close neighbours, and nobody tested them.

### Ground, walls and slopes

| Piece                        | Pass     | Stop     | From           |
|------------------------------|----------|----------|----------------|
| Plain concrete or stone wall | 3 m      | 10 m     | [GG1], [SZS] S |
| Same, against rock           | 6 m      | 12 m     | [SZS] S        |
| L-shaped concrete wall       | 6 m      | 8 m      | [SZS], [GG1] S |
| Wall with rear ribs          | 8 m      | 10 m     | [SZS] S        |
| Anchored pile wall, one tier | 12 m     | 15 m     | [SZS] S        |
| Bolted face, broken rock     | 15 m     | 25 m     | [SZS] S, J     |
| Bolted face, good rock       | 25 m     | 40 m     | [SZS] S, J     |
| Bench between cut tiers      | 3 m wide | 1.5 m    | [HSM], [SZS] S |
| Old stone wall, height:base  | 4 : 1    | 6 : 1    | [KLL], J       |
| Bare earth slope             | 35 deg   | 45 deg   | [SZS], J       |
| Loose tipped fill            | 25 deg   | 30 deg   | [VAIL], J      |
| Sound rock over a hall       | full span| half span| [GG4], J       |
| Rock pillar between halls    | full span| half span| [GG4] S        |

Fill tipped at 34 degrees is the slope that *failed* and killed people (section
6), so the stop for fill has to sit below it.

### Moving between levels

| Piece                    | Limit                         | From      |
|--------------------------|-------------------------------|-----------|
| Steps in one flight      | 2 to 16                       | [HKFS] S  |
| Step size, homes         | 175 mm up, 225 mm deep        | [HKFS] S  |
| Step size, public places | 150 mm up, 280 mm deep        | [HKFS] S  |
| Rise per flight          | 2.8 m, or 2.4 m in public     | D         |
| Walking ramp             | 1 : 20, 1 : 12 at the worst   | [SCF] S   |
| Room height, clear       | 2.5 m                         | [APP5] S  |
| Covered walk, headroom   | 2.3 m, or 2.6 m if over 23 m  | [SDM] S   |
| Road, headroom           | 5.1 m; 5.5 m under footbridge | [SDM] S   |
| Railway, headroom        | 7.0 m                         | [SDM] S   |

### The five questions, in order

1. **Path.** From this piece, can the weight walk down through real pieces to
   rock, or to ground behind a wall? "Touching sideways" does not count unless
   the piece is a beam, slab, bracket or cable inside its limit.
2. **Reach.** Is every span and overhang on that path inside its limit?
3. **Size.** Is each column big enough for the storeys above it (section 3)?
4. **Shape.** Is the tower no thinner than its limit, and is its weight over its
   own base?
5. **Loss.** Take away each support, one at a time. Does the damage stay within
   15% of the storey or 100 m2, and within one storey above and below?

Question 5 is Britain's rule for large buildings [S][ADA]. American federal
guidance allowed about 170 m2 after losing an outside column and 330 m2 after an
inside one [S][N7396]. A support that fails question 5 is a **key element**. The
codes let you keep it if it can resist 34 kPa of side pressure [S][ADA][HKC]. In
the game, mark it, make it visibly massive, and let the explosives test show it.

A shed or an old tenement may fail question 5. It should then fall honestly.
Streets, squares and district walls may not.

## 2. Spans, one type at a time

**Slab.** Hong Kong's code sets span against working depth: 20 for one lone
span, 23 for an end span, 26 for an inner one, and only 7 for an overhang
[S][HKC]. So the same slab that crosses 5 m between beams reaches about 1.3 m
into the air [D, 5 x 7 / 26]. Over 10 m the code tightens further. In plain
terms: 200 to 250 mm for 5 m, 250 mm for 6 m, 320 mm for 8 m [D, span / 25,
rounded up]. A British chart puts plain flat slabs at spans of about 6 to 8 m
[S][SC]. I did not find a readable table of economic depths for ordinary slabs.

For slabs with stretched steel inside, there is a table [S][CQ]:

| Span | Homes, 2.5 kPa | Crowd, 5 kPa | Heavy, 10 kPa |
|------|----------------|--------------|---------------|
| 6 m  | 200 mm         | 200 mm       | 200 mm        |
| 8 m  | 215 mm         | 240 mm       | 310 mm        |
| 10 m | 275 mm         | 300 mm       | 390 mm        |
| 12 m | 340 mm         | 370 mm       | 500 mm        |
| 14 m | 475 mm         | 500 mm       | none given    |

**Beam.** Concrete to 10 or 12 m [J]. On the same chart, ordinary steel floor
beams run about 7 to 14 m, and deep ones with holes through them about 10 to
20 m. The floor zone is 0.8 to 1.2 m [S][SC]. A player who looks up should see
ribs: main beams on the column lines, smaller ones between.

**Truss.** The guide's 20 to 100 m, at 1/10 to 1/15, is for *roofs of
single-storey sheds* [S][SCT]. Floors full of people weigh many times more [J].
For trusses inside floors the chart above stops at about 20 m [S][SC]. So:

- A 28 m truss, 3.5 m deep, under three storeys and a 6 m strip of floor, pulls
  its bottom bar with about 970 tonnes. That needs roughly 270 cm2 of steel and
  sags about 60 mm [D]. Heavy, but real.
- The same truss at 45 m would need 2.6 times the steel and sag about 160 mm,
  which is too much. Make it two storeys deep [D].
- A Hong Kong hospital carries 15 storeys on 35 m trusses that are 9.6 m deep,
  or 1/3.6 of the span [S][HOSP].

The diagonals cross the windows of that storey. That is the honest look of a
building that bridges a street.

**Arch.** An arch works by shape. A bare half-round arch falls if it is thinner
than about 0.11 of its radius (0.1075 to 0.1095, depending on how the stones are
cut) [E][ARCH], [ARCH2]. That is about 1/19 of its span [D]. My 1/12 leaves a
margin. An arch also pushes outward: push = load per metre x span² / (8 x rise).
Flat arches push hardest. **Every arch needs a hill, a thick end wall or another
arch on each side.** Brick reached 39 m at Maidenhead [E][MAS] and stone 37 m at
the Anji Bridge in about 605 [E][ANJ]. The record stone arch, Danhe, is 146 m
[E][MAS], but a street vault is 4 to 8 m [J]. I did not find a readable source
for how thick end walls must be.

**Cable.** The best source is a manual for village footbridges [S][TBM]. Up to
120 m long, walkway 0.7 or 1.06 m wide, sag 1/20 of the span up to 80 m and 1/22
beyond, one end at most 1/25 of the span higher than the other. Two cables under
the feet and two at the hands serve up to 60 m at the wider deck, four and two
beyond.

**The pull is the surprise.** A full 60 m rope bridge, 1.06 m wide, pulls each
end with about 710 kN, or 72 tonnes [D, from the manual's loads and formula].
The manual buries concrete blocks in soil or fixes drums in rock. The saddle
stands at least 3 m back from a soil edge and 1.5 m from a rock edge [S][TBM].
**A rope bridge tied to a balcony or a brick wall is wrong.** Tie it to rock, a
tower core, or a buried block of about 55 m3 of concrete, the size of a small
room [D, pull / 0.55 for friction, 24 kN per m3]. That block only just balances
the pull. A real one is bigger, or leans on the soil in front of it.

## 3. Columns: how thick, and how it should look

[D] Square columns, strong concrete (45 MPa) with 2% steel, using the code's
strength formula for a column that is only squeezed, not bent. Load is 17 kPa a
storey after safety factors: a 250 mm slab, 2.5 kPa of walls and finishes, 3 kPa
of people (the code asks 2 for a flat).

| Storeys above | 6 m grid | 8 m grid |
|---------------|----------|----------|
| 5             | 0.4 m    | 0.5 m    |
| 10            | 0.55 m   | 0.7 m    |
| 20            | 0.75 m   | 1.0 m    |
| 30            | 0.95 m   | 1.25 m   |
| 50            | 1.2 m    | 1.6 m    |

Edge columns carry half as much floor and corners a quarter. Multiply their
width by 0.7 and 0.5 [D], then add some for wind and bending [J].

- **Columns stack.** Each one stands on the one below, down to the ground. A
  column that lands on the middle of a slab is the commonest fake [J].
- **They get thicker downward.** Change the size every 5 to 10 storeys. Seen
  from a deep lane, this alone tells you how much is overhead [J].
- **Floors hold columns still.** World Trade Center 7 fell when fire pushed one
  girder off its seat. Floors dropped, column 79 lost its side support for nine
  storeys and buckled, and the rest followed [S][WTC7]. So a hall that removes
  three floors needs fatter columns: at 15 : 1, a 0.7 m column is stocky up to
  10.5 m [D].

**Brick.** British rules for small houses allow three storeys, 12 m of height,
12 m of wall length and 6 m of floor span on 190 to 290 mm walls [S][ADA].
Chicago's 16-storey Monadnock needed walls 1.8 m thick at the base and still
sank by more than half a metre [E][MON]. Above five storeys, use a frame.

## 4. Tall thin towers

Widths needed at the base [D]:

| Height | 6 : 1, walls | 8 : 1, tube | 12 : 1, needle |
|--------|--------------|-------------|----------------|
| 60 m   | 10 m         | 7.5 m       | 5 m            |
| 100 m  | 17 m         | 12.5 m      | 8.5 m          |
| 200 m  | 33 m         | 25 m        | 17 m           |
| 300 m  | 50 m         | 37.5 m      | 25 m           |

"Slender" to engineers starts at 10 or 12 to 1. In New York, 432 Park is a
28 m square and about 1 : 15, and 111 West 57th is about 1 : 23
[S][SKM]. Highcliff in Hong Kong is 252 m at 20 : 1 [S][HIGH]. Allow one or two
needles in the whole city, each with a solid core and a deep base.

The core matters more than the skin. Shenzhen advises that a core be no thinner
than 1/16 of its height [S][SZT]: a 160 m tower wants a core 10 m wide. Above
4 : 1, no part of the foundation should lift under load [S][SZT]. In the game,
that means a podium, or a base sunk several storeys into rock.

## 5. Towers that lean on each other, and rail through buildings

Shenzhen's code knows two ways to join two towers [S][SZT]:

- **Fixed.** Steel or steel-and-concrete, reaching at least one full bay *into*
  each tower, floors in line. The pair then moves as one. Use it for three or
  more floors of building between two similar towers [J].
- **Sliding.** One end, or both, rests on a ledge with a stop, so it can neither
  hit the tower nor fall off. Use it for a single bridge [J].

**Raffles City Chongqing.** A 300 m long building lies across four 250 m towers.
The team compared three ways: fix it, cut it into one piece per tower, or let it
slide. Cut pieces would have needed joints that open up to 3 m. The built one
sits on six or eight sliding dish bearings per tower, with four dampers per
tower [S][RAF]. Friction holds it still in wind and small earthquakes; it is
allowed to move 400 to 450 mm in a large one. The dampers cut that movement from
600 to 220 mm in one check. A photograph from below shows a ribbed tube lying
across the tower tops and poking out past the last one ([picture][P-RAF]).

**Petronas.** The 58.4 m bridge stands on two legs that rise from the 29th
floor and meet under its middle. Round bearings let each tower sway alone
[S][PET]. That inverted V is a fine shape to borrow: it looks held, and is.

**Leaning tenements.** Close buildings can prop each other at every floor, but
only where floors meet floors. A floor that meets the middle of a neighbour's
column punches it instead [J]. Real props are short, thick and level. When one
building goes, its prop goes too, so a row must be able to lose its end house.
Section 9 has a real case.

**Rail through a building.** At Liziba the rail has its own six columns, about
22 m tall, hidden inside the lower floors, and a 20 cm gap [S][LIZ]. An Osaka
office block has a motorway slip road through three floors that likewise never
touches it [E][OSA]. From outside, the Chongqing picture shows a beam on slim
square piers going in through a big opening in the end wall. About six rows of
small windows sit below the opening. The white and orange lower block, station
included, is eight floors, and pale green flats stand on it, set back
([picture][P-LIZ]).

## 6. Slopes, rock, fill and foundations

Steepest cut slopes in Shenzhen's code [S][SZS], turned into angles [D]:

| Ground                | Up to 8 m  | 8 to 15 m  | 15 to 25 m |
|-----------------------|------------|------------|------------|
| Fresh, solid rock     | 84 to 90   | 81 to 84   | 76 to 81   |
| Good rock             | 81 to 84   | 76 to 81   | 71 to 76   |
| Broken rock           | 63 to 76   | 53 to 71   | none given |
| Granite rotted to soil| 44 to 51   | -          | -          |

The granite soil figure is for slopes up to 5 m high. From 5 to 10 m it is 40 to
48 degrees. The whole table is for one step of a slope, and only where no weak
layer in the rock tips out of the face [S][SZS]. **So only solid rock may stand
upright.** The map needs a rock type for each cliff, and a cliff of weathered
ground must lean or wear a wall.

**What each ground can carry** [S][HKF], in kPa: solid rock 7,500 to 10,000;
ordinary rock 3,000 to 5,000; the hardest rotted granite 1,000; very dense sand
500 and dense sand 300, if dry, and half that under water; stiff clay 150. A
20-storey block needs roughly 250 kPa under a full slab [D, 12 kPa a storey
before safety factors]. It can stand on rock or hard rotted granite. Dry dense
sand passes on paper, but sinking would then decide. Give it piles through
anything softer or wetter [J].

**Keep back from the edge.** A footing gets its full strength only at about four
times its own width from a slope's crest [S][HKF]. The bridge manual uses a
simple picture: stay behind a line rising from the foot of the slope at 35
degrees in soil or 60 degrees in rock [S][TBM]. Buildings nearer than that must
reach down with piles, or step down the hill.

**Two honest hill buildings** [S][JS]:

- **Stilted.** Columns of different lengths follow the slope. The short uphill
  ones are stiffest, so they draw the sideways force and break first
  [S][STILT]. Brace the long ones every 6 to 9 m [J].
- **Stepped.** Floors are cut into the hill, so the building has several
  "ground floors", each with a wall holding earth behind it.

**Fill is the dangerous ground.** The tipped slopes at Sau Mau Ping stood at 34
degrees, up to 35 m high, without benches. Rain turned a 2 m skin to liquid in
1976 and it filled the rear ground-floor rooms of a block. A slide on the same
estate in 1972 buried 71 people [S][VAIL]. The outer fill was only about 79%
compacted, where 95 to 100% is normal. A street on fill needs a wall in front,
drains through it, and nothing tall on top.

**Halls in rock.** For a first sketch, Hong Kong's cavern guide keeps rock cover
of at least half the hall's width, more in poor rock, and pillars between halls
of half to one full width or height, whichever is larger [S][GG4]. A 24 m wide
hall therefore needs at least 12 m of rock overhead and 12 to 24 m to the next
hall. **You cannot honeycomb a hill.** Above any underground hall, reserve the
next two or three storeys as rock.

## 7. Retaining walls, piers, stairs, footbridges

**Retaining walls.** Mass concrete is poor value above 3 m, and L-shaped walls
above about 8 m [S][GG1]. A real tall hillside is a stack of 4 to 8 m walls with
benches, stairs, drains and trees. Give every wall a slight lean, a line of weep
holes with stains, a drain at the foot, and a rail on top. A public road on the
ground behind it counts as 20 kPa pressing down, and a building as at least
10 kPa for each storey [S][HKL]. Roughly a third to a half of that arrives at
the wall as sideways push [J].

**Stacked walls are one structure unless the benches are wide.** By the 35
degree line in section 6, the foot of an upper wall leans on an 8 m wall below
unless it stands about 11 m behind that wall's face [D, 8 / tan 35]. With 3 to
6 m benches, every lower wall carries the ones above. Anchor the lower ones into
rock, and make the bottom one the thickest.

**The thin old wall.** Kwun Lung Lau's stone wall was 10.6 m high and only 0.8 m
thick, about 13 : 1, though it leaned back at 75 degrees. Most of 57 old walls
studied were under 4 : 1. After heavy rain, with leaking drains behind it, it
"burst" at mid-height almost at once. A scar 28 m wide and 14 m high opened and
five people died [S][KLL].

**Piers.** Road piers 20 to 30 m apart look normal; 16 m looks cautious and is
fine [J]. A pier under 30 m can be a single 1.5 to 2 m column. Make a taller one
at least 1/15 of its height thick, or a pair joined by cross-beams [J]. A road
that comes down through houses takes its own column through them, with a gap
round it, as at Liziba.

**Stairs.** A flight is at most 16 steps [S][HKFS], so 2.8 m, then a landing. A
24 m climb is nine flights and eight landings [D]. The stair needs a wall, a
beam at each landing or solid hill below. A free stair slab spans about 4 to
5 m [J], so it shows a support at every landing.

**Footbridges.** At least 2 m wide, 3.5 m if shared with bikes [S][SCF]. Three
types cover the city:

| Type            | Size                                | Ends on      |
|-----------------|-------------------------------------|--------------|
| Beam bridge     | 10 to 25 m, beams 0.4 to 0.9 m      | Wall ledges  |
| Box truss       | 15 to 45 m, 3 m deep, 2.3 m inside  | Own columns  |
| Rope bridge     | 30 to 80 m, 1 m wide, sags 1.5-4 m  | Rock anchors |

A 30 x 4 m bridge full of people carries 60 tonnes of crowd [D, 5 kPa], 30 to
each end. That needs a column or a thick wall, never a balcony. Steel also grows
and shrinks about 40 mm in 50 m. So a bridge between solid ends has a visible
joint at one of them: a steel plate over a gap. A bridge bolted to the tops of
slim steel columns needs none, because the columns bend [S][SCF]. The plate is a
cheap, true detail.

**Bamboo scaffold.** Posts about 1.3 m apart, rails 0.6 to 0.75 m apart, tied to
the wall at most 3 m across and 6.3 m up. Hung scaffolds stand on steel brackets
no more than 1.3 m apart and rise 6 m at most [S][BAM]. It is the one flimsy
thing that may cling to a wall.

## 8. Transfer floors and streets on roofs

**When columns cannot line up,** one very strong floor moves the weight across.
You need it where flats stand on a mall, a hall or a road.

- Hong Kong's floor-area guidance treats a transfer plate as normal up to one
  storey thick for blocks of flats of 40 storeys or fewer, and up to 4.5 m
  above that or for other uses [S][APP5]. A tested model represented a 2.7 m
  plate under 34 storeys [E][PLATE].
- A Hong Kong hospital uses 35 m steel trusses, 9.6 m deep and filling floors 3
  to 5, to carry 15 storeys [S][HOSP].
- Shenzhen prefers beams to plates, allows at most two transfers in one line of
  weight, and keeps the big walls below within 20 to 24 m of each other
  [S][SZT].

**It is also the place to break.** One lost column under a transfer drops every
column standing on it. In Oklahoma City, three lost columns took down a third-
floor girder and all the floors above. The blast itself destroyed 4% of the
floor area; the collapse took the total to 42% [S][OKC].

**Rule of thumb** [J]: up to 18 m, transfer depth is a tenth of its span, plus
0.1 m for each storey carried. An 18 m gap under 10 storeys gets 2.8 m, which is
a full, nearly windowless storey. Show it as a plant floor. For a long gap under
a tall block the rule is too thin: it gives 5 m for the hospital above, which
needed 9.6 m. Past 18 m and ten storeys, use a quarter of the span.

**Streets on roofs.** Loads in kPa [S][HKL]: homes 2, footpaths and squares 5,
soil about 6 for each 0.3 m [D, 20 kN per m3], small cars 3. Lorries count
for 7 to 25 over a 10 m length and up to 47 over 5 m.

| Roof use         | Grid below | Floor     | Beams     |
|------------------|------------|-----------|-----------|
| Private roof     | 5 to 6 m   | 0.2 m     | 0.4 m     |
| Foot street      | 6 to 8 m   | 0.3 m     | 0.6 m     |
| Square, trees    | 6 to 8 m   | 0.35 m    | 0.8-1 m   |
| Bus and lorries  | 6 to 8 m   | 0.4 m     | 1-1.2 m   |

A foot street of 0.25 to 0.3 m of floor, 0.4 to 0.5 m of paving and soil, and a
crowd comes to 1.75 to 1.9 times the 17 kPa storey of section 3 [D].

These sizes are [J], set from the stressed-slab table and span / 10 to 15. The
storey under a roof street should be about 4 to 4.5 m high, because a metre of
it is structure and paving.

**Better still, let the street stand on its own.** A public street should have
its own columns down through the houses, or lie on rock. Then a house can fall
without taking the district's main route.

## 9. How real ones fall

A 2007 paper by Uwe Starossek sorts collapses by type [E][STAR]. I read only
summaries of it. In plain words:

| Type        | What it looks like                              |
|-------------|--------------------------------------------------|
| Pancake     | A floor drops on the next, and so on down        |
| Zipper      | One support goes, its load breaks the next one   |
| Domino      | One thing topples sideways into another          |
| Instability | A thin piece loses its bracing and folds         |
| Section     | A crack runs through one piece, like tearing     |

### Buildings

**Ronan Point, London, 1968.** Gas exploded in a corner flat on the 18th of 22
floors. The wall that held up the floors above blew out. The whole corner fell,
above and below the blast [S][RON]. A close photograph shows the lesson: a neat
slot one room wide, slabs folded down against the inner wall at every floor,
painted walls still standing, and nearly every window next door whole
([picture][P-RON]). The panels were stacked with weak joints. The inquiry asked
for steel ties across the joints and a second way for the load to travel.

**45J Ma Tau Wai Road, Hong Kong, 2010.** This is the nearest case to our city:
a five-storey 1955 concrete tenement at the end of a row, where four people
died. The Buildings Department found that three front columns failed one after
another. The likely start was one ground-floor column disturbed during repairs
without props. The *lower* two storeys of the front crushed first and pulled the
rest over. The rear stair, only partly joined to the front, stayed up. So did
the house next door, with one of its columns badly damaged [S][MTW]. A later
inquest did not accept the department's whole account, so treat the trigger as
disputed and the sequence as likely [E][MTW2].

**Champlain Towers South, Surfside, 2021.** Twelve storeys; 98 people died. One
joint between a column and the pool deck most likely failed about three weeks
earlier and a second about one week earlier. A gate jammed and water ran down
the column. The deck then fell bay by bay, over the last six minutes or so
before the tower. It tore at the tower's edge and damaged the joints under two
columns. The middle of the block fell, then the east part swayed and followed.
The west part stood [S][SUR], [SUR2]. The pile was slabs, bars, mattresses and
drawers, far lower than the building ([picture][P-SUR]).

**Skyline Plaza, Virginia, 1973.** A tower under construction, with 200 mm flat
floors and no beams. Props came out too soon and, most likely, a column punched
through the 23rd-floor slab. That part of the tower fell for its full height,
and then the whole car park beside it. Fourteen workers died [S][SKY].

**Sampoong store, Seoul, 1995.** Flat floors on 11 m bays, columns 600 mm wide
instead of 800, cooling plant moved across the roof. One column punched through
the fifth floor. A wing fell in under 20 seconds and 502 people died [E][SAMP].

**World Trade Center 7, 2001.** One column buckled, then its neighbours, then
all the inside, then the shell. The top 18 storeys (73.8 m) took 5.4 seconds to
drop, against 3.9 in free fall [S][WTC7].

**Rue d'Aubagne, Marseille, 2018.** Old terraced houses; eight people died.
Court experts named a crumbling cellar post in number 65 and the swollen wall it
shared with number 63. Number 65 fell inward behind its own front and pulled
down number 63 [S][MAR]. In the days before, cracks grew and tenants could not
open their doors. **Jammed doors are a perfect warning sign for a game.**

### Bridges

| Case               | Failed first          | What fell            |
|--------------------|-----------------------|----------------------|
| Fern Hollow, 2022  | One rusted leg        | All 136 m, 30 m down |
| I-35W, 2007        | Thin joint plates     | 305 m of truss       |
| FIU footbridge '18 | One joint of a truss  | The whole 53 m span  |
| Morandi, 2018      | One stay of one tower | That tower's section |
| Hyatt walkways '81 | A hanger joint        | Two of three walks   |

Sources: [FERN], [I35W], [FIU], [MOR], [HYA], all [S]. **None had a second path
for the load that failed.** At Morandi the stay is the likeliest start, not a
settled one. Each tower stood by itself with loose spans between, so its own
section and the two loose spans fell and the other towers survived. At the
Hyatt, the lower walkway hung from the upper one, which doubled the load on the
upper joint. The walkway with its own hangers stayed up. **Never hang one bridge
from another.**

### Hills

**Po Shan Road, 1972.** An unsupported cut at 80 degrees reached some 13 m below
a 36 degree hillside with a road on it. The road cracked in May. In three days
of rain in June it dropped 2 m, then 6 m. At 5 pm a first slide half buried a
house. At 9 pm one about 120 m long and 67 m wide came down. Kotewall Court, 13
storeys, left its foundations, toppled, broke near the middle and struck the
next block. 67 people died [S][VAIL].

**Lotus Riverside, Shanghai, 2009.** A finished 13-storey block lay down almost
whole. A 4.6 m pit had been dug on one side and about 10 m of earth heaped on
the other [E][LOT]. Engineers still disagree about what broke first.

**Hongqi Bridge, Sichuan, 2025.** Cracks appeared, the road was closed, and the
next day the hillside took the approach and about 130 m of the bridge
[S][HQ]. The official report came in July 2026. A new reservoir had soaked and
softened a cracked rock slope. The slope slid deep down and carried the pier
feet with it, and the piers tilted, snapped and fell one after another. The
report also found falsified survey work [S][HQ2]. **Raising the water at the
foot of a hill can bring down the city above it.**

### What the cases agree on

- **Spreads it:** flat slabs without beams, one shared deck, transfer girders,
  columns that need every floor to hold them, single-leg bridges, wet fill.
- **Stops it:** a gap, a solid wall, a separate structure, rock.
- **It pauses.** Warnings ran from days (Marseille) to weeks (Surfside). The
  falls themselves took seconds.
- **It often leaves a clean edge.** Next to the hole, rooms stay furnished [J].
- **Rubble** is about a third of the building's volume [S][FEMA]. A 20 x 20 x
  60 m tower leaves about 8,000 m3, or 5 m deep over a 40 x 40 m area [D].
- **Reach.** Fire crews keep clear by 1.5 times the height [E][ZONE].

## 10. What you see, and how light gets in

**Straight up.** Structure is mostly seen from below. Show beams on a 6 to 8 m
grid, slab edges, brackets, the cross-bracing of a truss, a bridge's bearings.
A smooth underside reads as a floating slab [J].

**Straight down.** A tall drop should pass benches, wall tops, roofs, piers and
landings. Follow any pier with your eye and you should find its foot. If
something hides the foot, it must be a roof the pier goes through, with a collar
and a patch of tar [J].

**Across.** Slab lines one storey apart (3 to 3.5 m), columns in line, a blank
plant floor where the grid changes, and walls that get heavier downhill. At
Liziba, the green hill is visible right behind the building ([picture][P-LIZ]).

**Light.** Buildings 13 to 20 m deep get enough daylight along their edges, and
fresh air from windows reaches about 6 to 7 m in [S][SC]. A solid block deeper
than 20 m needs a light well or a use that wants no windows: market, workshop,
plant, car park. That also gives transfers and cores somewhere to be. Keep roof
streets over the dark part and houses along the lit edge [J].

**What makes it look real** [J]: columns thicker below; walls that lean and
weep; steel plates over joints; props under old balconies; newer concrete round
an old column; a bridge that rests on a ledge instead of growing out of the
wall; a 2 to 20 cm gap between neighbours, with rubbish in it. Generated cities
miss these because they place shapes, not supports.

## 11. The present kit against these limits

The [city design](../v2-for-real/city-design.md), section 4, has a kit of legal
pieces. Most of it holds up [J].

| Kit piece               | Verdict                                       |
|-------------------------|-----------------------------------------------|
| Retaining wall, 24 m    | Too high for one wall. Lean rock, or 2-3      |
|                         | tiers anchored into rock                      |
| Roof street, 12 m deep  | Good. Add 0.3 m floor, 6-8 m grid, own posts  |
| Foot bridge, 30 x 4 m   | Good as a truss, or beams 1 m deep            |
| Bridge house, 28 m      | Good, with a storey-deep truss each side      |
| Viaduct posts, 16 m     | Good. Up to 25 m would look freer             |
| Hall piles, 18 m        | Good with 1.5-2 m beams or vaults             |
| Hall vaults, 24 m       | Needs 12 m of rock above, 12 m+ pillars       |
| Caged balconies, 1.5 m  | Good on brackets or beams, not bare slab      |

## Take this

Concrete pieces, sizes from the sections above. Final choices are [J].

1. **Tenement house.** 12 x 18 m, 3 x 4 columns on a 6 m grid, 6 to 12 storeys
   of 3 m, columns 0.4 to 0.6 m, 5 to 10 cm from its neighbour.
2. **Slab tower.** 18 x 30 m, 30 storeys, 100 m high. Core 7 x 12 m, columns
   0.95 m at the base and 0.5 m at the top.
3. **Needle.** One only. 22 m square, 260 m high (12 : 1), giant corner columns,
   sunk 20 m into rock. Slimmer than Shenzhen's 8 : 1 for this type, so it must
   look special.
4. **Bridge house.** Three storeys over a 28 m street gap. Bottom storey is a
   truss 3.5 m deep, standing on its own columns in the two end buildings.
5. **Roof street.** 8 m wide on a 4.5 m storey: 0.3 m floor, 0.6 m beams, 0.5 m
   of paving and drains. Every column runs to the ground.
6. **Hill wall set.** Three walls of 8 m, each leaning, with benches 3 to 6 m
   wide. The lower two need anchors into rock, because they carry the walls
   above. The benches are streets and stairs.
7. **Rock face.** 24 m high, leaning back 6 to 8 m in all [D, good rock], with
   bolts, nets and drain pipes.
8. **Stair street.** Flights of 12 to 16 steps, landings of 1.5 m or more, a
   doorway at every second landing.
9. **Box footbridge.** 30 x 3 m, 3 m deep, own column at each end, sliding plate
   at one end.
10. **Rope bridge.** 60 m long, 1 m wide, sagging 3 m, with cables fixed into
    rock, or into a 4 x 4 x 3.5 m block, at each end.
11. **Rail through a house.** Own piers 20 to 22 m apart ([Chongqing
    buildings](chongqing-buildings.md), section 3) and a 20 cm gap.
12. **Fall line.** Every 30 to 40 m along a row, a solid cross-wall or a clear
    gap. A collapse must stop there.

## Don't take this

- A bare slab as a street, a square or a bridge.
- Overhangs added storey by storey. Count the total.
- One 24 m upright wall holding earth.
- A bridge that hangs from a bridge, a balcony or a railing.
- Flat floors with wide bays and no beams under a crowd.
- A thin walkway "bracing" two towers.
- A building on tipped earth at the lip of a slope.
- A 200 m block on one row of legs. If it must exist, it is a known weak point.
- Record breakers as normal parts. The longest cantilevers, about 67 m
  [E][CANT], are landmarks with huge trusses.

## If one main support were blown out

Only the element that vanishes is described. [J], from the cases above.

| Remove                    | What should happen                          |
|---------------------------|---------------------------------------------|
| Tenement, inner column    | Four bays sag and may drop, floor by floor. |
|                           | Edges stand                                 |
| Tenement, corner column   | A slot one room wide opens, top to bottom   |
| Weak old tenement, front  | Lower two storeys crush, the rest follows.  |
| column                    | Rear stair and next house stand             |
| Column under a transfer   | Everything on that girder falls             |
| Tower, one of many        | Cracks, jammed doors, no fall, if bays are  |
|                           | short and tied. With long bays all may go,  |
|                           | as at World Trade Center 7                  |
| Tower core at the base    | Leans, then falls. Reach up to its height   |
| Bridge house, truss end   | That end drops. The whole house falls into  |
|                           | the street and both end walls are torn      |
| Beam bridge, one pier     | Two spans fall. The next ones stand         |
| Arch in a row             | Neighbours lose their push. The row falls   |
|                           | up to the next thick pier                   |
| Rope bridge, one anchor   | It swings down against the far cliff        |
| Sliding bridge, one tower | It drops off the ledge. Other tower stands  |
| Roof street, own columns  | One bay drops. The street is cut, not lost  |
| Roof street on a house    | It goes down with the house                 |
| Top hill wall of three    | A bench and its street slide one tier       |
| Bottom hill wall          | All three tiers move. Worst case in the map |

**Two results to design for.** Losing any one support of a *public* street
should cut it, never erase it, so give every district two ways out. And no
charge should bring down a bottom hill wall by surprise: make it rock, or make
it the one dramatic event the map is drawn around.

## Not found, and pages that would not load

- A readable table of economic spans for ordinary concrete slabs.
- Rules for how thick an arch's end walls must be. The best paper was locked.
- Hong Kong's own table of slope angles by rock type (the 1984 manual is a
  scan). I used Shenzhen's.
- Hong Kong's footbridge planning chapter.
- Details of the 1999 Rainbow Bridge collapse at Qijiang, near Chongqing. I
  found only a database line saying 40 people died.
- Any tested safe limit for tenements that lean on each other.
- A primary source for the 4.6 m and 10 m figures at Lotus Riverside.
- Engineering papers for the Osaka motorway building.
- The full text of the inquest on 45J Ma Tau Wai Road.
- Would not load for the check: [ARCH], [ARCH2], [PLATE], [LOT], [ZONE], [MTW2]
  and [RAF2]. Their claims rest on abstracts or search excerpts. [STAR] leads to
  the publisher's page, but the paper itself was not read. OSHA's collapse guide
  did not load either.

## Checked

A second reader re-opened the links on 21 December 2026 and tried to prove this
page wrong. Of the 60 source links now listed, 52 opened and were compared with
the text; the other eight are named above. The code figures were read again in
the codes themselves, the main sums were redone, and the four photographs were
looked at.

**Wrong, now fixed:**

- Truss depths came from a guide to shed *roofs*. Trusses under homes are now
  1/8 of the span, or a quarter of it under many storeys.
- "An overhang may be half the bay behind it" is not a Hong Kong rule.
- A wall free at its top may be 13 times its thickness, not 30.
- Walled towers stop at 150 m in Shenzhen, not 230 m.
- 34 degrees was a passing slope for loose fill. It is the slope that failed.
- Sound rock faces may be bolted up to 40 m, not 25 m.
- In a stack of walls the lower ones need the anchors, not the upper ones.
- A road behind a wall presses *down* with 20 kPa. Less than half pushes out.
- The 6 to 7 m in from a window is for fresh air, not daylight.
- At Ma Tau Wai Road the lower two storeys failed first, not the front two.
- Two Surfside joints failed two weeks apart, not together.
- The Hongqi Bridge did fall, about 130 m of it, and has a final report.
- Kowloon's slimmest small tower is nearer 10 : 1 than 7 : 1.

**Backed by a second source:** the Raffles bearings and why they were chosen
([RIBA Journal][RAF2], seen in excerpt), Highcliff's 20 : 1, and the Petronas
legs from floor 29. The pages for the 1.5 times collapse distance and the 2.7 m
transfer plate would not open, but search results quote both.

**Still weak:** everything marked [E]; the trigger at Ma Tau Wai Road; the first
break at the Morandi Bridge and at Lotus Riverside; and all "Stop" figures
marked [J], which nobody has tested.

Read 21 December 2026. No drawings or photographs were copied into the project.

## Sources

**Codes and guides, read:** [HKC] Hong Kong concrete code 2013. [HKL] Hong Kong
loads code 2011. [HKF] Hong Kong foundations code 2017. [HKFS] Hong Kong fire
code 2011. [APP5] Hong Kong floor heights and transfer plates. [SDM] Hong Kong
structures design manual. [GG1] and [GG4] Hong Kong guides to retaining walls
and caverns. [HSM] Hong Kong highway slope manual. [BAM] Hong Kong bamboo
scaffolds. [SZT] Shenzhen tall concrete buildings. [SZS] Shenzhen slopes. [JS]
Jiangsu irregular tall buildings. [ADA] British Approved Document A. [N7396]
NIST on progressive collapse. [SC], [SCT] and [SCF] British steel guides. [CQ]
Concrete Quarterly, 2020. [TBM] trail bridge manual. [FEMA] debris guide.

**Buildings and cases, read:** [RAF], [PET], [LIZ], [SKM], [HIGH], [PA],
[STILT], [HOSP], [KLL], [VAIL], [RON], [MTW], [SUR] (with NIST's [talk][SUR2]),
[SKY], [WTC7], [OKC], [MAR], [FERN], [I35W], [FIU], [MOR], [HYA], [HQ], [HQ2].

**Excerpt or second-hand only:** [ARCH], [ARCH2], [MAS], [ANJ], [MON], [OSA],
[PLATE], [STAR], [SAMP], [MTW2], [LOT], [CANT], [ZONE], [RAF2].

[HKC]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/CoP_SUC2013e.pdf
[HKL]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/DIL2011e.pdf
[HKF]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf
[HKFS]: https://www.bd.gov.hk/doc/en/about-us/fs_code2011.pdf
[APP5]: https://www.devb.gov.hk/filemanager/en/content_1309/APP005_e.pdf
[SDM]: https://www.hyd.gov.hk/en/technical_references/technical_document/structures_design_manual_2013/doc/SDM2013.pdf
[GG1]: https://www.cedd.gov.hk/filemanager/eng/content_106/eg1_20200601.pdf
[GG4]: https://www.cedd.gov.hk/filemanager/eng/content_112/eg4_20180102.pdf
[HSM]: https://www.cedd.gov.hk/filemanager/eng/content_92/hsm_2017_09_07.pdf
[BAM]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/GDCBS.pdf
[SZT]: https://zjj.sz.gov.cn/attachment/0/957/957215/8811691.pdf
[SZS]: https://zjj.sz.gov.cn/attachment/1/1312/1312301/8368286.pdf
[JS]: https://static1.tianyancha.com/czd_file/standard/c120f768af63fb0ef19eebdfedc52b05.pdf
[ADA]: https://www.gov.uk/government/uploads/system/uploads/attachment_data/file/429060/BR_PDF_AD_A_2013.pdf
[N7396]: https://nvlpubs.nist.gov/nistpubs/Legacy/IR/nistir7396.pdf
[SC]: https://steelconstruction.info/Concept_design
[SCT]: https://steelconstruction.info/Trusses
[SCF]: https://steelconstruction.info/Design_of_steel_footbridges
[CQ]: https://concretecentre.com/getmedia/ed57571d-9ee7-4da3-b025-65ca092b5781/Application_CQspring2020.aspx
[TBM]: https://assets.publishing.service.gov.uk/media/57a08ad5e5274a27b20007c7/Design-Manual-for-Low-Volume-Roads-Part-F.pdf
[FEMA]: https://portal.ct.gov/-/media/demhs/_docs/leop/fema329debrisestimatingfieldguidepdf.pdf
[RAF]: https://koreascience.kr/article/JAKO202205860598452.pdf
[RAF2]: https://ribaj.com/products/raffles-city-chongqing-china-arup-friction-pendulum-bearings-dampers-stephen-cousins
[PA]: https://www.skyscrapercenter.com/building/ping-an-finance-center/54
[PET]: https://illumin.usc.edu/the-petronas-towers/
[LIZ]: https://cs.com.cn/fdc/201805/t20180525_5812252.html
[SKM]: https://skyscraper.org/super-slenders/slenderness/
[STILT]: https://castjournals.cast.org.cn/joweb/dzgcygczd/CN/PDF/10.13197/j.eeed.2024.0114
[KLL]: https://ginfo.cedd.gov.hk/hkss/filemanager/common/publications-resources/list-of-technical-papers/405_Wong%20&%20Ho%20(1997)_The%2023%20July%201994%20landslide%20at%20Kwun%20Lung%20Lau%20Hong%20Kong.pdf
[VAIL]: https://ginfo.cedd.gov.hk/hkss/filemanager/common/publications-resources/list-of-technical-papers/403_Vail%20(1984)_Two%20landslides%20in%20Hong%20Kong.pdf
[RON]: https://api.parliament.uk/historic-hansard/commons/1968/nov/06/ronan-point-flats-report
[MTW]: https://www.bd.gov.hk/doc/whats-new/press-releases/2010/0426/BuildingCollapseReport_e.pdf
[MTW2]: https://www.scmp.com/article/976399/repair-man-officials-tried-blame-collapse-has-clear-conscience
[SUR]: https://www.nist.gov/news-events/news/2026/06/nist-releases-technical-findings-what-caused-2021-partial-collapse
[SUR2]: https://www.nist.gov/disaster-and-failure-studies/video-transcript-nists-technical-findings-ncst-investigation-june-24
[SKY]: https://nvlpubs.nist.gov/nistpubs/Legacy/BSS/nbsbuildingscience94.pdf
[WTC7]: https://nvlpubs.nist.gov/nistpubs/Legacy/NCSTAR/ncstar1a.pdf
[OKC]: https://www.nist.gov/document/oklahomacitylew2002pdf
[MAR]: https://www.batiweb.com/actualites/justice/effondrements-rue-d-aubagne-a-marseille-tous-les-feux-etaient-au-rouge-45466
[FERN]: https://www.ntsb.gov/investigations/AccidentReports/Reports/HIR2402.pdf
[I35W]: https://www.ntsb.gov/investigations/AccidentReports/Reports/HAR0803.pdf
[FIU]: https://www.ntsb.gov/investigations/AccidentReports/Reports/HAR1902.pdf
[MOR]: https://staff.polito.it/alberto.carpinteri/papers/938_CARPINTERI_MOD.pdf
[HYA]: https://nvlpubs.nist.gov/nistpubs/Legacy/BSS/nbsbuildingscience143.pdf
[ARCH]: https://dial.uclouvain.be/pr/boreal/object/boreal%3A202923/datastream/PDF_01/view
[ARCH2]: https://research.aston.ac.uk/en/publications/the-effect-of-stereotomy-on-the-shape-of-the-thrust-line-and-the-
[MAS]: https://en.wikipedia.org/wiki/List_of_longest_masonry_arch_bridge_spans
[ANJ]: https://en.wikipedia.org/wiki/Anji_Bridge
[MON]: https://en.wikipedia.org/wiki/Monadnock_Building
[HIGH]: https://old.skyscraper.org/EXHIBITIONS/SKY_HIGH/nw_16.php
[OSA]: https://en.wikipedia.org/wiki/Gate_Tower_Building
[PLATE]: https://research.polyu.edu.hk/en/publications/shaking-table-test-of-a-120-scale-high-rise-building-with-a-trans/
[HOSP]: https://mdpi.com/2075-5309/13/3/751
[STAR]: https://doi.org/10.1016/j.engstruct.2006.11.025
[SAMP]: https://en.wikipedia.org/wiki/Sampoong_Department_Store_collapse
[LOT]: https://ascelibrary.com/doi/10.1061/%28ASCE%29GT.1943-5606.0002264
[HQ]: https://www.enr.com/articles/61950-watch-bridge-partially-collapses-in-southwestern-china
[HQ2]: https://www.news.cn/local/20260731/50eafb233aed444d88faf59629a8e2c2/c.html
[CANT]: https://www.dezeen.com/2024/02/01/longest-cantilever-one-zaabeel-nikken-sekkei/
[ZONE]: https://www.cdc.gov/niosh/docs/wp-solutions/2014-120/pdfs/2014-120.pdf
[P-RAF]: https://commons.wikimedia.org/wiki/File:Raffles_City_Chongqing_2019-9.jpg
[P-LIZ]: https://commons.wikimedia.org/wiki/File:%E6%9D%8E%E5%AD%90%E5%9D%9D%E7%AB%99%E8%BD%BB%E8%BD%A8%E7%A9%BF%E6%A5%BC_0023.png
[P-RON]: https://commons.wikimedia.org/wiki/File:Ronan_Point_collapse_closeup.jpg
[P-SUR]: https://commons.wikimedia.org/wiki/File:Surfside_condominium_collapse_photo_from_Miami-Dade_Fire_Rescue_3.jpg
