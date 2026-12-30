# A second ascent through Dragon Gate

Fifth independent review of the [lantern wind](../lantern-wind/README.md). From the first spawn, approach the brass viewer, choose **Look out**, then **Ride the lantern wind**. When the invitation appears, press **Shift** to fold the canopy. Press **Space** to catch the wind below street level. On touch, use dodge then jump. The second salute rewards the deeper route. Leave the canopy open for the ordinary return.

| Previous flight | Fifth capture |
|---|---|
| ![Same wide flight before the salute](../lantern-wind/wide-rise7.jpg) | ![Lit canopy, split trails and red shell](wide-rise7.jpg) |
| **First bank** | **Second bank after the catch** |
| ![Willow at the viaduct](wide-rise5.jpg) | ![White and gold embers over the second ascent](dive-rise15.jpg) |
| **Coming out of the well** | **Approaching the market** |
| ![Looking up past the gallery](dive-rise10.jpg) | ![Wet canopy picking up the shop lights](dive-rise17.jpg) |

These are frames from the actual renderer. The two wide captures use the same inputs, viewport and timed shot. Small differences in frame scheduling, people and camera response remain. The fresh production bundle used 56735b81 plus concurrent work on guard movement and sound. Only the local recording copy opted in to sound under automation. The [apartment changes](https://github.com/Raynos/nine-dragon-clean-room/commit/af88be01) and revised report recordings came later.

## Three independent reviews

All three reviewers looked at the six runs with sound, screenshots, motion and performance traces. Each score is out of ten. The final column condenses their observations and recommended changes.

| Category | Graphics | Movement | Direction | Evidence and response |
|---|---:|---:|---:|---|
| Photorealism | 5 | 4 | 4 | [The worker and the next guard](station-inspection.jpg) differ sharply in cheek and eye detail. Preserve facial planes with distance. |
| Visual fidelity | 6 | 6 | 6 | [Laundry masks the torso](dive-rise8.jpg). An awning pole crosses the portrait camera on the way to the station. Check moving obstructions in addition to solid walls. |
| Lighting | 7 | 6 | 6 | Reflected colour follows cloth, but the arch beside the red burst stays dark. Carry the burst onto the facing steel. |
| Materials and textures | 6 | 6 | 6 | Beads and canopy seams survive the ascent. Broad dark patches interrupt the wet aisle on the [portrait return](tall-land.jpg). Examine reflected light at glancing angles. |
| Environmental detail | 7 | 7 | 7 | Laundry and stair landings make the well recognizable from two elevations. Flat patches of repeated windows stand out further away. Break up the elevations. |
| VFX | 7 | 7 | 8 | Golden trails sag convincingly. In [the green salute](dive-rise13.jpg), soft green balls overwhelm the white cores. Reduce the luminous radius. |
| Animation | 6 | 6 | 5 | Portrait facing changes from 180° to 107.4° in 0.133 simulation seconds. Turn through the planted hip and let the grip bend on opening. |
| Physics | 5 | 5 | 6 | Desktop descent reaches 32 m/s. The catch removes too much of this speed before the fabric opens. Distribute the impulse over the fill and rebound. |
| Sound design | 7 | 7 | 7 | The recatch and reports are distinct. The first three seconds on the portrait walk still measure 0.995 left/right correlation. Separate the street sources. |
| Immersion | 7 | 7 | 6 | The approaching porter moves aside. At touchdown his speech covers part of the 40 m cue. Reserve space in the projected labels. |
| Gameplay | 8 | 7 | 7 | Both control schemes reach a higher summit with the optional input. A player following the main objective can still miss it. Make the viewer readable in motion. |
| Art direction | 8 | 8 | 8 | One prompt leaves the bridge clear on desktop. Manual steering can turn the [tall view](tall-rise7.jpg) away from the salute. Check the narrow framing with player input. |
| Performance | 5 | 5 | 5 | Desktop dive reaches 7.34 M submitted triangles. On portrait the normal flight also grew more expensive. Separate shadow submissions from visible surfaces. |
| Overall wow factor | 8 | 8 | 9 | Rising out of the laundry into the second bank is the strongest moment. Preserve that reveal through camera and control changes. |

## Repeatable checks

The ordinary desktop route covered 47.39 m in position samples. The dive covered 98.27 m, dropped to 238.07 m and rose to 268.09 m, 3.98 m above the first summit. Touch reached 268.09 m as well. All four flights and both station approaches ended alive at 100 HP. The six browser error logs were empty.

The dive input went down about 3.08 seconds into the ride. The catch followed after at least 0.56 simulated seconds. In the fixed phone rain test, the rim emitted visible geometry at 268 of 308 sampled poses, with up to 33 droplets at once. Desktop reached 46. This counts submitted drops, including those behind the canopy.

| Window | Frames | Median / p95 / peak ms | Over 60 ms | Median calls | Median triangles |
|---|---:|---:|---:|---:|---:|
| wide | 306 | 33.4 / 50.0 / 66.7 | 2 | 236 | 3,156,045 |
| tall | 301 | 33.4 / 50.0 / 66.7 | 1 | 210 | 2,024,305 |
| dive | 411 | 33.3 / 50.0 / 83.3 | 1 | 250 | 3,279,613 |
| touch | 421 | 33.3 / 50.0 / 50.1 | 0 | 181 | 1,668,295 |
| station | 382 | 33.4 / 50.1 / 66.8 | 9 | 217 | 1,757,405 |
| platform | 384 | 33.4 / 50.1 / 83.3 | 11 | 164 | 1,201,759 |

The [frame data](cost.csv) uses the first 11.2 simulated seconds of the ordinary rides, the first 15 of the dives and the station approaches to z = 60 m. These are intervals in a capped Mac browser while recording, including capture overhead. Desktop ran at 1440 × 900. Portrait used touch emulation at 402 × 874 CSS pixels recorded at 603 × 1311. This leaves real phone thermal performance unmeasured. [Controller samples](controls.csv) include the actual eye and orientation. The additional velocity, opening, spray and scarf measurements were taken on the two dive routes.

## Comparing to life

The [HKBU harbour photographs](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/) show white trails inside red light, separated grains and sagging gold. Compare the pauses before each break and the drifting smoke in [Fireworks in summer](https://commons.wikimedia.org/wiki/File:Fireworks_in_summer.webm). Those references informed the two colour layers, attached and shed sparks, and persistent smoke. The simulation starts from [projectile motion](https://openstax.org/books/physics/pages/5-3-projectile-motion) with gravity at 9.81 m/s², then integrates a linear drag approximation. Sound arrives according to the listening distance at 343 m/s. No reference footage or sound was copied into the game.
