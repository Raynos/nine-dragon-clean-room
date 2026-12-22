# Destructible worlds: how games made buildings that really fall

How other games hold a building up, break it, and keep playing afterwards. It is
written for a city 500 m tall that must stand on its own or fall on its own,
in a browser and on a phone.

**Marks.** [S#] is a source, listed in section 17. **[derived]** is arithmetic
or a test done for this study. **[judgement]** is an opinion. "Not found" means
exactly that. Figures from talk videos come from automatic captions, so treat
them as close, not exact. No earlier study in this folder covers destruction.
[Earlier work](earlier-work.md) section 12 has first sums for one lost support,
and this study builds on them.

## 0. The ten most useful findings

1. **Give every building a skeleton the computer can count.** Foundations,
   columns, floor panels and infill walls, each linked to what it rests on.
   Three questions then decide everything. Does it still reach the ground? Is
   its weight still over its supports? Is any support carrying too much? Red
   Faction Guerrilla, Instruments of Destruction and two browser games all work
   this way. One browser version is under 200 lines [S11, S15, S44, S45].
2. **"Still touching the ground" is not enough.** Teardown, Fortnite and Space
   Engineers stop at that question. A Teardown house can hang on one 10 cm cube
   [S1]. That rule would pass a floating street held by one railing.
3. **The same check is the proof that the city stands.** When Volition switched
   on real stress, its artists' first buildings fell down. They threw them away
   and learned to build with beams and foundations [S6, S7, S11]. Run the check
   when a building is made, not only when it is bombed.
4. **Strong bones, weak skin.** A nine-storey browser test block shattered like
   glass when every joint was equally strong. It behaved once the frame was
   100 to 300 times stronger than the infill walls [S43].
5. **A building on four legs has no spare.** Lose one corner leg of a 2 x 2
   frame and the weight sits exactly on the tipping line. A 3 x 3 frame loses
   one leg and keeps 4.2 m of margin [derived, section 11]. Use nine columns or
   more, or a solid core. Losing a whole side of a 3 x 3 frame puts it back on
   that line, so the load rule must finish the job [derived].
6. **Check only the building that was hit.** One study cut a check from 13.1 to
   1.37 ms this way [S43]. In my test one building took about 3 ms and a city of
   1,200 took 456 ms [derived].
7. **The dear part is moving pieces, not deciding what falls.** Control allowed
   about 200 moving bodies on screen [S16]. A browser war game starts turning
   small pieces to dust once 70 chunks are falling [S45]. Drop big whole
   sections, then a few loose pieces, then dust.
8. **Break the worst piece, wait, look again.** Keen's code breaks one block and
   waits ten frames [S36]. The Finals added a stage where pieces hang, bend and
   creak before they drop [S18]. The delay is what makes it readable, fair and
   cheap.
9. **Plan the ruin.** A DICE producer says the end of a Bad Company 2 match had
   no cover left and was almost unplayable [S27]. A developer of that game says
   it rarely became a problem, because rubble made new cover [S11]. Both point
   the same way: design what is left. Battlefield 6 maps were laid out three
   times: whole, half broken and destroyed [S30]. Cores, rock and lone pillars
   stay.
10. **No game here has a 500 m drop.** A 3 x 3 m floor panel weighs 4.3 t. After
    a 100 m fall it lands with about the energy in 1 kg of TNT [derived]. The
    physics engine now and then lets such a panel pass straight through a
    floor. Section 12 has the test and a cheap cure.

## 1. The structure models, side by side

"Reach" is how far a piece may stick out sideways with nothing under it.

| Game | What decides if it stands | Weight counts? |
|---|---|---|
| Teardown | One connected lump | No |
| Fortnite | Joined to world or not | No |
| Space Engineers | Joined or not | Code exists, off |
| Medieval Engineers | Weight passed to supports | Yes |
| Valheim | Support fades with distance | No |
| 7 Days to Die | Mass against glue | Sideways only |
| RF Guerrilla | Stress in links | Yes |
| Instruments of D. | Mass over strength, by layer | Yes |
| The Finals | "Strain" layer, then hinges | Not published |
| Battlefield | Parts with health states | No [judgement] |
| Control | Joints between chunks | Static shell |
| Crackdown 3 | Fractured chunks on servers | Not found |
| Faultline (web) | Reach, balance, crushing | Yes |
| Voxel Front (web) | Reach, bending, tipping | Yes |
| blast-stress (web) | Stress in every bond | Yes |

| Game | Piece size | Reach |
|---|---|---|
| Teardown | 0.1 m cube | No limit |
| Fortnite | 5.12 m tile, 3.84 m wall | No limit |
| Space Engineers | 2.5 m or 0.5 m cube | No limit |
| Valheim | Beams and tiles | 10 wood steps |
| 7 Days to Die | One block | 8 wood, 12 concrete |
| Faultline | 0.25 m cube | 3 m concrete |
| Voxel Front | 0.2 m cube | 4.4 m concrete, 2.2 m brick |
| Nine-storey test | ~930 chunks, 30 m | From stress |

Sources: S1, S31, S33 to S38, S43 to S45. The Valheim steps are [derived]: a
drop from 100 to 10, losing a fifth each step. The two web reaches are their
makers' settings for play, not engineering.

**What this shows.** There are three families [judgement].

- **Touching.** Cheap, easy to trust, and it allows floating things.
- **Fading support.** One number per piece. Easy to show in colour. It limits
  reach, but a thin post can hold up any weight. It also limits height: Valheim
  wood runs out after 17 pieces stacked up and iron after 53 [derived from S34],
  so it cannot carry a 500 m city.
- **Real load.** Needs weight and strength. It is the only family that makes a
  heavy building fall because its legs are thin. It is the one to use here.

## 2. Red Faction Guerrilla and Instruments of Destruction

**The closest match to what this city needs.** One designer worked on both and
explains the Instruments method in full [S15]. He says he wrote none of
Guerrilla's destruction code, so the layer rule below is Instruments' rule.
Guerrilla's exact stress sums were never published.

**What holds a building up.**

- A building is a set of boxes. The tool grows each box slightly. If two boxes
  now overlap, they get a **link**. The lowest boxes get a link to the ground.
- Instruments joins all the boxes into one body. Physics joints between boxes
  were tried and were slow and unstable.
- For stress, boxes are sorted into **layers by how many links away from the
  ground they are**. Going down from the top, it adds up the mass above each
  layer and the hit points in it. Too much mass for the hit points hurts that
  layer, and its neighbours a little. It asks again a moment later.
- **Its weak spot:** a layer pools all its strength, so it cannot see one
  overloaded column beside a strong one. The maker added a hack so that
  sections hanging to one side fall sooner [S15].
- Engineers would use finite elements. A Guerrilla programmer called that
  costly and not needed for a game, and used a rough stand-in [S12]. Its pieces
  are cut in advance [S11, S13].
- Guerrilla looked at everything in the world every few seconds [S6]. Take half
  the supports from one side and it buckles and falls that way [S11].

**Sizes and budgets.** The Instruments editor allows **600 boxes, 600 surface
details, 1,500 links and 8 joints** per structure. The small office on screen
uses 212, 80, 528 and 0 [S15, read from a frame at about 5:30]. That is 2.5
links per box [derived].

A Volition designer, writing about the next game, gives a 32 ms frame with 11 ms
gone before the first pixel [S9]. Guerrilla has empty land between its towns
because long views full of costly buildings were too dear to draw [S9]. The
ground could not be broken. One developer says it would have made the sums
heavier [S11]. Another says it added little to play [S53].

**How collapse is limited.** Debris does not hit other debris. It is removed by
age and count [S15]. Guerrilla's team also worked to stop too many sounds and
shakes at once [S8].

**What it needs from artists.** Real beams and a proper foundation [S11]. The
insides of walls, which nobody used to draw [S7]. The next game kept the broken
pieces hidden inside the building and showed them when it broke, and its lights
flicker and die as a building falls [S10].

**How play survives it.**

- Online rounds last about ten minutes, because by then the map is flat [S8].
- Some mission buildings come back if you destroyed them earlier [S11].
- Debris from your weapons can kill enemies, never you [S8].
- Asked how well its materials match real ones, the designer said "not at all"
  [S8].
- A straight-line story and breakable walls mix badly [S14].
- Testers never tried breaking things until the game taught them to [S8].

**What it looks like** [S15, frames viewed]. A mid-rise with its lower walls
gone stands for a moment on bare columns. The top storeys are still whole.
Broken stubs hang from the underside. The rubble round its feet is about one
storey deep, in flat slabs and short posts, not round rocks.

## 3. Teardown

- **Structure:** none. Cubes of 10 cm, hundreds of millions in a scene, each
  object on its own grid. A piece falls only when nothing at all joins it. The
  developer says players can then trust the world and plan [S1].
- **Faking weight:** some buildings are made of several parts held by joints
  [S1]. A real strength system has since been shown as a prototype [S4].
- **Hard part:** finding which pieces of a very large object are still joined.
  At the 2020 early release, big houses stood even with nothing under them. The
  fix came a few months later [S1]. The developer's next engine stores cubes in
  8 x 8 x 8 blocks and skips empty ones [S5].
- **Size limit:** about 4,000 cubes across, so roughly 400 m [S1, derived]. It
  came from a limit on texture size in that engine, which newer graphics cards
  avoid [S1]. As shipped, it would not hold this city.
- **Networking:** sending cubes was too much data. The server sends the *order*
  to cut ("this hole, here") and every machine does the same cut in the same
  order. Moving objects are sent separately, on a budget the maker gives as
  "around one Mbit per client", which must mean per second. A late joiner
  replays the orders, up to a limit. A full scene would be 30 to 50 MB [S2, S3].
- **Play:** nothing stops a player who can remove every wall. The game became a
  heist where planning is slow and the escape is timed [S1].

**Nintendo's voxel game** Donkey Kong Bananza reports over 100 million cubes per
terrain, with about 7% filled, stored in 8 x 8 x 8 blocks with empty ones left
out. Its 915 MB of terrain packs into 8 MB, or 37 MB with textures [S49, one
machine-translated report]. That is terrain, not buildings that carry weight.

## 4. The Finals

- **Structure:** all physics runs on the server. There is a "Strain" layer that
  decides what is overloaded, and a chunk layer that moves pieces [S18].
- **What the debug view shows** [S18, frames viewed]: a wall is covered in blue
  points, by eye about a metre apart, each linked to its neighbours. Longer
  lines run to the frame at the edges. In an arcade, each arch has a few points
  that fan down to its columns.
- **The new middle stage:** parts first come loose and hinge, swing, bend and
  sag. Floors become ramps. There is dust, creaking and piles of rubble [S18].
  In the before and after clip, a truss bridge between two towers is shot at
  one end. Before, it drops. After, the deck tears, sags and still hangs.
- **Networking:** no physics on players' machines at all. The server sends the
  place of each platform and piece [S21]. There are 12 players [S23].
- **What cannot break:** the ground and what is joined to it [S22].
- **Play:** the best moments are between whole and rubble, so breaking is kept
  slow. The prize is put high up so that it can come down [S20]. If a wall's
  supports are gone, the wall falls, because players must trust it [S19].
- **Warning:** some players said the falling buildings looked light, like foam
  [S24]. Slow start, dust and low sound fix weight [judgement].

Tick rate, piece counts and debris limits: not found.

## 5. Battlefield, Bad Company to Battlefield 6

- **Bad Company (2008):** walls break, the house never falls. Inner walls stay
  so that the space still plays [S11].
- **Bad Company 2 (2010):** enough damage makes the house fall. Girders, strong
  concrete and high ground stay [S11]. PC Gamer describes the falls as canned
  [S23]. The trigger count was not found.
- **How a hole is made:** take away a prepared piece, add rough detail at the
  edge, then paint damage, dust and small debris over the seam. Later, damage is
  stored as a coarse field, about 2 m per cell, often 8 x 8 x 8 per object. A
  detail texture makes the edge look sharp [S25].
- **Battlefield 3:** in Bad Company 2, attackers could win by levelling the
  house with the goal inside. For the next game the goal moved out and hard
  cover was added [S26].
- **Battlefield 4:** one huge event per map. It happens once and is over [S27].
- **Battlefield 6:** a blast weakens a wall and then bullets can finish it.
  Buildings are eaten away like an apple until the **core** is left, with rubble
  round it that stays as cover [S28]. Rubble can lead up to an upper floor
  [S30]. Cracks show the health of a wall [S27].
- **Networking:** breaks are sent in order of importance, and some are skipped
  [S29]. In Bad Company 2 a bubble of about 25 m round the player came first,
  then the way they faced [S11].
- **Cost:** the Brooklyn map's bridges break in the campaign but not online,
  for performance [S30].

## 6. Control and Rainbow Six Siege

Both keep the building's bones fixed and break everything else.

**Control** [S16]:

- About **200 active bodies on screen**, on consoles. The speaker adds that a
  bare count is too coarse a limit, and wished for better measures.
- Everything breaks in steps: object, chunk, debris, particle, painted mark.
- What it is made of decides how it breaks. No hand rules per object.
- A broken object is one body with bonds inside it, not many jointed bodies.
- A door hangs on the smallest chunk that holds its hinge, so a wall with a
  hole in it still has a working door.
- Pieces sleep very early. They vanish by breaking into dust.
- One to three people built it. They wished for automatic tests sooner.

**Rainbow Six Siege** [S17]:

- Only four things break: walls marked soft, trapdoors, barricades and some
  floors. Players learn them quickly.
- It sends the shot, not the hole. Random numbers are seeded from where the
  shot landed, so each machine cuts the same shape.
- A cut may finish two or three frames late, and the team lived with that.
- The budget was roughly 6 ms, and the cutting ran beside the main work, not
  inside it.
- Many small holes near each other are merged into one large hole.
- Debris is made in advance, drawn as copies and reused.

## 7. Building games: rules a player can read

**Fortnite.** The grid is 5.12 x 5.12 m, walls are 3.84 m high, half walls 1.92
m [S31]. Break what ties a building to the ground and everything left floating
is destroyed too [S32]. No weight is counted, so one wall can hold a tower
[judgement]. The official algorithm and timing were not found.

**7 Days to Die** [S33, a server-rental company's guide that says it reads the
game's files. S55, built on the game's wiki, gives the same wood and concrete
rows. Glass, dirt and steel's glue rest on S33 alone]:

| Material | Mass | Glue | Blocks out sideways |
|---|---|---|---|
| Glass | 5 | 20 | 4 |
| Dirt | 10 | 20 | 2 |
| Wood | 5 | 40 | 8 |
| Concrete, stone | 10 | 120 | 12 |
| Steel | 20 | 300 | 15 |

A full column down to bedrock holds any height. Only sideways parts spend glue.
Heavier outer blocks on an old floor can bring it down, and so can a cave dug 30
blocks below a house. That second case fits a city of stacked districts well.

**Valheim** [S34, S35, players' figures; the maker does not publish them]:

| Material | Start | Falls at | Lost per step up | Sideways |
|---|---|---|---|---|
| Wood | 100 | 10 | 1/8 | 1/5 |
| Core wood | 140 | 10 | 1/10 | 1/6 |
| Stone | 1,000 | 100 | 1/8 | all |
| Iron | 1,500 | 20 | 1/13 | 1/13 |

Colour runs from green to red as support falls. That view is worth copying for
developers. Weight never counts.

**Space Engineers and Medieval Engineers.** The published code has a full load
model [S36]:

- It searches out from fixed blocks and shares each block's weight among nearby
  supports. A sideways path counts a quarter as much as a vertical one.
- It passes weight from the farthest block inward, on a background thread, and
  only when a block is added, lost or damaged.
- It breaks **one worst block** and waits ten frames.

A switch in that code sets it to **off** [S36], which is why stations in Space
Engineers can float [judgement]. After one 2019 update, players of Medieval
Engineers found it far too touchy: one saw a foundation on the ground marked as
overloaded [S37]. No reply from the maker was found.

## 8. Crackdown 3

- Physics was split over many servers. Each owned some chunks and passed them on
  as they moved. More machines joined as more fell. It took two years [S39].
- Players' machines guessed local hits and were corrected [S39].
- It worried early about home internet links [S40]. By launch the maker said
  heavy packing had brought it down to an ordinary online game's needs [S39].
- The result was an online-only part, 5 against 5, on three maps. The campaign
  did not get the destruction once promised for it. A reviewer found the falling
  buildings fun to see but adding little to play [S41].

**Lesson:** they removed the limit on moving pieces and it still did not reach
the main game. A browser game should not try to buy its way out. Chunk sizes and
network use were not found.

## 9. Browser and Rapier examples

**Faultline** [S44], three.js and Rapier, playable on a desktop.

- World 64 x 20 x 64 m in 25 cm cubes, drawn in 16-cube blocks.
- Reach: concrete 3 m, brick 2.5 m, wood 3.5 m, steel 6 m, glass 1 m.
- At each height it asks whether the weight above is still over what crosses
  that height. If not, everything above topples as one body.
- Then it asks whether the load is more than the strength at that height. The
  lowest failing height wins.
- Above 260,000 cubes it skips the check.

**Voxel Front** [S45], a war game with touch controls. It uses three.js and its
own physics, not Rapier. It has no licence, so read it but copy nothing.

- 20 cm cubes, 3 m storeys. **70 falling chunks** is a soft limit. Past 70,
  pieces under 80 cubes become dust. Past 140, all but the very biggest drop
  straight into a rubble pile.
- Weak layers are crushed first and then the check runs again.
- Its maker warns that big battles can be demanding on phones.
- In its pictures the frame shows as grey posts at the corners and between the
  windows of each brick wall. You can see what holds the house up.

**blast-stress-solver** [S43], NVIDIA's stress library [S42] built for the web
with Rapier and three.js. Read, not run. All figures below are its own.

- A nine-storey concrete block: 30 m tall, about 930 chunks, 1,570 t.
- Joint strengths, as multiples: foundation to column 12, column to floor 6,
  floor to floor 3, wall to wall 0.1, frame to wall 0.04.
- Limits: 30 MPa squeezed, 3 MPa pulled, 4 MPa sheared.
- Its honest limit: with stress alone, a hit is either ignored or starts a
  collapse that runs far past a real local hole. Local holes need their own
  rule. One was tuned to about 7 chunks per hit, but it ships switched off.
- 9,216 small colliders cost 2.50 ms at rest. Switched on only near a hit, they
  cost 0.092 ms.
- Growing from 131 to 1,027 bodies took the step from 0.40 to 10.55 ms.
- One recording of a small city, with up to 1,355 bodies, missed 60 frames a
  second on 51% of frames, with one pause of 183 ms at the first break.
- The compiled solver is about 330 KB. The package page says MIT and the
  repository says BSD-3, so check before use.

**Also seen.** BitWars, a 750 x 48 x 750 cube online game where the server owns
every broken block. Its licence is source-available, not open [S50].
three-pinata, which cuts three.js models into shards [S52]. three-avbd, a
graphics-card solver that needs WebGPU [S51].

**Unreal** has the same idea in its editor: pieces inside an anchor zone stay
fixed, and a hit below the damage limit breaks nothing [S48].

**Rapier itself.**

- The JavaScript build gives the same result on every machine, if pieces are
  added and removed in the same order and you avoid `Math.sin` and `Math.cos` in
  your own code [S46]. So one explosion can be replayed exactly as a test.
- It has had a voxel collider since April 2025, with sparse storage since
  October 2025 [S47]. It was called experimental at first. Later notes lift most
  of the limits listed then, but none says the label is gone.

## 10. What it costs: tests for this study

All **[derived]**. Node on one core of a fast desktop, with the Rapier version
this repo uses. Not a phone and not a browser. Boxes are 0.6 to 1.2 m wide.

| Falling boxes | Fixed boxes | Mean ms | Worst ms | At rest ms |
|---|---|---|---|---|
| 50 | 0 | 0.07 | 0.33 | 0.007 |
| 200 | 0 | 0.24 | 0.63 | 0.021 |
| 800 | 0 | 1.06 | 1.86 | 0.079 |
| 1,600 | 0 | 2.12 | 3.45 | 0.153 |
| 200 | 5,000 | 0.45 | 3.57 | 0.252 |
| 200 | 20,000 | 1.37 | 11.75 | 1.18 |

- **Fixed boxes are not free.** 20,000 of them cost more at rest than 800
  falling boxes do in motion.
- **A big whole piece is cheap.** One falling section made of 200 boxes costs
  0.05 ms. The same 200 boxes loose cost 0.24 ms.
- **Letting go is a spike.** Freeing 200 pieces in one frame takes 0.7 to 2.3
  ms, and 800 takes 3.2 to 6.5 ms. Spread it over frames.

**A pile costs more than this table says.** The tests were repeated for the
check, with the boxes landing apart and then all in one 12 x 12 m heap:

| Boxes | Apart, mean ms | Heap, mean ms | Heap after 10 s |
|---|---|---|---|
| 200 | 0.14 | 0.29 | 0.03 ms, asleep |
| 800 | 0.55 | 1.57 | 1.2 ms, just asleep |
| 1,600 | 1.02 | 3.88 | 7.0 ms, still awake |

- **A big heap does not go to sleep on its own.** Turn it into one fixed shape.
- If loose pieces ignore each other, 800 in a heap drop to 0.53 ms.
- blast-stress measured 10.55 ms for 1,027 bodies in its own scene [S43]. So
  treat every figure here as the best case.

The support check, where a point is one floor bay at one column. These times
were not repeated for the check:

| Building | Points | Reach ground | By layer | Load share |
|---|---|---|---|---|
| 5 x 5, 12 storeys | 325 | 0.02 ms | 0.08 ms | 2.5 ms |
| 5 x 9, 40 storeys | 1,845 | 0.03 ms | 0.07 ms | 4.4 ms |
| 100 mixed | 36,833 | 0.45 ms | 0.63 ms | 31 ms |
| 1,200 mixed | 464,111 | 5.7 ms | 9.3 ms | 456 ms |

So deciding what falls is cheap for one building, even a tall one. Even the
whole city could be checked in about a second while it is being built.

**Phone.** No phone was tested, and a sourced speed ratio was not found. If a
phone is five times slower [assumed], the worst frame in the row with 5,000
fixed boxes becomes 18 ms. A whole frame at 60 a second is 16.7 ms. Single worst
frames vary a lot: the repeat of that row gave 0.95 ms, not 3.57. The phone
limits in section 13 are low because nothing here has been proved on a phone.

## 11. How many legs can it lose?

**[derived]** Columns 6 m apart, weight spread evenly. Columns are removed one
at a time along the front. "Margin" is how far the centre of weight is from the
tipping line after one corner is lost.

| Frame | Plan | Margin | Worst load | Tips after |
|---|---|---|---|---|
| 2 x 2 | 6 x 6 m | 0 m | 2.0 x | 1 lost |
| 2 x 4 | 6 x 18 m | 3.0 m | 1.6 x | 3 lost |
| 3 x 3 | 12 x 12 m | 4.2 m | 1.5 x | 3 lost |
| 4 x 4 | 18 x 18 m | 8.5 m | 1.3 x | 7 lost |
| 5 x 5 | 24 x 24 m | 12 m | 1.2 x | 10 lost |

"Worst load" treats the building as stiff and compares with the average column.
A second model with bending floors gave less for one lost corner: 1.4 x for 2 x
2, 1.24 x for 3 x 3 and 1.2 x for 5 x 5. The truth depends on the floors.
Neither model checks that the floor can span the gap. A 0.2 m floor will not
cross 12 m without deep beams, so the bays next to a lost column should sag or
drop [judgement].

**"Tips after" means the weight has reached the line, not passed it.** A 3 x 3
house with its whole front gone is balanced on the middle row, just as the 2 x 2
hut is on its diagonal. Balance alone does not decide it. The load does: the
middle row was planned for half the house and now carries all of it, exactly
2 x [derived].

**What real building rules ask.** English guidance for flats of 5 to 15 storeys
offers this test. Take away any one column in any storey. The building must stay
up. The floor at risk must be no more than 15% of that storey or 100 m²,
whichever is smaller, and must not reach past the storeys directly above and
below. A column that fails the test must be made extra strong, for a load of 34
kN on each square metre [S54]. For this 12 x 12 m house 15% is 22 m², less than
one 36 m² bay [derived]. So a house that loses one whole bay is already weaker
than the rules allow. That suits an old, self-built city. A newer tower should
do better.

**The rule** [judgement]: give each column a strength of **1.75 x** its own
planned load. One lost corner gives its neighbours 1.25 x to 1.5 x, depending on
the model, and a lost centre gives them 1.5 x, so the house stands. A lost side
gives 2 x, so it falls. A limit of exactly 2 x would leave that last case to
chance.

## 12. The part no other game has: 500 m of drop

**[derived]**, no air drag, for a 3 x 3 x 0.2 m concrete panel (4.3 t). The TNT
column compares energy only. A falling panel makes no blast wave. With air, a
panel falling flat tops out near 80 m/s [derived, drag factor 1.17 assumed], so
the last row is too high for it.

| Drop | Time | Speed | Moves per step | Energy, as TNT |
|---|---|---|---|---|
| 6 m | 1.1 s | 11 m/s | 0.18 m | 0.06 kg |
| 18 m | 1.9 s | 19 m/s | 0.31 m | 0.2 kg |
| 60 m | 3.5 s | 34 m/s | 0.57 m | 0.6 kg |
| 100 m | 4.5 s | 44 m/s | 0.74 m | 1.0 kg |
| 500 m | 10.1 s | 99 m/s | 1.65 m | 5.1 kg |

**Panels can pass through floors, but not often.** The first version of this
study reported 27 of 200 panels going through from 100 m, and 39 from 200 m. The
check could not repeat rates that high. It dropped 1,200 panels per row on to a
wide 0.2 m floor in Rapier at 60 steps a second, tilted at random by up to 30
degrees, from the height shown plus up to 12 m. The table counts those that went
through:

| Setting | 30 m | 60 m | 100 m | 200 m |
|---|---|---|---|---|
| Plain | 3 | 11 | 52 | 88 |
| Floor 0.4 m thick | 1 | 4 | 6 | 25 |
| CCD on, default | 3 | 11 | 52 | 88 |
| CCD on, 8 sub-steps | 0 | 0 | 1 | 4 |
| Fall capped at 20 m/s | 3 | 5 | 2 | 2 |
| Cap and 8 sub-steps | 0 | 0 | 0 | 0 |

- So 1% go through from 60 m, 4% from 100 m and 7% from 200 m [derived].
- Panels falling almost flat go through even from about 6 to 18 m, 1 in 70. The
  speed cap does **not** cure those. With 8 sub-steps, 0 to 3 of 1,200 went
  through.
- Rapier's fast-object setting (CCD) changed nothing at its default of one
  sub-step. Set `maxCcdSubsteps` to 8. For 200 loose boxes that added no cost I
  could measure.
- The result hangs on where a panel is when the last step before the floor
  begins, so it jumps about with height. That probably explains the odd zero
  from 480 m in the first test.
- **A trap for anyone repeating this:** on a floor only 30 m wide, up to half of
  the panels bounced off the edge and looked as if they had gone through.

**So** [judgement]: turn CCD on with 8 sub-steps for every falling piece. When a
section lets go, look straight down once, find the floor it will hit and when,
and treat the landing as a planned event. Use a 20 m/s cap only on small loose
pieces, because it looks wrong on big ones: a 100 m fall takes 6 s instead of
4.5, and a 500 m fall takes 26 s instead of 10 [derived].

**Chains.** Three storeys of a 12 x 12 m house weigh about 460 t [derived,
section 13]. Landing on the floor below, that is 3.2 t on each square metre,
before any speed. A home floor is planned for about 0.2 t [assumed]. So once a
whole storey fails, that building goes to the ground. That is honest, and it
will also break any street that stands on a roof. To stop one charge taking a
whole side of the city:

- Each district stands on **rock, or on filled ground behind a wall**, and that
  layer never breaks. Guerrilla and The Finals both keep the ground whole
  [S11, S22].
- Each building is its own structure, with a visible gap to the next.
- A bridge rests on its own piers. Where it meets a building it sits on a loose
  ledge, so neither can pull the other down.

## 13. A house that is ready to break

**[judgement]** unless marked. Sizes suit the checks above.

**The house.** Plan 12 x 12 m. Nine columns, 6 m apart. Six storeys of 3 m, so
18 m tall. Stands on nine footings on rock or filled ground.

| Piece, per storey | Size | Count |
|---|---|---|
| Column | 0.4 x 0.4 x 2.8 m | 9 |
| Beam, column to column | 0.3 x 0.3 x 5.6 m | 12 |
| Floor panel | 3 x 3 x 0.2 m, 4.3 t | 16 |
| Outer wall panel | 3 x 2.5 x 0.1 m | 16 |
| Inner wall panel | 3 x 2.5 x 0.1 m | 8 |
| **Total** | | **61** |

- **Why the beams.** Columns stand 6 m apart and floor panels are 3 m, so most
  panel corners have no column under them. The first version had no beams, and
  those corners would have floated. Now each panel rests on beams on two sides,
  and strong links between panels hold the middle of each bay.
- Six storeys make **366 pieces** and about 915 links at 2.5 each [derived]. The
  Instruments limit is 600 and 1,500.
- **Weight:** about 155 t a storey and 927 t in all [derived; concrete 2.4 t/m³,
  light brick 1.8 t/m³ and people and goods at 0.2 t/m² are assumed].
- The centre column carries a quarter, about 230 t. On 0.4 x 0.4 m that is 14
  MPa [derived], against the 30 MPa crushing limit used in S43. The columns
  round the edge carry half as much or less.
- **Stairs** are their own piece in a 3 x 6 m bay beside a column line, held at
  both landings. If a landing goes, the flight hangs from the other, then drops.

**A tower.** Plan 24 x 24 m, 25 columns, 40 storeys, 120 m tall. That is about
193 pieces a storey and 7,720 in all [derived], far too many to open at once.
Split it into **sections of three storeys**, 579 pieces each. Only the section
that was hit turns into pieces, and on a phone only two storeys of it. The rest
stay as whole boxes. Give it a solid stair and lift core, about 6 x 12 m, that
stays standing.

**The tower's legs must be far thicker than the house's.** An inside column at
the foot carries 1,400 t or more. On 0.4 x 0.4 m that is about 85 MPa, which
crushes. It needs to be about **1 x 1 m at the foot** to stay near 15 MPa, and
can thin out going up [derived, core ignored, same weights as the house]. Thick
legs low down are also what makes a tall building look as if it carries weight.

**A bridge.** Spans of 12 m at most between piers, two columns per pier. One
pier lost means two spans down, and the next ones stand.

**A cantilever or sign.** At most 3 m out in concrete and 6 m in steel, the
reach Faultline uses [S44]. Reach never adds up from storey to storey. That is
the rule that stops the upside-down staircase.

**Limits while something is falling** [judgement]:

| Limit | Desktop | Phone |
|---|---|---|
| Buildings open as pieces | 4 | 1 |
| Pieces open | 1,500 | 400 |
| Falling whole sections | 12 | 4 |
| Loose awake pieces | 200 | 60 |
| Loose pieces kept, asleep | 600 | 150 |
| Pieces let go per frame | 50 | 15 |
| Extra draw calls | 12 | 6 |
| Support check | In a worker | In a worker |

Loose pieces are drawn as copies of a few shapes, one draw call per material.
They hit the world and the player, never each other after the first second.

**At rest.** A whole building is a handful of boxes: footprint, floors you can
walk on, walls you can touch. Never load its 366 pieces as colliders. At 400
houses that would be 146,000 boxes [derived], seven times the worst row in the
section 10 table.

## 14. How one collapse should run

**[judgement]**, built from the sources named.

1. **Blast, 0 s.** Pieces inside the radius go. Neighbours crack. This local
   hole is its own rule, as S43 advises.
2. **Reach the ground?** Anything cut off falls now, as one whole section.
3. **Balance.** At each floor, is the weight above still over the supports? Keep
   a 0.1 m margin. If not, everything above tips as one body.
4. **Load.** Work out each column's share. Over 1.2 x planned load, it cracks
   and creaks. Over 1.75 x, it breaks (section 11).
5. **Break only the worst one.** Wait 0.2 to 0.5 s. Go back to step 2.
6. **Hang.** Panels with one edge still held turn into a hinge for one or two
   seconds before they drop.
7. **Land.** Add the weight to the floor it hits and check that building too.
8. **Clean up.** Pieces sleep, small ones become dust, the pile becomes one
   fixed shape you can climb. Do not wait for it to sleep (section 10).

**A size chart for the developer's charges:**

| Charge | Radius | Must happen to the 3 x 3 house |
|---|---|---|
| Small | 1.5 m | One wall or floor panel opens |
| Medium | 2.5 m | One column gone, bay sags, it stands |
| Large | 6.5 m | Two or three columns gone, may tip |
| Whole side | Line of 3 | It tips that way, every time |

The last row is only sure because of the 1.75 x limit and the 0.1 m margin. With
neither, the house balances on its middle row (section 11).

**Tests that must fail.** Build these on purpose and see them fall with no
charge: a floating slab, an upside-down staircase, a bridge with a missing pier,
a tower on one post, a balcony 5 m deep in concrete. Then tests that must pass:
every real building stands for 60 seconds with checks on and nothing breaks.

**Networking.** If the game stays single player, none is needed. Still save each
charge as a short record: which building, where, how big, what seed. Replaying
the list rebuilds the same ruin, gives repeatable tests, and is what Teardown
and Siege send over a network [S2, S17].

## 15. What makes it look real

**Up.** Before: beams, pipes and the underside of a floor, with columns you can
follow down. After: torn floor edges with steel bars, a bath and wallpaper on an
open wall, a stair that ends in the air, one lamp still swinging. Dust falls
first and the first big piece follows.

**Down.** You see the hole through two or three floors, then dust. The pile is
about one storey deep and spreads past the walls. You should hear the landing
well after the fall when it is far below: 4.5 s to drop 100 m, and 0.3 s more
for the sound to come back [derived].

**Across.** The neighbour now shows the pale outline of the house that was
there, with its floor lines and stair marks. The core still stands. Laundry
lines and cables hang from one end.

**Light.** Lights in the building flicker, then go out floor by floor [S10].
Daylight reaches rooms and alleys that never had it. Let the hole change the
light, since this is the clearest sign that something real has gone. If the
light is baked, keep a second baked version for the ruin of each landmark.

**Not generated.** Pieces break along real joints: panel edges, column tops,
stair landings. Concrete breaks into slabs, brick into small lumps, tin sheets
bend, bamboo springs. No equal-sized cubes, no round boulders. Every inside has
a layer behind it: plaster, then brick, then steel.

**Weight.** Start slowly, tip before dropping, low sound first, dust ahead of
the mass, small shake that grows with nearness.

## 16. Take this, and don't

### Take this

- **The nine-column house:** 12 x 12 x 18 m, 366 pieces with beams, 3 x 3 m
  floor panels.
- **The sectioned tower:** 24 x 24 x 120 m, cut every 9 m, columns 1 m square at
  the foot, with a 6 x 12 m core that stays.
- **The short bridge:** 12 m spans on two-column piers, tied to no building.
- **The district base:** rock or filled ground that never breaks.
- **Three checks in this order:** reaches ground, balance, load. Run them when
  the city is built and again after a blast.
- **Strong frame, weak walls,** at least 100 to 1.
- **One break at a time,** 0.2 to 0.5 s apart, with creaks and cracks.
- **A hanging stage** of one or two seconds.
- **A colour view for developers,** green to red, for load on every column.
- **A saved list of charges** that replays the same ruin.
- **Two ways between levels,** on two different structures, so that one fall
  never cuts a district off.
- **Three layouts for each landmark:** whole, half gone, ruin. Each must have a
  way through and somewhere to stand.
- **CCD with 8 sub-steps** on falling pieces, with planned landings.
- **A reset.** Reload the district and it is whole again. Guerrilla's designer
  says no player minded [S8].

### Don't take this

- **"Touching is enough."** It lets one railing hold up a street.
- **A fading number with no weight.** It lets one thin post hold up a tower.
- **Small cubes for the whole city.** At 0.25 m, a 500 m cube is 8 billion cells
  [derived], and Faultline stops checking at 260,000.
- **Physics joints between all the pieces.** Slow and shaky [S15].
- **Every joint equally strong.** It shatters like glass [S43].
- **Every piece loaded as a collider all the time.**
- **A canned fall that ignores where it was hit.**
- **Breakable ground.** It makes every sum harder and leaves nothing safe.
- **Mission goals inside something that can fall,** unless the fall is the goal.
- **Servers to do the physics.** Crackdown 3 tried [S39 to S41].
- **Total flattening.** Leave a core, a wall, a pile.

### If one main support were blown out

| What | What happens |
|---|---|
| 3 x 3 house, one corner | Bays sag, the rest stands |
| 3 x 3 house, centre column | Centre sinks, edges take 1.5 x |
| 3 x 3 house, a whole side | Middle row at 2 x, fails, tips and falls |
| 2 x 2 hut on legs, one leg | On the tipping line. Treat as a fall |
| Tower, one column of 25 | Stands with cracks |
| Tower, one whole row at the base | Leans, next row at 1.6 x, stands |
| Tower, two whole rows | Falls. The core may stay |
| Bridge, one pier | Two spans fall, the next ones stand |
| District wall holding fill | Must not break |

**[derived]** from section 11 for the counts, **[judgement]** for the looks. The
centre row shares its load between four edge columns, and each goes from an
eighth of the weight to three sixteenths. In the tower, losing one row moves the
tipping line 6 m closer to the middle, and losing two puts the weight on it. The
1.6 x is for a stiff building, against each row's planned share, so the tower
stands with little to spare.

**The weakest place in the plan is a house or street that stands on another
roof.** Its support is a building that can fall. Either give it its own columns
to the ground, or accept that it goes down with the house below, and make that
easy to see.

## 17. Not found, and sources

**Not found.** The Finals' piece counts, debris limits and tick rate. How much
damage makes a Bad Company 2 house fall. Fortnite's exact rule and delay.
Crackdown 3's chunk sizes and network use. Guerrilla's own piece and body
limits. A tested phone running any of this at city size. A sourced phone to
desktop speed ratio for Rapier.

**Did not load.** The Battlefield, 7 Days to Die and Fortnite fan wikis.
GamesBeat's Battlefield 6 interview. The Eurogamer interview on Guerrilla's
engine, which S12 quotes at length. The proposal for The Finals' 2024
conference talk, which is members only. Intel's page on Crackdown 3. The
blast-stress demo, which asks for a login. S4 is a short post.

**Pictures viewed.** Frames from S15 and S18, and the pictures in S45. None are
saved in this repo.

**Teardown and Nintendo**

- [S1] Teardown interview transcript:
  <https://softwareengineeringdaily.com/wp-content/uploads/2024/12/SED1772-Teardown.txt>
- [S2] Teardown multiplayer, developer's blog:
  <https://blog.voxagon.se/2026/03/13/teardown-multiplayer.html>
- [S3] Interview on multiplayer:
  <https://80.lv/articles/teardown-developer-breaks-down-multiplayer-and-voxel-destruction-tech>
- [S4] Structure prototype:
  <https://80.lv/articles/this-real-time-voxel-building-demolition-is-so-satisfying/>
- [S5] New engine, 8 x 8 x 8 blocks:
  <https://blog.voxagon.se/2024/12/29/year-summary.html>
- [S49] Report of Nintendo's 2026 talk:
  <https://dev.classmethod.jp/en/articles/cedec-2026-voxel/>

**Red Faction and Instruments of Destruction**

- [S6] Associate producer interview:
  <https://www.gamewatcher.com/interviews/red-faction-guerrilla-interview/11408>
- [S7] Q&A with a senior developer who wrote destruction code:
  <https://www.cbsnews.com/news/red-faction-guerrilla-q-a>
- [S8] A blogger's joking notes from the designer's 2009 conference talk:
  <https://www.gamedeveloper.com/design/gdc-2009---day-5-4---those-who-seek-destruction-find-luke>
- [S9] The cost of destruction, by a designer on the next game, Armageddon:
  <https://www.gamedeveloper.com/design/designing-for-destruction-part-1-the-cost-of-destruction>
- [S10] Armageddon's art director:
  <https://gamedeveloper.com/design/the-destructible-world-building-i-red-faction-armageddon-i->
- [S11] Long feature with Volition and DICE staff:
  <https://www.theringer.com/2024/02/02/video-games/destruction-video-games-battlefield-bad-company-red-faction-battlebit-teardown-the-finals>
- [S12] Blog quoting a Digital Foundry interview with a Guerrilla programmer:
  <https://unsw-irace.blogspot.com/2009/10/turning-failure-simulation-into-success.html>
- [S13] Player wiki on the engine:
  <https://www.redfactionwiki.com/wiki/GeoMod_2.0>
- [S14] Developer interview:
  <https://worthplaying.com/article/2009/5/26/interviews/61971-red-faction-guerrilla-all-developer-interview-3/>
- [S15] How destruction works, developer video:
  <https://www.youtube.com/watch?v=lXRfgeJg3r4>
- [S53] Developer interview on why the ground does not break:
  <https://worthplaying.com/article/2009/4/24/interviews/61103-red-faction-guerrilla-all-developer-interview/>

**Control and Siege**

- [S16] Control destruction talk: <https://www.youtube.com/watch?v=kODJsQGXanU>
- [S17] Siege destruction talk: <https://www.youtube.com/watch?v=SjkQxowsL0I>

**The Finals**

- [S18] New destruction, developer video:
  <https://www.youtube.com/watch?v=Zm9sF-ijcB4>
- [S19] Making of: <https://www.youtube.com/watch?v=hjUyrAGlHJI>
- [S20] World building: <https://www.youtube.com/watch?v=M64Q7AYWK1g>
- [S21] Movement podcast transcript:
  <https://www.thefinals.wiki/wiki/Meet_The_Makers%CB%90_Movement>
- [S22] Interview:
  <https://mp1st.com/news/the-finals-interview-embark-talks-balancing-destruction-and-more>
- [S23] PC Gamer:
  <https://pcgamer.com/i-almost-dont-believe-the-destructibility-in-this-fps-is-real>
- [S24] Creative Bloq:
  <https://www.creativebloq.com/3d/video-game-design/the-finals-new-destruction-tech-unleashes-total-havoc-and-i-love-it>

**Battlefield**

- [S25] Destruction masking, SIGGRAPH 2010 (PDF):
  <https://www.advances.realtimerendering.com/s2010/Kihl-Destruction%20in%20Frostbite(SIGGRAPH%202010%20Advanced%20RealTime%20Rendering%20Course).pdf>
- [S26] Battlefield 3 changes:
  <https://mp1st.com/2011/09/08/update-dice-clarifies-destruction-in-battlefield-3/>
- [S27] Interview with two DICE producers:
  <https://press-start.com.au/features/2025/08/06/we-spoke-to-dice-about-battlefield-6-destruction-and-community-driven-evolution/>
- [S28] Developer post on destruction tests:
  <https://www.ea.com/en/games/battlefield/battlefield-6/news/battlefield-labs-destruction>
- [S29] How the engine changed:
  <https://www.ea.com/en/news/how-battlefield-6-redefined-destruction>
- [S30] Map design in three states:
  <https://www.dbltap.com/news/battlefield-6-destruction-system-map-design-insights>

**Building games**

- [S31] Epic's building grid:
  <https://dev.epicgames.com/documentation/fortnite/architectural-modeling-guidelines-in-unreal-editor-for-fortnite>
- [S32] Collapse rule, PC Gamer:
  <https://pcgamer.com/fortnite-player-destroys-tilted-towers-in-one-shot>
- [S33] 7 Days to Die stability:
  <https://wiki.7d2d.net/hosting/community/drop-mining-physics/>
- [S55] 7 Days to Die, a guide built on the game's wiki:
  <https://gamever.io/knowledge-base/how-structural-integrity-works-in-7-days-to-die>
- [S34] Valheim stability figures:
  <https://gamever.io/knowledge-base/why-your-valheim-build-collapsed-stability-support-and-the-numbers-behind-it>
- [S35] The same figures in a mod:
  <https://thunderstore.io/c/valheim/p/VentureValheim/Cornerstone/>
- [S36] Keen's published code. The switch is in `Engine/Utils/MyFakes.cs`:
  <https://github.com/KeenSoftwareHouse/SpaceEngineers/tree/master/Sources/Sandbox.Game/Game/GameSystems/StructuralIntegrity>
- [S37] Medieval Engineers forum, players only:
  <https://support.keenswh.com/medievalengineers/topic/me-0-7-1-25a360-structural-integrity-super-sensitive>
- [S38] Space Engineers block sizes:
  <https://spaceengineers.wiki.gg/wiki/Blocks>

**Crackdown 3**

- [S39] Inside the cloud system:
  <https://www.windowscentral.com/inside-crackdown-3s-azure-cloud-powered-destruction>
- [S40] The internet problem:
  <https://gamasutra.com/game-platforms/-i-crackdown-3-i-s-destruction-feature-had-to-overcome-a-cloud-based-hurdle>
- [S41] Review: <https://www.denofgeek.com/games/crackdown-3-review/>

**Browser and engines**

- [S42] NVIDIA Blast stress solver:
  <https://nvidia-omniverse.github.io/PhysX/blast/docs/api/extensions/ext_stress.html>
- [S43] blast-stress-solver and its notes:
  <https://github.com/Glavin001/blast-stress-solver>
- [S44] Faultline: <https://github.com/jorgesousa/faultline>, playable at
  <https://jorgesousa.github.io/faultline/>
- [S45] Voxel Front: <https://github.com/CosmonautJones/voxel-front>
- [S46] Rapier, same result everywhere:
  <https://rapier.rs/docs/user_guides/javascript/determinism/>
- [S47] Rapier changes:
  <https://github.com/dimforge/rapier.js/blob/master/CHANGELOG.md>
- [S48] Unreal's anchor zones:
  <https://dev.epicgames.com/documentation/en-us/unreal-engine/chaos-fields-user-guide-in-unreal-engine>
- [S50] BitWars: <https://github.com/ItzAmirreza/bitwars>
- [S51] three-avbd: <https://github.com/sbobyn/three-avbd>
- [S52] three-pinata: <https://github.com/dgreenheck/three-pinata>

**Real building rules**

- [S54] Approved Document A (England, 2013), section 5 and Diagram 24:
  <https://assets.publishing.service.gov.uk/media/5a80437640f0b623026927b2/BR_PDF_AD_A_2013.pdf>

## 18. Checked

A second reader tried to refute this study on 21 December 2026. Each source was
opened again, or read from a copy saved the same day. The structure code of
Faultline and Voxel Front was read in full, and Keen's in part. The sums and
most physics tests were run again.

**Changed because it was wrong**

- Panels through floors: the first rates were about three times what the repeat
  found. The 20 m/s cap is not a full cure. CCD with 8 sub-steps nearly is,
  though the first version said it was not.
- The house had no beams, so most floor-panel corners had nothing under them.
- House weight: the first version said 134 t a storey, but its own assumptions
  give 144. With beams it is 155.
- The tower had no column size. At the house's size its legs would crush.
- "Falls when a whole side goes" was a dead balance, not a fall. The limit is
  now 1.75 x, not 2 x.
- Loose pieces in a heap cost two to four times the same pieces landing apart.
- Medieval Engineers: the maker was said to agree. Neither forum page has any
  reply from the maker.
- The 51% of slow frames came from a small city, not one tower.
- Smaller fixes: who said what (S6, S7, S9, S27), hidden steel in Armageddon,
  Crackdown's "small arenas", Voxel Front's 70 limit, and Unreal's limits.

**Held up.** Instruments' 600, 600, 1,500 and 8 limits (read again from the
frame). Teardown's cube size and its one-cube house. Control's 200 bodies. The
Bad Company 25 m bubble. Kihl's 2 m field. Fortnite's grid. Keen's quarter rule
and ten-frame wait. Faultline's and Voxel Front's reaches. The column table in
section 11. The energy table in section 12.

**Two makers disagree** on Bad Company 2: S27 says no cover was left, S11 says
that was rarely a problem. Neither is a measurement.

**Still resting on one source.** 7 Days to Die's glass, dirt and steel rows
(S33). Valheim's (S34 and S35 both pass on players' figures). Nintendo's (S49).
The whole of S43, whose figures are its maker's own. The speed of the support
check in section 10. All sizes in section 13 are design choices, not
engineering. No phone was tested.
