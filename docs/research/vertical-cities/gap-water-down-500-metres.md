# Bringing water down 500 metres

How a steep, dense city gets storm rain and waste water to the bottom, and what
a dam, a lake and a rising river ask of the buildings below. The other studies
in this folder name water as the cause of many collapses but never size it. The
[collapse tester](collapse-test.md) ignores it. This page gives the sizes.

**How to read the marks**

- **[S]** sourced: I read the page or document.
- **[I]** sourced, index only: the page would not load, so I have only what the
  search engine showed. Check before relying on it.
- **[D]** derived: worked out here from sourced numbers or from the plan.
- **[J]** judgement.

Heights are the plan's own, in metres: 0 is the start street, the cube runs from
-250 to +250. "The plan" means the ground and skeleton drawn in
[tools/city](../v2-for-real/big/tools/city/SKELETON.md).

## The short answer

1. **A typhoon hour drops about 40,000 m3 on the city.** The worst five minutes
   run at about 17 m3 a second, and about 33 by the stricter slope rule [D].
2. **One blocked drain makes a waterfall stair.** The biggest standard stepped
   channel carries about 0.83 m3/s. A 3 m wide stair stops being climbable at
   about 0.84 m3/s [D]. Block one channel and one stair is closed.
3. **Every stair strip needs two channels and one shaft.** The channels take the
   ordinary storm. The shaft, 1.5 to 2.3 m wide, takes the rest.
4. **Set the flood line at -182, four metres above the valley floor.** Below it:
   open legs, walls meant to break, nobody sleeping. In the slot, no bedroom
   below -232 [D, J].
5. **Make the lake 20 m deep, not 182 m.** Keep the tall dam face, but put solid
   rock behind the lower 160 m. The push on the dam falls to 1/83, and the top
   then stands by its own weight, which is all the tester understands [D].
6. **Drains fail before walls, and walls before dams.** Water trapped behind an
   8 m wall more than doubles the push on it [D]. In the 2023 Hong Kong storm,
   about 3 m of trapped water was enough to move 3,900 m3 of hillside [S][ER377].

## 1. What the plan's water is now

| Piece | Level | Size |
|---|---|---|
| Lake surface | -4 | 182 m deep at the dam |
| Dam | -186 to 0 | 26 m thick at foot, 11 m at top |
| Valley floor | -186 | 152 m wide in the gorge |
| Open river | bed -190 | 16 m wide, 4 m deep channel |
| Fall | -190 to -240 | 28 m wide |
| Slot, buried river | bed -240 | 28 m wide, about 50 m high |
| First Station floor | -246 | under the river |
| Round hall floor | -246 | under the main tower |

What that means [D]:

- **The valley floor is flat and level.** Water that leaves the river spreads
  over all of it. The only way out is over the fall.
- **The two lowest halls can never drain by themselves.** Their floors are 6 m
  below the bed of the buried river. They need a sump and pumps for ever.
- **Homes stand in the slot, on the river's own bed.** The slot is the city's
  one big drain, so they live inside the drain.
- **The city's rain is small beside the river.** The river channel running
  brim-full to the fall carries about 218 m3/s. The city's own cloudburst is 17
  to 33. So **the dam sets the flood in the valley, and the rain sets the flood
  on the stairs.**

## 2. The typhoon hour, worked

**The rain.** Hong Kong's record is 158.1 mm in one hour, 11 pm to midnight on
7 September 2023, the most since 1884. Two hours gave 201.0 mm and twelve gave
605.8 mm [S][HKO][GIA]. Drains are designed for short bursts, which are fiercer:

| Burst | 1 in 50 years | 1 in 200 years |
|---|---:|---:|
| 1 minute | 293 mm/h | 306 mm/h |
| 5 minutes | 226 mm/h | 242 mm/h |
| 15 minutes | 176 mm/h | 194 mm/h |
| 60 minutes | 134 mm/h | 155 mm/h |

[S][SDM24], the drainage department's 2024 table, climate change included. The
record hour of 158.1 mm sits just above its 200-year hour, a fair cross-check.
Main drains use the 200-year line and branch drains the 50-year line [S][SDM].
Slopes use a harsher curve, plus 28.1% for climate change [S][TGN30], which
gives about 479 mm/h for five minutes [D].

**The city, 500 x 500 m** [D]:

| Case | Flow |
|---|---:|
| Record hour, total | 39,500 m3 |
| Record hour, average | 11 m3/s |
| 1 in 200, worst 5 minutes | 17 m3/s |
| Same, by the slope rule | 33 m3/s |
| Each 1,000 m2, 1 in 200 | 67 litres/s |

I let nothing soak in. The manual lets concrete shed 80 to 95% [S][SDM], so
this is 5 to 20% on the safe side.

**Wind drives rain onto walls.** American plumbing codes add half the area of a
wall that drains onto a roof [I][IPC]. Our city is a wall 500 m high. If one
whole side caught wind-driven rain on that rule, 17 becomes about 25 m3/s [D].

**Stacked decks do not add rain.** Forty floors catch no more than one roof. The
top catches it, then it falls from edge to edge unless a pipe takes it. **Rain
belongs at the top, and drips belong underneath** [J].

**Who gets how much.** I split the plan's sloping ground between the six stair
strips, each patch to its nearest strip [D]:

| Stair strip | Ground m2 | 1 in 200 | Slope rule |
|---|---:|---:|---:|
| West gorge | 23,000 | 1.5 m3/s | 3.1 m3/s |
| West bowl | 24,100 | 1.6 | 3.2 |
| West arm | 12,100 | 0.8 | 1.6 |
| East gorge | 33,300 | 2.2 | 4.4 |
| East bowl | 19,100 | 1.3 | 2.5 |
| East arm | 9,200 | 0.6 | 1.2 |

The other half of the city is valley floor and drains to the river.

## 3. The kit, with sizes

Water comes down in this order: roof, pipe, street channel, catch pit, stepped
channel, shaft, tunnel, river.

### Roof gullies and pipes

A drain pipe is not full. Water clings to the wall round a core of air. It is
sized to be 7/24 full, and it reaches top speed within one or two storeys. After
that it falls no faster, however tall the building [S][NBS].

| Pipe | Carries | Roof it can drain | Top speed |
|---|---:|---:|---:|
| 100 mm | 8.7 l/s | 130 m2 | 3.8 m/s |
| 150 mm | 26 l/s | 380 m2 | 5.0 m/s |
| 200 mm | 55 l/s | 820 m2 | 6.0 m/s |
| 300 mm | 163 l/s | 2,400 m2 | 7.9 m/s |

[D] from the formulas in [NBS], at 242 mm/h.

- A 15 x 12 m Kowloon roof needs one 150 mm pipe or two 100 mm. Always give two
  outlets, so one can block [J].
- **Cut an overflow through the parapet about 50 mm above the roof** [J]. Each
  100 mm of standing water weighs 1 kPa. Behind a 1.1 m parapet with blocked
  gullies it is 11 kPa, over five times a home's 2 kPa load. At 242 mm/h it
  gets there in four and a half hours [D].
- **Kemper Arena, Kansas City, 1979.** The roof fell in a storm of about
  108 mm/h. Accounts say it had eight drains where the code wanted eight times
  as many, but others blame tired bolts first [I][KEMP].
- Never let a 500 m pipe run full. At the foot it would hold 4,900 kPa. Break
  the fall into an open box every 50 m or so, for 490 kPa at most [D, J]. A pipe
  that stops at a tank every ten or twelve floors is right, and looks right.

### Stepped channels

These are the small concrete staircases for water beside real Hong Kong stairs.
From guidance note 27 [S][TGN27]:

| Width | Depth | Side wall | At 45 deg | At 65 deg |
|---:|---:|---:|---:|---:|
| 300 mm | 350 mm | 80 mm | 0.08 m3/s | 0.04 m3/s |
| 450 mm | 575 mm | 100 mm | 0.23 | 0.12 |
| 600 mm | 650 mm | 100 mm | 0.38 | 0.19 |
| 750 mm | 775 mm | 125 mm | 0.62 | 0.31 |
| 900 mm | 850 mm | 125 mm | 0.83 | 0.42 |

Flows are read off the note's chart, so good to about 10%. My own run of the
formula gave 7 to 16% more [D].

- Steps are at most 300 mm high, with a round-bottomed channel and treads that
  tip slightly forward. Each side has a 500 mm apron of stone or concrete that
  slopes back into the channel [S].
- The note itself says these channels often overflow in heavy rain, and gives a
  flow limit past which water leaps over the catch pit [S].
- **Steeper than about 65 degrees, use a pipe or a covered channel** [S][SDM].
  Our cliffs are often steeper. An open channel down a cliff face is wrong.
- To carry the whole city's 17 m3/s on 45 degree slopes takes about 20 channels
  of the largest size; for 33 it takes about 40 [D].

### Catch pits

A catch pit is the box where channels meet, water loses its speed and grit
settles. From the standard drawings [S][CP1][CP5]:

- Outside width is the widest channel plus 500 mm, so 1.4 m for a 900 channel.
- Walls 100 mm, or 150 mm where step irons are fixed. Base 150 mm, or 175 mm for
  675 to 900 channels.
- Inside at least 1.0 m wide if deeper than 1.0 m, with step irons every 300 mm.
- The rim stands 350 mm above the channel, or 650 mm beside a footpath, with a
  grating and a 1.0 m handrail where people walk.
- A version with a sand trap has its own drawing [S][CP6].

Put one **at every street a strip crosses, at every bend, and at the foot**.

### The stair itself

A stair is the last drain. Full-size tests in Kyoto used 20 steps, each 0.15 m
high and 0.30 m deep [S][STAIR]:

- With 0.3 m of water on the street above, an adult is at the limit of climbing.
  Water on the steps runs at about 4 m/s.
- At 0.4 m deep it runs faster than 5 m/s.
- A door with 0.3 to 0.4 m of water against it cannot be pushed open.

At that limit a 3 m wide stair carries 0.84 m3/s, the 200-year cloudburst from
about 12,500 m2 of paving [D]. Photographs of a real stair doing this in 2017
are linked under [MERBOK].

### Drop shafts, drain tunnels

Hong Kong's western drainage tunnel is the best model. It catches hill streams
above the city and takes them under it to the sea [S][HKW1][HKW2]:

- 10.7 km of tunnel, bored 7.2 and 8.2 m wide, with over 8 km of 2.8 to 3 m side
  tunnels.
- **31 upright shafts 1.5 to 2.3 m wide, up to about 170 m deep.** Early papers
  say up to 180 or 195 m.
- 34 intakes for 135 m3/s in all, so about 4 m3/s each. The biggest takes 18.
- Each intake has a trash rack in the stream bed, a curved chamber that spins
  water down the wall of the shaft with air in the middle, and a chamber at the
  foot to slow it and let the air out. Some were dug in gaps between buildings.

Our strips need 1.2 to 4.4 m3/s each. **That is one ordinary Hong Kong intake
and one 1.5 to 2.3 m shaft per strip** [D]. The six shafts then meet two 3 m
drain tunnels, one inside each valley wall. In the worst case each runs at about
2.4 m/s when full [D].

**Smaller drops.** Where a sewer or drain drops more than 600 mm at a manhole,
it needs a proper drop: a pipe down the outside for pipes under 450 mm, a
stepped cascade for bigger ones, and a bend set in concrete at the foot
[S][SDM].

### Tanks

- To hold the whole record hour: 40,000 m3, or 60 x 60 x 11 m [D].
- Happy Valley's tank under a racecourse: 60,000 m3, emptied at 1.5 m3/s. A
  movable gate at the inlet let it shrink from 80,000 [S][HV].
- Shibuya station's tank: 45 x 22 m, 4,000 m3
  ([other-vertical-places.md](other-vertical-places.md)).
- Tokyo's outer channel: a hall 177 x 78 x 18 m with 59 pillars, each 7 x 2 m
  and 500 tonnes. Five shafts about 70 m deep and 30 m wide feed it. Pumps lift
  200 m3/s [S][GCANS][NIPPON].

**We do not need the big tank.** Our rain can fall to the river by itself. We
need a small one for the halls that lie below it: 45 x 22 x 4 m, 4,000 m3, with
pumps of about 1.1 m3/s that empty it in an hour [D]. The hall of pillars is
still the best *room* in this study. It can be a set piece, not a need [J].

### Waste water

Homes send out 190 to 270 litres a person each day [S][EPD]. For 50,000 people,
a guess, that is 13,500 m3 a day, or 160 l/s on average and perhaps 600 l/s at
breakfast [D, J]. One 500 to 600 mm pipe carries it. **Rain is about 30 times
bigger than sewage at its peak, so rain sizes the shafts and sewage decides the
smell** [D].

Keep sewage at or below 3 m/s, or 6 m/s in tough-lined pipe. Every deep drop
needs an air pipe, because trapped air can burst back up violently [S][SEW]. So
**tall vent pipes with a cowl on top** are right beside every shaft.

## 4. Water behind a wall

**The rule.** Still water pushes 9.8 kPa for each metre of depth. On a wall the
total push is 4.9 x depth squared, in kN for each metre of wall.

| Water depth | Push at foot | Total per metre |
|---:|---:|---:|
| 1 m | 10 kPa | 5 kN |
| 4 m | 39 kPa | 78 kN |
| 8 m | 78 kPa | 314 kN |
| 20 m | 196 kPa | 1,960 kN |
| 58 m, First Station | 569 kPa | 16,500 kN |
| 182 m, the dam now | 1,785 kPa | 162,500 kN |

**An 8 m street wall** [D]. With drained fill the push is 192 kN a metre, using
the tester's own numbers. Waterlogged, it is 412. **A blocked drain more than
doubles the push.** The wetted ground under its foot also loses half its
allowed bearing pressure [S][FC]. Both happen at once, and that is why old walls
burst after rain.

**What a real drained wall has** [S][GG1]:

- Drain holes 75 mm wide, at most 1.5 m apart sideways and 1.0 m up, staggered,
  the lowest about 300 mm above the ground. An 8 x 30 m wall shows about 160.
- A sheet of gravel or drain cloth behind it, sloping back into the hill, and a
  pipe along the foot. The holes are not allowed to be the only way out.
- No water pipes in the ground the wall holds up. If they must be there, design
  for them bursting.

**What an old hill has: a drain gallery.** After the Po Shan Road slide the city
dug two tunnels, 3 m wide inside, up to 100 m down, 500 m long in all. From them
172 drains, 24 to 100 m long, reach up into the wet ground. Valves hold the
water at a chosen level [S][POS][POS2]. Give each valley wall one: a real,
walkable, dripping tunnel with a reason to exist.

**The quay wall fails after the flood, not in it.** The river drops fast and the
ground behind drains slowly. Harbour rules assume 0.7 m of trapped water, or
1.0 m in extremes, even with good drains [S][PORT]. If a 4 m quay stays full
behind when the river falls, the push goes from 48 to 103 kN a metre [D].

## 5. How water brought hillsides down

| Place | What the water did |
|---|---|
| Po Shan Road 1972 | Hill slid after days of rain, 67 dead |
| Kwun Lung Lau 1994 | Leaking drain and sewer soaked a wall |
| Yiu Hing Road 2023 | Stream leaked into a rock crack |
| Malpasset 1959 | Pressure under one bank moved the rock |
| Qianjiangping 2003 | New lake wetted the foot of a slope |
| Hongqi Bridge 2025 | New lake soaked a cracked slope |
| Valparaiso 2019 | Soaked fill, perhaps leaking pipes |
| Genoa 1968 | 18 hours of rain, then a slab slid |

Po Shan, Hongqi and Lotus Riverside are told in
[what-stands-what-falls.md](what-stands-what-falls.md), and Genoa and Valparaiso
in [other-vertical-places.md](other-vertical-places.md). What this study adds:

- **A small leak is enough.** At Kwun Lung Lau the storm drain and a 300 mm foul
  sewer leaked only 0.1 to 0.7 m3 a minute when tested afterwards. The wall was
  10.6 m high and 0.7 to 0.8 m thick. It burst at mid-height, about 1,000 m3
  came down and five people died. Rain on the surface was the lesser cause
  [S][KLL][GEO103]. At that rate the ground behind a 30 m length of 8 m wall
  fills in 7 to 48 hours. A broken 900 mm channel fills it in 6 minutes [D].
- **Rock slides on a wet crack.** On 8 September 2023, above Yiu Hing Road, about
  4,000 m3 fell along cracks running parallel to the slope. The study worked
  back to at most 30 to 34 kPa of water in the crack, about 3 m deep. Rain
  soaking in was not the main source. A stream beside it, about 1 m deep, leaked
  in [S][ER377]. **A channel beside a cliff must be lined.**
- **A new lake is a trigger.** At Qianjiangping the lake rose from 95 to 135 m
  in the first half of June 2003. The slope slid on 14 July, over 20 million m3
  [S][QJP]. At Hongqi one report says the lake rose more than 90 m in a month,
  and by more than 160 m within seven [S][HQP]. The bridge was closed the day
  before it fell [S][EOS].

**The signs people see first** [J, from the cases]: a drain that runs when it is
not raining, a drain that stops when it is, new wet stains, a wall bulging at
mid-height, cracks along the street behind it, doors that stick.

## 6. The flood line, and what stands below it

**How high can the valley water get?** Water leaves only over the 28 m fall and
about 68 m of open slot edge. I treated those as weirs [D]:

| What happens | Flow | Water level |
|---|---:|---|
| Ordinary day | not known | -187.6, as drawn |
| River brim-full | 218 m3/s | -187.2, quay steps wet |
| Two 8 x 6 m gates lost | 400 | -185.9, ankle deep |
| Five such gates lost | 1,000 | -184.1, 1.9 m deep |
| One 12.8 x 15.2 m gate lost | 1,130 | -183.8, 2.2 m deep |
| Shallow lake breached | 1,380 | -183.2, 2.8 m deep |

**So the flood line is -182.** That clears the worst of these by 1.2 m. The
drainage manual asks 0.3 m, or 0.5 m at bends and waves [S][SDM].

**It does not cover the whole dam vanishing at once.** With even the shallow
lake, that would briefly reach about -173 to -169 [D]. No ground floor can be
built for it. The answer is stairs up, a siren, and rock behind the wall.

**This is a small river, held by a dam.** Chongqing's own river swings 33 m
between its record low and high, and floods its bottom streets most years
([chongqing-ground.md](chongqing-ground.md)). In August 2020 it stood at
191.62 m, and Hongyadong's floors -1 and 1 went under [S][JIE][IFENG]. If the
design wants that drama, the floodable band must be 25 to 30 m, not 4.

### Bands you can live in

| Band | Level | Use |
|---|---|---|
| Pump halls | below -240 | Station, sumps; always pumped |
| Slot bottom | -240 to -232 | Landings, stores; no beds |
| Slot homes | above -232 | Homes, two dry ways out |
| River band | -190 to -186 | Channel, moorings, steps |
| Flood storey | -186 to -182 | Markets, workshops, no beds |
| Escape street | about -181 | Joins every building, dry |
| Hill city | above -181 | Homes; rain is the danger |

**The slot.** With the far end clear, a brim-full river runs about 2.4 m deep
there. A lost gate runs about 7 m deep, to -233, and a breach of the shallow lake
about 8 m, to -232, right at the lowest beds [D]. **If the bars at the far
end block, a brim-full river fills the slot at 2 m a minute and reaches the
lid in about 26 minutes** [D]. That is a fine, fair, terrible set piece. It is
also why homes there need a dry way up at both ends.

**The bars.** Gaps of 250 mm are inside the usual 150 to 300 mm for a rubbish
screen, and a gap that keeps a child out is 140 mm [S][SCREEN]. The fault is
one upright grille with no way past it. Slope it, put a deck above for people
with rakes, and leave the top 2 m open [J].

### How ground floors in the band are built

- **HafenCity in Hamburg is the model.** Buildings and streets stand at 7.5 to 9 m
  above sea datum and the promenades below, near 5 m, are allowed to flood. Each
  building's flood gates are checked every year, with a yearly drill
  [S][HAF][HAF2].
- **Keep water out only up to about 0.9 m.** Above that, letting it in is safer
  [S][P936]. A 1 m drop-in flood board is right. A 4 m flood door on a shop is
  wrong: the wall behind it breaks first.
- **Let water in.** American rules ask for openings of 1 square inch for each
  square foot of floor, no higher than 1 ft above the ground, on more than one
  side [S][TB1]. That is 0.7 m2 for a 100 m2 shop [D].
- **Open concrete legs, and walls that break.** After the 2004 tsunami, concrete
  hotels in Thailand whose glass doors gave way did better than ones with walls
  filled in [S][WRL]. A closed 5 m shopfront in 2.2 m of still water takes about
  120 kN, and moving water adds about 90. An open 0.8 m leg takes about 20 [D].
- **So build the flood storey like this** [J]: legs 0.8 m square on rock, 5 to
  6 m apart, 4 m clear. Tiled or bare concrete to -182. Shutters, stalls and
  thin panels between. Meters, fuse boxes and lift motors above the line. The
  stair starts outside and is concrete.

**When does moving water break buildings?** Engineers multiply depth by speed
[S][WRL][AIDR]:

| Depth x speed | What it means |
|---:|---|
| up to 0.3 | Safe for people, cars, buildings |
| up to 0.6 | Unsafe for cars, then children |
| up to 1.0 | Unsafe for all people and cars |
| up to 4.0 | Ordinary buildings damaged |
| over 4.0 | Any building may fail |

Losing one 12.8 x 15.2 m gate puts 7.5 across the whole gorge floor [D]. **No
quay house on posts should be drawn as surviving that.** Losing one 8 x 6 m gate
puts about 200 m3/s in the river, just brim-full, and floods nobody [D]. So
**build many small gates, never one great one.**

## 7. The dam, its gates and a breach

**The dam as drawn holds only as an arch.** The push is 162,500 kN on each metre
of width. As a plain heavy wall it is about nine times too light, so it would
tip [D]. Bent into an arch of about 170 m radius and jammed into rock, its foot
would carry at most about 12 MPa, inside what good concrete can take [D]. Vajont
stood 262 m high on 22 m of base, so the shape is real [S][VAJ].

An arch needs its banks more than its middle:

- **Malpasset, France, 1959.** 65 m high, 6.8 m thick at the base, 1.5 m at the
  crest. The lake's last 3 m filled in under a day. Water pressure under the
  left bank pushed out a wedge of about 30,000 m3 of rock. The end block moved
  2 m, the arch lost its seat and the dam went nearly at once. 421 people died.
  Blocks of 2,000 tonnes were carried hundreds of metres. The other bank's part
  still stands [S][MAL][MAL2].

**Water also gets underneath and lifts.** American army rules put full lake
pressure under the upstream edge, falling to the downstream level at the other,
over the whole base. Drains may count for 25 to 50% off [S][EM].

**Make the lake shallow** [D]:

| | Lake 182 m deep | Lake 20 m deep |
|---|---:|---:|
| Push per metre | 162,500 kN | 1,960 kN |
| Stands by weight alone? | no, 9 x short | yes, 1.7 x spare |
| 5 m hole at the foot | 700 m3/s | 220 m3/s |
| Jet speed | 59 m/s | 19 m/s |
| Whole wall gone at once | 230,000+ m3/s | 8,500+ m3/s |

The 1.7 counts full lift underneath and an 11 m thick top, 24 m high. The lake
floor sits at -24 on **solid rock**, which holds itself up. Loose rubble behind
the lower wall would pass the full water push straight on, and be worse. Keep
the lake to about 1 million m3, such as 150 x 330 m. Then a breach peaks near
1,400 m3/s by the usual rule of thumb [S][RIT] and runs dry in about 25 minutes,
like the real one below. The tall face, the dam street and the homes on it stay.

**A gate, Folsom, California, 1995.** One steel gate, 12.8 x 15.2 m, was being
opened with the lake nearly full. Friction at its hinge had not been allowed
for. One diagonal brace broke, then the arms buckled. About 1,130 m3/s poured
out and 40% of the lake was lost before it could be stopped. Nobody died
[S][FOL][FOL2]. A gate that size carries about 14,500 kN; an 8 x 6 m gate about
1,400 [D].

**A hilltop lake, Taum Sauk, Missouri, 2005.** The bank was up to 27 m high with
a 3 m parapet. It was overfilled, washed out over about 200 m, and dropped
5.3 million m3 in about 25 minutes [S][TAUM]. The survey put the peak near
8,200 m3/s on the hillside and 2,700 in the valley, moving at 6 to 16 m/s and
then 4 to 10 [I][USGS]. It stripped the hill to rock and tore a house off its
base. Nobody died [S][TAUM].

**What a sudden breach does, in order:**

1. The front runs ahead at up to twice the square root of (9.8 x depth): 28 m/s
   for 20 m in theory. Real fronts slow to about half [S][RIT].
2. Near the dam the water also falls 160 m, and lands at up to 56 m/s [D]. Allow
   nothing to survive on the floor for the first 100 to 150 m [J].
3. It carries the wreck with it. The front is timber, cars and wall, not water.
4. It fills the flat bowl, then pours into the slot. Black Streets floods from
   the bottom while people upstairs still have light.
5. It leaves in under half an hour. Then the soaked quay walls fall in.

## 8. What you see and hear

**Looking up from the river.** The six strips read as bright lines on the hill:
a stair in the middle, a channel each side, white water in rain, green slime in
dry. Pipes run down every building in bundles, with tanks and break boxes on the
ledges. Water drips from every deck edge above you, never from open sky.

**Looking down.** Catch pits are dark squares with gratings at each street. At a
shaft you hear a roar and feel cold air before you see the grille. The river is
a flat dark band with lamps on the quay, then a line of mist where it drops.

**Looking across.** The other wall shows its walls: rows of drain holes, each
with a black or rust streak below, ferns in some, one or two running. Flood
marks are painted on every leg, with dates. Below -182 there are no curtains.

**Light.** The slot is lit only from its open mouth, lids and lamps, with ripple
light on the ceiling. Spray at the fall catches the only daylight down there.

**What makes it look real, not generated** [J]:

- Every pipe goes somewhere. It starts at a roof or a wall, gets fatter as it
  goes down, and ends in a pit.
- Stains start at a hole or a ledge and run straight down.
- Channels sit beside stairs, never across them, unless under a grating.
- The lowest storey is always the plainest and the most repaired.

## Take this

1. **The strip.** 15 m wide: a 3 m stair, a 900 x 850 mm stepped channel each
   side with 500 mm aprons, a 1.4 m catch pit at each street, homes on both
   edges. Six of them, floor to rim.
2. **The shaft.** One per strip, 2.3 m wide, in rock, up to 170 m in one drop,
   then a slowing chamber. The head is a building you can walk into: 6 x 6 m,
   with a trash rack, the spinning chamber, a grille and a tall vent pipe [J].
3. **Two drain tunnels,** 3 m wide, one in each valley wall, meeting the slot
   above -236 through flap gates, so the river cannot run back up them. Keep
   them clear of First Station. They are also secret ways.
4. **Two drain galleries,** 3 m wide, behind the tallest stacked walls, with
   drains fanning up and a valve wheel on each.
5. **The pump hall,** a 45 x 22 x 4 m tank beside First Station, with pumps.
   Make it taller, with big pillars, if a set piece is wanted.
6. **The flood storey,** -186 to -182, on 0.8 m legs, and the dry escape street
   above it at -181, joined to every building in Riverside.
7. **The shallow lake,** -24 to -4, on rock, with five to eight gates of 8 x 6 m
   and a spillway down one bank into the river.
8. **The wall kit.** 75 mm holes at 1.5 x 1.0 m, streaks, a foot drain, a street
   channel on top.
9. **The roof kit.** Two gullies, an overflow slot, a pipe that ends in a tank or
   break box every 10 to 12 floors.

## Don't take this

- A 182 m deep lake above homes, or rubble behind the dam instead of rock.
- One huge gate.
- Open channels on cliffs steeper than about 65 degrees.
- Bedrooms below -182 in the valley, or below -232 in the slot.
- Tall sealed flood doors on light shopfronts.
- An upright grille as the river's only way out.
- Water pipes in the fill behind a tall wall, unless you want that wall to fall.
- Waterfalls from the undersides of decks with no roof or pipe above them.
- The Tokyo hall sized as if we needed it. It serves a whole river basin.

## If one main support were blown out

| Blow this | What follows [D, J] |
|---|---|
| One stepped channel | Its 3 m stair is a waterfall; closed |
| One catch pit | Water jumps to the street, floods shops |
| One shaft head | Two channels overflow; strip closed |
| A drain behind a wall | Wall bulges, then bursts at mid-height |
| One flood-storey leg | Bay sags; frame must bridge 10 to 12 m |
| Bars at the slot's end | Water leaves faster; no harm |
| Slot's end blocked | Slot fills 2 m a minute |
| One 8 x 6 m gate | River brim-full; quay steps go under |
| 5 m hole, shallow lake | About the same; a loud jet |
| 5 m hole, deep lake | 700 m3/s; valley floor floods |
| Middle of the arch | Hole; load may arch round it |
| Side rock of the arch | Whole dam goes, as at Malpasset |

**Which goes first in one storm** [J, from the cases]:

1. Old thin walls, over 10 : 1, with a leaking drain behind.
2. Walls 6 to 8 m high on fill whose holes are blocked.
3. Roofs with one blocked gully and a high parapet.
4. Shopfronts and light walls in the flood storey, as intended.
5. Quay walls, just after the river falls.
6. Gate arms, at a brace or a hinge.
7. The dam, and then at its banks, not its middle.

## What to add to the collapse tester

These are the smallest changes that would let it see water.

1. **Wet faces.** On any face marked wet, push 9.81 kPa per metre of depth.
2. **Wet fill.** Below the water level, push 12.9 kPa per metre of depth, not 6.
3. **Wet ground.** Half the bearing pressure for sand below the flood line.
4. **Lift.** Full pressure under the wet edge, falling to nothing at the dry one.
5. **Moving water.** Push in kPa = 0.5 x shape x speed squared: shape about 2
   for a square leg, 1.5 for a wall. That is 11 and 8.5 at 3.4 m/s.
6. **Standing water.** 1 kPa per 100 mm on any roof or deck with a parapet.
7. **"Blow the drain".** Turn a wall from drained to full and run again. Each
   retaining wall should pass drained and be allowed to fail full.
8. **Arches.** The tester sees weight, not arching or water. Today its result
   for the dam says nothing about whether the dam holds the lake. The plan's own
   notes say a 10 x 5 m hole in the dam passes one check; at full depth that
   hole would pour about 1,800 m3/s [D].

## Checked, and still weak

- **Two sources agree:** the rain record; the western tunnel's flow and shaft
  depths; the stair limit; Folsom's flow; the depth-times-speed limits;
  HafenCity's levels; the Po Shan drains; Tokyo's sizes; the Chongqing level.
- **One source, but it is the standard itself:** channel, catch pit and drain
  hole sizes; the rain table.
- **One source:** the lake rise at Hongqi; Yiu Hing Road's water pressure.
- **Sources differ:** Taum Sauk's peak (7,700 or 8,200 m3/s) and gap (200 or
  207 m). Malpasset's wave height is given as anything from 20 to 50 m, so I
  left it out.
- **My flood levels are hand sums** with weirs and steady flow. They are good to
  perhaps half a metre for small flows, and much worse close to the dam. The
  slot's slope is not in the plan; I tried 1 in 100 and 1 in 200.
- **The catchment split** is nearest-strip only. It ignores streets that would
  lead water sideways.

## Not found

- How much ordinary water the plan's river carries, or what feeds it.
- Any real city that drops storm water 400 m or more in one system. The deepest
  shafts found are about 170 to 195 m, so ours are two or three in a row.
- Mainland China's limits for tall drop manholes, and Hong Kong's legal rule for
  rain pipe sizes.
- A sourced value for mud pressure behind a dam.
- The width of the Kuala Lumpur road-and-flood tunnel from a primary source.
- **Pages that would not load:** the American dam regulator's Taum Sauk page and
  the survey's own report (403), the Kemper Arena case page (404 and 503), a
  United States gate design chapter, the Hong Kong slope manual, HafenCity's
  English site, and a second copy of the stair paper.

## Sources

[HKO]: https://www.hko.gov.hk/en/wxinfo/pastwx/mws2023/mws202309.htm
[GIA]: https://www.info.gov.hk/gia/general/202310/04/P2023100300488.htm
[SDM24]: https://www.dsd.gov.hk/EN/Files/Technical_Manual/technical_manuals/Corrigendum_No.1_2024_Stormwater_Drainage_Manual.pdf
[SDM]: https://www.dsd.gov.hk/EN/Files/Technical_Manual/technical_manuals/SDM_2018_5th.pdf
[TGN30]: https://cedd.gov.hk/filemanager/eng/content_427/TGN%2030_4.pdf
[TGN27]: https://cedd.gov.hk/filemanager/eng/content_427/TGN%2027_1A.pdf
[CP1]: https://www.cedd.gov.hk/filemanager/eng/content_73/C2405_1A.pdf
[CP5]: https://www.cedd.gov.hk/filemanager/eng/content_73/C2405_5A.pdf
[CP6]: https://www.cedd.gov.hk/filemanager/eng/content_73/C2406_1A.pdf
[IPC]: https://codelibrary.amlegal.com/codes/chicago/latest/chicago_il/0-0-0-2692790
[NBS]: https://nvlpubs.nist.gov/nistpubs/Legacy/MONO/nbsmonograph31.pdf
[KEMP]: https://eng-resources.charlotte.edu/failurecasestudies/?p=178
[STAIR]: https://www.dpri.kyoto-u.ac.jp/nenpo/no48/48b0/a48b0p64.pdf
[MERBOK]: https://uk.news.yahoo.com/typhoon-merbok-turns-hong-kong-051808238.html
[HKW1]: https://www.dsd.gov.hk/EN/Files/Technical_Manual/technical_papers/PM1201.pdf
[HKW2]: https://www.dsd.gov.hk/EN/Files/Technical_Manual/technical_papers/PM1101.pdf
[HV]: https://www.dsd.gov.hk/others/HVUSSS/doc/paper/IWA%20PIA%202012%20-%20HVUSSS%20-%20ES%20and%20PD.pdf
[GCANS]: https://www.ktr.mlit.go.jp/ktr_content/content/000812778.pdf
[NIPPON]: https://www.nippon.com/en/views/b06302/
[EPD]: https://www.epd.gov.hk/epd/english/environmentinhk/water/guide_ref/guide_wpc_stp_8.html
[SEW]: https://www.dsd.gov.hk/EN/Files/Technical_Manual/technical_manuals/Sewerage_Manual_1_Eurocodes.pdf
[FC]: https://www.bd.gov.hk/doc/en/resources/codes-and-references/code-and-design-manuals/FoundationCode2017.pdf
[GG1]: https://www.cedd.gov.hk/filemanager/eng/content_106/eg1_20200601.pdf
[POS]: https://www.cedd.gov.hk/filemanager/eng/content_454/IN_2025_05E.pdf
[POS2]: https://ginfo.cedd.gov.hk/hkss/filemanager/common/publications-resources/list-of-technical-papers/224_Chau%20et%20al%20(2011)_Innovative%20approach%20for%20landslide%20prevention_a%20tunnel%20and%20subvertical%20drain%20sys.pdf
[PORT]: https://www.cedd.gov.hk/filemanager/eng/content_89/p1_combined.pdf
[KLL]: https://ginfo.cedd.gov.hk/hkss/filemanager/common/publications-resources/list-of-technical-papers/405_Wong%20&%20Ho%20(1997)_The%2023%20July%201994%20landslide%20at%20Kwun%20Lung%20Lau%20Hong%20Kong.pdf
[GEO103]: https://cedd.gov.hk/eng/publications/geo/geo-reports/geo_rpt103/index.html
[ER377]: https://www.cedd.gov.hk/filemanager/eng/content_1181/er377.pdf
[QJP]: https://media.geolsoc.org.uk/iaeg2006/PAPERS/IAEG_137.PDF
[HQP]: https://journal.probeinternational.org/2025/11/13/the-lesson-of-hongqi-grand-bridge/
[EOS]: https://eos.org/thelandslideblog/hongqi-bridge-1
[JIE]: https://m.jiemian.com/article/4878574.html
[IFENG]: https://news.ifeng.com/c/7z4Qq9kcqRM
[SCREEN]: https://assets.publishing.service.gov.uk/media/5ec7a8c386650c76af0699f0/Withdrawn_-_Trash_and_Security_Screen_Guide_2009_-_report.pdf
[HAF]: https://lsbg.hamburg.de/resource/blob/782550/874cd074009d00ca90c5a980282e7119/merkblatt-flutschutz-in-der-hafencity-flutschutzbeauftragte-data.pdf
[HAF2]: https://www.deutschland.de/en/topic/life/hamburger-hafencity-four-facts-flooding-concept
[P936]: https://www.wbdg.org/FFC/DHS/femap936.pdf
[TB1]: https://www.ezview.wa.gov/Portals/_1492/images/FEMA%20Tech%20Bulletin%201.pdf
[WRL]: https://knowledge.aidr.org.au/media/2334/wrl-flood-hazard-techinical-report-september-2014.pdf
[AIDR]: https://knowledge.aidr.org.au/media/3518/adr-guideline-7-3.pdf
[VAJ]: https://structurae.net/en/structures/vajont-dam
[MAL]: https://www.barrages-cfbr.eu/IMG/pdf/2022_06_04_cfbr_malpasset_geology_engineering_humanities_2018-186.full.pdf
[MAL2]: https://damfailures.org/case-study/malpasset-dam-france-1959
[EM]: https://damtoolbox.org/images/a/af/EM_1110-2-2200.pdf
[RIT]: https://www.coastalwiki.org/wiki/Dam_break_flow
[FOL]: https://damfailures.org/case-study/folsom-dam-california-1995
[FOL2]: https://www.iahr.org/library/info?pid=25906
[TAUM]: https://damfailures.org/case-study/taum-sauk-dam-missouri-2005
[USGS]: https://pubs.usgs.gov/sir/2006/5284
