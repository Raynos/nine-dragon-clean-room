# V3: the city alive, at the level of a big console game

> **State:** stopped by the owner's word, 2026-12-26. What is live
> and what is left stands in the next section. The bar below is NOT
> reached over the whole city.

## Where it stopped, 26 December 2026

**Live:** 53 rooms one walks into (on computers), the far city with real
fronts, New Tower and theatre in their own form from afar, house
entrances, less sky light on people under roofs, lamps that light askew
walls, two places with dressed walls, feet on stairs, railings, fewer
districts held at once on phones.

**Proof:** ten walks, all green. Seven on 34702a927 (missions 1, 3, 4, 6
and three city pieces, one by finger), three on 442d352ae (mission 1,
mission 3 by finger, a city piece). After them only two small commits:
443525ccc took the fuller plants back, 2d2c9a1e1 felt one floor column
anew; 370 test files green on that tree. The rule that ends a fight nobody
can reach was not needed in any walk. It was seen only in a set scene, and
its part "comes another way" never.

**Not reached, most visible first:**

| What                  | State                                        |
|-----------------------|----------------------------------------------|
| Clothes               | Patch works close by; no ms, look not judged |
| Drowned Market arrow  | 258 m told, 1,291 m walked once; patch, own  |
|                       | test green, the arrow's other tests not run  |
| Homes in the rock     | Trial seen, right direction; five changes    |
| Bare walls            | 2 places done; tools and list ready          |
| Rooms                 | Half have a bare back wall; five fish shops  |
|                       | alike; Rope burn's curtain hides him         |
| Phones                | 51 of 53 rooms shut; peak about 2.1 GB, goal |
|                       | 1.6; no real phone, no Safari yet            |
| Temple hall           | Plan approved, not built                     |
| Coffin maker, north   | Approved; need new floors felt first         |
| arch, three pavings   |                                              |
| Slow pictures, ring   | About 10 a lap over 33 ms, goal 2            |
| Edges                 | 20 open spots, 4 near a way; 18 deadly leaps |
| Mission 6, the stair  | A clumsy player gets through within three    |
|                       | tries in 17 to 19 of 30; one attacker at a   |
|                       | time and a pause made it 24, the aim is 27   |
| Fuller plants         | Taken back: too high on two balconies, over  |
|                       | the street's limit, gaps at 40 m             |

Patches and a README for each lane lie in the build machine's handover
folder, under `v3/left/`. Each README names the commit its patch fits,
what is green and what is missing.

## The plan as it was

25 December 2026. V2 made the zone playable: one open cube, twenty
missions in it, all of them walked through on the live game. It did not
make it beautiful or alive. V3 does that, and nothing else counts as
done here.

**The bar:** beside a real screenshot of Cyberpunk 2077 on a PS5, ours
must not look like the prototype. From any point where one can stand or
fly: no bare blocks, no empty streets, no black figures.

## What is wrong, seen on the live game

| Where            | Fault                                             |
|------------------|---------------------------------------------------|
| Title page       | A blurry still; plain blocks with lit rectangles  |
| Far city         | Smooth boxes, one texture, flat windows, no depth |
| The Well         | Life in one street only; all other rings empty    |
| Hero, stairs     | A black cut-out: no light reaches him there       |
| Awnings, stalls  | Flat single-colour slabs                          |
| Shops and rooms  | Interiors are flat pictures behind the glass      |
| Walls close by   | Blurred stains, no edge, no relief                |
| Light            | Brown and grey; hardly any neon, wet floor, haze  |

## The slice first

Three fixed views decide it. All are kept as they were on the morning of
25 December, and no camera ever moves:

1. **The Well**, from the stair between two rings, looking over the drop.
2. **The title view**, over Dragon Gate Square to the towers behind.
3. **The ring street** in The Well at night: a bare curved lane, shutters,
   two lit shops that are only pictures, nobody about (119 FPS, so there
   is room for real rooms and people).

When these three hold beside the reference, the same kit goes over the
whole city, district by district. Nothing is painted by hand for one
camera only.

## Work, in order

| Nr | Part                | Done when                                |
|----|---------------------|------------------------------------------|
| 1  | Light on people     | Nobody is a black shape anywhere he can  |
|    |                     | stand: fill, rim, contact shadow         |
| 2  | House fronts        | A kit of real parts (bays, cages, air    |
|    |                     | boxes, pipes, washing, signs, rooms with |
|    |                     | depth behind windows) replaces every     |
|    |                     | bare block, near and far                 |
| 2b | Interiors           | At street level a real room in the mesh: |
|    |                     | counter, shelves, goods, lamp, somebody  |
|    |                     | in it. Higher up and far off: a room     |
|    |                     | with depth in the shader. No flat        |
|    |                     | picture behind glass anywhere            |
| 2c | One open world      | Every room stands behind its own door,   |
|    |                     | always open, seen from the street; no    |
|    |                     | prompt, no black picture, no jump        |
| 3  | Life                | People on every ring and street in view; |
|    |                     | far ones cheap; lifts, trains, drones,   |
|    |                     | birds, steam, washing in the wind        |
| 4  | Neon, wet, haze     | Signs light walls and wet floors; haze   |
|    |                     | gives each layer of the city its depth   |
| 5  | Title and loading   | The city itself, alive, behind the menu  |
| 6  | The whole city      | Every district through 1 to 4            |

## Going live, one step at a time

Each step is looked at, measured beside main in both orders, and followed
by walks on the live game before the next one goes in.

| Nr | Step                                              | State     |
|----|---------------------------------------------------|-----------|
| 0  | A broken network no longer leaves holes           | On main   |
| 1  | The hook: near shapes take over from the plain    | Built     |
| 2  | Light, landing lamps, the new city file           | Measuring |
| 3  | Surfaces: stone, wet paving, stairs               | Measuring |
| 4  | People on the rings                               | Measuring |
| 5  | Stalls, signs, goods; the districts' own parts    | Built     |
| 6  | House fronts                                      | Built     |
| 7  | Rooms to walk into, trade by trade                | Begun     |
| 8  | Boats, trains, weather; the living title          | Built     |

Phones have a lane of their own: our graphics at most 300 MB, the page at
most 700.

**Two lessons about cost.** Nothing may walk a whole list of the city in
every picture. And a buffer marked `DynamicDrawUsage` goes to the chip
again, whole, in every picture, changed or not.

## Every cube of the city

The city is 500 m each way: 25 x 25 x 25 cubes of 20 m, 15,625 in all.
A list holds every one of them, made by a tool and never by memory:

- **From the data:** what stands in it, and which piece of code draws
  each surface: the real kit, or a stand-in (bare block, flat picture,
  one-colour slab, painted window, empty floor).
- **From pictures:** in every cube one can stand in or fly through,
  photographs in all directions, each looked at.
- **State:** empty air, stand-in, half, real. "Real" only after somebody
  other than its builder has looked at its pictures.

Work goes by what the most players see first: the ring street, the
square, the ways of missions 1 to 6, then outwards until no cube is a
stand-in. The count of stand-in cubes is the only number of progress.

**First count, 25 December, from the data** (pictures come after it):

| State        | Cubes  | With floor |
|--------------|--------|------------|
| Empty air    | 6,321  |            |
| Solid inside | 4,538  |            |
| Stand-in     | 2,871  | 594        |
| Half         | 1,590  | 1,059      |
| Real by data | 305    | 104        |

So 4,461 cubes are to be worked on, 155 of all cubes lie on the ways of
missions 1 to 6. Nobody has yet confirmed one cube as real by a picture.
Painted rock (2,073 cubes) goes with the surfaces; one-colour parts of the
districts (1,359 cubes, more than half of their area in The Four Towers)
need somebody of their own.

## Rules

- The method is `docs/HOW-TO-GRAPHICS-BIBLE.md`: the ten laws, and an
  area's section read whole before its first commit. Its section 11.9,
  the target loop, runs on the three views above.
- **It stays fast.** The Well ran at 70 FPS on the owner's laptop, with a
  longest picture of 141 ms. V3 never goes below 60 there, so every new
  thing is paid for: fewer draws, baked light, cheap far people. Draws,
  triangles and ms are written beside every look commit.
- The game stays playable the whole time. A look change moves no floor,
  no wall and no way that a mission uses.
- Phone and desktop with every change.
- **No button to go in.** One walks, runs or flies into a room through its
  door, with no prompt, no fade and no jump to another place.
- A fresh critic scores each round, never the one who built it.
- Only our own code and art, or licensed free scans that are in already.
  Pictures of other games are looked at, never committed.

## Media

The media kit is built, and V2 has a trailer of 45 s. The large shoot comes
when the first steps are live, so that it shows the new city.
