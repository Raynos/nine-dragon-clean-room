# Steering on the way home

[Play](https://raynos.github.io/nine-dragon-clean-room/) · [Films](../README.md) · [Previous review](../harbour/README.md)

The eighth review used `1b237f686`. All three reviewers independently examined gameplay, recordings, stereo sound and measurements. The captures include two boarding walks, two dives, three standard or manually pitched flights and four opposing steering trials. No errors were reported by the main capture scripts. A separate WebGPU console check reproduced a destroyed texture warning on three boardings. [The fix](https://github.com/Raynos/nine-dragon-clean-room/commit/d4c883fc867473285d24e8b51c0e88c351ee5b10) came after these scores. The original review remains scored against the frozen build.

## Hold one direction for a second

Walk up to the viewer, use **Look out**, then **Ride the lantern wind**. On the first rise we steered left or right from about 0.81 to 2.16 seconds and let go. All four runs landed on the market deck at 100 HP. The previous controller pulled the player back to the same spot. These runs land on opposite sides of that spot.

| Input | Left | Right | Separation at rest |
|---|---|---|---:|
| A or D | [![Left on keyboard](desktop-port.jpg)](desktop-port.jpg) | [![Right on keyboard](desktop-starboard.jpg)](desktop-starboard.jpg) | 1.479 m |
| Touch stick | [Left](portrait-port.jpg) | [Right](portrait-starboard.jpg) | 1.360 m |

The [measured positions](steering.csv) also reveal a problem. With positions interpolated at common elapsed times, the two paths are 5.29 m apart on desktop and 4.63 m on touch near 2.3 s. By 4 s those gaps shrink to 0.10 and 0.07 m. The current pulls too hard toward the centre during the turn.

## Along the cliff

The same camera, sun and rain settings apply to each pair. The roofs and coping start at `5d502e81f`. The close views of hemp start at `ebe18f25b`, after the roof work. [Camera settings and counts](camera.csv) include the extra [erect](erect-now.jpg), [north](north-now.jpg) and [join](join-now.jpg) angles.

| Earlier | Eighth review |
|---|---|
| ![Earlier tin roofs](loft-was.jpg) | ![Sloping tin on rafters](loft-now.jpg) |
| ![Flat brown lines at the seizing](bound-was.jpg) | ![Continuous wraps and sloping yarn](bound-now.jpg) |
| ![Plain side of the binding](stay-was.jpg) | ![Twisted fibres along the slope](stay-now.jpg) |
| ![Roof weights and a spike in the foreground](slate-was.jpg) | ![The roof slopes now, the spike remains](slate-now.jpg) |
| ![Thin top edge at Temple Street](rim-was.jpg) | ![A projecting stone cap and runoff marks](rim-now.jpg) |

The twist and colour follow the scale in [hemp hawser](https://commons.wikimedia.org/wiki/File:Grelin_en_chanvre.jpg) and [jute rope](https://commons.wikimedia.org/wiki/File:Jute_rope2.jpg) photographs. The close angles exposed two hard cuts. Rays from the slate camera intersect a vertical suspension rope at 10.5 to 11.6 cm. At the binding they hit a different support line at 10.9 to 13.8 cm. Both come close to the 10 cm clipping plane.

## Three independent reviews

Each column is a separate score out of ten. The last column combines the reviewers’ observations.

| Category | Graphics | Motion | Direction | Evidence and next correction |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | In the [inspection](station-inspection.jpg), Ho's elbow strip crosses his sleeve. Compress the cloth at the joint and close his fingers around the wire. |
| Visual fidelity | 7 | 6 | 7 | The [slate angle](slate-now.jpg) exposes a triangle beside a wooden rail. Trace the real suspension line down to the planks. |
| Lighting | 7 | 6 | 7 | The bridge behind the red burst stays grey. Carry a wider return through the falling rain, stopping at the first visible wall. |
| Materials and textures | 7 | 7 | 7 | In [join](join-now.jpg), circular ropes meet without flattening. Follow the tangent of the main rope under load. |
| Environmental detail | 8 | 7 | 7 | Pale shirts repeat beside the same unoccupied roofs on the portrait flight at 12–14 s. Vary what the residents dry and where they hang it. |
| VFX | 8 | 7 | 8 | Red bursts decay in even spokes. The [harbour photographs](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/) show lit residue drifting across the waterfront. |
| Animation | 6 | 6 | 7 | The [landing sequence](canopy.jpg) loses the umbrella while Ren's hands are still up. Let the ribs collapse before the hands come down. |
| Physics | 6 | 6 | 7 | The catch now peaks at 39.47 and 39.82 m/s². Transfer more load through the elbows and shoulders as the [fabric opens](dive-rise8.jpg). |
| Sound design | 7 | 6 | 7 | At 12–14 s in the portrait dive a cook's shout cuts off mid-sentence. Track height and let his voice decay through the intervening floors. |
| Immersion | 7 | 7 | 7 | The second opening crosses washing at 11.8 and 12.7 s on desktop. Clear a gap around the moving hands. |
| Gameplay | 8 | 8 | 7 | The [manual tilt](tall-rise7.jpg) keeps the well in view. A swipe changes the view by 41.5° over 317 ms of simulation. Measure the individual steps when several touch events arrive together. |
| Art direction | 8 | 8 | 8 | The [red scarf and lanterns](dive-rise13.jpg) read from above. Distant towers still repeat at noon. Break up rooflines in silhouette. |
| Performance | 5 | 5 | 5 | The [station approaches](platform-start.jpg) contain 24 intervals over 60 ms. Separate district activation cost from shader compilation. |
| Overall wow factor | 8 | 8 | 9 | The [second ascent](touch-rise12.jpg) rewards a risky catch. Let the approach direction perturb the carp on the return path. |

## Recorded performance

The [frame samples](cost.csv) cover the first 11.2 simulated seconds for standard flights, 15 s for dives and the walk to the station before the coach transfer. These are application callback intervals in Chrome with recording enabled. Portrait used touch emulation on the same Mac. A 183 ms gap at the viewer in the portrait dive came before the flight window.

| Run | Samples | Median / 95th / worst interval in ms | Over 60 ms | Median draws | Median triangles |
|---|---:|---|---:|---:|---:|
| Wide, desktop launch | 312 | 33.3 / 50.0 / 50.1 | 0 | 250 | 2,585,955 |
| Tall, touch steering | 313 | 33.3 / 50.0 / 50.1 | 0 | 234 | 1,629,936 |
| Dive, desktop catch | 413 | 33.3 / 50.0 / 66.7 | 3 | 262 | 2,698,153 |
| Touch, portrait catch | 413 | 33.3 / 50.0 / 66.6 | 1 | 194 | 1,428,217 |
| Station, desktop walk | 237 | 33.4 / 66.6 / 83.4 | 14 | 233 | 1,834,485 |
| Platform, portrait walk | 236 | 33.4 / 50.1 / 166.7 | 10 | 173 | 1,113,543 |

The full [flight samples](controls.csv) include the landing after the timing window. Both dives settled on the market deck at 16.25 s after reaching low points of 238.74 and 238.90 m. All eleven runs finished with 100 HP. The desktop dive drew 7.3% fewer triangles at the median than in the previous review. Long frames on the approach got worse. The earlier two tracks contained eight intervals over 60 ms using the same windows.
