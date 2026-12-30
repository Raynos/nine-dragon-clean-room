# Above the harbour

[Watch the flight with game audio](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-the-lantern-wind.mp4) · [Earlier comparisons](../README.md)

The film follows one unbroken 25.8 second run from the brass viewer and back to the square. It predates the cloud and water changes below. The seventh review uses build `5d502e81f`.

## A changing sky

The pairs use identical camera positions, targets, fields of view, clocks and rainfall at 1440 × 900. The left column comes from [round six](../galleries/README.md).

| Earlier sky | Seventh capture |
|---|---|
| ![Streaks pointing to the ridge at sunset](old-evening.jpg) | ![Sunlight reaching the underside of broken clouds](evening.jpg) |
| ![Rain over the same ridge](old-rain.jpg) | ![Dark cloud bases and rain](rain.jpg) |
| ![Earlier noon sky](old-noon.jpg) | ![Gaps in the high cloud over the harbour](noon.jpg) |

The [Hong Kong Observatory photographs](https://www.hko.gov.hk/en/education/earth-science/optical-phenomena/00349-colours-of-clouds.html) show how light can survive under a broken deck of cloud. The renderer samples a small, repeating volume of moving vapour, accumulating absorption and scattered light along each sightline. Thin high cloud follows a separate layer. [Guerrilla's cloud work](https://www.guerrilla-games.com/read/nubis-cubed) provided a reference for form and movement at city scale.

Median GPU time for the **whole view**, from 17 timestamped frames per angle, rose from 1.30 to 1.69 ms at sunset, 1.53 to 1.59 ms in rain and 2.18 to 2.85 ms at noon. Looking out from the street it measured 2.98 and 2.91 ms.

## The puddle under the viewer

| First pass | Rejected pass | Kept |
|---|---|---|
| ![Nearly black patches on granite](old-pool.jpg) | ![Too little contrast on wet flags](dry-pool.jpg) | ![Granite visible through dark water](pool.jpg) |

Looking straight down exposed an error that looked convincing from the side. At a steep angle, more light should travel through the surface. The first correction made the lane look dry. The kept version accounts for light reflected back into the water and leaves the individual flags visible. See [wet surfaces in *Remember Me*](https://seblagarde.wordpress.com/2013/03/19/water-drop-3a-physically-based-wet-surfaces/) and [Jensen, Legakis and Dorsey on wet materials](https://graphics.ucsd.edu/~henrik/papers/egwr99/rendering_wet_materials_egwr99.pdf).

From left to right, median 8-bit luma in the same lower patch was 22, 64 and 54. The fifth percentile was 16, 41 and 37. The patch runs from 31% to 63% of frame width and 65% to 91% of frame height. The cameras match. Moving people, lamps and rain can vary.

## Three independent reviews

All three reviewers examined the station walks, launches, steering and dives with audio, timed traces, held views and additional carriage footage. Each scored the game independently. The notes condense their observations.

| Category | Graphics | Motion | Direction | Evidence |
|---|---:|---:|---:|---|
| Photorealism | 6 | 5 | 5 | [Ho's hand and jaw](station-inspection.jpg) look rigid beside the worn enamel and helmet. |
| Visual fidelity | 7 | 6 | 7 | The bars clear the hero at 5–6 seconds on the portrait walk. A cloth edge crosses him near 12.4 seconds in the low market passage. |
| Lighting | 7 | 6 | 7 | The [red burst](wide-rise7.jpg) needs more spill on the steelwork and surrounding vapour. |
| Materials and textures | 7 | 7 | 7 | The wet lane retains its joints. The lower parts of the [canopy](tall-rise7.jpg) stay too uniformly dark. |
| Environmental detail | 8 | 7 | 7 | The caged bird follows the moving car and answers the officer. More riders should respond to nearby movement. |
| VFX | 8 | 7 | 8 | The [second volley](dive-rise8.jpg) separates from the bridge. The initial water release switches from zero to 30 droplets between samples. |
| Animation | 6 | 6 | 6 | Scarf extension varies with speed. The officer's shoulders and planted legs turn together. |
| Physics | 6 | 6 | 6 | The touch dive reaches 24.43 m/s downward. A 46 m/s² deceleration needs a longer load transfer through the arm and canopy. |
| Sound design | 7 | 7 | 7 | The short bird calls and wet steps carry. The car sounds too centred at movie seconds 10–14. |
| Immersion | 7 | 7 | 7 | The closing doors and quieter car work. The touch camera loses the rider behind the canopy at steep pitch. |
| Gameplay | 8 | 7 | 7 | Four successful landings. The downward view hides the approach from 3.78 to 5.58 seconds of manual steering. |
| Art direction | 8 | 8 | 8 | Amber paper and wet blue steel frame the [return to the market](dive-rise13.jpg). |
| Performance | 5 | 5 | 6 | Flight intervals stayed under 51 ms in the sample. One frame on the gate approach took 83.4 ms. |
| Overall wow factor | 8 | 8 | 9 | The [return above the lanterns](touch-rise12.jpg) rewards the deliberate drop. The approach still converges too tightly on one spot. |

## Timing and play

[Controls, camera, scarf and water samples](controls.csv) · [Frame times, draws and triangles](cost.csv) · [Starting view on touch](platform-start.jpg)

| Run | Samples | Median / 95th / worst interval in ms | Intervals over 60 ms | Median draws | Median triangles |
|---|---:|---|---:|---:|---:|
| Wide, desktop launch | 310 | 33.4 / 50.0 / 50.1 | 0 | 243 | 2,774,047 |
| Tall, touch steering | 315 | 33.3 / 50.0 / 50.1 | 0 | 212 | 1,771,162 |
| Dive, desktop catch | 419 | 33.3 / 50.0 / 50.1 | 0 | 257 | 2,910,164 |
| Touch, portrait catch | 422 | 33.3 / 50.0 / 50.1 | 0 | 191 | 1,448,296 |
| Station, desktop walk | 251 | 33.4 / 50.1 / 83.4 | 6 | 227 | 1,855,442 |
| Platform, portrait walk | 258 | 33.4 / 50.0 / 66.7 | 2 | 179 | 1,117,502 |

All six recordings ended with 100 HP and no reported error. Full flight distances were 47.16, 48.77, 90.27 and 96.42 m. The ordinary flights first touched ground at 10.47 and 10.58 s, the dives at 15.70 and 16.18 s. The timing windows cover the opening 11.2 s for the launches and 15 s for the dives. Station timings end at the car centre line. A longer pre-launch pause falls outside the table.

These are browser callback intervals during capture. A separate blank page measured 33.3 ms median on this setup. Portrait uses Chrome touch emulation at 402 × 874 CSS pixels, scale two. Physical phone performance and sustained 60 Hz play remain unverified. An early load of the market can add more than a million triangles to the same view down the shaft. That sensitivity to streaming makes single-run triangle comparisons noisy.
