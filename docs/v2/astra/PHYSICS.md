# Continuous physics journey

## December 20, 2026 run

The frozen `877c3f25` production build, entry `index-BXj21Di3.js`, ran in Chrome 157 with desktop WebGPU at 1280×720. The Courier spared Han and Hawk, pursued Ma and finished Forty Thousand at 1,589.5 seconds. He left the last train and walked another 920 m around the West Market approaches. The pass finished with 1,801.6 simulated seconds, 1,813.1 elapsed seconds, 108,753 rendered frames and zero page errors.

| Probe | Contact frames | Episodes lasting at least 0.2 s |
|---|---:|---:|
| Courier capsule against fixed world or moving platforms | 0 | 0 |
| Courier capsule against foe capsules | 1,671 | 9 |
| Lens against fixed world or retained platform geometry | 0 | 0 |
| Lens against cut-away train geometry | 84 | 2 |
| Lens against train bench movement envelopes | 9 | 0 |

The foe contact total includes 1,396 film frames. The longest run lasted 22.5 s during Hawk’s verdict, where the scene hides the combat model and places its own actors. The longest foe-capsule contacts outside films were 0.55 s in the Red Mask fight and Gauge Yard. The two sustained cutaway contacts were 0.23 s during the moving-train fight and 0.22 s when boarding the last train.

The trace logged 16 requested-stick pauses lasting at least 0.2 s. The longest ten began within 34 ms of combat ending. The Red Mask finish held movement for 2.0 simulated seconds, with no world intersection or rescue. The ten pilot `lost` reports were all during the final escape, after 58.6–67.8 m of sampled movement in the preceding roughly 11 seconds. The route progressed to the broadcast without a recovery or change to the driver. Two rendered-frame gaps exceeded 200 ms, peaking at 240.1 ms.

Both Gauge Yard defeats returned the Courier to grounded positions at the copier checkpoint, 6.35 m and 3.25 m from their defeat locations. The same objective stayed active through both retries and completed. The largest sampled airborne descent was 4.77 m in Tower Yard. The focused physics, safety, train art and broadcast-lens tests passed 35/35.

## Phone layout with sound and the opposite choices

On `7d270a06`, Chrome 157 on a Mac ran the 402×874 WebGL2 phone tier from the opening through Open Gates. The Courier finished Han and Hawk. After one defeat and a return to the fight, the last broadcast finished at 26 minutes 28 seconds of game time. The pilot continued another 922.58 m on foot. The full sample covers 54,369 frames, 1,800.4 seconds of game time and 1,812.5 seconds elapsed. There were no page errors. The mixer was running in all 1,003 audio samples, including 482 with speech and 199 with music. A listener still needs to judge the mix. A human timing run includes decisions, getting lost and choosing where to stop.

| Probe | Frames |
|---|---:|
| Courier against fixed world or platforms | 0 |
| Courier against enemies | 149 |
| Lens against world, retained platforms, veil or shell | 0 |
| Lens crossing cut-away train geometry | 59 |
| Lens against bench movement envelope | 1 |
| Moving with the Courier hidden, outside film and combat | 31 |

Two close camera incidents lasted at least 0.2 seconds. One followed the fight beside the copier at Gauge Yard (0.60 s at 31.65, 190.02, 63.37). The other occurred on the way to the clinic (0.23 s at 54.41, 230.03, 40.89). In the yard the lens stayed at the bow’s 1.56 m first-person anchor and then eased back. The journey now records the actual bow weight and reports hidden frames both with and without it. The Ward fitting forced the lens forward and the camera was slow to recover. A controller replay through the same colliders in `de4e2a30` reduced the hidden interval from seven frames to three (0.10 s at 30 Hz). The new 30 and 60 Hz regressions check lens clearance, steering and visibility as the camera pulls back. The largest drop was 4.81 m on the walk to Pang. Twenty pauses with directional input lasted at least 0.2 s. The longest began 67 ms after the Red Mask fight.

Nine of ten escape navigation warnings came after travelling 56–67 m in the previous eleven seconds. The last one came after travelling just 0.95 m, waiting for the train. This led to the [live door and arrival check](CONTROLS.md#the-last-train). The [render profile](PERFORMANCE.md#the-story-with-sound) identifies the expensive part of the route.

## A second Open Gates run

On `b0af1535`, Chrome 157 played the same choices again on the 402×874 WebGL2 phone setting on a Mac. The Courier went down four times, broadcast the order at 27 minutes 11 seconds, then walked another 735 m. The audio context ran in all 1,005 samples, including 490 with speech and 197 with music. The run covered 54,496 frames in 1,800.95 seconds of play and 1,816.55 seconds elapsed, with no page errors. See [the frame costs](PERFORMANCE.md#another-half-hour-in-the-city).

The capsule cleared the fixed world and platforms on every frame. There were 194 enemy contacts. The camera cleared the fixed world, retained platforms and shell. It crossed cut-away train geometry for 67 frames, a bench envelope twice and a fabric volume once, during the fight at Han’s shutter (1,466.92 s). The last contact warrants a look at the fabric from above the attackers.

The camera hid the moving Courier for 31 frames. The bow was still returning from first person in 22 of them. Three were at the Ward turn, down from seven on the first run. No continuous interval without the bow lasted 0.2 s. The longest of 17 directional pauses lasted 2.12 s, beginning 33 ms after combat.

All nine pilot warnings were on the evacuation route. The Courier had covered 56–67 m before each report. The pilot compared the distance to a new destination with its best distance to the previous switch. In `e0467c0e` it starts a new comparison as the activity instruction changes. A regression follows the evacuation from the release to the families, then withholds movement for 13 seconds to check that a real stop still reports the Ward instruction. The measurements above predate that change.

## Above the fight in West Market

The camera contact at 1,466.917 seconds was with the silk bolt at x = −88, z = 68.72. The Courier was planted at (−87.613, 250.736, 65.929), halfway through a draw cut. A raised shoulder left a few millimetres of space below the canopy. The camera treated any stop closer than a centimetre as a piece of cloth the lens was already inside. That let the arm extend through the bolt.

On the same physical street with the same yaw and pitch, the old probe wanted to rise to 258.895 m. The new test sweeps the shoulder through 31 heights in 1 mm steps. At each height it checks both the predicted view and the moving lens. Both stay below 253.947 m with their lens volumes clear. The escape rule now checks for an actual overlap. The [regression](../../../tests/stack-camera.test.ts) reproduces the geometry of the fight. A new uninterrupted phone run can still expose other camera angles.

## 1440 × 900 desktop with sound

Chrome 157 ran WebGPU from a clean save on `d6fba8e6`. The pilot spared Han and Hawk, pursued Ma and broadcast the order at the end of Forty Thousand. The ending appeared after 1,574.37 game seconds. The pilot got off at West Market, then repeatedly walked between the fork and platform for 983.05 m of accumulated travel. The run took 1,801.30 s in game and 1,814.27 s on the wall clock. Two defeats, no page errors and no rescue.

| Probe | Frames | Episodes ≥ 0.2 game seconds |
|---|---:|---:|
| Capsule in fixed world or moving platform | 0 | 0 |
| Capsule against foe | 246 | 6 |
| Lens in fixed world, retained platform or shell | 0 | 0 |
| Lens in a cut-away train part | 202 | 6 |
| Lens in a seat movement envelope | 119 | 4 |
| Lens in a camera-only obstacle | 50 | 2 |
| Moving with the Courier hidden, without bow | 232 | 2 |

The two camera-only contacts occurred on Eighteen Steps. Both lasted 0.25 game seconds. The first began at 776.017 s near the empty flat (50.332, 230.030, 77.042). The second began at 1,431.417 s during the escape (−28.919, 241.061, 74.615). The longest walking intervals with the Courier hidden and no bow lasted 0.43 s approaching the clinic and 0.28 s in Gate Hall. The separate [rendering record](PERFORMANCE.md#desktop-with-sound) includes all the slow frames.

All five pilot warnings came on the last mission. In the sample before each warning the player had covered 58–67 m. The guide treated the floor above a newly opened vent as a long walk and carried old distances across changes of destination. See the [follow-up with a fresh guide at each turn](NAVIGATION.md#the-chase-out-of-gauge-yard). This log preserves the earlier behaviour.

### Beneath the shelves on Eighteen Steps

The camera could start its sweep with the outside of its clearance sphere touching a shelf. That let the centre travel through the shelf. The same failure occurred at the rolling shutter on the escape. In `d127cc40` the camera keeps a smaller protected centre, slides the shoulder inwards and can drop below a low fitting. The Courier stays in frame for the portrait walk through the clinic at both 30 and 60 Hz.

I replayed four short turns with the recorded feet, yaw and pitch. Each turn ran at three aspect ratios and three offsets along Z (0, +2.8 and −3.5 cm). The empty flat used a 50 cm combat rise. The table counts samples where the updated camera touched a camera-only obstacle, using a 4.5 cm sphere. These are controlled replays without shake.

| Turn | Samples | Before | After |
|---|---:|---:|---:|
| Empty flat | 612 | 147 | 0 |
| Rolling shutter | 927 | 166 | 0 |
| Clinic | 729 | 0 | 0 |
| Gate Hall | 666 | 0 | 0 |

The camera also hid the Courier less often, from 681 to 228 of the 2,934 samples. Gate Hall still has a tight turn with 17 consecutive hidden samples in the worst offset. Three new checks in [the camera suite](../../../tests/stack-camera.test.ts) fail on the old camera. All 18 checks pass with the fix.

## Under the stairs

At Gate Hall the stair rises over the Courier’s shoulder. A downward view used to send the lens straight into the underside of the steps. On open ground beside the boiler yard the green cabinet caught the camera as the player turned. In `68d4005e` the shoulder drops when the player looks down under a low ceiling. In `a1093324` the camera checks for obstacles one body width beyond the right shoulder in landscape. The camera eases sideways at up to 3.15 m/s. An immediate collision still takes priority. The player keeps control of the direction of travel.

![The Courier stays visible as the lens draws away from the green cabinet.](photos/boiler-yard.webp)

### What changed on the recorded turns

I replayed the four turns above against the same street geometry, swapping only the camera code from `98319a50` to `a1093324`. The table counts samples where the lens came close enough for the game to hide the Courier. The counts include the initial extension of the spring.

| Turn | Samples | Earlier | Revised | Longest hidden stretch after |
|---|---:|---:|---:|---:|
| Empty flat | 612 | 59 | 21 | 2 |
| Rolling shutter | 927 | 49 | 27 | 3 |
| Clinic | 729 | 18 | 18 | 2 |
| Gate Hall | 666 | 102 | 15 | 2 |
| Total | 2,934 | 228 | 81 | 3 |

At Gate Hall the longest stretch fell from 17 consecutive samples to two. Neither version put the centre of the lens within 4.5 cm of a camera-only obstacle on these turns. The [walking tests](../../../tests/stack-camera.test.ts) repeat both approaches at 30 and 60 Hz, on three screen shapes and at three body offsets. The [post test](../../../tests/camera.test.ts) checks how quickly the shoulder moves and returns.

### Check against the rest of the chapter

For a separate check I fed both cameras the same recorded feet, yaw, pitch and frame times. I opened the five district gates in the replay fixture so later footsteps could pass through. I skipped films, dialogue, rides, pauses, hit stop and frame gaps over 200 ms. I held movement input, omitted shake and let the spring settle after each gap. For landscape I projected a second phone trace at 844 × 390. These are controlled motion samples using the station fixtures at rest. Live fights, train positions and the timing of a player's turns can differ.

| View | Samples | Earlier hidden | Revised hidden | Longest stretch before → after |
|---|---:|---:|---:|---:|
| Desktop, 16∶10 | 55,650 | 267 | 65 | 31 → 13 |
| Phone, portrait | 27,684 | 31 | 31 | 9 → 9 |
| Phone, landscape | 27,848 | 298 | 79 | 25 → 10 |

The lens itself stayed clear in all three replays. A separate straight ray from 1.45 m above the feet to the lens still crossed scenery in 31 desktop and five landscape samples on both versions. Two turns to try by hand are the Station rail and the narrow Vein passage. Listen for footsteps and check whether the nearest enemy or exit gets lost when the camera pulls in.

### Shop and window roofs

The 79 projecting shop hoods now share their width and mount with the camera. The same high turn crossed the lower lip 2,978 times in 27,735 samples before `9d49db92` and zero times after. The rest house had a second residential balcony drawn across its ground-floor windows. The flats now start one floor above the counter. One window roof yielded to the stair clearance rule. The other 94 have room for the shoulder under their frames. The window test sampled 39 standing positions, both turns, three screen shapes and 43 frames per turn. None of the 10,062 views crossed the sloping sheet or hid the Courier after the spring settled. Some roofs are well above a walkable floor. The sample covers the accessible approaches.

## Pursue Ma in portrait

On a clean `d127cc40` build in Chrome 157 at 402 × 874 with sound, the pilot spared Han and Hawk, pursued Ma, made the broadcast and finished the story at 1,601.27 game seconds. Three defeats. After the last train the Courier walked another 866.35 m around West Market. The run covered 1,801.20 game seconds and 1,814.38 elapsed seconds. There were no browser errors or rescues.

The 54,434 samples contained **zero** contacts between the camera and the fixed world, moving platforms, uncut shells or camera-only obstacles. The Courier cleared both the fixed world and the platforms. Other flags included 335 overlaps with opponents, seven camera cutaway samples and 120 samples in the seat movement envelope, nearly all during the train film. A 0.3 s turn in West Market accounts for the longest movement with the Courier hidden. The body was hidden in ten moving samples with the bow and ten without it.

The only navigation warning was at the 9:40. It followed a wait on the correct mark, then 3.44 m of movement onto the train. There were no warnings during the pursuit or escape. [The station follow-up](NAVIGATION.md#wait-for-the-last-door-at-through-tower-station) also tests an approach without extra steering. See [frame timings for this route](PERFORMANCE.md#pursuit-with-sound-in-portrait).

## Reproduce

Build and serve one production snapshot. The browser tool uses the game’s Stranger pilot from the opening frame. The driver supplies ordinary movement axes, the same action inputs as the game, and its usual camera controls. The journey lets dialogue lines finish, steers explicitly at boarding and broadcast prompts, and continues by train and on foot after the ending if it reaches the credits before 30 minutes. It runs until both the browser and the game clock have advanced by 1,800 seconds and the main story is complete.

```bash
pnpm exec vite build --config vite.config.ts --bypass-lock --outDir /tmp/nd-physics-production
pnpm exec vite preview --config vite.config.ts --bypass-lock --outDir /tmp/nd-physics-production --host 127.0.0.1 --port 47863 --strictPort
```

In another shell, use a Playwright installation with Chrome. Set `PLAYWRIGHT_MODULE` to the installation path when Playwright is outside the repository. Use an empty output directory per run. The default new run uses 1440×900. Set `PHYSICS_OTHER=1` to drive the opposite choices. Set `PHYSICS_AUDIO=1` to unlock the mixer and report any suspension during play. The phone switch selects the 402×874 WebGL2 touch layout on this computer. Add `PHYSICS_LANDSCAPE=1` for 874×402. The driver exercises the controller in both runs. Touch gestures and phone hardware need separate checks.

```bash
PHYSICS_AUDIO=1 node tools/playtest/physics-journey.mjs http://127.0.0.1:47863/ /tmp/nd-physics-route
PHYSICS_AUDIO=1 PHYSICS_PHONE=1 PHYSICS_OTHER=1 node tools/playtest/physics-journey.mjs \
  http://127.0.0.1:47863/ /tmp/nd-physics-phone
node tools/playtest/physics-journey-report.mjs /tmp/nd-physics-phone > /tmp/nd-physics-phone.json
node tools/playtest/physics-journey-report.mjs /tmp/nd-physics-route > /tmp/nd-physics-report.json
pnpm test tests/stack-rail-art.test.ts tests/chapter/broadcast-lens.test.ts \
  tests/physics.test.ts tests/never-stuck.test.ts --maxWorkers=1
```

## Reading the evidence

- New captures record the browser, backend, viewport, bundle and choices in `environment.json`. The report breaks down render callback intervals, draw calls, submitted triangles and buffer size by district and activity. The most expensive frames include the eye and feet for inspection. The phone target requires **both** fewer than 250 draws and fewer than one million triangles per frame. The two failure counts overlap. Callback intervals include the diagnostic probes and are distinct from display timing and GPU time.
- Sound, heap size and live geometry and texture counts are sampled with each progress update. A running audio context with active voices checks playback scheduling. Listen for poor mix, missing endings and false mouth movements on a separate pass. The heap is an approximate browser counter and excludes graphics memory.
- The lens check separately flags cloth and shutter volumes and fixed camera stops. A hidden Courier counts only while the driver is trying to walk on level ground outside combat, dialogue, films and rides.

- Each rendered frame records the feet, the selected lens, action state and physics queries. The body check narrows the Courier’s actual capsule by 4 cm and lifts it by 6 cm, matching the safe-ground clearance test. Fixed world, moving platforms and foe capsules have independent counts. These are collider contacts. The test samples the player’s capsule and the selected lens, while authored meshes, cloth and the residents’ visual poses need visual inspection.
- The selected lens is probed after the train art has updated. A 4.5 cm lens probe reports static solids, ordinary platform solids, train walls or partitions culled in that car’s draw call, and the cabin bench movement envelopes separately. The platform query uses the physics pose while the picture interpolates the moving cars. Contact at a cut-away collider and an opaque wall in the rendered frame are distinct observations.
- Directional stalls count grounded movement requests with less than 0.18 m/s of actual displacement. Sustained episodes are listed from 0.2 seconds with positions and objective context. The pilot’s `lost` reports are kept separately with its displacement over the preceding ticks. A long frame gap can widen a wall-clock episode without an equivalent pause in simulation.
- The airborne report measures descent from the last grounded point to the lowest sampled point before landing. It includes the movement states along the way. The death and safe-recovery checks are also exercised directly in the focused tests.
