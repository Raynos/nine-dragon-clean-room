# Renderer spike: WebGPURenderer on a neon canyon street

2026-12-18. Spike per bible §11.4. Run headless on an Apple M5 Pro
(Chrome, Dawn/Metal for WebGPU, ANGLE/Metal for WebGL2). One session,
nothing else timing on the machine during the batch.

## The question

Can three.js 0.187's `WebGPURenderer`, and its forced WebGL2 backend,
draw a dense, realistic, hyper-vertical canyon street at 60 fps within
budget, on the desktop tier and the phone tier?

## Verdict

| Tier    | Backend | Verdict | Why                                    |
|---------|---------|---------|----------------------------------------|
| Desktop | WebGPU  | PASS    | 54 draws, 2.1 ms GPU; 393 draws, 2.2   |
| Desktop | WebGL2  | PASS*   | *at 12 lights. 48 forward lights: 10   |
|         |         |         | ms GPU (no clustering on WebGL2)       |
| Phone   | WebGPU  | PASS?   | 47 draws, 0.57M tris; device owed      |
| Phone   | WebGL2  | PASS?   | 28 draws, 0.57M tris; device owed      |

"?" = the counts pass §11.4 (about 300 draws) and §1.2's ceilings
(314 draws, 1.075M triangles), and are under Jake's iPhone reading
(184 draws, 671k), but no phone has run it. Desktop timings are
from a fast GPU; see "What a headless desktop can tell".

Short answer: yes. Draw count is no problem here; batching put the
whole canyon in about 32 scene draws. The real cost on WebGL2 is
lights: `ClusteredLighting` needs compute, so the fallback loops over
every light per pixel. Keep the phone's 12 lights there.

## Phone reading (Jake's iPhone, 2026-12-18)

Safari, portrait, phone tier, view up, 804x1308, `?live=1`, 10 s window.

| Backend | Fps  | Worst frame | Frames slower than 30 fps |
|---------|------|-------------|---------------------------|
| WebGPU  | 60.0 | 21 ms       | 0                         |
| WebGPU  | 60.0 | 36 ms       | 1                         |
| WebGL2  | 35.3 | 36 ms       | 3                         |

So the phone tier passes on WebGPU: about 47 draws, 0.57M triangles and
12 lights at 60 fps, against a 30 fps target. 60 is Safari's cap, so
the headroom above it is unknown. WebGL2 clears 30 with little to
spare, so it is a fallback, not a target. Not read yet: the view along
the street, landscape, heat over ten minutes, and a heavier scene.

## The scene

Procedural, no assets, seeded (`spike/webgpu/city.ts`). A street
20 m wide and 240 m long. Walls of towers 110 to 182 m tall, 2 to 4
bands each, with upper bands jutting up to 2.2 m out over the street.
In it: 7,585 windows (recessed glass, frame, sill, hood, mullion,
bars; about 120 tris each), 934 window cages, 1,745 AC units, 259
pipes, 189 neon signs (blade and face), 140 wires, ground-floor
shopfronts with awnings, 9 bridges, a monorail beam on girders with a
moving train, 232 lamps, rain, wet ground with puddles, height mist.
Shots: `spike-desktop.jpg`, `spike-phone.jpg` (worst view, tier and
numbers on the frame per law 10).

Views: **up** = street level (1.7 m) looking up the canyon; **along**
= 5.5 m up, looking down the street. Draws and triangles are the same
in both: instanced units draw whole (see next steps).

## Numbers

1440x900 DPR 1 (desktop) and 402x874 DPR 2 (phone, 804x1748). Draws
and tris are the whole frame (post passes included, about 14 to 22
draws). CPU = JS time in `pipeline.render()`, median of 150 frames
after 40 warm-up frames. GPU = GPU-bound frame: 60 frames queued,
one wait (`onSubmittedWorkDone` / `readPixels`), divided by 60. Sync
= one frame plus wait, median. All uncapped; ms on a desktop GPU.

| View  | Tier  | API    | Draws | Tris  | CPU | GPU  | Sync |
|-------|-------|--------|-------|-------|-----|------|------|
| up    | desk  | WebGPU |    54 | 1.18M | 0.4 | 2.05 |  2.4 |
| along | desk  | WebGPU |    54 | 1.18M | 0.4 | 2.14 |  2.5 |
| up    | phone | WebGPU |    47 | 0.57M | 0.2 | 0.84 |  1.2 |
| along | phone | WebGPU |    47 | 0.57M | 0.2 | 0.84 |  1.2 |
| up    | desk  | WebGL2 |    35 | 1.18M | 0.3 | 10.1 | 11.2 |
| along | desk  | WebGL2 |    35 | 1.18M | 0.3 | 8.94 | 10.0 |
| up    | desk  | GL2 12L|    35 | 1.18M | 0.2 | 1.98 |  3.0 |
| up    | phone | WebGL2 |    28 | 0.57M | 0.6 | 2.25 |  7.9 |
| along | phone | WebGL2 |    28 | 0.57M | 0.9 | 2.13 |  8.0 |

Draw stress, `?props=N`: N separate street props, one draw each, five
materials, to load the frame to the §11.4 budget (up view):

| Case                 | Draws | Tris  | CPU | GPU   | Sync |
|----------------------|-------|-------|-----|-------|------|
| desk WebGPU +360     |   393 | 1.19M | 1.3 |  2.21 |  4.1 |
| phone WebGPU +260    |   266 | 0.58M | 0.7 |  0.98 |  2.3 |
| desk WebGL2 +360     |   374 | 1.19M | 1.7 | 10.96 | 14.0 |
| phone WebGL2 +260    |   247 | 0.58M | 2.1 |  2.47 | 10.4 |

Extra CPU per draw: WebGPU 2.7 µs (desktop), 2.3 µs (phone tier);
three's WebGL2 backend 4.1 and 6.8 µs. Raw JSON:
`spike/webgpu/results-2026-12-18.jsonl` on the branch.

Phone WebGL2's sync (7.9 ms) far above its GPU-bound frame (2.25 ms)
is the `readPixels` stall after an MSAA resolve, not draw work.

## Techniques and their cost

Desktop WebGPU, up view, GPU-bound ms:

| Piece                                   | Cost           |
|-----------------------------------------|----------------|
| Base: scene + TRAA + bloom              | 1.43 ms        |
| GTAO, half res, temporal on TRAA        | +0.25 ms       |
| SSR, half res, wet ground only          | +0.37 ms       |
| 48 lights, clustered (vs 0 lights)      | +0.34 ms       |
| 48 lights, plain forward (`?cluster=0`) | +5.9 ms        |
| WebGL2: 48 forward lights vs 12         | +8.1 ms        |
| Lamp volume bake (232 lamps), at load   | 24-32 ms CPU   |
| Env cube of the canyon, once at boot    | 6 renders      |

- **Render base** (§1.1): `WebGPURenderer`, `antialias: false`,
  `NoToneMapping`; `RenderPipeline` with `outputColorTransform =
  false`; ACES and sRGB once at the end via `renderOutput`.
- **Two tiers** (§1.2) from `?tier=`, read before the world is built,
  printed on the frame. Desktop: MRT (output, velocity, normal,
  metalrough), GTAO, SSR, TRAA, bloom, 48 clustered lights. Phone:
  `pass(..., { samples: 4 })`, bloom, tone map, FXAA in display
  tones (§10.1), 12 lights, windows above 40 m as a 6-triangle LOD.
- **Batching** (§1.4c): facades as one `BatchedMesh` of 24 m chunks
  (20 chunks); every repeat as one `InstancedMesh` (windows, cages,
  AC, pipes, wires, signs, shops); bridges, beam, awnings, tanks
  merged into one mesh. Scene: 32 draws WebGPU, 13 WebGL2.
- **Many lamps** (§2.7, §2.8): 232 lamps baked on the CPU into a
  3D half-float irradiance volume (32x96x120 over the canyon), read
  in every lit material's emissive. The top-down map of §2.8 cannot
  light a 150 m wall, so it is a volume. A fixed pool of 48 (12)
  `PointLight`s takes the nearest lamps each frame; never added or
  removed. 0 draws.
- **Mist** (§3.2, law 8): one `scene.fogNode`, exponential height
  fog (38 m scale), glowing with two reads of the lamp volume along
  the view ray: neon bleeds into the mist for two texture fetches.
- **Wet ground** (§4.6 look): darker, glossier, puddles from noise,
  slab-to-slab roughness. Reflections: the env cube (baked canyon,
  law 7) everywhere, plus SSR on desktop masked to the ground by its
  own MRT channel. The §4.6 lamp-streak map was not built (no TSL
  twin yet).
- **Emitters** (§4.10, §10.5): windows at the bible's lit values
  (2.05, 1.02, 0.3), dim and fluorescent variants, more lit higher
  up; signs with peaks 3 to 4; bloom (0.22, 0.7, 1.15).
- **Rain**: 6,000 (2,500 phone) instanced quads wrapped round the
  camera in `positionNode`, one draw, tinted by the lamp volume.

## Porting traps hit

1. **Frames outside `setAnimationLoop` skip the scene pass.** The
   node frame only advances in three's loop, so a pass (updated once
   a frame) silently did not render: 1 draw, numbers that look
   wonderful. Call `renderer._nodes.nodeFrame.update()` per frame
   when you drive the frame yourself. Not in the bible yet.
2. **§1.7 MRT blending, hit as written.** Additive rain overwrote
   normal and metalrough; GTAO and SSR drew dark streaks. Fix:
   `setBlendMode(k, new BlendMode(MaterialBlending))` on each extra
   target, and `rainMat.mrtNode` writes zeros there.
3. **A material `mrtNode` compiled outside an MRT pass** (the env
   cube capture, `compileAsync` to the canvas) fails WGSL: "structures
   must have at least one member". Set `mrtNode` after both.
4. **One NaN from SSR whitened the frame** through TRAA and bloom.
   Clamp the SSR result; mask SSR to wet ground (`reflectNonMetals:
   false`, ground writes 1 in its metal channel).
5. **`ClusteredLighting` needs compute**: none on the WebGL2 backend.
   48 lights there cost 8 ms of GPU more than 12 on an M5 Pro.
6. **`info.render`** resets only inside three's loop, and
   `drawCalls` counts nested renders twice (a pipeline quad that
   runs the scene pass). Reset by hand; count each pass exclusively.
7. **`BatchedMesh` counts differ by backend**: WebGPU issues one
   `drawIndexed` per geometry run (20 for the facades), WebGL2 one
   multi-draw. Compare draw counts per backend, not across.
8. **GPU timestamps are unusable on Apple GPUs here.** WebGPU
   `timestamp-query` per-pass times overlap (each bloom mip "costs"
   0.5 ms, rising) and sum to 11 to 28 ms for a frame that finishes
   in 2 ms. WebGL2's disjoint timer gave 5 to 22 ms for the same
   frame. Throughput is the honest GPU number (§1.8d).
9. Headless rAF ran at 30 Hz: useless as an fps reading.

Not hit (no use of them): `onBeforeCompile`, `Points`, RGB8
textures, 2x MSAA, freed CPU arrays.

## Against the siblings note

[WebGPU research on the other rooms](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/SIBLINGS-WEBGPU.md):

- **Agrees**: a phone tier of a few hundred draws and about 1M
  triangles is the ceiling everyone designs to (Brasscap's worst
  phone lens 299 / 1.02M). This canyon sits well inside it.
- **Disagrees on per-draw cost.** The note (and law 6) has a draw at
  2 to 3x WebGL's CPU. Here three's WebGPU backend was cheaper per
  draw than its own WebGL2 backend (2.7 vs 4.1 µs). The classic
  `WebGLRenderer` was not run, and Brasscap's 9.0 ms at 944 draws
  (~9.5 µs a draw, shadows included) was another machine. Per-draw
  cost still matters on a phone; it did not bind here.
- **"No room ever measured GPU time"**: this one did, as GPU-bound
  throughput, and found the timestamp route broken on Apple GPUs.
  That is likely why no one had it.

## What a headless desktop can tell

It can tell: draws and triangles per pass at the tier's resolution;
that every shader compiles and both backends draw the same picture
(checked by eye); the relative cost of each technique; CPU submit
cost on an M-class core (an A19 Pro core is in the same class, before
heat).

It cannot tell: the iPhone's GPU time (a 6-core phone GPU against a
20-core M5 Pro: guess 3 to 5x slower, which still fits, but that is
a guess); Safari's WebGPU and WebGL (this was Chrome's Dawn and
ANGLE); heat throttling after minutes; iOS memory limits; 120 Hz
pacing; touch tier detection. **The phone reading is owed to Jake on
a device.**

## What to do next

1. **Jake, on the iPhone (Safari)**: serve the spike over the LAN
   (`node_modules/.bin/vite --config spike/webgpu/vite.config.ts
   --host`), open `?tier=phone`, then `?tier=phone&gl=1`. Run
   `__spike.measure()` from the Web Inspector, or read the frame.
   Watch 2 minutes for heat.
2. **Adopt** `WebGPURenderer` as the base, WebGL2 as fallback with
   the phone's 12-light pool and the baked lamp volume.
3. **Chunk the instanced units** into 24 m pieces (`BatchedMesh` per
   material, §1.4c) so a street over 1 km culls; draws stay small.
4. **Not tested, so not cleared**: sun shadow cascades for the
   Heights by day (§2.1; the frame's largest draw cost elsewhere),
   skinned characters, crowds, HUD, the far city. Budget headroom is
   large (54 of about 400 draws), but measure each as it lands.
5. **Look, not cost**: §4.6 lamp streaks need a TSL twin; signs need
   real glyph geometry (§4.7); SSR leaves a dark arc on the ground
   near the camera (rays off screen); the walls read flat.

## Where the code is

Branch `worktree-agent-ae12f609a3b6d58d7`, commit `dc51935`
(`dc519350b4338651a23622f86ebc684a39574fc8`), under `spike/webgpu/`:
`index.html`, `main.ts`, `city.ts`, `vite.config.ts` (port 47371,
strict), `tsconfig.json` (typechecks clean). URL switches: `tier`,
`gl`, `view`, `props`, `ssr`, `gtao`, `lights`, `cluster`, `exp`,
`lamp`, `env`, `dbg`. `src/` untouched; not pushed or merged.
