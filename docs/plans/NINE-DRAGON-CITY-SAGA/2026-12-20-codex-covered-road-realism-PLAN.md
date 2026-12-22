# The first 40 metres · A realism pass for Covered Road

> **State:** in progress, 2026-12-21: The towel, handrail, rain, gust and passing train are in play. Compare the full 40 m walk in both directions and check what a fresh viewer notices.

20 December 2026 · [Graphics Maxx](2026-12-19-astra-graphics-maxx-PLAN.md#the-first-40-metres) · [Levels 1–6](2026-12-19-astra-levels-1-6-PLAN.md) · **Built so far · towel and window light, noodle shop drainage, Waterworks, temple offerings, Through-Tower Station and Dragon Vein** · [All plans](../README.md)

**Make the player look up, choose a window and find the way there.** Start with the reflection of a red sign on a wet slab. A gust pulls the steam aside. Laundry lifts and a bridge comes into view. Shan points out the blue towel. Even if the player takes the stairs before he speaks, they can see the towel from the opposite landing and the same shop through the rail below. That connection is the point of the extra realism.

![Current in-game shower at the edge of Covered Road. The reflected signs, shop lights, residents and rain already exist.](../../v2/astra/photos/shower.jpg)

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| CR1 | Lift the bracket and light Shan’s towel | Done | [Stair and opening comparison](#the-towel-from-the-stairs) · `3cd677e5` |
| CR2 | Wear the handrail at the turn and seat the posts | Done | [Stair detail](#where-a-hand-turns-on-the-stair) · `79c01cd4` |
| CR3 | Connect the awning to the drain and disturb reflections underfoot | Done | [Rain comparison](#the-noodle-shop-in-a-shower) · `28325b32` |
| CR4 | Carry light across the platform as the train arrives | Done | [Platform comparison](#through-tower-station--what-moved-behind-you) · `0d0859a2` |
| CR5 | Move the laundry in sequence and let the cat skirt the wet patch | Done | [Motion and cost](#a-gust-from-the-laundry) · `9d5d67c7` |
| CR6 | Compare ACES and AgX on both renderers | Done | [Same-exposure trials](#camera-finish--keep-aces) · `60c15cbe` retained ACES |
| CR7 | Check the depth of the crossing and the steam against nearby surfaces | Open | Walk under the bridge and back. Check how the steam reads against the boiler and the dark coat. |
| CR8 | Record a continuous dry and rainy pass with the return turn | Open | Follow [the same route](#one-route-for-every-comparison) with HUD and crowd. Ask a fresh viewer which window, drain and moving light they noticed. |

## What the comparison actually shows

[Semichenko’s 20-second comparison](https://x.com/semichenkko/status/2134451442706497834) follows the same beats twice. Around 4–6 seconds, the overhead sign and wires give the high buildings a scale. At 8–10 seconds, headlights travel over the road and shop colours move across the cab. At 12 seconds the cat gives the eye a small, close subject. A train crosses at about 14 seconds. The last turn returns to the original sightline. The [author’s workflow](https://x.com/semichenkko/status/2134451644112728130) specifies a Blender Cycles render and a planned loop. It supplies no test of free movement or frame rate.

In [our opening](https://nine-dragon-field-notes.raynos.chatgpt.site/blue-towel.mp4), the cat, reflected lettering, overhead crossing and Shan’s gesture already do much of that work. At 9–11 seconds the brightest thing beside the towel is the red sign. In the [boiler yard](../../v2/astra/photos/boiler-yard.webp) the steam reads clearly, but its edge barely describes the nearby metal. These are two places to improve how a light or a surface affects its neighbours. Keep Nine Dragon’s daylight, Traditional Chinese signs and busy streets.

## The towel from the stairs

Shan points out which window to look for. From the rail, the big red sign hid the answer completely. The replacement bracket is shorter and sits higher on the pier. A shaded strip under the sill lights the fabric. The poles, clothespins, folded edge and stripes meet at the same point in the physical street as in the shot. This keeps the original story, camera, voice timing and marker.

| Before | After |
| --- | --- |
| ![The red sign beside the towel from Shan’s opening](../../v2/astra/photos/foundry/towel-before.jpg) | ![The blue towel sits clear of the red sign from the same lens](../../v2/astra/photos/foundry/towel-after.jpg) |
| ![From the rail the sign blocks the window](../../v2/astra/photos/foundry/towel-1-before.jpg) | ![The towel and the two white stripes from the rail](../../v2/astra/photos/foundry/towel-1-after.jpg) |
| [Phone shot](../../v2/astra/photos/foundry/towel-before-phone.jpg) · [Rail](../../v2/astra/photos/foundry/towel-1-before-phone.jpg) | [Phone shot](../../v2/astra/photos/foundry/towel-after-phone.jpg) · [Rail](../../v2/astra/photos/foundry/towel-1-after-phone.jpg) |

These are fixed in-game comparisons with a dry street setting, a desktop WebGPU view and a landscape WebGL2 phone layout. The [visibility check](../../../tests/render/covered-road.test.ts) casts rays across the cloth from the two camera endpoints, the street and the rail. The [opening checks](../../../tests/chapter/arrival.test.ts) cover both performances and three frame shapes.

The art branch also supplies a fringed green heron towel. Keep that one for a different home. The blue-striped laundry is a spoken clue. Changing its identity to use a more intricate model would weaken the scene.

## A gust from the laundry

| At rest | In the gust |
|---|---|
| ![The blue towel hanging from two pegs](../../v2/astra/photos/foundry/gust-before.jpg) | ![The lower edge lifts away from the window](../../v2/astra/photos/foundry/gust-after.jpg) |
| [Fold](../../v2/astra/photos/foundry/gust-1-before.jpg) · [Stair](../../v2/astra/photos/foundry/gust-2-before.jpg) · [Phone](../../v2/astra/photos/foundry/gust-before-phone.jpg) | [Fold](../../v2/astra/photos/foundry/gust-1-after.jpg) · [Stair](../../v2/astra/photos/foundry/gust-2-after.jpg) · [Phone](../../v2/astra/photos/foundry/gust-after-phone.jpg) |

Watch the hanging edge above the laundry, then look up to the left of the white towel. A gust reaches the blue stripes about 1.6 seconds later. The pegs, poles and roof stay put. The [cloth update](../../../src/look/street-wind.ts) moves the loose ends within their existing draw, then stops updating the buffer in the lull. Free play keeps the camera. The images sample the two phases of the same build.

In a shower, watch the ginger cat by the food stall. It prefers a dry route round the drip. It can still cross water to escape or if the alternative is blocked. It checks the actual walking surface, including any shutter that has moved. The [animal](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tests/render/animals.test.ts) and [cloth](../../../tests/render/street-wind.test.ts) checks cover both changes.

With the gusts enabled, the [visibility replay](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/bench/detail.mjs) matched the full-detail reference and repeated control on all twelve phone views. The highest triangle count was 891,970. The most expensive view by draw count used 243 calls.

## Where a hand turns on the stair

The red rail by the radio shop has lost its lacquer at hand height. Follow it to the landing under the laundry and the same strip of exposed metal turns the corner. The lower bars still hold their paint. At the foot of the flight two bolts seat the post in a plate and grit collects against its sheltered edge. The [steelwork](../../../src/look/street-steel.ts) shares the street’s existing geometry batch.

| View | Desktop | Phone layout |
|---|---|---|
| Radio stair | [Before](../../v2/astra/photos/foundry/grip-before.jpg) · [After](../../v2/astra/photos/foundry/grip-after.jpg) | [Before](../../v2/astra/photos/foundry/grip-before-phone.jpg) · [After](../../v2/astra/photos/foundry/grip-after-phone.jpg) |
| First post | [Before](../../v2/astra/photos/foundry/grip-1-before.jpg) · [After](../../v2/astra/photos/foundry/grip-1-after.jpg) | [Before](../../v2/astra/photos/foundry/grip-1-before-phone.jpg) · [After](../../v2/astra/photos/foundry/grip-1-after-phone.jpg) |
| Upper landing | [Before](../../v2/astra/photos/foundry/grip-2-before.jpg) · [After](../../v2/astra/photos/foundry/grip-2-after.jpg) | [Before](../../v2/astra/photos/foundry/grip-2-before-phone.jpg) · [After](../../v2/astra/photos/foundry/grip-2-after-phone.jpg) |
| Looking back | [Before](../../v2/astra/photos/foundry/grip-3-before.jpg) · [After](../../v2/astra/photos/foundry/grip-3-after.jpg) | [Before](../../v2/astra/photos/foundry/grip-3-before-phone.jpg) · [After](../../v2/astra/photos/foundry/grip-3-after-phone.jpg) |

## The noodle shop in a shower

| After the shower | Rain falling |
| --- | --- |
| ![The seam beside Shan without new water](../../v2/astra/photos/foundry/showers-before.jpg) | ![The dark wet edge and the ring under the lip](../../v2/astra/photos/foundry/showers-after.jpg) |
| [WebGL2 phone](../../v2/astra/photos/foundry/showers-before-phone.jpg) | [WebGL2 phone](../../v2/astra/photos/foundry/showers-after-phone.jpg) |

Stand by the lantern and look down at the slab at the end of the awning. Water leaves the [strainer](2026-12-20-codex-foundry-PLAN.md#covered-road--the-shop-in-a-shower), gathers under it and follows the joint for 1.43 m. The shop side stays drier. Looking back from the drain catches the shop reflection across the crest of a ring. If it stops raining, the drops stop and the wet patches already in the stone stay.

The [paving](../../../src/look/runoff.ts) takes the last planted toe from the courier animation. A step bends the existing reflection on that level for 0.49 seconds. A still foot does nothing. The [drip and crown](../../../src/cityscape/awning-drain.ts) share one small draw in the rain and the impact clock drives the reflection. The [checks](../../../tests/render/runoff.test.ts) cover the lip, flight, contact, pause, elevation and second landing. Chrome on WebGPU and the landscape WebGL2 phone layout each recorded seven contacts in a short crossing and a settled surface after stopping. The dry trace drew no droplets.

## Through-Tower Station · what moved behind you?

The middle carriage has a warm strip above its door. Watch the yellow line, then Siu Ling’s raincoat. Even while facing the exit you can see the carriage draw level. A narrow stripe catches the maintenance pillar across the bearing. It ends on the track-facing surface. The train can sit, reverse and pass the same marks again. There is no independent timer.

| Earlier | With the centre door alongside |
| --- | --- |
| ![Earlier carriage and boarding paint](../../v2/astra/photos/foundry/sweep-before.jpg) | ![Lamp hood above the door and a warm pool at the edge](../../v2/astra/photos/foundry/sweep-after.jpg) |
| ![Siu Ling seen from the tracks](../../v2/astra/photos/foundry/sweep-1-before.jpg) | ![Gold fabric catches light from the arriving train](../../v2/astra/photos/foundry/sweep-1-after.jpg) |
| ![Maintenance pillar across from the door](../../v2/astra/photos/foundry/sweep-2-before.jpg) | ![The narrow edge of the light on the pillar](../../v2/astra/photos/foundry/sweep-2-after.jpg) |
| Phone [edge](../../v2/astra/photos/foundry/sweep-before-phone.jpg) · [coat](../../v2/astra/photos/foundry/sweep-1-before-phone.jpg) · [pillar](../../v2/astra/photos/foundry/sweep-2-before-phone.jpg) | Phone [edge](../../v2/astra/photos/foundry/sweep-after-phone.jpg) · [coat](../../v2/astra/photos/foundry/sweep-1-after-phone.jpg) · [pillar](../../v2/astra/photos/foundry/sweep-2-after-phone.jpg) |

Each comparison places the rendered cars at the same distance along the track for both captures. Passing residents can differ. The [source](../../../src/cityscape/platform-light.ts) follows the interpolated carriage bearing. The first trial bleached the destination board and left the passenger in shade. Moving the pool outward under the hood corrected both. It borrows one existing lamp while near the platform, leaving the speaker's lights available. The far stripe is an approximation on the railway material. No light is written into the static street bake. The phone boarding view gained 96 triangles with the same draw count. [Checks](../../../tests/stack-rail-art.test.ts) cover the shared bearings in both directions, stopping, range and the original car geometry.

## Dragon Vein · the pressure line

| Before | After |
| --- | --- |
| ![The brass face at Pipe Gate](../../v2/astra/photos/foundry/kiln-3-before.jpg) | ![A narrow curl of steam skims the lower lip](../../v2/astra/photos/foundry/kiln-3-after.jpg) |
| ![The old streaks crossed both furnace and walls](../../v2/astra/photos/foundry/kiln-4-before.jpg) | ![Pitting follows the bars and the edges of the hatch](../../v2/astra/photos/foundry/kiln-4-after.jpg) |
| [Gauge on a phone layout](../../v2/astra/photos/foundry/kiln-3-before-phone.jpg) | [Gauge on a phone layout](../../v2/astra/photos/foundry/kiln-3-after-phone.jpg) |

The little pipe on the lower rim draws steam into the light from the face. The plume grows as the needle turns towards red and falls when the family branch is balanced. The last few wisps cross the brass but leave the hub and the warning marks clear. It uses the [existing vent draw](../../../src/cityscape/plumes.ts) with no lift effect or warning marker. The other side of the passage holds [the new fan and inspection lights](2026-12-20-codex-foundry-PLAN.md#dragon-vein--the-middle-furnace).

The stripe across the old metal came from reading directional drip noise at an angle for corrosion. The shader now takes pits from the fine grain and uses drips only in the vertical projection. The same two texture reads cover the dial casing, boiler bars and return pipes.

## Camera finish · keep ACES

| ACES in the build | AgX at the same exposure |
|---|---|
| ![Blue cotton at the window](../../v2/astra/photos/foundry/film-cinema-same-aces.jpg) | ![The same cotton under AgX](../../v2/astra/photos/foundry/film-cinema-same-agx.jpg) |
| ![The cook, white buns and dark shirt](../../v2/astra/photos/foundry/film-cook-same-aces.jpg) | ![Softer white lid and lifted apron](../../v2/astra/photos/foundry/film-cook-same-agx.jpg) |
| ![Wet stripe on the paving](../../v2/astra/photos/foundry/film-wet-same-aces.jpg) | ![The same stripe under AgX](../../v2/astra/photos/foundry/film-wet-same-agx.jpg) |
| Phone [window](../../v2/astra/photos/foundry/film-cinema-curp-aces.jpg) · [cook](../../v2/astra/photos/foundry/film-cook-curp-aces.jpg) · [paving](../../v2/astra/photos/foundry/film-wet-curp-aces.jpg) | Phone [window](../../v2/astra/photos/foundry/film-cinema-curp-agx.jpg) · [cook](../../v2/astra/photos/foundry/film-cook-curp-agx.jpg) · [paving](../../v2/astra/photos/foundry/film-wet-curp-agx.jpg) |

AgX softens the bright signs. It also lifts the deep stalls and pulls the light on the street towards grey. Under the same exposure, ACES separates the blue clue from the window and the cook from the room. Keep the current curve and bloom. Revisit on a different lighting setup if the highlights obscure a face or an instruction.

We compared twelve views on each renderer. In a local build we switched only the [output transform](../../../src/look/post.ts) between ACES and AgX inside the final pass. The existing B preset adds its own contrast and colour, so it would change several things at once. The first WebGPU trial advanced the temporal history and changed the control by an average 0.57 channel levels. We repeated it from the same resolved picture. Switching back to ACES gave identical controls for all 24 final comparisons.

For each image, take display luma on the 0–255 scale, then subtract the fifth percentile from the 95th. The average span was 151.4 with ACES and 112.1 with AgX on desktop WebGPU. In the WebGL2 phone layout it was 148.2 and 110.5. Under ACES about 0.12% of desktop pixels and 0.13% of phone pixels had luma at least 250, against less than 0.01% under AgX. These are measurements of the selected views, not a target to maximise.

## One route for every comparison

Start at [Shan’s opening mark](../../../src/chapter/direction.ts) and follow [Covered Road](../../../src/look/street-plan.ts) east from x = −104 to −64 m. Use z = −28.5 m as the centreline. At the noodle counter look down, at the first bridge look up, at Mei’s frontage turn back, then stop at the tea counter and look into the Square. Repeat from the other end. Take the red stair and look down through the rails. Repeat while ignoring Shan, with the HUD on. Do one climb in the dry and one during a shower.

| Order | What to try | How to tell it helped |
|---|---|---|
| 1 · Street depth | Keep the opening in the sky. Stagger visible brackets, conduits, eaves, laundry and a worker on the crossing. Give the noodle shop a greasy exhaust path and the radio shop a dry repair shelf. | At 40 m the crossing and next turn separate. At 10 m the trades read with signs hidden. From above, each cable terminates and each bridge has support. |
| 2 · Surfaces | Extend [existing wear](../../../src/look/weathering.ts) with local causes. Rub paint off the rail where hands turn, darken grout under the drain, curl a paper notice, gather grit beside a post. Spend geometry on broken silhouettes, normals and roughness on shallow relief. | At 1 m a rail, wet stone and enamel read as different materials under the same lamp. At a run, grain stays on the object and fine edges don’t shimmer. |
| 3 · Practical light | Give the blue towel a narrow strip of warm window light. Shield the competing sign at its bracket. Test warm bounce under the noodle awning and soft contact under bowls, shoes and stool feet. | A viewer follows Shan’s hand to the towel. His face, the next stair and a dark sleeve stay readable from shade. Switch off the sign and its influence disappears from the wall and wet stone. |
| 4 · Water | Extend the [current puddles](../../../src/look/ground.ts) with connected runoff from lip to seam to drain. Let a dry strip survive under the shop. Disturb a reflected stroke with one boot, then let it settle. | Compare [dry](https://raynos.github.io/nine-dragon-clean-room/play/?rain=0) and [rain](https://raynos.github.io/nine-dragon-clean-room/play/?rain=1). The same sign breaks differently across rough and smooth patches. No reflected upstairs floor in a downstairs puddle. |
| 5 · Air | Use the [lamp-coloured mist](../../../src/look/air.ts) for depth. Confine a wisp to the boiling pot, a thin shaft to an opening and haze to the distant gap. Keep the near air clear. | The worker, bridge and far wall separate as the player strafes. The parry tell stays visible through steam. In portrait the overhead opening retains its outline. |
| 6 · Passing light | Use a real arriving train in Through-Tower Station for the taxi experiment. Let a band of light cross one pillar, the platform edge and a coat in order. Drive it from carriage position, clipped at the wall. | Stand still, run beside it and ride back. The sweep follows the train in both directions, dies behind the pillar and stops when the train stops. No change to boarding or door timing. |
| 7 · Life and motion | Carry a gust from the laundry to the towel and awning fringe. Let the cat step around a puddle or a porter pause with a tray. Stagger the routines. Keep a quiet interval for Shan’s line. | A player who stops sees a small event complete. A player who runs sees a clear path. The street keeps moving when the conversation is interrupted. |
| 8 · Camera and finish | In the optional opening, follow the glance from hand to window and settle behind the scarf. In free play let motion and sound suggest the turn. Compare [AgX and ACES](../../../src/look/post.ts) on the same exposure before touching bloom. | Immediate input still releases the opening. No forced turn, extra head bob, repeat of the line or loss of the sightline in reverse. Lettering, skin and deep shadow hold through the turn. |

## First decision and rollout

**Start with the towel, the drain and one passing train.** Capture each change alone against the same save, sun, rain, time, camera and crowd. Include a close view, the reverse view and a continuous 20-second walk with a turn. Ask a fresh viewer which window Shan meant, where the water came from and what moved overhead. If both versions read equally well, keep the cheaper one. Save a losing comparison with the reason.

Use the [existing review and performance rules](2026-12-19-astra-graphics-maxx-PLAN.md#review-loop). Record desktop WebGPU, phone portrait and landscape, then a sustained physical phone run. Watch first contact, first shower, a fight and the return trip. Compare frame intervals, draws, triangles and texture memory. Protect the 60/30 fps targets, the phone limits of 250 draws and one million triangles, and the 50 ms hitch check. Prefer the existing lamp pool, one shared mirror and fewer distant effects on phone. Keep face light, threat warnings and route cues.

**Waterworks trial** · The [south post beside the return lever](2026-12-20-codex-foundry-PLAN.md#eighteen-steps--follow-the-trolley-downhill) now feeds a drain. Look up from the moving ring to find the leak. A fixed-position highlight originally made the water read as a pale metal rod. The revised arc thins as it falls, lets the post show through and carries a moving glint into the grate. This is one local plumbing effect. Covered Road now shares the ground reflection with the shop drainage and footsteps.

Only spread a successful technique to a place with a reason for it. Test wet glass beside the West Market scale, runoff down Eighteen Steps, one task lamp on a Ward instrument tray and steam crossing the Vein’s brass gauge. Hold levels 7–20 for Jake’s playtest.
