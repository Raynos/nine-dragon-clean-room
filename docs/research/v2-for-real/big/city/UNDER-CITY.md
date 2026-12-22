# The under city: a plan

Everything below about -12 m. It follows `ONE-CITY.md`, `CITY-BRIEF.md` and
`story-v2/both-hands-bible.md`.

**This is a plan with a first model.** The model builds and nearly all of it
carries its own weight, but most of its walls of streets fail at double load.
T is the main tower, the Lantern.

**The idea.** The deeper you go, the narrower, wetter and brighter it gets. Then
a gate shuts and it is black. Then, under the river, it is gold.

## Where this stands

Written on 22 December, when the first building session stopped. The city under
-12 m is a model of 12,924 pieces, `under.py` in the work folder `under/`. It
builds. It has not been put in the shared `city/` folder.

Everything after this section is the older plan. Its ideas, secrets and mission
notes still hold. **Its positions do not**: read those from `skeleton.py`. It
has eleven districts and the skeleton has thirteen, so Coffin Row and Sparrow
Town have no sheet yet, and the other sheets need their new places.

### Counts in the repaired tester, 22 December, under the stricter rules

**These replace every other count on this page.** One build, every part tested
by itself: own weight, full crowd, full typhoon (wind factor 1.00). The rules of
commit 26da089c hold: a house drawn as one box counts with 1/1.8 of its strength
(timber 1/1.6), and a pin that holds like a clamp is refused. In every row but
the thin towers the load of a leaning wall was counted to the last round. Big
blocks only.

**A 0 here holds for that part standing alone, not for the city.** In the joined
city of an older state (2f2020b6) Hum Street, Coffin Row and the Red Door block
fell in the full storm, 1,247, 511 and 216 blocks, though each stood at 0 alone.
Why is not known yet: a neighbour's weight, the wind between neighbours or the
older leaning rule.

| Part                                    | Fell | Of    |
|-----------------------------------------|------|-------|
| Hum Street, switch hall                 | 0    | 2,123 |
| Foundry south                           | 0    | 3,701 |
| Sparrow Town east                       | 0    | 4,301 |
| Sparrow Town south                      | 0    | 2,723 |
| Coffin Row                              | 0    | 2,079 |
| Red Door block and both neighbours      | 0    | 2,397 |
| The Lid, Black Streets, shut gates      | 0    | 1,880 |
| Burial wall and stair, with the court   | 0    | 716   |
| Riverside huts, flood doors             | 0    | 688   |
| First Station                           | 0    | 591   |
| Freight yard                            | 0    | 193   |
| Foundry gate without the railway leg    | 0    | 152   |
| Arched bridges                          | 0    | 119   |
| Road on legs                            | 0    | 97    |
| Drowned Market                          | 0    | 60    |
| Medicine yard, cable tunnel's mouth     | 0    | 49    |
| Chimneys and temples                    | 0    | 39    |
| Pump pit, Auntie Kiu's block            | 0    | 22    |
| Temple Street, court, Kitchen Line      | 220  | 3,587 |
| Foundry west with the railway leg W1    | 161  | 2,891 |
| Thin towers and their small bridges     | 24   | 1,019 |
| Bars over the river's mouth             | 9    | 48    |
| Plank homes                             | 6    | 706   |
| Red Door walls, terrace                 | refused | one pin |

What falls, and why:

- **Temple Street.** One house, `d.tem0`, 15 m long and 70 m high, with no
  neighbour to lean on along the street.
- **Foundry west.** The railway's leg W1 breaks first, bent and sheared. With
  only its own beams, without the deck on top, it falls too, 66 of 66.
- **Thin towers.** Small bridges over gaps of less than about 5 m lose their
  hold. In this row the leaning load was dropped in the last round.
- **Bars.** The outermost bar and its post, which is 20 m high.
- **Plank homes.** Two stacks three boxes high and only 1.5 to 1.7 m wide.

**The Lid** fell at 233 and then, after a wrong mend, at 1,178. Four causes, one
behind the other: a slab of the lowest Black Street was cast to two arch feet
that sink under their load; the ends of the arches stood only partly on rock;
where the river bends, neighbouring decks lay in each other; and a deck laid
loose on its posts let them slip. Now the lowest street is a quay on rock, the
arches reach until the whole foot has rock, five arches share each bend, and the
deck of each arch is four lengths, each cast in one with its own posts.

**The Red Door block with real walls.** Six cross walls and a stair core stand
on the rock, and the floors lie from wall to wall on a hinge. The fronts carry
nothing but themselves, and every inner wall has its doors. It is concrete all
through; brick is only a skin on it. Before the stricter rules, at 1.5 times the
load, 0 of 973 fell; the hardest place at load 1.0 was a floor in bending at
74%. The low neighbour has a court round the leg of the railway bridge. At load
1.5 its older drawing lost 181 of 906; the drawing of today has been run at
normal load only.

### Mends that are worked out and not drawn

These wait for the owner's yes. Nothing of them is in the model.

1. **The Red Door's one stair**, ground to roof, inside the core. It is drawn
   and switched off (`INNER=1` turns it on), because it falls: 108 of 2,506
   blocks. Its landings `d.block.N.stS`, `.stW` and `.stH` end short of the walls
   that carry them. Draw them to the inner face of walls p and q: 2.89 m from
   the middle on floors 1 to 6, 3.025 m above, and `.stH` to 2.60 m at wall c.
2. **A back wall for `d.tem0`.** Concrete, 0.5 m thick, 7 storeys, between its
   cross walls at the back edge of the lowest storey, two pieces a bay, each on
   the one below. It takes the push along the street. The homes end in front of
   it; none is lost by count.
3. **Short bridges between thin towers.** Where the gap is under 5.2 m, one steel
   shelf 0.8 m deep and 1.6 m wide from one tower, 12 cm short of the other, in
   place of a deck on two shelves.

Coffin Row fell to 881 on the way and is back at 0. Its struts ended at a rough
corner of the face with no sound hill behind it. Every foot is now let in until
the rock behind it is whole. No district is finished.

**The cliff streets at -140 and -70 hang on beams in the face, not on the thin
shelf at the lip.** Measured level into the hill at each beam's height, every
one of 1,742 beams has over 36 m of rock behind it. The rock in the test cannot
crack, so the hold is a sum by hand (`tools/under/cone.py`): a cone 2.5 m deep
at 45 degrees, rock shared by two beams counted once, no cone where there is no
rock over the beam. The largest pull is 874 kN, held 3.0 times. The worst beam
is in Temple Street, 684 kN, held 2.8 times. This is for pull only, at normal
load. **The strength used, 0.14 MPa on the cone's base, is an assumption made
for this page. It has no source and must be checked.**

### Districts

"Shape" means streets, buildings and supports are in the model and tested. No
district is finished: none has its forty rooms, its boss place or its full mess.

| District       | State     | Still missing                           |
|----------------|-----------|-----------------------------------------|
| Coffin Row     | shape     | street life; now lit, a lamp to a home  |
| Temple Street  | shape     | brow to 15 m, net, burial stair         |
| Riverside      | shape     | denser quays; first stalls are in       |
| The Foundry    | shape     | light; eleven pumps, pump pit, drains   |
| First Station  | shape     | tables, grain store, switchboard, three |
|                |           | streets, front door behind the fall     |
| Black Streets  | shape     | first pass only; too dark to judge      |
| Red Door       | half done | gully or lower heap, old stair, steel   |
|                |           | wall with its slit, inside of theatre   |
| Hum Street     | half done | many gaps became plank homes; pit       |
|                |           | bridge, cable tunnel to the cliff       |
| Kitchen Line   | half done | street life on the podium               |
| Sparrow Town   | half done | three loose bridges, cages, nets        |
| Night Market   | half done | stalls and people only, on three floors |
| Drowned Market | half done | stalls and gallery only; waits for      |
|                |           | proof that the Drum holds the New Tower |
| The Well       | not begun | only the skeleton's tower is there;     |
|                |           | covered stair, wash-house, flooded hall |

Not begun anywhere: second ways round, flood floors, tunnel shops, going dark
one district at a time, the daylight check.

### The walls of streets, rebuilt

**The first model's passes were partly false.** The feet of the upper stacks
made blocks of rock in the tester that ran straight down behind the lower
stacks, and the lower floors gripped them. That support isn't there. Without it,
a wall of streets 180 m tall and 13 m deep fell at normal load.

What holds them up now:

- **On a sheer cliff** each street hangs on its own. Two steel beams go 2.5 m
  into the rock, with grout round them. A strut under each beam pushes on a
  concrete pad bolted to the cliff. No street stands on another, so their
  lengths and heights need not line up.
- **On a ledge** the old stacks stand 1.2 m off the cliff. Steel props cross the
  gap at every street, and are pinned so the stack can settle.
- **Coffin Row's pegs** went from 1.8 m to 2.5 m into the rock. The old ones
  passed in big blocks and fell in small ones: 2032 of 2946.
- **Ties between Sparrow Town's towers** lie on steel shelves and can slide.

All figures here are from the **old fast tester**, at normal load, with crowds
and a full typhoon. "Small" cuts the blocks to 0.6 of the size. The repaired
tester has seen none of this, so nothing here is proved.

| Part, tested together        | Big blocks | Small blocks |
|------------------------------|------------|--------------|
| Hum Street, switch hall      | 0 / 2497   | 0 / 3871     |
| Foundry walls, hearth        | 0 / 3033   | 0 / 4783     |
| Foundry south walls          | 1 / 3851   | 0 / 6420     |
| Temple, court, Kitchen Line  | 0 / 3366   | 0 / 7146     |
| Red Door terraces, climb     | 0 / 1406   | 0 / 2581     |
| Sparrow Town, first walls    | 0 / 4527   | 0 / 7142     |
| Sparrow Town, second walls   | 0 / 2722   | 0 / 4519     |
| Coffin Row                   | 0 / 2120   | 0 / 3354     |
| Plank homes in the gaps      | 0 / 1043   | 0 / 1379     |
| Sparrow Town, thin towers    | 0 / 955    | 0 / 3056     |
| Red Door block, neighbours   | 0 / 379    | 0 / 1130     |
| Lid and Black Streets        | 0 / 1852   | 0 / 2192     |
| First Station nave           | 0 / 566    | 0 / 1042     |
| Humped bridges               | 0 / 104    | 0 / 118      |
| Road on legs                 | 0 / 97     | 0 / 201      |

- **Still falls:** one arch over a street in the Foundry's south wall.
- **Close to the limit:** in most walls the worst joint is at 95 to 100%. At
  twice the load nearly every wall loses half its blocks or more.
- **Judged too kindly:** the Red Door block and its neighbours are storey
  shells. Drawn wall by wall, the block falls.
- **Taken as firm:** the rock right round each beam's hole.

### What every street has now

`life.py` dresses every length of street on the cliffs, in every district. The
same kit runs everywhere; it isn't made for one view.

- **Shops are open rooms** 2.2 m deep, with shelves, a counter, goods on hooks
  and somebody working. Some have the shutter half down, some are shut, and some
  are homes with a grille and a red shrine.
- **On the ground:** food carts, tables, stools, crates, buckets, gas bottles,
  plants, bicycles, hoses, litter and now and then a cat.
- **A line to walk,** 1.5 to 2.1 m wide. People keep to its sides.
- **The floor** changes every few metres, with patches, a barred drain, covers,
  steps and puddles.
- **Overhead:** wires, pipes, awnings, washing, cooling boxes, lanterns, and
  signs at different heights. Most lamp tubes hang across the street. One in
  seven is dead.
- **Signs** say only words from `story-v2/NAMES.md`. That list has very few words
  a shop would use, so 夜市, 晚安 and 樓梯街 come round often. About twenty plain
  shop words (tea house, noodles, barber, chemist) would mend it.

The mess is only drawn. The tester counts it as part of the 5 kPa of crowd on
every deck. A shop front is cut out of the picture of its building, but the
building is still tested as one whole shell.

**Kang's door** is at the top of five worn steps, on the street at -58. The
theatre's name, 紅門戲院, is over it. There is a mat, a brass sill, a tin canopy,
a ticket window, bills, bicycles and a noodle stall, and people are going in.
The mission speaks of thirty steps; the rest are the stair street below. Straight
lines from the top step to floor 40 of the New Tower (+121) are clear at all
seven points tried across the tower. The rest of the upper city was a stand-in
in that check, so it has to be run again with the real one.

| Picture in `shots/`         | What it shows                          |
|-----------------------------|----------------------------------------|
| `un-red-door.jpg`           | a street, from standing height         |
| `un-red-door-steps.jpg`     | Kang's door and its steps              |
| `un-sparrow-town.jpg`       | a street at the foot of the wall       |
| `un-temple-street.jpg`      | a covered street                       |
| `un-foundry.jpg`            | a hung street, high on the south wall  |

Coffin Row, the quays, the Black Streets, the station and the two markets don't
have the kit yet.

### Test results of the first model, kept for the record

All of these were run after both faults in `teststand.py` were fixed. The
numbers are blocks that fell, of blocks tested, in one block size only. Double
load means `LOAD=2`.

| Part                                 | Normal load | Double load |
|--------------------------------------|-------------|-------------|
| Station hall                         | 0 / 566     | 0           |
| Bars over the mouth                  | 0 / 63      | 0           |
| Lid and Black Streets                | 0 / 1852    | 47          |
| Lip foundry                          | 0 / 147     | 0           |
| Gate foundry, last street            | 0 / 358     | 187         |
| Riverside huts, flood doors          | 0 / 592     | 0           |
| Road on legs                         | 0 / 97      | 0           |
| Humped bridges                       | 3 / 104     | 3           |
| Kitchen Line blocks                  | 0 / 412     | 0           |
| Kitchen Line walls (`kit`)           | 0 / 880     | 692         |
| Red Door terrace                     | 0 / 74      | 0           |
| Red Door walls (`red`)               | 1 / 997     | 266         |
| Drowned Market gallery               | 0 / 48      | 0           |
| Coffin Row                           | 0 / 1514    | 1253        |
| Plank homes in other walls (`slot`)  | 0 / 4213    | 426         |
| Temple court and walls (`tem`)       | 1 / 1588    | all         |
| Hum Street, switch hall (`hum`)      | 37 / 1014   | all         |
| Sparrow Town, east walls (`spa`)     | 18 / 2164   | 1264        |
| Sparrow Town, south walls (`spr`)    | 6 / 2204    | 883         |
| Sparrow Town, towers and bridges     | 8 / 850     | 8           |
| Foundry, west walls (`fou`)          | 7 / 1288    | all         |
| Foundry, south walls (`fos`)         | 11 / 2659   | 621         |

**So the walls of streets have no spare strength.** The project asks for twice
the load, and every wall of streets fails that. Do not call them safe. The three
blocks of humped bridge are 13% of the volume tested there: a bridge fails.

Run earlier, on simple models that did not use the faulty code: the station hall
stands at twice its load in every block size and falls at three times in the
finer ones. With one pier gone it stands at normal load and falls at double. The
lid and the bars stand at three times.

**Not tested:** the station hall with rock that can fail and with the Gauge (6 m
away) and the Lantern (12 m) beside it, and any wall in a second block size.

### The Red Door block

- **Standing.** It is drawn and tested wall by wall: six cross walls and a stair
  core on the rock. The counts are in the table near the top.
- **Inside.** The theatre fills the west end, 8.6 by 13 m and two storeys high,
  with one girder over it. The stair and the east rooms reach the ground. The
  west end is where the mission makes it give way.
- **Falling, 4 m from its neighbours.** Falling as the mission says, it touches
  the low neighbour at 14.3 degrees and rests at 14.8. If its thin floors
  crumple the push is 41 MN. The worst cases are 43 to the west and 31 to the
  east.
- **Neighbours.** The low one is 30 m long, with feet 5 m into the rock and an
  end wall 2.2 m thick. It stands at 43 and 60 MN and falls at 86. The tall one
  stands at 31 and 37. If the floors were good concrete the push would be 53 to
  74 MN, more than either was shown to hold. The neighbours were tested as
  simple straight models, not as the turned ones in the city.
- **Nearer is gentler.** At 2 m the push is about 30 MN, at 6 m about 50.
- **Heap.** 10.6 m high in the middle with a 6 m cellar, 12.9 m with none, so
  about four floors, not two. In the gaps it is 10 to 11 m.
- **Clash with the story.** Its back is to the cliff, so the New Tower cannot be
  seen through the gap from the front street. It can from the rim above.

### Levels

Counted from the data: walkable levels at least 2.9 m apart, above plus below,
within 25 m of a point.

| Spot                      | Levels  |
|---------------------------|---------|
| Coffin Row, at -91        | 11 + 12 |
| Red Door cliff, at -79    | 13 + 15 |
| Furnace Row, at -108      | 9 + 14  |
| Sparrow Town, at -100     | 10 + 9  |

### Traps

1. **Never bolt a wall of streets to the cliff.** The stack settles, the rock in
   the tester does not, and the bolts tear. Let it stand free beside the rock.
2. **No stack one bay wide.** Its arches have nothing to push against. `run()`
   turns such gaps into plank homes.
3. **Never use `skip` in `stack()`.** The bay beside the hole loses an end wall.
   Make two shorter stacks.
4. **A hall under streets needs a real deck.** The temple court needed 2.4 m of
   deck on three rows of beams 3.4 m deep.
5. **`tm`, `peg`, `raw` and `tie` must be in the export list in `scene.py`.**
   They were missing once, and the tests ignored them without a word. `sync.sh`
   puts them back after it copies the shared files.
6. **Read the piece count of every test.** One of mine tested the wrong pieces
   and still gave an answer.
7. **Slabs are good concrete in the tester unless told otherwise.** Marking them
   as new concrete changes nothing.
8. **`under/w/` is an old copy.** Work in `under/`.

### What to do next, in order

1. **Light.** The quays, the temple piers, the houses beside the Red Door and
   Coffin Row were lit in the last minutes and now read at street level. The
   view `hearth`, the foundry, is still too dark: light it from its casting pit.
   The Black Streets (`black`) are nearly invisible.
2. **Cameras.** `market` and `court` were moved and work. `sparrow` stands in a
   lane but tilts up too steeply under an awning. `hearth` looks at bare rock.
3. **Spare strength.** Run the walls with `LOAD=2`, `fou`, `hum` and `tem`
   first, since they fall completely. Try thicker piers and shorter bays, then
   repeat in a second block size.
4. **Small faults.** The humped bridge that fails; the bridges `d.tie5`,
   `d.tie12` and `d.tie17`; and `d.redu0`, which still pokes into the great
   arch's east leg. `check.py` lists other pieces in kept space, among them the
   approved bars, block and neighbours. Go through the list.
5. **The station hall** with rock that can fail and both towers beside it.
6. **Story places** from the district table, then second ways round.
7. **Finish.** Six pictures, sheets for all thirteen districts, and then copy
   `under.py`, and nothing else, into `city/`. The skeleton drops its solid Red
   Door box by itself once that file is there. The additions to the tester are
   in `patch_ts.py`. The skeleton's owner must take them too, with the longer
   export list, or Coffin Row and the Red Door block will be tested wrongly.

How to run things, from `under/`:

- `python3 scene.py` builds, and `python3 check.py under` lists broken rules.
- `./try.sh "d.coffin*+d.hum*"` tests groups. Results go to `try.log`.
- `dbg.py "d.fou*"` shows what fails first. It needs the tester's own Python, in
  `collapse/venv`.
- From the folder above, `./mini-job pic under quay` draws one view.

## The ground it stands on

Read from the skeleton's ground file. Heights in metres.

| Piece                   | Height       | Size and place                 |
|-------------------------|--------------|--------------------------------|
| Valley floor            | -186         | solid rock from wall to wall   |
| Open river              | bed -190     | 16 m wide, west side of gorge  |
| The fall                | -190 to -240 | at z 12, just west of T        |
| The black mouth         | -186         | 34 m long, 28 m wide, barred   |
| The slot, under the lid | bed -240     | 28 m wide, runs out south      |
| The lid                 | top -185     | a street, on arches            |
| Hollow under T          | down to -246 | radius 32                      |

**The lid works at -185.** Its arches are 4 m wide and 3 m thick, one every 8 m,
and carry a street with three storeys of homes. They leave 43 m of air at the
walls of the slot and 51 m in the middle. With the river 2.5 m deep, the street
stays 2.5 m above the water.

**Still needed from the skeleton:**

1. Nothing crossing the middle 14 m of T.
2. A district number of its own for the Black Streets. The skeleton now counts
   everything below -189 as the First Station, so the two can't go dark apart.
3. Nothing over six storeys on the valley floor above the station's hall:
   x -70 to -36, z -175 to -45.

## Keeping the secret

People say the First Station drowned. For eleven levels the fall must look like
only a fall: the river drops into a black mouth, and that is where it goes.

**The alibi.** The Foundry stands on the lip. Its hammers explain the noise, the
shaking, and the intake that takes some of the river. The water from the wheels
comes back out behind the fall, where nobody can see it.

**Every other way in is shut by something you can see:**

| Way in                  | What shuts it                              |
|-------------------------|--------------------------------------------|
| Glide or climb into the | Steel bars right across, 25 cm apart, on   |
| mouth                   | beams 2.4 m deep. A hook catches and holds,|
|                         | and you hang there in the spray            |
| Swim over the fall      | An upright steel rack across the river     |
| The stair by the fall   | The pump house stands on it until M10      |
| The gate at the lip     | Steel, 20 by 14 m. Opens once, in M10      |
| Fan shafts in the lid   | Turning blades, over a locked grille       |
| The drains, all levels  | Round iron grilles, bolted on the inside   |
| T's pool                | A floor of glass blocks 40 cm thick        |
| The cable shaft         | The cable fills it. Plates welded over it  |
| The slot's far end      | The same bars, where the river leaves      |

## Notes for missions M11 and M12

**How people get locked in (M9, M10).** An open quay can't be locked, and its air
can't go bad. So when Riverside closes, steel flood doors drop along the water
and the quays become a sealed tunnel. The gate is the only way out. It opens for
an hour to bring out the pumps. *This is new. The story needs to agree to it.*

**The way down (M11).** The pumps are gone, so the stair they stood on is open.
Tao leads two hundred people down it, 54 m, right beside the fall, into the
Black Streets. Then through the drains: eight rooms in the rock between the slot
and T.

**The clue (M11).** By now the Foundry is cold and its hammers have stopped. The
hum has not. Nobody says so. It is there to be heard at the top of the stair,
and it is louder at every room of the drains.

**A second clue, for sharp eyes.** On the top landing, two worn steps lead
sideways into the falling water. People will take it for a washing place.

**The way in (end of M11, start of M12).** The drains end at a wall, warm to the
touch, and humming. The player can't open it. People beat on it, and it is
opened from the inside.

**The way out (end of M12).** From the hall a tunnel climbs 60 m to a ledge
behind the fall. The player walks through the thin edge of the water, onto the
two worn steps they passed in M11, and out through a section of the bars that
turns out to be a door. Its bolt was always on the inside. They look up and see
the fall they have known since level 1. It was the front door.

**After that** the barred door stays open. It is the quick way in, and it is how
nine thousand people can walk out in the ending.

## Thirteen districts, each a word a child could draw

| No. | District        | Shape   | Height       | Levels | Boss         |
|----:|-----------------|---------|--------------|--------|--------------|
|   1 | Night Market    | Fan     | -14 to -36   | 19–20  | Pui's watch  |
|   2 | Kitchen Line    | Comb    | -28 to -64   | 1–3    | Rail King    |
|   3 | Red Door        | Zigzag  | -8 to -86    | 1–3    | Kang         |
|   4 | Drowned Market  | Vault   | -88 to -118  | 4–6    | Madam Rain   |
|   5 | Hum Street      | Ribcage | -66 to -92   | 4–6    | Foreman Wu   |
|   6 | The Well        | Ring    | -12 to -150  | 4–6    | Mrs Yiu      |
|   7 | Temple Street   | Brow    | -120 to -152 | 7–9    | Brother Shek |
|   8 | Riverside       | Ribbon  | -186 to -152 | 7–9    | Lady Sung    |
|   9 | The Foundry     | Dam     | -190 to -146 | 10–12  | Master Lo    |
|  10 | Black Streets   | Crack   | -240 to -189 | 10–12  | Fok          |
|  11 | First Station   | Keyhole | -246 to -203 | 10–12  | Captain Yip  |
|  12 | Coffin Row      | -       | -            | 7–9    | Chow         |
|  13 | Sparrow Town    | -       | -            | 13–15  | Szeto        |

The under city has 13 districts and 13 shares of content, one each. Eleven are
for levels 1 to 12. Sparrow Town and the Night Market come later. The levels are
those of a district's camps and its head, from `story-v2/bosses-and-zone.md`.

The missions keep their own places. Tao still lands in the Night Market at level
1, so its streets and rooms are needed then; only its camps and its head wait.
Missions 5 to 7 still pass through Red Door.

## The walk down

| Level | Where                         | Height, and how you get there      |
|------:|-------------------------------|------------------------------------|
|     1 | Cable car, Night Market       | He falls from about +40 to -20     |
|     2 | Station, Kitchen Line         | -28, down the market's back steps  |
|     3 | Red Door, the stair in rain   | -14 to -86, one stair              |
|     4 | Drowned Market                | -104, through the foot of the stair|
|     5 | Hum Street, the theatre roof  | -78, then up to -8 by lift         |
|     6 | Red Door block                | -62 to -8. It falls                |
|     7 | The gap, the company lift     | -14, then far up and back          |
|     8 | Temple Street, burial stair   | -136, then a stair to -186         |
|     9 | Gaming house over Riverside   | -160                               |
|    10 | Foundry, the steel gate       | -186                               |
|    11 | Black Streets, the drains     | -186 to -240                       |
|    12 | First Station                 | -246                               |

It is not one long stair. Levels 5 to 7 climb back to daylight, so the player
sees the market again before the last drop.

## The district sheets

Each share gets 40 places to enter: 10 ways between levels, 7 fights, 8 shops,
9 homes, 6 secrets. A sheet says only what is special.

### 1. Night Market

- **Streets:** three curved terraces, 18 m deep, stepping down toward the drop.
  Alleys between stalls run downhill like the ribs of a fan.
- **Stands on:** rock, filled level behind stone walls 7 m high.
- **Story:** he falls through three signs into the middle terrace. The valve hall
  is behind the top one: a round brick room with a wheel for every street.
- **In and out:** steps from the start square, the station below, a bridge to T.
- **Doors:** shops lead. The valve hall is the fight.
- **Dark:** canopies go out from the edge inward. Only stoves stay lit.
- **Only here:** six streets stay blazing when all the rest is dark.

### 2. Kitchen Line

- **Streets:** five thin blocks, end-on to the valley, 14 m apart. The train runs
  through all five at the third floor. Lanes hang between them at three heights.
- **Stands on:** rock. Over the track each block sits on a frame of deep beams.
- **Story:** the Rail King, on the train roof, past people's kitchens.
- **In and out:** the station, the train, a lane into Red Door.
- **Doors:** homes lead. Cooks sell from windows to stopped trains.
- **Dark:** the train stops between blocks, and people lay planks to it.
- **Only here:** ride a train roof through somebody's home.

### 3. Red Door

- **Streets:** one cleft in the cliff, 34 m wide and 40 m deep into the rock. One
  stair zigzags down its south side for 72 m.
- **Stands on:** the stair is cut in rock, with stone landings.
- **Story:** Kang at the top of the stair. The Red Door block stands alone by the
  lift, 24 by 14 m, 18 floors, foot at -62. The crew lives over the theatre.
- **The fall (M6): it folds, in two steps.** First the seam at floor 7 breaks
  from the cliff side, over 9.6 of the house's 13.2 m, and 647 of the 648 blocks
  of the twelve new floors lose their hold. A few minutes later the cistern under
  the theatre gives way and the six old floors go from the bottom. In the end a
  heap of 10 to 11 m, and next door's end wall stands open for all to see.
  One sum by hand: the new floors, 48 MN with half the crowd, have their weight
  3.1 m behind the strip that still holds, so nothing pushes them towards the
  street. Where the rubble lands and what it does to the two neighbours is still
  being checked; there are no numbers for it yet.
- **After it:** Kang's door frame stands in the street at -14, and the crew lives
  behind it. That is the hideout.
- **Only here:** the company lift goes past every night at the same minute.

### 4. Drowned Market

- **Streets:** a hall 60 by 42 m, 24 m high, with half a metre of black water on
  the floor, so that he can wade through all of it. Two galleries of shut shops run round it.
- **Stands on:** 15 brick piers and the vaults between them, on rock.
- **Story:** Madam Rain, one lit sign, and the water that gives her away.
- **In and out:** the foot of Kang's stair, a boat passage, a drain below.
- **Doors:** secrets lead, all below the water line or up in the vaults.
- **Dark:** the one sign goes out. You hear the hall instead of seeing it.
- **Only here:** pole a market boat between the piers.

### 5. Hum Street

- **Streets:** a spine tunnel 90 m long and 12 m wide. Ribs every 9 m make side
  rooms, half of them switch rooms and half homes.
- **Stands on:** it is cut in solid rock. The ribs are concrete arches.
- **Story:** Foreman Wu among live switchgear.
- **In and out:** Red Door, the Well, a cable shaft to T.
- **Doors:** workshops and repair counters lead.
- **Dark:** the hum stops. The silence is the alarm.
- **Only here:** each district's breaker is here, with its name painted on it.

### 6. The Well

- **Streets:** the inside of T, a street round the wall every 12 m, above a pool.
- **Stands on:** its own ring wall, down to rock.
- **Story:** the "ghost lamps". The pool has a floor of old glass, and the
  station's lights blink up through it.
- **In and out:** a bridge at almost every third ring.
- **Doors:** the most ways between levels of any district.
- **Dark:** rings go out one at a time, from the bottom.
- **Only here:** the longest drop in the game that ends in water.

### 7. Temple Street

- **Streets:** a hollow in the cliff 80 m wide and 26 m deep, under a brow of
  rock. Small temples and undertakers stand in two rows inside.
- **Stands on:** its houses stand on the rock floor. Nothing holds the brow but
  the rock itself, with six stone props under its thickest part.
- **Story:** Brother Shek in the court, ash falling. He opens the burial stair: 50
  m down inside the rock to the river, wide enough for a coffin and four people.
- **Doors:** homes and secrets lead.
- **Dark:** incense coils go on glowing. It is the last place to feel safe.
- **Only here:** hang a lit coil, and it burns for an hour of real time.

### 8. Riverside

- **Streets:** two quays along the bend, 9 m wide, with houses on posts between
  them and the water. Five streets, one after another.
- **Stands on:** the quays on rock. The posts on the river bed.
- **Story:** Lady Sung's low gaming house, on a ledge at -160. From its window the
  five streets go dark, one by one, toward the gate.
- **In and out:** the burial stair, boats, two lifts that die with the lights.
- **Doors:** food and gambling lead.
- **Dark:** the great set piece. Then packed bags, and bad air by the next day.
- **Only here:** cross on moving boats.

### 9. The Foundry

- **Streets:** one building right across the lip, 60 m long, over three arches.
  The river runs through one and turns the hammers. A street runs through one.
- **Stands on:** four piers on the lip of rock above the falls.
- **Story:** Master Lo on iron plates over the melt. In the middle arch is the
  steel gate, 20 by 14 m, sliding in the piers.
- **Doors:** workshops and fights lead.
- **Dark:** the melt stays bright red for a night, then cools.
- **Only here:** have a sword made while you stand and wait.

### 10. Black Streets

- **Streets:** the slot below the fall, 28 m wide and 250 m long, under the lid,
  with seven streets stacked up each side. Closed for a year: washing on the
  lines, tables laid.
- **Stands on:** walls of piers and homes against the cliff, foot on the river
  rock. Small bridges brace one side against the other.
- **Story:** two hundred people led down by one lamp. The **drains** are a
  dungeon of eight rooms, shaped like a root, joining every level above.
- **Doors:** all 40 are open, because nobody was left to lock them.
- **Dark:** it starts dark. In the ending, the first street to light is here.
- **The lowest street is a quay** at -237.3, one metre above the buried river,
  with a rail and steps to the water in two places.
- **Only here:** you carry the only light, and people follow it.

### 11. First Station

- **Streets:** a round hall under T, 60 m across, then a passage to a long hall
  under the river, 130 by 34 m and 43 m high, with a nave for the wheels and an
  aisle on each side. Three streets run up each long wall, and eight side
  streets go back into the rock.
- **Stands on:** four rows of piers, 3.6 m square, one every 8.5 m. They carry a
  concrete deck 6 m thick, then 7 m of rock, then the river. The Gauge is 6 m
  away and T is 12 m away, so both need walls down to -246 on that side. Twelve
  more piers carry the lid of the round hall.
- **Story:** the wheels down the middle, Captain Yip on the walkway between them,
  supper for nine thousand, one boy still reading.
- **Room for them:** about 23,600 m² of floor by my sum, or 2.6 m² each. That is
  crowded, as it should be: they have been hiding here.
- **Dark:** never. It is the one place the company can't switch off.
- **Only here:** look up through black water and see the city you came from.

## Climbing, hooking and gliding

The hook reaches 15 m, and no climb goes over 30 m without a ledge. Two jumps
clear 11 m safely. The umbrella glides 4.4 m for each metre it falls.

- **Climbs:** T's outer wall; the bare rock beside the falls (54 m, one ledge);
  the wall left where the Red Door block stood; up under the market terraces.
- **Hook lines:** under the bridges of the Black Streets, 24 to 30 m apart, with
  a sign or a pipe in the middle; across the Kitchen Line, block to block.
- **Glides:** from the market rail round T to Riverside: 170 m down, so there is
  height to spare for a full circle. Not into the slot: bars and
  the lid stop that.
- **Wall-runs:** the outside of the bend, and the wet walls of the crack.

## Views to be proud of

1. From the market rail: the bend, T's open side, the river, neon to the falls.
2. Looking up from Riverside: bridges crossing, and a strip of sky.
3. Down the Well at night, with the lamps blinking under the water.
4. From the gaming house: five streets going dark.
5. Through the gate as it shuts: the last light, a line, then nothing.
6. First sight of the long gold hall.

## Daylight

- **The Night Market** is open to the sky.
- **Red Door's cleft** should get some near noon.
- **The Well's pool:** noon sun from late April to late August.
- **The First Station:** noon sun through the glass, mid May to early August, up
  to 105 minutes a day.

The last two are worked out for a tower rim at +45, 29.6 degrees north, and
nothing crossing the middle. The rest are guesses until I can measure them on
the skeleton.

## Going dark

Each district hangs on its own cable with one breaker in Hum Street. Its lights
stop at its own edge, so from above a whole shape goes out: the fan, the ring,
the ribbon, the crack. In the data every lamp, sign and window names its
district, so one word switches it.

## The weak points

- **The First Station's roof** had to get thicker. The first design (deck 5 m,
  piers 10 m apart) passed at twice its load only when the model was cut into
  big blocks. Cut finer, it fell. The new one (deck 6 m, piers every 8.5 m)
  stands at twice at every block size tried. The load is 11 m of rock and 120
  kPa of water or homes. The rock is counted only as weight.
- **If the station loses a pier,** it stands at normal load every time. At twice
  its load, the first design fell in 18 of 24 tests and the new one in 4 of 9.
  So one lost pier is safe, but it uses up the spare strength.
- **The lid** stands at three times its load. With one arch gone it stands at
  twice. Nothing falls, but the joints under the homes above it give way.
- **The bars** stand at three times a load of people and wreckage.
- **Two towers beside the hall.** Not tested. The tester treats rock as if it
  never gives, so it can't show a tower pressing on the hall's side.
- **Floor for nine thousand people** must be counted again on the real ground.
- **Noon sun in T** was worked out for the old tower, and must be done again.
- **Temple Street's brow** hangs 26 m. If it fails, the hollow gets shallower.
- **Homes over the train** need big beams. If they fail, the blocks get lower.
- **T** is the way between six districts. If the skeleton gives it few bridges,
  the middle of the under city goes quiet.
