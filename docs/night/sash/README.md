# Back on the paving

[Play](https://raynos.github.io/nine-dragon-clean-room/) · [Watch the two landings](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-umbrella-at-the-belt.mp4) · [Earlier review](../crosswind/README.md) · [All flights](../README.md)

The ninth review used `7bee7d4b1`. The 15.9 s film pairs the eighth and ninth desktop flights, aligned on touchdown. The first 10.5 s run in real time with the sound from the right. The silent crop replays the transfer at one third speed. The players followed the same route. Bystanders and frame times vary.

## The handoff

In the [hand samples](transfer.csv), the earlier canopy has already collapsed to 47% on the first frame on the ground. The new one stays open for that frame. As the ribs fold, Ren shifts the weight to his left hand and brings the handle to the belt. The cloth sound and the catch played from the recorded takes at 0.033 and 0.883 seconds of the closing motion in both formats. Hand and tip coordinates are offsets from the moving character, in metres. The markers are on the grips, so a small distance between them warrants a check of the actual gloves.

The [opposed steering trials](steering.csv) measure the effect of the same steering gesture on the way home. Interpolating the recorded positions at four seconds of simulation after handoff gives the following separations in metres. Every run ended on the paving with 100 health.

| Input | Earlier at 4 s | Ninth at 4 s | Earlier at rest | Ninth at rest |
|---|---:|---:|---:|---:|
| Keyboard | 0.112 | 1.735 | 1.479 | 1.530 |
| Touch | 0.044 | 1.531 | 1.360 | 1.335 |

## What the light reaches

The same [eye, lens, target, hour, rain and shell age](camera.csv) apply across each row. The glow is local to the powder and the air between the observer and the first visible surface. The [Victoria Harbour photographs](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/) show why smoke should catch light unevenly and sometimes obscure the sparks. In the last pair a rope ran through the near plane of the lens. Extending the hanger from the beam to the bottom hitch and fitting the guy to the actual strand radius clears the view.

| Eighth | Ninth |
|---|---|
| ![Gold sparks against the houses](gold-then.jpg) | ![Gold smoke above the lane](gold-now.jpg) |
| ![Red sparks through the arch](rose-then.jpg) | ![Red glow with the arch still in silhouette](rose-now.jpg) |
| ![Green sparks below the gate](jade-then.jpg) | ![The rising green cloud](jade-now.jpg) |
| ![A wedge in front of the eaves](slate-then.jpg) | ![The beam and a clear view of the roof](slate-now.jpg) |

## Three independent reviews

All three reviewers examined the frozen build, gameplay recordings, stereo sound, matched views and traces. Each score is out of ten. The observations combine the reviewers’ findings at that revision.

| Category | Graphics | Motion | Direction | Evidence and next correction |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | In the [inspection](station-inspection.jpg) there is daylight between the glove and the pail wire. Close the thumb around the bail. |
| Visual fidelity | 7 | 6 | 7 | The roof wedge is gone. A turn on [touch](tall-rise7.jpg) changes the view 41° over 283 ms of simulation. Check the largest step on individual frames. |
| Lighting | 7 | 6 | 7 | Smoke catches gold light, but the distant terraces remain nearly uniform. Vary atmospheric extinction with sheltered valleys. |
| Materials and textures | 7 | 7 | 7 | The hemp now has a twist. The binding retains a hard edge and the roof rust ignores drainage. Let corrosion follow seams and screws. |
| Environmental detail | 8 | 7 | 7 | Similar shirts repeat along the suspended village. Vary their spacing, replace some with heavy bedding and leave empty lines. |
| VFX | 8 | 7 | 8 | Compare the gold and jade pairs above. The brightest parts of the bursts still spread in even spokes. Vary individual star burnout. |
| Animation | 7 | 7 | 7 | The umbrella now changes hands. Its tip still travels 48 cm in a single 50 ms portrait sample. Ease the middle arc. |
| Physics | 6 | 6 | 7 | The catch brakes at about 39.8 m/s² in both dives. Carry more of the load through bent shoulders and wrists. |
| Sound design | 7 | 6 | 7 | The cabin mix narrows to near mono at 12–14 s in the desktop walk. Keep speech clear and an early return to one side. |
| Immersion | 7 | 7 | 7 | A red lantern crosses the [catch](dive-rise8.jpg) around 12.25–12.56 s. Move the bracket clear of the space between Ren and the camera. |
| Gameplay | 8 | 8 | 7 | The paths stay distinct for longer. Use the different landings to elicit different reactions in the market. |
| Art direction | 8 | 8 | 8 | The scarf carries the silhouette through the [portrait climb](touch-rise12.jpg). The next row of lanterns competes with his dark jacket. |
| Performance | 5 | 5 | 5 | The desktop walk improved but the flights had more long frames. Measure shader builds during district changes. |
| Overall wow factor | 8 | 8 | 9 | The second release and the catch make a strong pair. The abrupt switch between the viewer and normal control still breaks the approach. |

## Recorded performance

**Timing correction.** In the earlier flight tables, `elapsed_ms` marks the start of each batch of commands. The camera was read after dispatch. The apparent 47.6 ms swipe in this run spans 11.150 to 11.433 seconds on the simulation clock, with seven render callbacks in that interval. The [eighth](../crosswind/README.md) spans nine callbacks. Use `simulation_s` for camera travel and the separate callback log for pacing. The independent grades are unchanged.

The six [timing windows](cost.csv) below match the previous review. These are intervals between render callbacks during recording on a Mac, with Chrome touch emulation for portrait. The [flight samples](controls.csv) include camera pose and the controls for the plunge. The two walks end before boarding. Flight windows span the first 11.2 simulated seconds, extended to 15 seconds for the dives.

| Run | Samples | Median / 95th / worst ms | Over 60 ms | Median draws | Median triangles |
|---|---:|---|---:|---:|---:|
| Wide flight | 310 | 33.3 / 50.0 / 66.7 | 4 | 250 | 2,599,831 |
| Touch steering | 310 | 33.3 / 50.0 / 100.0 | 3 | 239.5 | 1,635,168 |
| Desktop dive | 411 | 33.3 / 50.0 / 100.0 | 5 | 260 | 2,644,207 |
| Touch dive | 404 | 33.4 / 50.0 / 66.7 | 3 | 194 | 1,458,707 |
| Desktop walk | 252 | 33.4 / 50.1 / 66.7 | 8 | 237 | 1,789,281 |
| Touch walk | 251 | 33.4 / 50.1 / 99.9 | 10 | 168 | 1,122,823 |

All 13 recorded routes had zero page errors. Twelve logged a WebGPU warning about a draw with zero indices. Subsequent probes traced these to an empty surface batch and an empty west market mesh. Fixes `cd95d730` and `5f12abae` cleared the warnings on the rechecked portrait gate and both dives. Those fixes came after this review.
