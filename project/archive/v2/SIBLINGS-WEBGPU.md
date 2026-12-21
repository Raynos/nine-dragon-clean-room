# Sibling rooms on WebGPURenderer: what happened

Research note, 2026-12-18. Facts only, with sources. Read-only study.
Anything I worked out myself is marked "(inference)".

## How this was read

- Local checkouts under `game-demos/` are behind GitHub. I ran
  `git fetch` and read `origin/main` with `git show` and `git grep`.
  Behind by: Brasscap 7, Driftwood 302, Mossgate 17, Nalati 1215,
  Pine Hollow 4, Signal Dunes 1165, Sky Reach 14. Cratefall is 12
  ahead and 7 behind (branch `gfx/wet-water-gi-sky`).
- GitHub heads: only Cratefall has a WebGPU branch
  (`renderer-webgpu`). Pine Hollow's spike branch is local only.
- Every room pins `three ^0.187.0`. The `shard-*` repos pin 0.186.0.
- Short names: Cratefall is `showcase-zone-clean-room`. The bible is
  `docs/HOW-TO-GRAPHICS-BIBLE.md`, section 1 (cited as "bible 1.x").

## Summary

| Room | Renderer today | Outcome |
|------|----------------|---------|
| Brasscap | WebGPU only | Ported, kept; desktop only |
| Cratefall | WebGL | `?gpu` branch, then abandoned |
| Pine Hollow | WebGL | Spike passed; swap deferred |
| Signal Dunes | WebGL | Probe failed (no bridge); kept GL |
| Mossgate | WebGL | No spike, by decision |
| Driftwood | WebGL | No spike, by decision |
| Nalati | WebGL | No spike, by decision |
| Sky Reach | WebGL | No spike, by decision (V2 plan) |
| Nine Dragon | WebGL | No spike yet; V2 board plans one |

Only one of nine rooms is on WebGPU. Its own sibling note says so:
"of the nine rooms it is the only one on node materials"
(Brasscap `docs/look/siblings/README.md`, section 8).

No room has a WebGPU reading from a real phone. See the cross-room
section.

## Brasscap (the Western room): ported, kept

**Renderer.** `new THREE.WebGPURenderer({ antialias: false,
forceWebGL: q.has('gl') })` at `src/base/gfx.ts:519` (origin/main
975f6a8). One renderer for both tiers. `?gl` forces three's WebGL2
backend. No `WebGLRenderer` is left in `src`.

**When.** All dates 2026-12-02 local, from `git log`:

| Time | Commit | Step |
|------|--------|------|
| 21:13 | `7110063` | Spike: static world, node mats |
| 21:41 | `e93e78c` | Whole game behind `?base` |
| 21:47 | `49e57ea` | One pass for AO + AA; spike retired |
| 22:40 | `abd4b27` | Base is the default; `?old` kept |
| 12-03 | `4c9e1c1`, `f2d29da`, `1f70a8f` | Old frame, GLSL deleted |

The spike took eight minutes to write and measure (audit
`brasscap-run.md`, "Stage 0"). The whole game ran on the base 28
minutes after the spike commit. Jake's "Go" came after the whole game
already ran on the flag (same audit, 03:37Z). Gate 2 reads "Passed:
go, the base is the default" (`docs/plans/fable-2026-12-02-brasscap-
remaster.md`).

**How.**

- Lit surfaces are `MeshStandardNodeMaterial` and
  `MeshPhysicalNodeMaterial` with node functions (`src/base/mat.ts`,
  650 lines). Sky, haze, clouds are node functions (`air.ts`).
- Bridge for old shaders: `ShaderPort extends THREE.NodeMaterial`,
  registered with `renderer.library.addMaterial(ShaderPort,
  'ShaderMaterial')` (`ports.ts:224-247`). It matches 10 phrases in
  the GLSL source. An unmatched shader draws nothing and logs a
  warning (`ports.ts:236-243`). The original material stays on the
  mesh so game code keeps writing its uniforms.
- Post chain (desktop): scene pass in linear HDR with normal and
  velocity MRT, then `ao` (GTAO), then `traa`, then `bloom`, then the
  room's grade (`LOOK.md`, "The render base"). Phone tier: no screen
  passes, MSAA 4, then `fxaa` after the grade (`gfx.ts:255-262`).
- Shadows: not three's cascades. `SunShadowNode extends
  THREE.ShadowBaseNode` is the room's own (`src/base/light.ts:197`),
  with 24 m every frame, 100 m every fifth frame, and a whole-zone
  4096 map once. Phone: one 40 m map every other frame plus the zone
  map, 12 lamps, no clustering.
- `renderer.compileAsync` is overridden to render one pipeline frame
  (`gfx.ts:269`). The `Points` cloud is replaced by instanced quads
  (`ports.ts:251`). MRT normal uses `MaterialBlending`
  (`gfx.ts:171`).
- Uses 4 of the 14 "WebGPU pieces" the manual lists: `TRAANode`,
  `GTAONode`, `ClusteredLighting`, the effects chain; also `bloom`,
  `fxaa` (audit `progress.md`, section b). Not used: CSM, SSGI, SSR,
  light probes, compute.

**Measured cost.** Desktop browser, shared machine, relative only
(`docs/LOOK.md` lines 129-147):

| Frame | Old draws | Base draws | Base CPU |
|-------|-----------|------------|----------|
| Main St 1440x900 | 1,081 | 944 | 9.0 ms |
| Same, with prepass | | 1,674 | 15.8 ms |
| Stage Road in play | 1,042 | 955 | 9.9 ms |
| Stockade fight | 462 | 902 | 5.0 ms |
| Main St, phone tier | 856 | 541 | 6.7 ms |
| Stage Road, phone | 798 | 852 | 6.9 ms |

- Old WebGL render call: 3.3 ms (Main St), 2.6 ms (phone viewport).
  LOOK.md: "a draw costs two to three times as much on the new one,
  on both of its backends."
- The spike's first port: four cascades redrawn every frame plus a
  prepass gave 4,810 draws and 27.4 ms (LOOK.md; audit).
- Draw cuts (`docs/look/budget.md`, "Far blocks"): Main St desktop
  1,179 to 601 draws, triangles x1.41. Phone over 19 lenses: 6,534 to
  4,240 draws, 31.26M to 10.25M triangles.
- Worst phone lens now 299 draws and 1.02M triangles; ceilings 314
  and 1.075M (budget.md; NEXT.md "The proofs").
- After the cull work, render-call CPU is 2.7 to 3.6 ms, in a shared
  headless browser, "either way" (budget.md line 290). A 4x CPU
  throttle did not move it, so it "is no stand-in for a phone".
- "Frame time is not measured on a phone" (budget.md).
- All of this is a 402x874 desktop viewport. NEXT.md: "It has never
  run on a real phone." The only iPhone 17 Pro reading is the old
  WebGL build: 58 to 60 fps at 671k triangles, 184 draws (LOOK.md
  line 23). The phone ceilings are 1.6x that triangle count (inference
  from the numbers).

**What broke.**

- Phone drew no rock for five commits (`c0c2c8c` to `dc09c27`): the
  rock's occlusion normal went to an MRT target the phone frame does
  not have. Goldens were not shot on the phone. Fixed in `63fa983`
  (LOOK.md "A fault this pass made").
- The far plain's flat normal from screen derivatives broke into a
  grid of dashes on the phone at 30 km (`93b94df`; LOOK.md).
- Water had to write depth, or occlusion blackened it (LOOK.md).
- A `toVar()` value (`silverV` in `mat.ts`) reaches the light code as
  zero, so the metal and glow it feeds do nothing (NEXT.md). The caves
  lane moved its vein light into the emissive
  (`docs/look/caves/README.md`).
- Reversed `smoothstep` edges are undefined in WGSL (`air.ts:41`).
- All nine `src/base` files carry `// @ts-nocheck`. NEXT.md: a
  missing TSL import passes `tsc` and fails in the browser, so every
  edit needs a transform check (`curl ... | grep -c "Transform
  failed"`).
- Phone has no AO, bloom or facet normals, and 12 lamps against 48
  (NEXT.md). It is a second picture.
- Not on the base: the river's real shadow, the old far-shadow
  softening (LOOK.md).
- Ten `ShaderMaterial` constructions remain in eight files. The
  `ShaderMaterial` token count went up, 51 to 57 (audit
  `progress.md`). The GLSL "never runs" on WebGPU (same).
- The audit's verdict: the stage-0 done tests were not met; the Go
  rested on desktop numbers ("about 3 ms on the phone tier in a
  desktop browser"), and `base/` imports game code (audit
  `brasscap-run.md`, section 4).

**Kept?** Yes. The old renderer is deleted. Blind-critic means after
the port: r1 4.0, r3 5.7, r4 4.9, r8 5.7 of 10 (audit; LOOK.md). The
scores mix the port with all the look work, so they do not isolate the
renderer (inference).

## Cratefall (showcase-zone): tried twice, abandoned

**Renderer.** `new THREE.WebGLRenderer` at `src/gfx/renderer.ts:107`
on `main`. `main` never carried any WebGPU code (ALIGNMENT-PLAN D6-8).

**When.** Spike `03efee8` (tool `tools/remaster/gpu-spike.js`)
2026-12-02. Branch `renderer-webgpu`, three commits `7eec9c5`,
`e0e0458`, `c9ebd81`, 12-02 (15 files, 1,293 lines added; audit
`progress.md`). Jake abandoned it 12-03: "lets abandon the webgpu
experiment for this zone" (`327dd04`; `docs/ALIGNMENT-PLAN.md:347`).

**How.** A second scene of stand-ins that share each source mesh's
geometry and draw range. The game runs unchanged and only its draw
call swaps (`src/game.ts`, three small edits). Node materials for
world, terrain and sky (`src/gfx/gpu/{world,terrain,sky,fog,
grade}.ts`). Behind `?gpu`. Write-up: `docs/RENDERER-PORT.md` on the
branch.

**Measured** (desktop Chrome, Metal; "Processor" is the render call;
`RENDERER-PORT.md`, "Numbers"):

| View | GL ms | GPU ms | GL draws | GPU draws |
|------|-------|--------|----------|-----------|
| Town, world only | 2.2 | 0.9 | 204 | 93 |
| Town, WebGPU+shadow | 2.2 | 2.0 | 204 | 172 |
| Ridge, world+ground | 3.1 | 2.4 | 215 | 197 |
| Gate eve, desktop | 5.8 | 5.6 | 259 | 445 |
| Gate eve, phone-size | 4.0 | 4.0 | 214 | 400 |

- The WebGPU path had one 120 m shadow map where WebGL fits two
  cascades, so shadow counts are not like for like (same doc).
- First frame: 81 ms desktop, 219 ms with terrain and sky; 170 ms
  phone-size at the gate (same doc).
- Spike table in `docs/LOOK.md` (lines 198-204): 174 meshes at 0.9 ms
  on WebGPU; 168 meshes, first frame 1.05 s on the WebGL2 backend;
  200 or more meshes: "no frame in 100 s".
- The room already drew about 370 calls and 1.6M triangles in that
  view, "over the manual's 280 and 900k" (LOOK.md).
- GPU time was never measured. No phone.

**What broke.** Both stall causes were found on the branch
(`RENDERER-PORT.md`, "Why the spike stalled"), but `main`'s LOOK.md
still says "The cause was not found":

1. `world/chunks.ts` frees each chunk's CPU arrays after the WebGL
   upload (`onUpload` swaps in `new Uint8Array(0)`). WebGPU reads them
   again when it builds a pipeline. 538 chunk geometries went in empty.
   With 30 of them the page stopped answering for over 100 s (26 s of
   27 in native code). Fix: `KEEP_CPU`, which keeps about 138 MB of
   vertex and index data and widens short positions to 32-bit.
2. Integer (short) and float positions shared one program, because
   three keys a program by attribute name and size, not type. Every
   frame failed pipeline validation. Fix: one material per type with
   the type in the program key.
- No RGB8 (the tyre-track map is 3 bytes a texel; keep an RGBA copy).
  No 2x MSAA (4 samples on every tier).
- Not ported at stop: grass, water, characters, effects, the lamp
  bake (about 600 lines of patched lighting), cloud shadows, bloom,
  AO, god rays, surface detail.
- The room has 123 shader programs: the world material is 388 lines
  of `onBeforeCompile`, plus 37 hand-written materials (`LOOK.md`).
  Now 30 `onBeforeCompile` patches and 37 `ShaderMaterial` tokens.

**Cost estimate.** "About 18 to 22 more sessions before `?gpu`
draws what the default path draws" (`RENDERER-PORT.md`). This is an
estimate by the port's author, not a measurement. The bible and
Mossgate quote it as if it were spent cost.

**Kept?** No. Decision in `LOOK.md` ("Stage 0"): "not adopted now",
needs "the owner's yes as its own project, and a phone to measure on".

## Pine Hollow: spike passed, swap deferred

**Renderer.** `new THREE.WebGLRenderer` at `src/core/gfx.ts:292`
(origin/main). No `three/webgpu` on main.

**When.** 2026-12-03, 18:55 to 19:30 local, four commits on a local
branch `worktree-agent-a90df57496bfd86e0` (`356cfc7`, `abc1657`,
`9cb7668`, `d891042`, all "not for merge"). Docs commit `3a29401`.
The branch is not pushed (NEXT.md line 121).

**How.** Added `src/core/gpu.ts` (257 lines) and `gpu-sites.ts` (175).
Behind `?gpu`. A bridge for `patchMaterial`'s options, a
`ShaderMaterial` port table that draws nothing for unknown shaders and
lists them in `window.__gpu`, node fog, sky, terrain splat, forest
wind, grade and shafts. The canopy shade is a subclass of three's own
`SunShadowNode` overriding `_setupCascades` (`gpu-sites.ts:76-90`).
Motes became instanced sprites; the env map goes through the node
PMREM. `&full` tried GTAO and TRAA.

**Measured** (headless Chrome, M5 Pro, no phone;
`docs/REMASTER-PLAN.md`, "The spike's answer"):

| View | WebGL | WebGPU | WebGPURenderer on GL2 |
|------|-------|--------|-----------------------|
| Start track, 1440x900 | 2.7 ms | 6.4 ms | 6.9 to 7.9 ms |
| Phone tier, 402x874 | 2.4 ms | 6.4 ms | not given |

- Same draws and triangles in all five views: 911 draws, 2.90M
  triangles in the worst (750 draws on the phone tier).
- WebGPU render call costs 2.1 to 3.0 times WebGL across five views.
- Sun cascades are 447 of the 911 draws. Matching WebGL's CPU needs
  about 390 draws in the worst view.
- GTAO and TRAA run at 914 draws, 9.6 ms, but outline every bough
  card and lose the MSAA edges.
- 41 of 59 material keys were ported in the spike (18 left, about 340
  lines of GLSL, mines cave and heartwood are half) and 7 other
  `ShaderMaterial`s. Combat effects did not draw.

**What broke.** Bough cards (alpha-cut crowns) fight GTAO and TRAA.
Headless is never "touch", so every "phone" shot ran the desktop tier
until the branch added `?tier=phone`.

**Decision** (REMASTER-PLAN, 2026-12-03): "Stay on WebGLRenderer for
now; keep the branch; decide the swap again at stage 6." Reasons:
2.1 to 3.0x CPU with no phone reading; swap is 2 to 3 graphics
sessions that change nothing visible; five lanes are adding GLSL now;
what the port buys needs crowns as geometry first. Instead it turned
24 chunk `.replace()`s into named GLSL functions and cut cascade
draws on WebGL. NEXT.md records this as a departure from bible 11.4
("a passed spike makes the swap the next row").

## Signal Dunes: probed, no bridge, stayed

**Renderer.** `new THREE.WebGLRenderer` at
`src/render/renderer.ts:60`. 34 `onBeforeCompile` hits and 59
`ShaderMaterial` hits in `src` (origin/main).

**When.** `d8f3ed4`, 2026-12-13 ("pin quality before construction ...
and test both graphics backends"). Tool: `node tools/look/lenses.mjs
--probe-webgpu --views d,p golden/boss-dusk`.

**Result** (`docs/LOOK.md`, "Renderer probe"): both backends
initialise. On desktop the probe counted 69 visible material
instances that use `ShaderMaterial` or compile hooks. "NodeBuilder
reported ShaderMaterial incompatible. This loses the displaced
ground, sky, water and post." The image was incomplete (211 land
draws, no shadows), so "no equivalent performance comparison is
possible. Retain WebGLRenderer and the shared patch path." Release
V1 stays at `080ac79`.

This probe did not install a `ShaderMaterial` bridge (bible 1.6).
It tested the stock library (inference from the quote: the failure is
the stock "incompatible" error). No timing exists.

## Mossgate, Driftwood, Nalati, Sky Reach: decided, not spiked

| Room | Date | Stated reason |
|------|------|---------------|
| Mossgate | 12-03 | 25 shaders; Cratefall port est. 18-22 sessions |
| Driftwood | 12-07 | over ~15 hand shaders, no phone reading (bible 11.4) |
| Nalati | 12-12 | all 23 shader materials to rewrite |
| Sky Reach | 12-16 | 18 shader sites, 0 `onBeforeCompile`; no phone |

Sources: Mossgate `docs/REMASTER-PLAN.md:136-141` (commit
`c3c62f2f`); Driftwood `docs/REMASTER-PLAN.md:141-144` (`0422146`);
Nalati `docs/V2-BRAINSTORM.md:726-730` (`0105b53`); Sky Reach
`docs/LOOK.md:91` and `docs/V2-FULL-REMAKE-PLAN.md:628`
(`d88da6d`, `438ccb3`).

- All four run `WebGLRenderer` today (Mossgate `src/render/engine.ts:
  173`, Driftwood `src/render/gfx.ts:66`, Nalati
  `src/core/engine.ts:219`, Sky Reach `src/render/engine.ts:361`).
- Mossgate's own `Pass` chain, no composer; Driftwood has 22
  programs plus one `onBeforeCompile` toon patch.
- Sky Reach says "No failed WebGPU spike is implied" and "No spike
  has been run or failed". Its older `docs/REMASTER.md` still ranks
  WebGPU first and says 18 shaders "ported in an evening". The 12-16
  plans override that. The "evening" is unmeasured (inference).
- Nalati adds: "it is not faster on Apple hardware, and Safari has
  broken it several times this year." No room test backs this line.
  The room's own numbers say the render call is 2 to 3 times slower
  at equal draws, which is a different claim (inference).

## Nine Dragon (this room): WebGL, spike still ahead

- `new THREE.WebGLRenderer` at `src/render/pipeline.ts:279`. 18
  `ShaderMaterial` hits, 0 `onBeforeCompile`, no `three/webgpu`.
- `docs/REMASTER.md` (`14ac269`, 12-03) lists the port traps (bible
  1.6, 1.7), and says "At 1.7 M triangles the lever on
  `WebGPURenderer` is draw count".
- Untracked `docs/board/index.html` says V2 gets a new tree "on
  `WebGPURenderer` after a spike", and that the 60 fps question on
  the iPhone 17 Pro waits on the spike and a phone reading.

## Wildshard shards (`projects/games/wildshard/shard-*`)

- These are Wildshard-format shard projects (generators, assets,
  `wildshard build`), not three.js ports of the rooms. Each has a
  `look-loop` skill that mentions the cleanroom as its source
  (inference: they are rebuilds on another engine).
- None use `WebGPURenderer`. The engine bans it. Journal
  `engine/project/journal/2026-11-13-webgl-only.md`: Jake, "Let's only
  do WebGL renderer ... We don't want to accidentally WebGPURenderer
  fail and draw nothing." A lint rule `no-webgpu` refuses
  `three/webgpu`, `three/tsl`, `WebGPURenderer` and `navigator.gpu`
  (`engine/lint/wildshard-plugin.js`, `engine/test/webgl-only.test.ts`).
- One stray type import of `three/webgpu` and `three/tsl` exists in
  `shard-mirror-salt/src/generators/sky.ts` (a TSL sky graph for the
  SDK; the SDK compiles graphs, not the renderer).
- Adjacent evidence, not a room: TSL node materials running inside
  `WebGLRenderer` (an engine-owned `WebGLNodesHandler` subclass) were
  spiked on the iOS Simulator (Raynos/project-wildshard-singleplayer,
  `docs/design/mmo/research/sf59-tsl-spike.md`, 2026-10-04). All five
  thresholds passed: parity 72.6 dB, rAF 17 vs 17 ms, stall 1.26x,
  +117 KB gzip. Flag: GPU-synced frame about 0.7 ms (80%) over the
  hand-written family, because `select` evaluates both branches.
  Simulator only; shipped "default-off ... until a physical-iPhone
  reading". It also lists engine fixes (double sRGB, ShaderChunk edits
  never reach node materials, `info.render.frame` counts per draw).

## Cross-room findings

### Which approach worked best

- Only whole-room commitment finished: Brasscap swapped everything in
  one evening and deleted the old renderer the next day, so there was
  never a second code path to carry. (Cratefall's side-branch and
  Pine Hollow's flag both kept two paths, and both stopped.)
- The bridge (`ShaderPort` / `library.addMaterial`) was what made that
  fast. 41 of 59 keys in 45 minutes (Pine Hollow); 10 phrases cover
  Brasscap's whole effect set.
- Stand-in scene (Cratefall) got a true frame but needed a second
  scene copy per frame, and the lighting patch (about 600 lines) was
  never reached.
- Node materials plus a tiered frame (Brasscap) was the only combo
  that reached a full game. Its own audit still says the manual's
  done tests were not met (4 of 14 pieces, GLSL kept behind a shim).

### Traps that recur

| Trap | Rooms | Source |
|------|-------|--------|
| Draw costs 2 to 3x CPU | Brasscap, Pine | LOOK; REMASTER-PLAN |
| `onBeforeCompile` dead | Cratefall, Pine, Dunes | RENDERER-PORT |
| Unmatched shader draws nothing | Brasscap, Pine, Dunes | ports.ts |
| Points are 1 px | Brasscap, Pine | ports.ts; gpu-sites |
| Phone tier lacks a target | Brasscap | LOOK, c0c2c8c |
| Headless is not touch | Pine, Brasscap | REMASTER-PLAN |
| Freed CPU arrays, hang | Cratefall | RENDERER-PORT |
| Int/float shared program | Cratefall | RENDERER-PORT |
| No RGB8; no 2x MSAA | Cratefall | RENDERER-PORT |
| `toVar` reads zero | Brasscap | NEXT.md |
| `@ts-nocheck` hides errors | Brasscap | NEXT.md |
| Reversed `smoothstep` | Brasscap | air.ts:41 |
| Alpha cards vs GTAO/TRAA | Pine | REMASTER-PLAN |
| Far-plain derivatives | Brasscap | LOOK, 93b94df |

### Numbers a new WebGPU build should plan around

- Render-call CPU at equal draws: 2.1 to 3.0x WebGL (Pine Hollow);
  about 3.1x at Main Street (9.0 vs 3.3 ms per call, but 944 vs
  1,081 draws, so 9.5 vs 3.1 us a draw; inference from LOOK.md).
  Brasscap quotes about 7 us a draw.
- Cascade draws are the cost: 447 of 911 (Pine). The first Brasscap
  port with four cascades every frame and a prepass: 4,810 draws,
  27.4 ms. Redraw tiers only when they change.
- Draw budget: about 390 draws to match WebGL CPU in a 911-draw
  scene (Pine); under 200 a pass is Brasscap's target; it reached
  299 phone, 412 to 601 desktop.
- Block merging halves draws and raises triangles: Brasscap phone
  x1.6 to x1.75, desktop x1.35 to x1.47.
- First frame with pipelines built: 81 to 219 ms desktop, 97 to
  170 ms phone-size (Cratefall). Warm up with a real pipeline frame.
- Memory: keeping CPU arrays cost about 138 MB (Cratefall).
- Phone tier: MSAA 4 only (no 2x); no screen passes; 12 lamps.
- Port size: sized by shaders and lighting hooks, not draws. Cratefall
  123 programs and about 600 lines in lighting (estimate 18 to 22
  sessions); Pine 59 keys (a 45-minute spike did 41); Brasscap 51 to
  57 `ShaderMaterial` tokens (done in about a day with a bridge).
- No measured phone number exists on WebGPU. The only iPhone 17 Pro
  figure, 58 to 60 fps at 671k triangles and 184 draws, is the WebGL
  build before the port. Brasscap's phone frame is 296 to 299 draws
  and 1.02M triangles, which the 2 to 3x draw cost multiplies
  (inference).
- GPU time was never measured in any room. Desktop rAF sits at vsync
  (Cratefall: "frame time is not a measure of either").

### Where the bible disagrees with the rooms' own notes

1. **1.1 "Proven" and 1.3 "Proven (whole game, 30 min)".** True for
   the desktop picture. The rooms' notes say no device ever ran it
   (Brasscap NEXT.md; `budget.md`). The 30 minutes is the time to the
   flagged whole-game commit, not to a shippable phone tier.
2. **1.1 "after 1.4, 2.7 to 3.6 ms".** Source is `budget.md:290`: a
   shared headless browser, "either way" (old and base both), and a 4x
   throttle did not move it. It is not evidence of the base's cost
   alone. Also LOOK.md gives 944 draws at Main Street and budget.md
   gives 1,179 for the same lens and view. The two runs differ; the
   bible quotes the first.
3. **1.2 "a lane never raises the phone ceiling above 671k, 184".**
   The same section lists ceilings of 314 draws and 1.075M, and
   Brasscap's worst phone lens is 299 and 1.02M. The rule is not met by
   its own source room. Also Brasscap's ceilings were reset up before
   (300 draws, 900k to 444, 2.45M) then cut back (budget.md).
4. **1.7 "Sun shadow node: subclass SunShadowNode".** True for Pine
   Hollow's spike (`gpu-sites.ts:76`). Brasscap did not do this: its
   `SunShadowNode` extends `ShadowBaseNode` and holds its own tiers
   (`light.ts:197`). The "cascades" of bible 1.2 are tier maps, not
   CSM. The audit lists `CSMShadowNode` as unused.
5. **1.6 "41 of 59 ... Proven as a bridge, failed as a home".** The 41
   of 59 is Pine Hollow's 45-minute spike, never merged. Brasscap's
   bridge covers 10 phrases and its `ShaderMaterial` count rose from
   51 to 57 (audit). "Failed as a home" is supported only loosely.
6. **1.8 "its WebGPU CPU 2.0 vs 2.2 ms" and "18 to 22 sessions".** The
   2.0 vs 2.2 is the early world-only view. Once terrain and sky
   joined, the gate frame was 5.6 vs 5.8 ms with 445 vs 259 draws. The
   18 to 22 sessions is a forward estimate, not a measured cost, and
   the port was abandoned by decision, not by failure.
7. **Brasscap sibling note "page hung with 200 packed chunk
   meshes".** The cause was freed CPU arrays, not packed chunks
   (`RENDERER-PORT.md`). Cratefall's `main` LOOK.md still says "cause
   not found"; the fix lives only on the branch.
8. **Cratefall counts disagree:** about 280 chunk meshes (LOOK.md)
   against 538 chunk geometries and 836 world meshes (RENDERER-PORT).
9. **Sky Reach `REMASTER.md`** ("ported in an evening", WebGPU first)
   is stale against its own 12-16 plans (keep WebGL). The bible 1.1
   ranking and the later bible 1.8b / 11.4 rules give opposite
   defaults for rooms with 15 or more hand shaders (Sky Reach has 18).
10. **Bible intro "Western room shipped".** "Shipped" is generous:
    desktop-browser only, no phone reading, `@ts-nocheck` base.

### What I could not establish

- No GPU time, no real-phone WebGPU frame, no Safari/iOS WebGPU run
  for any room.
- Whether WebGPU or WebGL2 backend is picked on a given phone:
  Brasscap's `?gl` flag exists, but no doc records which backend any
  phone used.
- Wildshard shards' exact relation to the rooms (inference above).
