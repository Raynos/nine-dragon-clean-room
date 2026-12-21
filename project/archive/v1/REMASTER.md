# Remaster: Nine Dragon Stack

A graphics remaster takes this room to the maximum look and feel. The
method is `docs/HOW-TO-GRAPHICS-BIBLE.md`: read its ten laws first,
then each area's section whole before building in it. It starts when
Jake says to remaster this room, not before.

## Keep

The wet neon night: neon rain and wet reflections, which the audit
names as one of the three ideas in the nine rooms worth carrying
forward. The ink edges and the blue-hour wash. The look, in
`ZONE-DESCRIPTION.md`:

> A Song-dynasty ruled-line ink painting come alive at blue hour: ink
> on every edge, blue-grey washes, cinnabar and gold leaf, silk mist.
> Neon is the only saturated light; it bleeds into the mist and
> streaks across wet stone. Drizzle, and Chinese signs everywhere.

## What reads as prototype

Graphics scored 6.5 of 10 at `5aba34b`, which is still the room's
head. The audit's read: box buildings, empty plazas. The room's own
captions add: dark Sump streets where the fort "is too far and too dark
to read"; bosses that are dark figures at the back of their halls; the
typhoon "reads as heavy rain" in a still. In the stills, signs and lamp
globes clip to flat white, and figures have no shadow at their feet
*(inference)*. The weakest areas: light (bible §2), form and far
distance (§5), the image (§10).

## Where the picture is made today

- `src/render/pipeline.ts`: three's `WebGLRenderer` (line 279); scene
  into HDR plus a G-buffer, a bloom chain, then the ink and wash
  composite. It marches screen-space reflections for wet stone (line
  138). Bloom knee from 0.95, strength 0.85.
- `src/render/shared.ts`: `neonAt()` reads neon light baked per level
  into a 3 x 3 atlas (`uLightGrid`); `pointLights()` adds four point
  lights. Fog takes some neon too.
- `src/render/materials.ts`: the ink materials (solid, facade, ground,
  neon, sign, char): banded key, wet puddles with ripples, rim lit by
  neon.
- No sun shadow map: nothing in `src/` enables one.
- 18 hand-written `ShaderMaterial` uses in 8 files, no
  `onBeforeCompile`, three 0.187. No model files.

## Numbers to hold

From `NEXT.md`: scenes run 0.85 to 1.7 M triangles per frame, and
about 560 MB CPU-side with three levels loaded. Draws and frame time
were never measured, and it has never run on a real phone. Measure the
iPhone 17 Pro baseline first.

## Already in the room

- [Media library](media/README.md) with three-view stills of the zone, golden frames, combat,
  HUD and features, with "Weak:" captions; clips and trailers.
- `pnpm dev` on port 47319; `?notitle`, `?bot`; `__dbg.go(level, x, z)`
  warps. `pnpm build` and `pnpm vitest run` pass.
- No look doc yet. Start `docs/LOOK.md` with the look lines above.

## First five from the bible

In build order, light first:

1. **bible §10.5, bloom tight and high (with law 9).** Threshold up,
   strength down, emitter colours bounded, so signs keep their hue and
   the frame keeps a brightest point. Every night frame changes.
2. **bible §2.8, fixed lamps baked into a map.** `uLightGrid` already
   is one. Make the pools small and one hue per place, so each street
   and level is nameable from one frame.
3. **bible §2.4, contact: GTAO, and a disc under every figure.** With no
   sun shadow, a disc is the only thing that sets a figure on the stone.
4. **bible §5.9, buildings and props as geometry.** Box buildings:
   eaves, balconies, bays and stacked add-ons in the mesh (law 1).
5. **bible §5.12, density where the eye goes.** Empty plazas: stalls,
   wires, crates and people where the camera looks, each several pixels
   at the game's camera (law 5).

## Traps that apply

- **Law 9, emitters are lamps.** This is the room's look, and its
  risk: a low knee and strong bloom turn neon to white mush.
  The Western room's fix was threshold 1.15 at 0.22.
- **Law 8.** The crown's typhoon: a storm as one colour mixed into sky,
  mist and city is mud (the Western room's dust storm failed three
  passes).
- **The port (bible §1.6, §1.7).** The ink pass reads a G-buffer. On
  WebGPU only the colour target blends unless told: rain and mist would
  overwrite the normals under them. An unmatched shader draws nothing.
- **Law 6.** At 1.7 M triangles the lever on `WebGPURenderer` is draw
  count; batch the stack's repeats before adding any.
- **Law 10.** The wet streaks are a screen pass. The phone tier must
  still show wet stone, or it is a second picture.

## One night, in order

1. Baseline: shoot the golden frames in three views, HUD off; write
   the read receipt and the look lines into `docs/LOOK.md`.
2. Render base: `WebGPURenderer` with the bridge (bible §1.1, §1.6),
   or stay on WebGL (§1.8); ink and reflections must match the
   baseline.
3. Tame bloom and bound the neon colours (§10, law 9).
4. Rebake `uLightGrid` as small, coloured pools per place (§2.8).
5. Contact discs, then GTAO on desktop (§2.4).
6. Grammar on the buildings around Nine Dragon Square (§5).
7. Re-shoot every golden frame, phone tier included, and compare.
