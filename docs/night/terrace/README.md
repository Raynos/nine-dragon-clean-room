# The way past the fallen theatre

[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/) · [Previous review](../handover/README.md) · [All comparisons](../README.md)

## Mission eight, The Burying

The first time through the city, the theatre still stands. After it falls, the workers need space for shoring, lamps and the people picking through the wreckage. The old barricade ran across the path to the people waiting on the terrace. A route that should fit on this floor sent the marker on a 772 m detour through the gate behind the player. In the failed campaign replay the clock reached 2,976.2 seconds with the courier still at the gate.

| View | Earlier | Kept |
| --- | --- | --- |
| Where the path turns | ![The board blocks almost all the walkway](crossing8-turn-earlier.jpg) | ![A lamp marks the way past the rebuilt support](crossing8-turn-kept.jpg) |
| Above the fallen stage | ![Boards cut across the promenade](crossing8-stage-earlier.jpg) | ![The barricade follows the rubble and leaves room by the rail](crossing8-stage-kept.jpg) |

The [repair](https://github.com/Raynos/nine-dragon-clean-room/commit/2989fd0ed) moves the shoring and lights together. The same triangles supply the obstruction to walking. A [regression test](../../../tests/districts/red-door-passage.test.ts) finds both routes, each under 90 m and within 40 cm of the terrace elevation.

The pictures use the same saved state and fixed diagnostic viewpoints. The recovery replay started from the stuck save with the first version of the repair. The courier sat down at 30.0 seconds, went back to Temple Street and reached the mission-nine objective at 544.8 seconds. It wrote a continuation save at 550.4 seconds. The replay from the end of mission seven used the finished repair. It reached the same seat at 686.5 seconds, finished the mission at 1,210.0 and saved at 1,215.6 with 100% health. The courier was beaten twice during that run. The automated campaign runs use a fixed 60 Hz game clock with drawing disabled. The pictures are separate WebGPU captures.

## Before the first step

The left and right pictures show a comparison overlay. Red marks cells where the loading picture disagrees with **all six** samples of the live scene by over 12 levels on average across RGB. Passing traffic can move without turning the whole road red. The existing limit is 3%.

| Layout | Earlier | Kept |
| --- | --- | --- |
| Wide | ![44.36 percent including road and sky](wide-earlier.png) | ![1.11 percent around moving details](wide-kept.png) |
| Portrait | ![54.20 percent persistent mismatch](tall-earlier.png) | ![0.94 percent persistent mismatch](tall-kept.png) |

The [capture tool and four new pictures](https://github.com/Raynos/nine-dragon-clean-room/commit/466ba6292) use the game’s opening view. The test also covers the published site’s path.

## Across the water

Look at the water tanks and the different patches on adjacent roofs. [Ian Lambot’s 1989 aerial view at M+](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/) gave a reference for the uneven colour of a working roofscape. The game uses its own generated roof atlas. The distant towers retain their regular structure.

| Light | Earlier | Kept |
| --- | --- | --- |
| Noon | ![Evenly shaded roofs](flow-noon-earlier.jpg) | ![Patched, occupied roof yards](flow-noon-kept.jpg) |
| Evening | ![Flat roof caps above the road](avenues-portNear-earlier.jpg) | ![Traces of the roof yards at dusk](avenues-portNear-kept.jpg) |

The two study builds use the same waterfront work over e871cb459. The [roof treatment](https://github.com/Raynos/nine-dragon-clean-room/commit/c93c8cfe8) adds a 75,718-byte KTX2 asset. It fades at coarse mip levels. Where the texture cannot be decoded, the original roof material remains available.

The [GPU readings](roofs.csv) cover 14 desktop and five touch views, 17 samples per angle after two warm-up frames. The median of the desktop medians went from 1.665 to 1.696 ms and the median of the desktop 95th percentiles rose from 2.021 to 2.356 ms. In the touch layout those pairs were 1.411 to 0.986 and 1.754 to 1.236 ms. These are held views of the harbour on a shared Mac. The spread is too large to attribute the lower portrait times to the new material.

## On the seller’s post

Compare the dots of light inside each red streak with [Hong Kong Baptist University’s harbour fireworks photographs](https://tyr-jour.hkbu.edu.hk/2024/02/13/annual-lunar-new-year-fireworks-lights-up-victoria-harbour-again/). The colour wash on the print now leaves the brightest pinpoints almost bare. Under the lamp the silver still takes its colour from the stall.

| Previous print | Brighter trial | Kept |
| --- | --- | --- |
| ![Flat red trails and a thin green wing](piece-night-earlier.jpg) | ![Clearer sparks but a pale green wing](piece-night-trial.jpg) | ![Distinct dye around the cores of both wings](piece-night-kept.jpg) |

| Vertical negative | Earlier | Kept |
| --- | --- | --- |
| At the same counter | ![Dim vertical print](piece-tall-earlier.jpg) | ![The two birds above the nearest roofs](piece-tall-kept.jpg) |

The [print trial](print.csv) held the JPEG, exposure, viewpoint, clock and rain fixed within each row. In the night picture the 95th percentile of display luma inside the print rose from 116 to 138 in the first trial, but the number of strongly green pixels fell from 3,442 to 3,099. The [chosen treatment](https://github.com/Raynos/nine-dragon-clean-room/commit/2877e27e) kept luma at 135 and raised that count to 5,679. The dark end stayed near 60. The saved negative is untouched.

For reproduction the landscape crop is x 297–1093, y 216–673 in a 1440 × 900 capture. The vertical crop is x 600–837, y 384–609. Luma uses the encoded RGB values weighted by 0.2126, 0.7152 and 0.0722. Green means G − R > 28 and red means R − G > 43. These counts check colour separation under the same light. [Camera and render settings](views.csv) · [How to give a print](../family/README.md)
