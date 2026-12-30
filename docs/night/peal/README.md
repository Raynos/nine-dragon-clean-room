# A roll across the harbour

[Watch the two flights together, with sound](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-through-the-well.mp4) · 23.5 s · 80.9 MB

Follow the hand as the umbrella opens, then watch the edge of the red lantern on the drop. Listen for the low roll as the camera comes up through the well. The sound is the tenth run on the right. Both flights use the same controls from the same start. Browser input and frame times vary.

## The light comes first

| Ninth · 7bee7d4b1 | Tenth · 23284b05a |
|---|---|
| ![Night over the bay](water-then.jpg) | ![A branch breaks through the cloud and lights the high rises](water-now.jpg) |
| ![A grey bank at dusk](over-then.jpg) | ![The branch behind the hill at dusk](over-now.jpg) |
| ![From the carriage in rain](cabin-then.jpg) | ![The same bearing from the carriage during the flash](cabin-now.jpg) |

The first six pairs here use [fixed cameras and weather](conditions.csv). Live particles, walkers and animation keep moving. Both builds received the same strike request at each bearing. The exposure in the first pair differs. At 80 ms the older flash had fallen to 0.127 and the new return stroke measured 0.75. Compare the reach of the light and the outline of the channel, allowing for that change in timing. The [storm photograph on Imaggeo](https://imaggeo.egu.eu/view/14558/) shows much more variation in the shadowed cloud below the channel. The bank over this harbour still washes out as one broad patch.

The flight microphone was 1,747 m from the lower channel when the sound reached it. The game fired the sample 5.083 s after the first recorded flash, against 5.093 s at 343 m/s. The ear moves, so the pan moves from near centre to 0.78 right. Inside the cable car, the listener gets a low, muffled peal with a 1.82 kHz cutoff and gain of 0.23. The higher stretch of the channel follows about half a second later. [Compare both arrivals on each route](arrivals.csv) with the [NOAA explanation of travel time](https://www.noaa.gov/jetstream/lightning/sound-of-thunder/learning-lesson-determining-distance-to-thunderstorm). Timing starts at the first callback that sees light, with up to a frame of uncertainty.

## Water finds the lowest strip

| Ninth | Tenth |
|---|---|
| ![Radial strips](twill-then.jpg) | ![Over and under the crown](twill-now.jpg) |
| ![Wet glaze at dusk](rain-then.jpg) | ![A drop catches the light on the edge](rain-now.jpg) |
| ![Old rim](cut-then.jpg) | ![The notch in the new rim](cut-now.jpg) |
| ![Ho with his palm angled across the handle](inspector-then.jpg) | ![Ho holding the wire between his fingers](inspector-now.jpg) |

At dusk, 17 beads left the brim in 60 simulation ticks. In the closer rim test, none of the 20 drops came from the notch. The dry control shed none. See [brim activity on the walk, in flight and in the car](hat.csv). The last pair is from the live inspection scene. The fingers now wrap around the bail. The sleeve still behaves like padding glued to his elbow.

## Three independent reviews

All three reviewers inspected the fifteen recorded plays, stereo, timings and additional stills from this build, against the ninth. The right column records what to check again. Scores run from 1 to 10 against the strongest published work in the genre.

| Category | Graphics | Motion | Direction | Observation and test |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | Ho grips the bucket but the collar barely moves. Follow the neck seam during his nod. |
| Visual fidelity | 7 | 6 | 7 | The telescoping layers of hills in the first pair have very similar profiles. Compare against an elevation survey. |
| Lighting | 7 | 6 | 7 | The near rain flashes. Measure the sky through a gap in the towers and vary the shadow inside the cloud. |
| Materials and textures | 7 | 7 | 7 | The fibres alternate at the crossings. Compare the spacing and broken ends against a worn hat. |
| Environmental detail | 8 | 7 | 7 | Matching sleeves repeat along the clotheslines. Group different garments by household. |
| VFX | 8 | 7 | 8 | The gold burst turns into one amber disc on the narrow view. Let individual stars burn out at different distances. |
| Animation | 7 | 7 | 7 | The hands stay at least 93 mm apart through stow. Check the last 0.285 m tip step in the portrait recording. |
| Physics | 6 | 6 | 7 | The two dive recoveries reach 39.72 and 39.68 m/s². Bend the torso and let the shoulders respond to that load. |
| Sound design | 7 | 6 | 7 | Dialogue still overlaps the release in the hand closeup. Replay with headphones and measure how far the voice masks the latch. |
| Immersion | 7 | 7 | 7 | The lantern clears the diver. In the turned portrait flight, cap the 224°/s automatic camera recovery. |
| Gameplay | 8 | 8 | 7 | Hard left and hard right land just 1.54 m apart on desktop and 1.33 m apart in portrait. Give the two lines different consequences. |
| Art direction | 8 | 8 | 8 | Keep the scarf visible against the warm lights. Check the rust panel that fills the top third of the narrow walk at 5.1 s. |
| Performance | 5 | 5 | 6 | The desktop dive submits 6.37 million triangles at peak. Check what the market draws behind the camera. |
| Overall wow factor | 8 | 8 | 9 | The second climb and the delayed peal work together. Compare the abrupt cut to the bright sky in the reduced motion run. |

## Timing

[Seven matched windows](callbacks.csv) cover the boarding approach between z = 119.99 and 61 on desktop and touch, the dive and the ordinary flight on both screens, and the portrait turn. The median interval between updates went from 33.37 to 33.30 ms. The 95th percentile stayed at 50 ms. Gaps above 60 ms fell from 35 in 2,811 intervals to 19 in 2,822. The worst comparable interval on the new build was still 99.9 ms. A separate 233 ms hitch during the left turn run falls outside these windows.

[All routes](runs.csv) include the opposed turns, a quiet flight, an extended cabin hold and close observation of the umbrella. Twelve of thirteen ninth runs logged warnings. None of the fifteen tenth runs did. Both builds had zero browser errors. All fifteen new runs ended at 100 HP, with all twelve fliers back on the ground. These are instrumented browser recordings with screen capture and sound. Touch uses a portrait viewport and emulated input on the same machine.
