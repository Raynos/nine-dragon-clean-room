# A night in the galleries

[Play the side-by-side comparison](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-dragon-gate-before-and-after.mp4) · 23.8 seconds · stereo · 76.2 MB

The left side is the inherited game at `04354e3fa`. The right side is the sixth review build, `57b142dd` with the worker changes from `412a0642`. The first take holds forward from Play and boards the cable car. The two runs reach the boarding prompt at 8.43 and 8.52 seconds. At 15.8 seconds the film cuts to a fresh start and a second pair of runs. Walk to the brass viewer and use **Look out**. In the remaster you can then **Ride the lantern wind**. Fold with **Shift** and reopen with **Space** to earn a second ascent. On touch, use dodge and jump.

The movie uses the full WebGPU canvas at the original speed. The labels sit above it. You hear the right side throughout. The browser interface, prompts and subtitles are outside the canvas, visible in the stills below. Both local recording copies opted in to game sound under browser automation. There is no added soundtrack, grading or intermediate frame synthesis.

| Earlier view | Sixth capture |
|---|---|
| [![The inspection at the start](../baseline/inspection.jpg)](../baseline/inspection.jpg) | [![Ho holding the bucket by its wire](station-inspection.jpg)](station-inspection.jpg) |
| ![Unbroken concrete over the wards](before-wards.jpg) | ![Occupied rooms and service landings](wards.jpg) |
| ![A striped amber ball](old-amber.jpg) | ![Pressed paper, wire hoop, brass and silk](amber.jpg) |
| ![The red shell beyond the original light radius](before-girder.jpg) | ![Colour crosses the lower steel strut](girder.jpg) |
| **The catch in the sixth recording** | **A new recording after the review** |
| ![A lamp covers the rim during the catch](dive-rise8.jpg) | ![The same pullout after rehanging the lamps](clear.jpg) |

The apartment, lamp and girder pairs use held camera positions. The girder test also pins the shell's colour, power and position. The cameras in the moving pairs follow live controls. Timing, cloth, weather and individual steps vary. The final image is a follow-up at `c9a5add8` with the sky pass from `0623eb9f`. The scores below belong to the earlier recording.

## Three independent reviews

Each reviewer examined the six recordings with audio, stills, camera traces, frame intervals and draw counts. They also reviewed the earlier flights, the paired tests and supplementary clips from the inspection and Night Market. Scores are out of ten against the industry reference, with observations and fixes condensed from the three reviews.

| Category | Graphics | Movement | Direction | Evidence and response |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | [Ho and the officer](station-inspection.jpg) now have distinct skin, caps and eyes. Two passengers behind the bucket still lose cheek and eyelid detail. Preserve those planes through the next distance change. |
| Visual fidelity | 7 | 6 | 6 | At 5.9 seconds a strut crosses the phone camera. Keep the support clear of the walk. On the [second ascent](dive-rise8.jpg) a lamp wipes across Ren. The new ties put it on the far side. |
| Lighting | 7 | 6 | 6 | The [viaduct carries the red flash](girder.jpg). The haze between it and the rider still looks disconnected from the shell. Sample the flash along clear paths through the air. |
| Materials and textures | 7 | 7 | 7 | The [lit paper](amber.jpg) holds its ribs and the amber pool follows the moving bulb. The distant round stair tower still reads as one continuous skin. Give the uprights more relief. |
| Environmental detail | 8 | 7 | 7 | [Homes, linen, wires and stair landings](lines.jpg) now agree at two heights. The crowd stays on the main walk. Put spectators on the galleries within sight of the procession. |
| VFX | 8 | 7 | 8 | The [second burst](dive-rise13.jpg) has finer, brighter tips. The first spray still releases a conspicuous group of beads together. Stagger beads by the depth of water in the folds. |
| Animation | 6 | 6 | 6 | Riders follow the bucket. During the phone catch the scarf ends up constrained to a 70 cm radius from its rest position for seconds. The later `13c8c8e8` softens that limit. |
| Physics | 6 | 6 | 6 | The descent peaked at 22.9 m/s, down from 32. Peak sampled acceleration during recovery is still near 46 m/s². Lengthen load transfer through arms, knees and the pressure under the silk. |
| Sound design | 7 | 7 | 7 | Opening portrait ambience now separates the two channels. The street drops quickly as the car closes. Carry more of its early reflections through the gap until the last latch. |
| Immersion | 7 | 7 | 7 | Entering the car is continuous. The line of passengers visible on moving through it holds too still. Distribute more weight shifts through the cabin as it starts. |
| Gameplay | 8 | 7 | 7 | The fold and catch add five seconds to a flight. [Holding the phone view down](tall-rise7.jpg) can miss the second shell. Preserve the deliberate look and improve the return after release. |
| Art direction | 8 | 8 | 8 | [The red bloom](wide-rise7.jpg) reads against steel on desktop. Part of the [portrait salvo](coast-rise6.jpg) lines up with the hat and shaft. Offset the burst without forcing the view. |
| Performance | 5 | 5 | 5 | Two consecutive 83.3 ms frames near the market entrance straddle a jump from 224 to 527 draw calls. Trace streaming and shadow updates together. |
| Overall wow factor | 8 | 8 | 9 | The strongest sequence drops beneath the occupied galleries, catches the air and climbs again through the [silver](touch-rise14.jpg) and [gold](touch-rise15.jpg) shells. Preserve the skyline above the rider throughout. |

## Measurements

[Controls, cloth and camera samples](controls.csv) · [Frame intervals and work submitted](cost.csv) · [Previous review](../second-ascent/README.md)

Desktop at 1440 × 900 and Chrome touch emulation at 402 × 874 CSS pixels. The browser caps the requestAnimationFrame loop at 30 Hz. These are wall intervals during recording and screenshot capture, including stalls. The results describe this Mac and browser. They cannot establish frame rate or heat on a phone.

| Route | Frames | Median / 95th / peak ms | Over 60 ms | Median draw calls | Median submitted triangles |
|---|---:|---|---:|---:|---:|
| Wide, ordinary | 301 | 33.4 / 50.0 / 100.0 | 1 | 239 | 3,240,885 |
| Tall, manual | 313 | 33.3 / 50.0 / 66.7 | 1 | 188 | 1,134,761 |
| Dive | 418 | 33.3 / 50.0 / 66.7 | 2 | 250 | 3,262,678 |
| Touch dive | 421 | 33.3 / 50.0 / 66.7 | 2 | 188 | 1,685,755 |
| Station approach | 238 | 33.4 / 50.1 / 83.3 | 9 | 225 | 1,968,302 |
| Phone approach | 260 | 33.4 / 50.1 / 133.3 | 5 | 175.5 | 1,221,486 |

The two ordinary flights cover the first 11.2 simulation seconds after release. The dives cover 15 seconds. Approach measurements stop when the rider moves to the car's centre line, before the diagnostic holds. The approach window differs from the wider station measurement in the fifth review. The separate movie takes had no screenshots during the walk. At z = 98–102 m both peaked at 50.1 ms. The pair of slow frames in the instrumented desktop walk did not repeat in that take.

Desktop covered 47.19 m in the ordinary flight and 91.75 m with the catch. Touch covered 92.43 m, from 241.19 m at the bottom to 268.11 m above datum. All four flights landed with 100 HP. Both walks reached inspection. None of the six logs reported exceptions. For the opening three seconds of the [phone walk](platform-start.jpg), left/right correlation changed from 0.995 to 0.622. During Ho's line it measured 0.973.

## Looking outside the game

In [the Wan Chai lanterns](https://commons.wikimedia.org/wiki/File:HK_%E7%81%A3%E4%BB%94_Wan_Chai_%E5%9B%8D%E6%AD%A1%E9%87%8C_Lee_Tung_Avenue_red_lantern_Saturday_February_2019_SSG_03.jpg) the ribs keep their shape even where the fabric glows. The [Yick Cheong courtyard](https://commons.wikimedia.org/wiki/File:Looking_upward_at_the_Yick_Cheong_Building,_13_June_2019.jpg) and [Lambot's aerial view](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/) guided the density, scale changes and practical uses of the upper floors. All geometry and shader work here is original. References informed the shapes and light.

The lines and pegged laundry use distance constraints, as in [Müller and colleagues' position based dynamics](https://diglib.eg.org/items/deb0a7a1-2ddf-496f-889a-fe0df1feeb73). For the windows, [interior mapping](https://www.proun-game.com/Oogst3D/CODING/InteriorMapping/InteriorMapping.pdf) supplies a way to keep apparent room depth without drawing every floor. The [parachute inflation study](https://ntrs.nasa.gov/citations/20170004358) informed the decision to spread the opening load over time. The umbrella and rising column are fantasy traversal. Their forces are tuned for play.
