# The look kit

The city's look, made in code: `v2/src/look/`. It is proven on one corner of
Dragon Gate Square in a page of its own, `v2/look/`. Nothing is downloaded but
the two CJK fonts already in `package.json`. One render path: `WebGPURenderer`,
whose WebGL2 backend is the fallback.

## Open the proof page

```
pnpm exec vite --config v2/look/vite.config.ts
http://127.0.0.1:47341/                    desktop tier
http://127.0.0.1:47341/?tier=phone&dpr=2   phone tier
```

Other switches: `?gl=1` (WebGL2 backend), `?grade=a|b|c`, `?mist=a|b|c`,
`?neon=a|b|c`, `?cam=<id>` (a camera from `cameras.json`), `?still=1` (no
loop; a script asks for frames), `?cold=1` (defeat the pipeline cache, to
time a cold load), `?actor=1` (the cutscene key and rim at the first mark),
`?walk=1`. On a phone: left thumb walks at eye height, right thumb looks,
and the top line reads fps now, the 4 s average and the worst frame. Drag to
look, WASD to fly, Q and E down and up on a desktop. Tier, backend, draws,
triangles and shader programs are printed on the frame.

The city page dresses one real cell with the kit: `/v2/?city=1&dress=1`
(see "The city's cells" below).

## What is in the kit

| File | What it holds |
|---|---|
| `index.ts` | `createLook()`, the `Look` class, `Look.sign()`, `finish()` |
| `tier.ts` | `lookTier(tier)`: the look's rows on top of `render/tier.ts` |
| `geo.ts` | `Geo`, the mesh builder; surface ids `S`; `xform()` |
| `surface.ts` | the kit material (16 surfaces) and the wire-mesh material |
| `glass.ts` | window glass with a lit room mapped behind it |
| `signs.ts` | the sign list `SIGNS`, the atlas, the sign material |
| `ground.ts` | wet paving: slabs, puddles, rain rings, a planar mirror |
| `lamps.ts` | `LampField`: baked lamp light, the light pool, the sky opening |
| `air.ts` | mist, mist glows, sky, rain, splashes, steam |
| `post.ts` | GTAO, TRAA or MSAA + FXAA, bloom, the tone curve |
| `kit.ts` | `Kit`, `KitChunk`: instanced placement of modules |
| `modules.ts` | the modules below |
| `facade.ts` | `dressFacade()`: a whole wall from bays and attachments |
| `sets.ts` | temple, bounty wall, lantern strings, bridges, monorail, Spire |

### How a caller uses it

```ts
const look = await createLook(renderer, scene, camera, tier, {
  fieldMin, fieldMax,          // the box the lamp field covers
  groundY: 0,                  // height of the wet ground's mirror
  sky: { rect: [x0, z0, x1, z1], top: 98, falloff: 95 },
});
const chunk = look.kit.chunk();
chunk.add('bay.window', matrix, seed, { tint, lod, variant, lampScale });
dressFacade(look, chunk, { x, y, z, yaw, bays, floors, seed, detail });
look.sign(chunk, 'tea', matrix, heightMetres, { depth, gain, flicker });
look.lamp({ x, y, z, r, g, b, power, radius });
look.lamps.occlude(x0, y0, z0, x1, y1, z1);   // a solid, for lamp shadows
look.air.addGlow(x, y, z, r, g, b, size);     // a light the mist carries
scene.add(chunk.build());
await look.finish(envPoint);   // bake lamps, build post, warm every shader
look.frame(timeSeconds);       // each frame
```

`chunk.add(name, matrix, seed, opts)` takes a transform and a seed, so a
generator can place thousands. Each part of a module is one `InstancedMesh`
per chunk; loose geometry added with `chunk.addGeo()` merges into one mesh per
material. Modules that carry a lamp, steam or a grapple anchor register it
when placed; anchors are read from `look.anchors`.

### Modules

Sizes are width, height, depth in metres. A bay is 3.2 m wide and one storey
(3.5 m, from `metrics.ts`) tall. V is the number of seeded variants.

| Module | Size | V | What it is |
|---|---|---|---|
| `bay.window` | bay x 0.4 | 2 | flat with a two-pane window, lit room |
| `bay.wide` | bay x 0.4 | 1 | three-pane strip window |
| `bay.balcony` | bay x 1.1 | 2 | balcony, parapet or rail; an anchor |
| `bay.room` | bay x 1.5 | 3 | a room built out on brackets |
| `bay.blank` | bay x 0.2 | 2 | blind bay with a vent |
| `bay.shop` | bay x 0.5 | 1 | shopfront, half-raised shutter; a lamp |
| `pane` | 1, 1, 0 | 1 | bare lit pane, scaled to size |
| `attach.ac` | 0.8, 0.6, 0.4 | 2 | air-conditioner on brackets |
| `attach.cage` | 2.1, 1.6, 0.6 | 3 | window cage with a tin roof |
| `attach.pipe` | 0.1, 3.5, 0.2 | 1 | a storey of downpipe |
| `attach.pipe.big` | 0.4, 3.5, 0.5 | 1 | a storey of fire main |
| `attach.pipe.h` | 3.2, 0.2, 0.25 | 1 | a bay of horizontal pipe |
| `attach.cables` | 3.2, 0.6, 0.15 | 3 | sagging cable bundle |
| `attach.awning` | 2.6, 0.7, 1.3 | 3 | tin or tarpaulin awning |
| `attach.laundry` | 0.9, 1.1, 2.3 | 4 | washing on a bamboo pole |
| `sign` | 1, 1, 0.12 | 1 | sign board; place with `Look.sign()` |
| `sign.bracket` | 1.2, 0.5, 0.1 | 1 | the arm a blade sign hangs from |
| `lantern` | 0.5, 0.95, 0.5 | 1 | red paper lantern; a lamp |
| `bulb` | 0.3, 0.5, 0.3 | 1 | bare bulb under a shade; a lamp |
| `tube.light` | 1.2, 0.1, 0.1 | 1 | fluorescent batten; a lamp |
| `railing` | 2, 1.15, 0.1 | 1 | edge railing with chain-link; an anchor |
| `railing.post` | 0.1, 1.15, 0.1 | 1 | the closing post |
| `railing.lamp` | 0.3, 0.45, 0.3 | 1 | caged lamp on a post; a lamp |
| `stairs` | 2.4, 3.5, 5.6 | 1 | a flight rising one storey |
| `tank` | 2.4, 4.2, 2.4 | 2 | rooftop water tank |
| `stall` | 3.0, 2.9, 2.6 | 3 | market stall; two lamps, steam |
| `stool` | 0.3, 0.5, 0.3 | 1 | plastic stool |
| `crate` | 0.6, 0.3, 0.4 | 1 | plastic crate |
| `planter` | 0.7, 1.1, 0.7 | 2 | potted shrub |
| `umbrella` | 1.1, 0.9, 1.1 | 1 | oil-paper umbrella |
| `anchor.mark` | 0.3, 0.3, 0.1 | 1 | grapple ring: the only white-jade |

Added since round 6: `bay.room` (a room built out), `escape` (an outside
stair, one storey), `roof.shed`, `roof.mast`, `vine`, `lamp.post`.

Set pieces in `sets.ts`: `temple`, `bountyWall`, `lanternString`, `cableSpan`,
`skyBridge`, `monorailBeam`, `monorailTrain`, `spireGeo`, `slab`.

### Walls

Three callers in `facade.ts`, each on the one before:

- `dressFacade(look, chunk, o)`: bays on a flat wall. `bayScale` stretches
  bays so any width is filled; `out` drops whatever would reach further
  from the wall than the air it has.
- `dressBlock(look, chunk, o)`: a block face for a hand-built scene:
  tenements of different heights, parts stepping out and back, lightwells,
  terraces, fat pipes, outside stairs, gantries.
- `dressWall(look, chunk, wall, o)`: one wall as the city gives it
  (`world/dress.ts` `WallFace`, read by shape). Each `slot` gets a stack of
  additions that stay inside it: rooms built out 1 to 4 m with their own
  windows, cheeks and soffit, roofs with tanks and sheds, gantries, tank
  racks and blade signs. `slotsFor()` makes slots for a wall outside the
  city; the far Throat wall of the proof corner is dressed this way.

### The city's cells

`look/city.ts`: `dressCell(look, chunk, cell.dress, focus)` dresses every
wall of a streamed cell and shadows the lamp field with its solids.
`dressCity()` is the switch behind `?dress=1`: it dresses the cell the hero
starts in, turns the grey day to night and draws through the look's post
chain. Measured at phone size (804x1748, phone tier, worst view):

| Page | Draws | Triangles | GPU ms |
|---|---|---|---|
| grey city | 63 | 0.15M | 0.3 |
| one cell dressed | 140 | 0.30M | 1.3 |

That cell has 331 wall faces and 41 slots; 12 pool lights of 81 lamps.

### Cutscene lights

`look.actorLight(0 | 1, at, color, power, radius)` sets a key (0) or a rim
(1); `look.lightActor(feet)` places both from the camera's side. They are
taken from the pool while set, so no shader is rebuilt, and the rain and
steam catch them. Pass `null` to give them back.

### Materials

One kit material draws sixteen surfaces, picked per vertex: concrete, painted
plaster that peels, glazed tile with fallen tiles, painted metal that rusts
from edges and drips, bare metal, timber, cloth, dressed stone, roof tile,
emitters, rubber, corrugated sheet, foliage, gilding, cinnabar lacquer, paper.
Wear follows each face's own edges; drips run from its top; grime splashes up
from its foot; damp sits in patches. All of it is driven by world position
and the instance seed, so no two walls match. Rain darkens what faces up.

### Signs

Signs carry real words from `SIGNS` (36 entries, each with an English gloss
in the file), drawn once into an atlas with Noto Serif TC and LXGW WenKai TC.
Styles: `neon`, `box` (a lit box) and `paint`.

### Light and air

- Every lantern, bulb, tube and lit sign is a lamp. All lamps are baked once
  on the CPU into a 3D field with shadows from the solids given to
  `occlude()`; every material reads it. A fixed pool of real point lights
  (48 clustered on WebGPU, 12 on the phone tier and on WebGL2) follows the
  nearest lamps and fades before it is reused.
- The field keeps where its light comes from, so a face turned from the
  lamps goes dark (`lamps.shape`), and how open each cell is, so corners,
  feet of walls and undersides go dark on every tier (`lamps.contact`).
  This is the phone's contact shadow; it costs no draws.
- The wet ground has a true planar mirror, dragged into long streaks by
  roughness. Each slab has its own tilt and tone; water stands in joints
  and a few dips. `ground.plate` marks a rectangle as steel chequer plate.
- Mist is thin and takes colour from the lamp field. Up to six big glows
  (three on phone) are added in closed form along the view ray.
- Desktop: GTAO, TRAA, bloom. Phone: MSAA 4, bloom, FXAA.

## Measured

Worst view of the fixed set, round 10. GPU time is by throughput (frames
queued, then wait for the queue), on this desktop's GPU, not a phone.

| Tier | Draws | Triangles | Programs | GPU ms |
|---|---|---|---|---|
| desktop, WebGPU, 1440x900 | 180 | 2.23M | 123 | 3.5 |
| phone, WebGPU, 804x1748 | 177 | 0.90M | 42 | 2.0 |
| desktop, WebGL2, 1440x900 | 180 | 2.23M | - | 4.7 |
| phone, WebGL2, 402x874 | 177 | 0.90M | - | 2.0 |

Draws by pass on desktop: scene 101, mirror 63, post 16. Load to first
frame: about 0.5 s with the browser's pipeline cache warm. Cold (`?cold=1`):
5.0 s desktop and 3.0 s phone on WebGPU, down from 9 s, because every
pipeline is now compiled off the main thread at once (`compileAsync` for the
capture, the mirror and the scene pass) and the wet ground sits the
environment capture out. WebGL2 cold: 8.4 s desktop, 5.7 s phone. The phone
tier is at 0.90M of its 1.0M triangles.

## The look loop

`v2/look/cameras.json` fixes the cameras: `hero` and `hero-p` (the two
mockups' cameras), `up` (straight up at the sky), dome A (nine at the
standing point P on the gangway), dome B (nine round the paving before the
temple, one looking back at P), a twelve-step orbit, and the clip's path.
`node v2/look/capture.mjs --tag=rN [--dated] [--clip]` re-shoots them all.
Boards and dated stills go to `v2/look/shots/` (latest round only, JPEG at
80); frames and clips go to `~/.cache/nine-dragon-look/`. The clip fails if
any frame is near black.

| Round | Biggest gap named | What changed |
|---|---|---|
| 1 | wet ground read as matte | first full frame; layout to the mockup |
| 2 | mirror taps read an empty target | live mirror; sky light; jutting rooms |
| 3 | dark windows, fat Spire, dark temple | lit rooms; needle Spire; bulbs |
| 4 | flat light, no depth in the air | mist glows; floods; the sky opening |
| 5 | bare walls, flat sky | wall lamps; more signs; cloud; anchors |
| 6 | milky market, soft ground | less haze; sharper mirror; thin Spire |
| 7 | form at every scale | `dressBlock`: stacks, terraces, stairs, pipes |
| 8 | even haze, oily floor | light with direction; slabs; chequer plate |
| 9 | the place's own things | Earth God, lions, posters, train, food |
| 10 | far wall; city data | `dressWall` in slots; actor lights; tastes |

Judged against the reference game frames each round (kept outside the
repo). Round 10, a harsh critic's marks out of 10:

| Category | Mark | What separates it from an 8 |
|---|---|---|
| Form and density | 6 | no people, carts or clutter; far windows grid |
| Materials | 5.5 | no decals or grime at arm's length; flat far off |
| Light | 6.5 | no cast shadow from a lamp; small pools only |
| Depth and haze | 5.5 | no back-lit layers parting the silhouettes |
| Wet ground | 7 | puddles do not gather at kerbs and drains |
| Signs | 6.5 | no picture boards, few very large ones |

## What still falls short of the mockup

1. Life. No people, no hero, no umbrellas moving; the square is empty.
   `WALK.marks` in `v2/look/square.ts` are the spots the mockup puts them.
2. Depth. With thin mist the far walls do not part into layers; the mockup
   has back-lit haze between them.
3. Lamps cast no real shadow; the baked field shadows only by its 1 m grid.
4. Materials have no decals, posters on walls or grime at arm's length.
5. Far windows still show their grid.
6. In the city cell the floor stays grey: `dress` carries no floor outline,
   so the wet ground cannot be laid there yet.

## Only Jake can judge

A, B and C of the same frame at phone size are in `v2/look/shots/`, dated.
The kit carries on with A for grade and B for mist and neon.

- Grade: A filmic, B cold and thin (steel), C hot and deep (lacquer).
- Neon: A a dark city with a few signs, B middling, C the street burning.
- Mist: A thin, B middling, C heavy (the round 6 board; mist is thinner
  since round 8).

## Needed from the engine and the city plan

- The mirror is one plane at `groundY`. The engine must move
  `look.ground.target` to the floor the hero stands on.
- `world/dress.ts`: add floor outlines (each paved patch as rectangles with
  its height and kind), so wet ground and chequer plate can be laid; fill
  `props` (temple, stalls, bounty wall); and give a wall's neighbours or
  merge faces under 4 m wide, since 331 faces in one cell is many small
  ones. Walls, slots, solids and openings suit the kit as they are; bays
  are stretched to the wall's width, so the 2 m columns need no change.
- One lamp field per `Look`. Streaming needs one per 64 m cell, baked as
  the cell loads (about 60 ms here), and a chunk built and dropped with the
  cell. Dragon Gate Square straddles cells 4,4,3 and 5,4,3, so its east
  walls stay grey behind `?dress=1`.
- `v2/src/render/view.ts`: `dressCity` swaps `view.pipeline.render` at run
  time and adds the lamp field to the grey material's glow. A proper seam
  would be a `View` that poses and renders in two steps, and a grey
  material that takes a light node. `world/page.ts` has one line added
  for the switch.
- Several openings in view need a small array in `lamps.opening`.
- A crowd and the hero, to judge scale and light on skin and cloth.
