# Graphics Maxx · Nine Dragon City

> **State:** in progress, 2026-12-21: The lighting comparison covers 1,200 views. The remaining work includes the reverse walk, close-up combat and sustained phone performance.

19 December 2026 · Shared plan for [the city](2026-12-19-astra-city-megabuild-master-PLAN.md) and [levels 1–6](2026-12-19-astra-levels-1-6-PLAN.md) · [All plans](../README.md)

**Show a person working above the noodle counter, a bridge behind that person, and a train disappearing through a tower beyond the bridge.** Climb to the person. See the same counter through the rail, cross the bridge and look back. The player should understand where the train went. This is the first art test because it checks scale, life, light, streaming and physical continuity in one move.

[Current playable build](../../v2/astra/BUILD.md) · [Compare the 1,200 matched daylight views and the Covered Road parry](../../v2/astra/LIGHTING.md) · 20 December 2026

## Progress

| Row | Work | State | Evidence or next check |
| --- | --- | --- | --- |
| GX1 | Record the desktop and phone lighting baseline | Done | [Matched daylight views](../../v2/astra/LIGHTING.md) and [camera replay](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/capture/turns.mjs) |
| GX2 | Bring the street lighting into the playable districts | Done | [Placed lights](../../../src/look/placed.ts) and [trade counters](../../v2/astra/LIGHTING.md) |
| GX3 | Rebuild the first-person bow, Hawk’s armour and the theatre blackout | Done | [Before and after](../../v2/astra/BUILD.md#after-the-player-review) · `9fb48375`, `c3f95559` |
| GX4 | Measure loading, shader stalls and memory on the phone tier | Done | [Simulator traces](../../v2/astra/PHONE-STARTUP.md) and [renderer measurements](../../v2/astra/PERFORMANCE.md) |
| GX5 | Revisit the views outside the exposure limits | Open | The last comparison passed 563 of 600 desktop and 520 of 600 portrait views. Retest close detail, shade and the reverse walk under the new structures. |
| GX6 | Watch the same shop and crossing from both sides in motion | Open | Follow a worker through one routine. Inspect trade silhouettes and material changes at 1, 10 and 40 metres. |
| GX7 | Inspect hands, weapons and hit timing in a crowded street | Open | Record the turn from first-person aim through dialogue, parry and a landing. Include the foreground and moving crowd. |
| GX8 | Test sustained play and refresh on the affected iPhone | Open | The 10× speed and memory goals remain open. Compare cold loading, first motion, stalls and peak memory on the same route in both orientations. |

## Read the existing frame before spending more

![Desktop, target and phone tier](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/shots/look/canyon-pair-2.jpg)

The [target](../../mockups/day/canyon-half-sun.jpg) has weight overhead, bright openings into working rooms and moving subjects at several depths. The stand reads as a corridor of closed fronts. It already has fourteen bay types, eight decks and far buildings. The first three crossings project near 88% of portrait width. Day haze can replace much of the far wall with sky colour. The stand has no normal collision course and the game uses another lighting path. Adding another wall kit without solving these problems would be an expensive repeat.

| Evidence | What it tells us |
|---|---|
| [Pair one](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/project/archive/v2/shots/look/canyon-pair-1.jpg) to pair two | Desktop draws fell from 198 to 133. Phone tier fell from 143 to 94. Preserve the mirror savings. A less expensive empty stand still needs population and a reverse route. |
| Pair two, desktop 420k triangles, phone tier 270k | Both have nominal geometry room. The overlay averages near 28 fps cannot establish device cost. Profile the passes under a known load. |
| Mean grey 39.4% and 40.2%, dark share 17% and 17.3% | The target reads 36.2% and 11.8%. Recover shaded subjects locally. Global exposure would push the day further from the target. |
| Round 22, prior city | 945k phone triangles in West Market despite modest draw count. Check adjacent floors and mirror visibility before adding a crowd. |
| Combined main, 120-second Chrome rehearsal | Smooth callback timings in the old street. All three sampled final frames missed the dark-share check. The street still looks like the old town. |

The [research appendix](../../v2/astra/VISUAL-RESEARCH.md) maps the graphics bible and all twelve city studies to code, measurements and known failures. Keep the [original alley](../../mockups/walled-city-alley-d.jpg) for density and the [day set](../../mockups/day/) for light. The discarded daylight set, ink look and whole-city dollhouse pictures must not become new targets.

## The first 40 metres

The [Foundry decision log](2026-12-20-codex-foundry-PLAN.md) tracks what changed in the streets, what stayed, and which asset versions to compare next.

The [Covered Road realism plan](2026-12-20-codex-covered-road-realism-PLAN.md) applies the Tokyo comparison to this route. Start with Shan’s blue towel, runoff at the counter and the light from an arriving train. The plan records proposed experiments and the views that would justify keeping them.

Use one continuous playable route through the real Square. Test desktop maximum first and capture the corresponding phone tier **in the same iteration**. Each step produces a small before/after comparison, a cost delta and a decision to retain, alter or drop the technique.

| Pass | Work | Pass condition |
|---|---|---|
| 0 · Baseline | Freeze world seed, sun, tier, lens, player height, aspect, graphics backend and exact camera transforms. Run the same street in the stand and the normal game. | Saved frames, route and cost per pass. A failing view is reproducible. |
| 1 · Shape | Capture opaque silhouettes, a no-haze diagnostic and normal output. Move a bridge crossing and the train against a readable patch of sky. Keep the camera fixed. Build supports behind them. | A fresh viewer can point to the occupied crossing, train and next turn in portrait and on the reverse walk. No open skyline trick. |
| 2 · Real play | Move the shared wall treatment, daylight field and lamps from [the stand](../../../tools/look/canyon.ts) into [placed streets](../../../src/look/placed.ts). Draw the same floor used for collision. | Reach the shop, climb and come down. Compare stand and game under one sun basis. No light jump or duplicate paving when crossing a cell. |
| 3 · Light | Trace the sun through slots in actual mass. Test direct, sky, bounce, shop and contact contributions separately. Remove artificial double sunlight. | One consistent shadow direction. Read a dark coat against the busiest wall, inside a shop and under a bridge. Both day exposure limits pass. |
| 4 · Inhabitation | Open a noodle counter, a repair bench and a laundry floor. Place operators, stock, exhaust, queues and traffic at multiple heights. | See who owns each trade without a sign. Approach the counter from behind. Watch a complete routine, interrupt it, leave and return. |
| 5 · Materials | Give stone a rough broken edge and drainage, steel fasteners, worn handrails, shutters with depth and separate panes. Reflect signs on wet patches. | One-metre wall inspection, 10 m trade recognition and 40 m silhouette hold on a moving camera. No flickering floor, swimming reflection or floating sign. |
| 6 · People | Populate a representative shot with about 25 people, stress at 30 plus combatants. Protect faces, hands and the foreground animation budget. | Continuous crossing traffic, reaction to a shot and return to work. Nobody blocks the player, changes face mid-step or walks through a door leaf. |
| 7 · Fight | Aerial chain, parry, heavy throw, falling shutter, civilians ducking, airborne landing and a finisher in the same street. | Read blade contact, enemy tell, footing and exit without an intrusive marker. No frame misses on the first effect or first close-up. |
| 8 · Parity | Repeat the busiest walk in iPhone portrait, landscape, desktop and fallback. Compare with target and best sibling clips. | Jake can play the comparison. Record what still fails, then reach release quality before calling the Square done. |

**Composition tests.** In the first 3 m show a human-scale object the player can touch. At 3–15 m show work, an open interior and one readable route. At 15–40 m let a bridge, lift or suspended trade cross the view. Beyond it keep a recognisable tower, rail and occupied wall through a broken haze gradient. Never guarantee this by locking the camera. A 180° turn deserves the same care.

**Buildable geometry.** Start at 8–12 m clear for main routes, 4–5 m on short secondary paths, at least 5 m headroom on a main line and roughly 16 m across a group fight. The 15 m grapple [starting metric](../../../src/metrics.ts) leaves only about 5.4 m vertical reach over a 14 m horizontal crossing. Offset intermediate anchors and provide a readable foot route. Test the actual arc with the camera and a missed input. A marked hook must attach.

## How to spend the renderer budget

Start with one Three.js WebGPURenderer and its WebGL2 fallback. Keep Rapier and gameplay independent of render tier. Use the [WebGPU spike](../../v2/SPIKE-WEBGPU.md) as feasibility evidence. It has no full city, crowds or story. Changing renderer requires a measured failure on the representative route and a working replacement comparison.

- **Light and sky.** Start from the stack sun vector [−0.470, 0.866, 0.171]. Resolve local-to-world bearing in one place. Use a slotted occluder with an accountable visible counterpart. Test baked sky and bounce across moving origins against a fresh full bake. Do not accumulate contributions twice. Keep foot contact under moving actors and check upper decks against ground leaks. Keep the near light pool local to visible trades.
- **Atmosphere.** Test at noon, under a bridge, in a humid court, at sunset and in rain. Let depth change air colour gradually. Test reducing extinction before raising brightness. Night in the lower city still needs lit faces, surfaces and readable navigation. Only the Undercity lives in permanent darkness. Keep fog from erasing the anchors.
- **Materials and detail.** Build silhouettes, elbows and mounting brackets in geometry. Use instanced repetition at the scale of an actual building bay. Break it with alterations by tenants, occupation and maintenance history. Limit unique high-resolution work to items that survive a moving phone view. Give Traditional Chinese shop signs a native-language check and a stable atlas. Test atlas overflow and distance readability.
- **Reflections.** Choose one important wet plane, cull its reflected set separately, and attenuate near edges. Change floor with hysteresis. Watch from above, through glass and on return. The experimental reversed-depth toggle loses the mirror. Resolve the interaction before using it as a flicker fix.
- **Characters.** Protect the straw hat, red scarf, blade, boots and steel case on the left forearm. Keep cloth speed tied to acceleration and wind. Show equipment swaps in play, portraits and scenes. Check feet through a 90° turn, fingers around a bowl, a partner looking away mid-sentence and a two-body finisher. Validate lip shapes, eyes and face lighting before adding camera bloom.
- **Effects.** Steam starts at a real outlet. Rain responds to overhead shelter. Keep spark and dust pools bounded. A hard parry has a different silhouette and sound from a normal hit. Freeze and replay the unblocked hit to check for a duplicate star and pooled burst. Give reduced-shake and low-effects settings equivalent warnings.
- **Streaming.** Preload the next landing, train approach, dungeon door and alternate return route. Batch per visible region. Pin the first shop, combat, dialogue, gear and weather shaders through a leave-and-return cycle. Confirm a stable memory plateau over repeated circuits. A disabled pass or frozen image can produce excellent counters. Always watch the clip.

### Phone and desktop

| | Desktop maximum | Phone and fallback |
|---|---|---|
| Target | 60 fps, 16.7 ms frame | 30 fps, 33.3 ms frame, below 250 draws and 1M triangles on phone |
| Light | Start from 48 clustered slots on WebGPU | 12 local forward slots on phone and WebGL2, baked contribution for the rest |
| People | Full near bodies and visible activity above | Preserve interlocutors, threats, silhouettes and routes. Reduce remote pose updates and use grouped distant motion. |
| First savings | Separate occluded floors, mirror, casters, distant geometry and screen passes | Bound reflections, thin overlapping particles, simplify distant interiors, use stable resolution steps before sacrificing a landmark |
| Invariants | Identical collision, traversal, dialogue, quest state, hit timing, enemy visibility and route cues across both columns | Verify both hands, safe areas, readable subtitles and rotation during a scene and a finisher |

Report cold and warm times, real presented frame intervals where available, p50/p95/p99, worst frame, frames over 50 ms, JS, GPU if measurable, uploads, draws, triangles, active lights, newly compiled pipelines and orientation. Label missing counters unknown. Keep the hard polish check of no post-load frames over 50 ms during the measured acceptance run. Investigate recurring hitches even at good averages. Measure on a quiet desktop and on a physical iPhone 17 Pro in Safari after sustained play, pause and resume. A phone-sized Chrome run is a regression check.

## What changes between districts

| District | Signature light and movement | Most dangerous view |
|---|---|---|
| Square | Slices of noon on wet stone, laundry, hot food, a train waking the street | From beneath the awning through glass to Shan’s hands |
| Station | Rush of light between cars, worn steel, commuters shifting weight | Door crossing with a moving platform, an attacker and UI |
| Market | Tank caustics and cloth shadows over chrome scales | Through transparent water past Han to a crowded ramp |
| Steps | Sun cuts across repeated flights, shutters close in sequence | Looking uphill after a drop with attackers at two elevations |
| Ward | Clinical work lamps, steam under flats, emergency light | A blackout duel with a visible enemy tell on a phone |
| Vein | Warm housing against red industrial arteries, pressure pulses | Hawk in steam above a recoverable landing with the city behind |

## Review loop

1. For each anchor capture the nine fixed cameras from Wildshard’s look loop. Add a second nine around the subject when it is 30–50 m away. Capture a 12-frame orbit and a continuous walk in each direction. Save the original ugly views.
2. Pair each capture with a paint-over using its actual projection, architecture and HUD. Rank the ten largest gaps by screen area and play impact, starting with form. Give each a file owner and a repeatable view. Fix the largest, then reshoot all angles. Keep every better angle and flag each regression. After two flat rounds change technique.
3. Run the blind comparison against sibling scenes and local reference screenshots at like-for-like distances. Compare crowd motion, walk, talk, fight, turn, high view and performance separately. Keep third-party reference captures local. Publish only original work to the project’s progress board.
4. Check ten additional positions per district at four headings. For day shots use mean grey 31–42% and pixels under 15% grey occupying 3–15%. Record neutral gameplay, combat and intentional blackout separately. Never average away a failed shot. Include 100 random turns, worst collisions, flicker, sudden detail swaps, face occlusion and a 30-minute camera run.
5. Before acceptance, play the same save at 402×874, 874×402 and 1440×900 with audio. Use [the 56-row review](../../v2/astra/REVIEW-MATRIX.md) and real-device evidence. Reach the target with the gameplay camera, title, menus, effects and crowd enabled.

### Minimum record for one round

Keep under a dated local evidence folder keyed by build and route. Save the seed, camera transforms, tier, device, weather, cold start, input path, before/after images, raw timing log, annotated worst clip, verdict and next experiment. Record what a change cost on both tiers. The one public board gets a labelled comparison and explicit limitations. A new street needs its own round even if it shares every material with the Square.
