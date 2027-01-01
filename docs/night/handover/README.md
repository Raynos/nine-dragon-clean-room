# The bucket and the two swallows

[Play](https://raynos.github.io/nine-dragon-clean-room/) · [Round 14](../occupants/README.md) · [The family print](../family/README.md) · [The roof rescue](../rescue/README.md)

The fifteenth review compared [a5b60af3e](https://github.com/Raynos/nine-dragon-clean-room/tree/a5b60af3e) with [e871cb459](https://github.com/Raynos/nine-dragon-clean-room/tree/e871cb459). Watch the bucket under Ho’s wrist. His cleaver and shears have separate grips now. When his elbow moves, the handles rock inside the pail and the steel knocks against it.

| Place | Round 14 | Round 15 |
| --- | --- | --- |
| First inspection | ![Ho holds up an open bucket](inspection-then.jpg) | ![Wooden grips stand above the rim](inspection-now.jpg) |
| A moment later | ![The old bucket turns](cabin-then.jpg) | ![The tools swing inside the moving bucket](cabin-now.jpg) |
| Market stall | ![Door and fruit counter](near-then.jpg) | ![The same counter after the seller gained a place to hang a print](near-now.jpg) |
| Foot of the post | ![Stone at the base of the awning](foot-then.jpg) | ![Contact at the same wet corner](foot-now.jpg) |

The stall pictures are controls. Both use the [same coordinates, light and rain](views.csv). The market is still empty of gifts when the player arrives. The cabin pictures come from separate plays of the same scene. The boarding positions differ by 12.5 cm along the track. The actors and the camera can be partway through different steps.

## What ran

The [recording index](captures.csv) covers 37 stereo play recordings, 1,130 seconds and 30,986 samples. There were also 519 fixed views across 29 capture sets. The 69 scheduled jobs included separate timing and saved-game controls. Some jobs produced both timings and pictures. The play recordings report 100 health at the end. Several runs use controlled placement or checkpoints to reach the comparison scene. The portrait runs use Chrome touch emulation on the Mac.

The [seven comparable route sections](pace.csv) had 14 browser callback intervals over 60 ms in 2,853 intervals before and 18 in 2,846 after. The longest rose from 83.4 to 116.7 ms on this set. The [individual samples](callbacks.csv) cover the ride where recorded, otherwise the approach between z = 119.99 and 61. These recordings were limited to 30 fps. The [60 fps checks](sixty.csv) repeat the walk and boarding three times on each layout, with and without the newer work. The first desktop boarding run averaged 58.55 then 59.08 fps. The first portrait walk averaged 58.96 then 55.36 fps. These runs give no basis for claiming a general performance gain.

## Three independent scores out of ten

Each reviewer scored the pinned build independently after inspecting play, pictures, audio and runtime measurements. The last column records an observation and the check it prompted. The subsequent fixes do not change these scores.

| Category | Graphics | Physics and play | Direction | What needed work |
| --- | ---: | ---: | ---: | --- |
| Photorealism | 6 | 5 | 5 | At 11–18 s in Ho’s portrait close-up the chin shadow hides his collar. Check the fill under the brim and lower eyelids while he turns. |
| Visual fidelity | 7 | 6 | 7 | The two fireworks survive the shutter at 4.26 s but fade into the mounted print. Test the same exposure under the stall lamp. |
| Lighting | 7 | 6 | 7 | The distant windows south of the summit have similar brightness. Put lights deeper into some rooms and occlude others. |
| Materials and textures | 7 | 7 | 7 | The crown of the yellow hat stays smooth beside the scuffed pail. Vary the sheen at the finger and strap marks. |
| Environmental detail | 8 | 7 | 8 | Opposite rooms repeat the same pot silhouettes. Break up the storage layout and give one occupant a different task. |
| VFX | 8 | 8 | 8 | The next silver burst covers part of the green wing just after the photo window in portrait. Check the timing of the core against the crossing. |
| Animation | 7 | 7 | 7 | At the fruit counter both hands spend too long empty above the apron. Align a finger and the seller’s gaze with the fruit. |
| Physics | 6 | 6 | 7 | The portrait dive reached 25.66 m/s downward. The shoulders and umbrella barely registered the braking load. Tie both to upward acceleration. |
| Sound design | 7 | 7 | 8 | Opening the tea menu cut the radio line short. Let the final word finish through the transaction. |
| Immersion | 8 | 7 | 8 | A hilt crossed a shopper’s back near 16.8 s on the tea approach. Make room at the ledge. |
| Gameplay | 8 | 8 | 8 | A second photo prompt competes with the acknowledgement at 5.65 s in the portrait replay. Suppress it until the player releases the shutter. |
| Art direction | 8 | 8 | 8 | The tray reflection and safelight swallow an edge of the picture. Separate the moving paper from the reflection. |
| Performance | 6 | 5 | 6 | A 40.1 ms CPU sample about a third of a second into flight included 32 ms inside `dark.render`. Split scene submission and post-processing costs before attributing that spike to a single pass. |
| Overall wow factor | 9 | 8 | 9 | The pair can be caught, photographed, developed, given away and found again. Put the two recognisable birds at the centre of the final shot. |

The [stall comparisons](../family/README.md) show what happened when the print received light through the back. The [hand and sound checks](../contacts/README.md) follow the work at the tea counter.
