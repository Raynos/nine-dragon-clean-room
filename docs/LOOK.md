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
loop; a script asks for frames). Drag to look, WASD to fly, Q and E down and
up. Tier, backend, draws, triangles and shader programs are printed on the
frame.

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

Set pieces in `sets.ts`: `temple`, `bountyWall`, `lanternString`, `cableSpan`,
`skyBridge`, `monorailBeam`, `monorailTrain`, `spireGeo`, `slab`.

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
- The wet ground has a true planar mirror, smeared down the screen by
  roughness, with puddles, rain rings and tilted slabs.
- Mist thickens with depth and takes colour from the lamp field. Up to six
  big glows (three on phone) are added in closed form along the view ray.
- Desktop: GTAO, TRAA, bloom. Phone: MSAA 4, bloom, FXAA.

### The sky opening

`look.lamps.opening` holds the opening overhead, and every opening in the
city can reuse it:

| Field | Meaning | Square |
|---|---|---|
| `rect` | footprint: centre x, z and half sizes | square + Throat |
| `top` | height of the lip, metres | 98 |
| `falloff` | depth for sky light to fall to 1/e | 95 |
| `color` | the sky's radiance, cool | 0.062, 0.10, 0.15 |
| `cityGlow` | city glow on the cloud's underside | 0.085, 0.04, 0.045 |
| `spread` | how the shaft widens per metre down | 0.3 |
| `bounce` | share reaching outside the shaft | 0.18 |

The same colour draws the cloud (two layers drifting across each other) and
lights surfaces, strongest under the opening and weaker with depth. Limits:
one opening per `Look`, and rain is not yet cut off under cover.

## Measured

Worst view of the fixed set, round 6. GPU time is by throughput (60 frames
queued, then wait for the queue), on this desktop's GPU, not a phone.

| Tier | Draws | Triangles | Programs | GPU ms |
|---|---|---|---|---|
| desktop, WebGPU, 1440x900 | 161 | 1.85M | 128 | 3.0 |
| phone, WebGPU, 804x1748 | 160 | 0.71M | 50 | 1.8 |
| desktop, WebGL2, 1440x900 | 161 | 1.85M | 98 | 3.8 |
| phone, WebGL2, 804x1748 | 160 | 0.71M | 50 | 3.1 |

Draws by pass on desktop: scene 88, mirror 57, post 16. Load to first frame:
0.4 to 0.5 s with the browser's pipeline cache warm; cold, 2.4 to 3.4 s on
the phone tier and 5 to 9 s on the desktop tier, nearly all of it the GPU
compiling pipelines. The cold desktop load is over the 5 s budget. Every
shader is compiled in `finish()`, before the first frame is shown.

## The look loop

`v2/look/cameras.json` fixes the cameras: `hero` and `hero-p` (the two
mockups' cameras), `up` (straight up at the sky), dome A (nine at the
standing point P on the gangway), dome B (nine round the paving before the
temple, one looking back at P), a twelve-step orbit, and the clip's path.
`node v2/look/capture.mjs --tag=rN [--dated] [--clip]` re-shoots them all and
writes boards, sheets, numbers and the clip to `v2/look/shots/`.

| Round | Biggest gap named | What changed |
|---|---|---|
| 1 | wet ground read as matte | first full frame; layout to the mockup |
| 2 | mirror taps read an empty target | live mirror; sky light; built-out rooms |
| 3 | dark windows, fat Spire, dark temple | brighter rooms; needle Spire; bulbs |
| 4 | flat light, no depth in the air | mist glows; floods; the sky opening |
| 5 | bare walls, flat sky | wall lamps; more signs; cloud; anchors |
| 6 | milky market, soft ground | less haze; sharper mirror; thin Spire |

Judged against the reference game frames each round (kept outside the repo).
Round 6 verdict: the references still win on form and density, on material
sharpness, on light contrast and on back-lit haze. The wet ground is level
with them. Signs are legible and correct but come in fewer sizes.

## What still falls short of the mockup

1. Mid-scale form. Walls are one bay type repeated at one scale. The mockup
   has stacked additions, stairs, gantries and plants at every size.
2. Life. No people, no hero, no umbrellas moving; the square is empty.
3. Light contrast. The baked field is soft and has no direction, so pools of
   light are weaker than the mockup's and darks are not as deep.
4. The temple lacks carved and gilded detail; its hall is a plain box.
5. The gangway is paving, not the mockup's steel plate.
6. Far windows show their grid; the far Throat wall is flat.
7. The phone tier has no contact shadow (no GTAO).

## Only Jake can judge

A, B and C of the same frame are in `v2/look/shots/`, dated, for three
choices. The kit carries on with A for grade and B for mist and neon.

- Grade: A ACES filmic, B AgX with more contrast, C neutral.
- Mist: A thin, B middling, C heavy.
- Neon spill on walls: A less, B middling, C more.

## Needed from the engine and the city plan

- The mirror is one plane at `groundY`. The engine must move
  `look.ground.target` to the floor the hero stands on.
- One lamp field per `Look`. Streaming needs one per 64 m cell, baked as the
  cell loads (about 40 ms for 260 lamps here), or a worker.
- The generator must pass its solids to `lamps.occlude()` and its openings
  to `lamps.opening`; several openings in view need a small array.
- `v2/src/render/`: the look builds its own post chain and needs
  `renderer.toneMapping = NoToneMapping`; nothing there was edited.
- A crowd and the hero, to judge scale and light on skin and cloth.
