# Riding the lantern wind

Fourth reassessment after [the release of the paper carp](../well/README.md). This records the first ride with a controllable umbrella, before the dive, fireworks, wet canopy and suspension passes. The scene was running in a production build from a shared checkout at `84324550c` with camera, foe and test edits in progress.

At the brass viewer use **Look out**. Let the first wave of lanterns rise, then use **Ride the lantern wind**. The same movement controls work in the air. The column adds a force to the gliding controller, so Ren has to clear the actual rail and roofs. Leave him alone and he returns to the market. Using the viewer is optional. The path to the cable car remains open.

| Clearing the railing | Looking back across the gorge |
|---|---|
| ![Ren between the illuminated paper carp](wide-rise2.jpg) | ![The first summit with the steel bridge behind the canopy](wide-rise7.jpg) |
| **On the way down** | **Feet on the ground** |
| ![Lanterns outside the food stalls seen from above](wide-rise14.jpg) | ![Ren in front of the market after the ride](wide-land.jpg) |

The three independent reviewers inspected the running game through recorded gameplay, sound, stills and timing traces. They also saw the ten-guard roof battle in a separate run. The later [paired roof film](../roof/README.md) records another pass. All scores are out of ten against industry work. The final column condenses their evidence and the proposed response.

| Category | Graphics | Movement | Direction | Evidence and response |
|---|---:|---:|---:|---|
| Photorealism | 5 | 4 | 4 | The skyline separates into planes at the summit. The [second guard](gates-inspection.jpg) loses facial definition within a few metres. Break up rooflines and check face transitions at conversation distances. |
| Visual fidelity | 6 | 5 | 6 | At the [first portrait turn](tall-rise7.jpg) the canopy hides the rider and a hanging lantern crosses the launch. Test the actual sprung eye in a narrow frame. |
| Lighting | 6 | 6 | 6 | At the rail a bright carp passes his arm with too little coloured light. Let cloth and skin pick up the closest light on their visible side. |
| Materials and textures | 6 | 6 | 6 | The canopy has real ribs but the panels repeat a smooth value. Give wet folds a distinct response under grazing light. |
| Environmental detail | 6 | 7 | 6 | Occupied balconies and stalls make the lower level legible. Few people look up in the first six seconds. Tie attention to sight lines. |
| VFX | 7 | 6 | 7 | The launch fills the well with light. At 17–18 seconds rain crosses the screen with no readable runoff or flare at touchdown. Catch it at the moving rim and the boots. |
| Animation | 6 | 5 | 5 | Scarf and feet hang vertically in the bank. Move the cloth with the rising air and carry momentum through the grip. |
| Physics | 5 | 5 | 6 | Each flight spends 4.5 seconds descending within 0.01 m/s of 2.60 m/s. Load the body in a turn and compress it under the actual touchdown speed. |
| Sound design | 6 | 6 | 6 | Portrait wind at 11–14 seconds has a left/right correlation of 0.994. Move gusts across the cloth and let the nearby lanterns through. |
| Immersion | 6 | 7 | 6 | A man walks under the incoming player at 16.6 seconds. Let pedestrians read the trajectory and make space. |
| Gameplay | 7 | 7 | 6 | A 0.63 second steer changes the path by 1.33 m at two seconds. The two unassisted returns finish about 1 cm apart. Give a deliberate input a second route. |
| Art direction | 8 | 8 | 8 | Gold, red and jade silhouettes hold together in the first turn. The location title and quest marker compete with them. Set distant labels aside during the view. |
| Performance | 5 | 5 | 5 | The wide flight peaks at 6.98 million submitted triangles. Isolate costly passes before reducing the detail of the close encounter. |
| Overall wow factor | 8 | 8 | 8 | Direct control after the reveal surprised all three reviewers. The four seconds after cresting have little to do. Put a flying decision there. |

## Measurements

The wide shot is 1440 × 900. The tall run uses the touch controls in a 402 × 874 CSS viewport and a 603 × 1311 recording. The latter includes manual steering and three downward swipes, so these are two control cases. The touch camera reaches [this overhead angle](tall-rise10.jpg). Both flights reach 264.11 m. First ground contact comes 10.48 and 10.53 simulated seconds after the first sample, at 100 HP each.

| Recorded interval | Frames | Median / p95 / peak ms | Intervals over 60 ms | Median draws | Median triangles |
|---|---:|---:|---:|---:|---:|
| Wide, first 11.2 seconds | 305 | 33.4 / 50.0 / 66.6 | 1 | 255 | 3,256,983 |
| Tall, first 11.2 seconds | 315 | 33.3 / 50.0 / 66.7 | 2 | 180 | 1,200,480 |
| Cable-car approach and cabin | 384 | 33.4 / 50.1 / 83.4 | 11 | 216 | 1,744,400 |

See [controller and camera samples](controls.csv) and [frame submissions](cost.csv). The gate interval ends before diagnostic holds. Recordings use a capped browser on a Mac, with capture costs included. Portrait is a touch emulation. These measurements cannot establish performance on a physical phone.

For the frame, compare the [runner and stretchers](https://www.classicumbrellas.com/blogs/news/parts-of-an-umbrella) and the [actual parts of a folding umbrella](https://www.umbrellaworkshop.com/umbrellas/parts-of-an-umbrella/). For the review of turn and braking response, see the [flight dynamics diagrams in Parachutist](https://axis.center/pdf/articles/Parachutist_2017_03_FlightDynamics.pdf). A person flying on this small an umbrella is a fantasy rule of the game.
