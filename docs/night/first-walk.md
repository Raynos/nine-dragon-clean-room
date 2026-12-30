# Dragon Gate to the cable car

This was the first comparison. Each pair starts a fresh game and follows the same route in Chrome on WebGPU at 1440 × 900. Click a still to inspect it at full resolution. The pass on the right predates the moving roof and changes to the inspection props.

| Inherited game | First combined pass |
| --- | --- |
| [![The square and the fruit carrier](baseline/start.jpg)](baseline/start.jpg) | [![Water in the paving and shadows under boots](round1/start.jpg)](round1/start.jpg) |
| [![Stop on the boarding ramp](baseline/stop.jpg)](baseline/stop.jpg) | [![The boarding ramp under rain](round1/stop.jpg)](round1/stop.jpg) |
| [![Inspection at half a second](baseline/inspection.jpg)](baseline/inspection.jpg) | [![Moving inspection light at half a second](round1/inspection.jpg)](round1/inspection.jpg) |
| [![Ho at the end of the first line](baseline/cabin.jpg)](baseline/cabin.jpg) | [![Ho with the task light](round1/cabin.jpg)](round1/cabin.jpg) |

## Independent scores

Each cell gives the inherited and revised scores out of ten. These are the reviewers’ assessments of the recorded opening. [Original reviews](baseline/review.md) and [first reassessment](round1/review.md) give the observations and suggested fixes. Sample counts vary where reviewers instrumented their own playthroughs.

| Area | Graphics | Movement | Direction |
| --- | ---: | ---: | ---: |
| Photorealism | 3 → 4 | 3 → 4 | 3 → 4 |
| Visual fidelity | 5 → 5 | 4 → 4 | 4 → 4 |
| Lighting | 4 → 5 | 4 → 5 | 4 → 5 |
| Materials and textures | 4 → 5 | 4 → 4 | 4 → 5 |
| Environmental detail | 6 → 6 | 6 → 6 | 6 → 6 |
| VFX | 4 → 4 | 3 → 4 | 3 → 3 |
| Animation | 4 → 4 | 4 → 4 | 4 → 4 |
| Physics | 5 → 5 | 4 → 4 | 5 → 5 |
| Sound design | 4 → 5 | 4 → 5 | 4 → 5 |
| Immersion | 5 → 5 | 4 → 5 | 4 → 4 |
| Gameplay | 6 → 6 | 6 → 6 | 6 → 6 |
| Art direction | 7 → 7 | 7 → 7 | 7 → 7 |
| Performance | 3 → 4 | 4 → 4 | 3 → 4 |
| Overall wow factor | 5 → 6 | 5 → 5 | 5 → 5 |

## What changed in play

The square had contact meshes for shoes and porters but they never reached the visible scene. They now meet the floor in light sampled from local lamps. The wet stone reflects the visible scene using its depth and normal textures. The original lamp response fills in sources beyond the screen. These are short reflections, so the sides of the screen, newly revealed objects and occlusion edges still matter.

On the second instrumented walk, 10 of 23 inherited footsteps missed their plants by over 66 ms. The revised walk produced 24 contacts, 24 base impacts and 18 wet layers, all scheduled within 2 ms of their respective plant. Scheduling here measures the game event and audio command. Output latency depends on the device.

The close-up uses the car’s own coordinates to carry a light. The shadow scheduler reuses the city map between actual changes. The car’s detailed district-lit draw survived. Rain still crossed the walls on this pass and the face light briefly dipped. The crowd obscured the courier around five seconds. Neither pass showed a door opening.

## Measurement

Both recordings used Play, forward and Get in, with no steering. The baseline game code is from `04354e3fa` with city `878defec`. The second build started from `afd35edc6` and included the pedestrian changes in progress before `8a652e5af`. Packaged production assets were served locally. To listen and record the Web Audio mix we enabled sound in a disposable copy of each delivery bundle. The automated browser normally mutes it. The game ran at its own clock, so people and exposure can differ by a few frames.

The same interval runs from the square to the car passing world Z = 60 m. An additional frozen weather diagnostic at the end of the second run is excluded. The data are [original frames](baseline/frames.csv) and [revised frames](round1/frames.csv).

| Measure | Inherited | First pass |
| --- | ---: | ---: |
| Final health | 100 | 100 |
| Street median draws | 214 | 212 |
| Street median triangles | 1,849,256 | 1,751,785 |
| Aboard median draws | 461.5 | 204 |
| Aboard median triangles | 3,985,438 | 882,331 |
| Frames over 395 draws or 2.65 M triangles | 155 / 317 | 53 / 313 |
| Mean time between recorded callbacks | 41.30 ms | 41.45 ms |

The browser limited animation callbacks to 30 Hz during capture. Submission reductions held up on a separate run with only the shadow scheduling change. The recorded intervals show no measurable improvement in presentation cadence. These measurements cover a desktop, and include neither a physical phone nor later combat.

## Reference checks

- [Greg Girard’s alley photograph at M+](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityalley-view-2-20181/) shows a narrow broken light path over uneven wet ground. [Sébastien Lagarde’s water study](https://seblagarde.wordpress.com/2013/03/19/water-drop-3a-physically-based-wet-surfaces/) and [McGuire and Mara on screen-space tracing](https://casual-effects.blogspot.com/2014/08/screen-space-ray-tracing.html) informed the separation of dark porous stone, a thin film and standing water.
- [Reclamation Street market footage](https://commons.wikimedia.org/wiki/File%3AReclamation_Street_market%2C_Hong_Kong_-_%E6%96%B0%E5%A1%AB%E5%9C%B0%E8%A1%97%2C_%E9%A6%99%E6%B8%AF_2013.webm) and [a nighttime fruit market](https://commons.wikimedia.org/wiki/File:Yau_Ma_Tei_Fruit_Market_at_night_20231214.jpg) show how tightly stock, workers, lighting and supports share the edge of a walking lane. In the first pass the ends of the awning posts still look interchangeable.
- [Sucker Punch’s account of effects in Ghost of Tsushima](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/) describes sharing weather, terrain and movement between effects. Here the same boot contact and shelter query carry the timing and wetness of a step.
