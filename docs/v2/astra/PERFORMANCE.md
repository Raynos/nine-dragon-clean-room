# Stack performance

The playable route starts at the Covered Road with the six districts unlocked. It walks to the clock and Through-Tower Station, goes through the hall and boards the monorail to West Market. From the fish stalls it takes the Eighteen Steps descent, visits the Taiping Ward clinic and continues through the valve floor and red main to Gauge Yard. The pilot supplies the game's ordinary movement, camera and action inputs. Loading, residents, rendering, weather, combat and collisions run in the production game.

The continuous story tests exercise quest progression and choice recovery. The timed route instead keeps the same unlocked free-roam world and measures movement, moving platforms and changes of elevation without waiting at every story scene.

## Reproduce

Build from the repository root, using a separate directory for each source revision.

```sh
stack_perf_dir=$(mktemp -d /tmp/nine-dragon-perf.XXXXXX)
pnpm exec vite build --config vite.config.ts --outDir "$stack_perf_dir"
pnpm exec vite preview --config vite.config.ts --outDir "$stack_perf_dir" --host 127.0.0.1 --port 47840
```

Run the two profiles sequentially. `CHROME_BIN` can select a different Chrome executable.

```sh
node tools/bench/run.mjs http://127.0.0.1:47840/ --stack --desktop --out /tmp/stack-webgpu.json
node tools/bench/run.mjs http://127.0.0.1:47840/ --stack --gl --out /tmp/stack-webgl2.json
```

The desktop profile uses 1440 × 900 at device pixel ratio 1. The portrait phone profile uses 402 × 874 at pixel ratio 2 and forces Three's WebGL2 backend. Chrome runs locally at normal CPU speed. Use `--w 874 --h 402` to measure landscape, `--laps 2` for a return and another circuit, `--profile` to attribute long frames to CPU call stacks, and `--passes` to sample the objects submitted in each camera layer. Run visual captures separately so screenshot readback stays outside the frame sample.

The logs distinguish browser animation callbacks from frames submitted by the game. Draw-call and triangle counters come from Three's renderer for each submitted frame. Draw CPU includes issuing rendering work. The upload counters count API calls. Heap snapshots come from Chrome. Three reports live geometry and texture counts and estimates their allocated bytes. The route logs planner calls separately so they can be matched to any benchmark-induced hitches.

The target is 60 FPS on desktop and 30 FPS, fewer than 250 draws and fewer than one million triangles on phone. The acceptance run also requires zero frames over 50 ms after loading. `--accept` makes the post-load gap and phone geometry budgets fail the command. Actual display presentation, GPU frame time, exact graphics memory and active clustered lights are unknown in this Chrome experiment. Phone-sized Chrome measures the fallback's behavior. The device review still needs a physical iPhone 17 Pro in Safari. [Graphics Maxx](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-19-astra-graphics-maxx-PLAN.md)

## Six-district run

The local production build was based on `a012c8d`. Both profiles reached Gauge Yard from the Covered Road with no downs. The desktop route covered 1,477 m and spent 34.7 simulation seconds aboard the monorail. The phone route covered 1,486 m and spent 37.6 simulation seconds aboard. Each traversed up to 29 loaded collision cells. Neither waited for collision to stream.

| | Desktop WebGPU | Portrait WebGL2 |
|---|---:|---:|
| Ready from navigation, unlocked save | 8.2 s | 26.8 s |
| Route duration | 330 s | 313 s |
| Frames submitted | 19,631 | 9,348 |
| Frame interval p50 / p95 / p99 | 16.6 / 20.7 / 23.2 ms | 33.3 / 37.6 / 40.7 ms |
| Frames over 50 ms / worst | 56 / 131.1 ms | 69 / 111.8 ms |
| Draw CPU p95 | 8.9 ms | 6.8 ms |
| Draw calls p95 / peak | 337 / 387 | 212 / 301 |
| Triangles p95 / peak | 2.30M / 2.76M | 0.985M / 1.39M |
| Three allocation estimate, start → finish | 923 → 954 MB | 629 → 638 MB |
| Chrome heap used, start → finish | 451 → 404 MB | 342 → 313 MB |
| Pipeline builds or GL links after startup | 1 | 1 |

The browser sessions shared the Mac with other graphics work. Frame gaps include that contention. Both profiles crossed the 50 ms threshold, and individual phone frames exceeded both geometry budgets. Three added 38 geometries and 16 textures on desktop, and 29 geometries and 12 textures on phone. This single traversal leaves the renderer's memory plateau unverified. A two-circuit rehearsal of the route completed on the physics controller in about 959 simulation seconds.

The early desktop camera-pass sample attributed about 475,000 triangles per frame to static kit meshes and 261,000 to instanced kit meshes in the main layer. Together their shadow and reflection layers added about 393,000. The draw chain accounted for roughly 1.1 s of the 3.2 s of CPU samples that lined up with long animation gaps. Game ticks accounted for about 0.55 s. The longest route planning call during either run was 13.3 ms. Both runs linked a program during the final Gauge Yard descent. The desktop recorded `renderPipeline_MeshPhysicalNodeMaterial_1042` at that point.

Use `--stack --desktop --passes --focus gauge` for the last descent by itself. That starts from the authentic V4 save point and warms the nearby residents before moving. Use the whole route with `--passes` to diagnose a shader that only links when a previously distant resident first appears. On the full route, the instrumented link came from a resident's cloth mesh in the main layer at eye position approximately [10.5, 191.8, 52.7]. The corresponding frame gap was 152.5 ms.

## Gauge Yard shader follow-up

Residents now share the cloth shader across particle sheet sizes. Each body supplies its own particle texture, normal-row offset and weave. Both full traversals on the later production snapshot based on `06b98aa5` completed with zero pipeline builds or GL links after startup. The worst frame on the Gauge Yard leg was 30.2 ms on WebGPU and 48.0 ms on WebGL2. The earlier comparable descent had reached 152.5 ms on instrumented WebGPU and 103.7 ms on portrait WebGL2.

The full reruns still counted 56 desktop and 69 phone frame gaps over 50 ms, primarily in the early districts. The later scene also reached 1.07M triangles at phone p95, compared with 0.985M on the older scene. The matched mirror-only comparison below isolates the graphics savings from changes to the city between these full traversals.

## Street batch uploads

The matching first four route legs from the Covered Road to the Station platform each covered 294.4 m. Reusing the unchanged prefix of visible instances took scheduled upload ranges from 66.0 MB to 46.9 MB, a 29% reduction. The draw CPU p95 was 9.7 ms on the original and 8.9 ms with the change. Frame interval p95 was 21.9 and 22.0 ms, with 32 and 35 frames over 50 ms. This proves lower batch upload volume. The frame timing samples leave the effect on hitches unresolved.

For this comparison use the same production build and tool command on each revision with `--stack --desktop --passes --legs 4`. Read `instanceBuffers` in the JSON. The count includes the byte ranges scheduled for transfer. Several changes before the same draw can be merged by the renderer.

The matched portrait WebGL2 approach used `--stack --gl --passes --legs 4`. The renderer's water plane already clips fully submerged static spans. Applying that test before submission reduced sampled static mirror triangles from 52,444 to 46,071 per frame. Peak total triangles fell from 1.525M to 1.469M and peak draws from 300 to 299. The main pass still exceeded the phone peak budgets.

## Navigation hitches

In the original full routes, 55 of the 56 desktop frame gaps and 55 of the 69 phone gaps above 50 ms overlapped a main-thread long task. The gaps recur at similar route times on both backends. The sampled desktop CPU trace spent about 360 ms inside quest navigation during the slow frames, in addition to render work. The benchmark's own pilot paths are instrumented separately.

Preserving the heap's tie order while moving each queued entry directly, and using the exact horizontal cost on level ground, reduced the median time for seven cross-district searches from 447.3 ms to 355.9 ms across 14 alternating runs. The returned waypoint coordinates and drops were byte-identical. The guide also reuses the first hidden corner when it just searched from the same position and goal.

On the matched 294 m portrait WebGL2 approach, normal quest navigation made 32 searches instead of 38 and used 1,430 ms of search time instead of 1,980 ms. The pilot's four searches totaled 5–6 ms on either build. Main-thread long tasks fell from 37 to 21, and drawn gaps above 50 ms fell from 37 to 31. Frame interval p99 fell from 85.4 to 77.9 ms. P95 stayed near 38 ms. Peak geometry and the remaining frame gaps still exceed the acceptance budgets.

## Combined verification

The optimized build from the matched navigation comparison completed the full 1,486 m route on both backends in about 313 seconds. Neither run waited for streaming, logged an application error, or built a shader pipeline after startup.

| | Desktop WebGPU | Portrait WebGL2 |
|---|---:|---:|
| Frame interval p50 / p95 / p99 | 16.6 / 21.8 / 23.9 ms | 33.3 / 37.7 / 40.6 ms |
| Frames over 50 ms / worst | 54 / 87.7 ms | 67 / 102.6 ms |
| Gauge Yard worst gap | 27.4 ms | 45.2 ms |
| Draw calls p95 / peak | 328 / 389 | 213 / 300 |
| Triangles p95 / peak | 2.44M / 2.88M | 1.067M / 1.533M |
| Three allocation estimate at finish | 999 MB | 661 MB |

The later cleanup that releases the instance-source cache when an entire part leaves the batch passed the focused batch and streaming tests. The full timings above use the immutable production artifact from before that cleanup.

## Phone static detail ranges

A frame-level capture at 1.483M triangles found 721,179 static triangles in the main pass. About 292,000 came from off-screen bins between the first and last visible bin of their mesh. On the phone, opaque static details can now submit a second index range when the largest gap contains at least 9,000 triangles. Both draws share the original vertex and index buffers and material. The padded frustum test uses the complete bounds of each triangle bin.

Two production artifacts from the same source snapshot, with the range split as the only difference, completed the same 294.4 m portrait WebGL2 route with `--stack --gl --passes --legs 4`.

| | One range | Optional second range |
|---|---:|---:|
| Triangles p95 / peak | 1.335M / 1.459M | 1.268M / 1.466M |
| Peak triangles after the first 0.5 s of the walk | 1.426M | 1.379M |
| Frames at or above one million triangles | 303 | 263 |
| Draw calls p95 / peak | 282 / 300 | 286 / 304 |
| Draw CPU p95 | 7.3 ms | 5.8 ms |
| Frame interval p95 / p99 | 39.5 / 74.3 ms | 39.1 / 73.9 ms |
| Submitted gaps over 50 ms | 31 | 31 |

The raw peak moved up during the launch transient. In a single Covered Road frame rendered both ways at the same camera pose, four splits eliminated 84,975 triangles and changed zero pixels at 804 × 1748. The triangle and draw budgets still fail on this route.

Both traversals had zero streaming waits and loaded up to 29 collision cells. The instrumented stream used 138–146 ms across 3,047 ticks, including about 6 ms across 24 collider installs. No measured streaming tick or install crossed 24 ms. Quest navigation used 1,428 ms over 36 searches in the baseline and accounted for most of the slow game ticks.

## Navigation distance reuse

The floor search now computes each visited node's distance to the goal once per search. It reuses the original full-precision value when a better route reaches the node and when the node leaves the queue. Across 14 alternating runs of seven cross-district searches, the median dropped from 211.9 ms to 182.8 ms and the waypoint coordinates and drops matched byte for byte. The additional scratch array occupies 1.28 MiB for the Stack's 168,369 sampled floor nodes.

On the matched 294.3 m portrait run, both builds made 42 navigation searches. Search time fell from 1,629 ms to 1,443 ms, and the longest search dropped from 54.1 ms to 48.7 ms. Chrome reported 18 main-thread long tasks in the baseline and three with the cache. Submitted frame p99 dropped from 75.7 to 71.1 ms, and the worst gap fell from 85.1 to 77.1 ms. Both runs had 37 submitted gaps over 50 ms, zero streaming waits and no late shader links.

## Repeated floor searches

The 294.2 m headless pilot made 32 long guidance searches from different starting nodes to the same goal. It used the shipped floor format and player controller. Replaying all 36 captured path requests across five alternating samples preserved every waypoint and drop. Median guidance time dropped from 1,808 ms to 1,195 ms. Searches crossing 50 ms numbered 2–32 per baseline sample and 0–1 per optimized sample. The full 1,485 m desktop pilot also completed all 15 legs with zero downs. Its 118 captured paths matched, with median guidance time falling from 4,115 ms to 2,763 ms.

The search reuses a typed priority queue with the same ordering on equal priorities. It records wall and edge penalties with the floor grid and keeps exact goal distances while guidance targets the same floor node. Bounded local and AI searches retain their own scratch storage and visit limits. The additional floor and goal arrays together take 1.44 MiB on the Stack, plus the queue's retained buffers.

| Matched 294 m portrait WebGL2 walk | Baseline | Optimized |
|---|---:|---:|
| Navigation searches | 36 | 42 |
| Total navigation search time | 1,196 ms | 1,022 ms |
| Mean time per search | 33.2 ms | 24.3 ms |
| Chrome main-thread long tasks after startup | 4 | 0 |
| Submitted frame interval p95 / p99 | 37.8 / 70.8 ms | 36.3 / 60.1 ms |
| Worst submitted gap | 76.7 ms | 65.8 ms |
| Submitted gaps over 50 ms | 33 | 37 |

Both browser runs completed with zero streaming waits, application errors or late shader links. The schedule differed slightly, producing six additional navigation queries in the optimized run. The CPU savings and lower p99 leave the frequency of missed phone frames unresolved.

To replay the exact paths without a renderer, run the following from the repository root. A leg count of zero drives the full six-district traversal.

```sh
git show 9c5cf789:src/ground/flat-nav.ts > /tmp/stack-nav-before.ts
node tools/bench/nav.mjs /tmp/stack-nav-phone.json /tmp/stack-nav-before.ts 4
node tools/bench/nav.mjs /tmp/stack-nav-desktop.json /tmp/stack-nav-before.ts 0 desktop
```

## Title from an ordinary save

The startup probe pressed New game and Continue, held the opening skip on a fresh game and timed movement of at least 0.7 m. These Chrome WebGPU ranges came from the matched local baseline and geometry candidate builds, using ordinary desktop and emulated touch input.

| Profile | Cold title / first movement | Warm title / first movement |
|---|---|---|
| Desktop | 6.8–9.1 s / 9.5–11.2 s | 7.2–8.8 s / 8.1–9.7 s |
| Phone-sized Chrome | 5.0–6.9 s / 7.3–9.4 s | 5.1–5.5 s / 5.8–6.3 s |

The startup trace found the main-thread shader and render work dominated readiness. Overlapping the opening fetch with renderer initialization and staging colliders during dressing failed to produce a repeatable improvement in reversed runs. That experiment was removed. The retained normal-matrix cache reduced the median time for 330,000 generated mesh vertices from 21.8 ms to 20.8 ms, with identical positions, normals, colors, face coordinates and indices.

## Voice delivery and title startup

The game fetches baked mouth tracks as JSON from a versioned directory. The packaged build carries the directory name and the existing dialogue timing data. A failed or stalled transfer gets one fresh HTTP request while the line is still wanted. A decoded voice becomes available as soon as it arrives, and its baked expression takes effect when the track arrives. Missing tracks keep the existing voice-derived mouth animation.

A production phone-tier run deliberately interrupted the first request for `you.whole-day.1`. The second request recovered all 28 keyframes and six word cues for the 3.622 s take and the matching audio was available. The shelf recorded zero failures for the restored line. All 1,586 shipped tracks match the source byte for byte. The focused audio and scene suite passed 1,658 tests.

Two local production builds from the same source snapshot at `a0c8558a` differed only in the voice delivery code. The eager voice module fell from 505,387 to 320,079 bytes, or from 130,005 to 107,503 bytes with matched gzip settings. The build replaced all 1,586 dynamic JavaScript track modules with 1,586 on-demand JSON files.

Both cold browser runs reached the title with 126 requests. Decoded JavaScript through title fell by 197,214 bytes, and transferred bytes fell by 25,851 bytes on both profiles. The cold results below include readiness, a click on Continue and at least 0.7 m of ordinary movement.

| Profile | Before cold title / movement | After cold title / movement | Before warm title / movement | After warm title / movement |
|---|---:|---:|---:|---:|
| Chrome desktop WebGPU, 1440×900 | 7.65 s / 9.01 s | 6.55 s / 7.78 s | 6.77 s / 7.86 s | 6.58 s / 7.65 s |
| Chrome phone-tier WebGL2, 402×874 | 10.17 s / 11.03 s | 6.24 s / 7.08 s | 5.17 s / 5.78 s | 5.47 s / 6.03 s |

Each profile has one cold and one warm sample per build on the same Mac in headless Chrome 157. The movement times include renderer and shader work. The byte and request counts are the direct delivery measurements. Repeat the timing comparison with the first Dead Drop checkpoint from the journey exporter, a fresh browser context for cold, and a fresh navigation in the same context for warm. Read `performance.now()` and resource timing at `nine-dragon:ready`, click Continue and sample when the Courier has moved 0.7 m. [Campaign save exporter](STABILITY.md)

## Opening and video capture

On one frozen production build, the first 32 seconds were run with an ordinary controller pilot. The recorded desktop pass additionally used the same 30 fps canvas stream, H.264 audio and video recorder, and 640 ms chunk transfers as the 1080p review recording. No screenshots were taken during these passes.

| Profile | Submitted frames | Interval p50 / p95 / p99 | Worst interval | Gaps over 50 ms |
|---|---:|---:|---:|---:|
| Desktop WebGPU, 1920×1080 | 1,924 | 16.7 / 17.7 / 18.9 ms | 22.8 ms | 0 |
| Same desktop with canvas recording | 1,883 | 16.7 / 19.9 / 21.0 ms | 194.6 ms | 8 |
| Portrait phone-tier WebGL2, 402×874, DPR 2 | 963 | 33.4 / 37.6 / 39.7 ms | 40.4 ms | 0 |

The same-build recorder reproduced the first large hitch near 7.1 seconds and seven 96–103 ms gaps about 3.44 seconds apart. Across the longer original recording, 68 of its 69 gaps over 50 ms were within 50 ms of an H.264 I-frame after aligning the audio clock and video presentation timestamps. The median distance was 10.7 ms. Its first 227 ms gap was the timing outlier, 125 ms from the nearest I-frame on that alignment. No post-start shader pipeline builds or WebGL2 links occurred in the three matched opening samples.

The profile found a separate 125–136 ms audio unlock task immediately after the title, before the submitted-frame sample. About 101–117 ms of the sampled time was self time in the browser’s audio context setup. The clean passes therefore cover the opening after audio initialization. The direct-control startup probe includes the New game click, audio setup, the held opening skip and 0.7 m of actual movement.

Two cold startup experiments preserved every warmup view and the final framebuffer size. Using a smaller drawing buffer behind the loading cover improved one pair and regressed the reverse pair on both backends. Submitting both existing mirror views before one shared WebGPU completion fence changed the two desktop title samples from 7.461–7.466 s to 7.330–7.575 s. Direct control took 9.442–9.547 s before and 9.492–9.724 s after. Both experiments were discarded. The renderer did the same warmups on the shipped path.

```bash
node tools/bench/opening.mjs http://127.0.0.1:47840/ /tmp/opening-desktop.json --profile
node tools/bench/opening.mjs http://127.0.0.1:47840/ /tmp/opening-recorded.json --record --profile
node tools/bench/opening.mjs http://127.0.0.1:47840/ /tmp/opening-phone.json --phone --profile
node tools/bench/opening.mjs http://127.0.0.1:47840/ /tmp/opening-new-game.json --boot
ffprobe -v error -select_streams v:0 -skip_frame nokey -show_entries frame=pts_time,pict_type -of csv=p=0 /tmp/opening-recorded.json.mp4
```

Set `PLAYWRIGHT_MODULE` when Playwright is installed outside the repository. The opening probe captures submitted frames, main-thread long tasks, any late shader builds, drawing-buffer dimensions and resource timing. `--boot --phone` uses the on-screen skip and the touch stick. To time Continue, pass an exported raw save as `OPENING_SAVE=/path/to/save.json` with `--boot`. Canvas recordings diagnose capture overhead. A physical device and independent display-frame capture are still needed for presentation and thermal limits.

## Cloth Way

A player walking the lane between the fish stair and the cuttings used to pass the middle of a working textile market almost alone. On the outbound walk the revised crowd puts nine and ten people within 18 metres at the two sampling points, up from one and zero. On the return it puts eight and nine within reach of the same points. The machines, counter work, shoppers and porter all run in this measurement.

| View and direction | Mean draw calls, earlier → revised | Mean triangles, earlier → revised | 95th percentile frame interval, ms |
|---|---:|---:|---:|
| Desktop out | 204 → 216 | 900,482 → 944,112 | 22.5 → 22.9 |
| Desktop back | 298 → 318 | 1,758,369 → 1,829,101 | 20.8 → 23.4 |
| Portrait out | 130 → 142 | 369,757 → 401,505 | 36.5 → 38.8 |
| Portrait back | 204 → 219 | 730,951 → 775,452 | 35.2 → 37.7 |

Reproduce with `node tools/bench/cloth.mjs <game-url> /tmp/cloth.json` and repeat with `--phone` and a different output file. As elsewhere, set PLAYWRIGHT_MODULE if Playwright lives outside the project. Both tiers used Chrome on the same Mac. Desktop ran WebGPU at 1440 × 900. Portrait used the touch interface, WebGL2 and 402 × 874. The game starts at Red Pole, moves the Courier to the foot of the lane and uses the walk key and camera turn. The HUD, camera spring and residents remain live. The measured section runs from z = 21 to 64 in both directions, with resident counts at 33 and 39. The turn and start fall outside the sample.

The earlier build used 6d923e7e with the same awning and soup board fixes as the revised build at 5f4fa7e3. Runs went in the order earlier desktop, revised desktop, revised portrait and earlier portrait. No measured interval exceeded 50 ms in these four runs. The return leg costs more because of what comes into view looking back towards the fish stalls. Retest this direction on a phone.

## The Square from eight angles

The second-floor kitchen, drain and loading gate have a separate comparison. Eight camera paths, two art versions and two viewports gave 2,048 intervals before the final soup board adjustment. Both production bundles shared the same gameplay, camera and light. The earlier version used the street art from 4e305ac8 with the new gate suppressed. The new version used the work around 60d8ec47. Each path warmed up for 18 frames, then ran for 64 intervals with the hero and HUD hidden and simulation held.

| Chrome WebGPU on Mac | Mean calls | Mean triangles | Mean of the eight path p95 intervals, ms |
|---|---:|---:|---:|
| 1320 × 780 | 271.64 → 272.71 | 1,910,691 → 1,963,892 | 19.23 → 18.39 |
| 402 × 874 | 168.82 → 169.86 | 681,858 → 702,266 | 37.99 → 37.34 |

The revised views submit about 3% more triangles at both sizes. At refresh-limited pacing a single pass cannot establish a speed gain. See the [counter comparison and the opening film](https://nine-dragon-field-notes.raynos.chatgpt.site/#counter) to judge the extra work.

## The story with sound

The [continuous phone journey](PHYSICS.md#phone-layout-with-sound-and-the-opposite-choices) used `7d270a06`, production entry `index-CEwpAe3v.js`. Chrome 157 ran WebGL2 with a 402×874 drawing buffer at scale one, phone settings, touch UI and the quest pilot. Each frame belongs to one location and one activity. The threshold counts a frame once if it reached 250 calls, one million triangles or both.

| Area | Frames | Interval p95 (ms) | Calls p95 | Triangles p95 | At threshold or above |
|---|---:|---:|---:|---:|---:|
| Dragon Gate Square | 10,597 | 37.0 | 231 | 1,052,382 | 748 |
| Through-Tower Station | 9,039 | 37.6 | 249 | 1,008,472 | 706 |
| West Market | 12,117 | 37.4 | 210 | 1,056,818 | 5,721 |
| Eighteen Steps | 4,312 | 37.4 | 216 | 872,090 | 198 |
| Taiping Ward | 4,820 | 37.2 | 202 | 844,017 | 19 |
| Dragon Vein | 13,484 | 37.2 | 176 | 745,926 | 6 |
| Whole journey | 54,369 | 37.3 | 219 | 1,039,979 | 7,398 |

The game averaged 30.0 frames per second here with 33.3 ms at the median and 39.2 ms at p99. Two intervals exceeded 50 ms. The longest was 274.6 ms at Red Mask. Peak counts across the trip were 310 calls and 1,648,588 triangles. West Market accounted for 77% of all frames above budget. That includes the after-story walk. This is a reason to reduce the cost of the market while keeping its stalls, cloth and residents in view. Physical phone performance remains open.

## Phone street detail

The portrait and landscape versions of the game can skip the back of an opaque fitting. For the small street pieces seen by the player alone, the renderer checks short runs of triangles against the camera. It rejects a back face only when every relevant component faces away from the eye. It also checks small groups of repeated parts, including the simplified houses drawn into puddles. The main and reflected cameras use separate groups.

**Check the image first.** The same six positions on the approach to the clock went through both orientations. At each position the browser rendered the packed detail, all its original triangles and then the packed detail again, with the game held on the same instant. The colour buffers matched exactly in all twelve comparisons. Each portrait frame was 804×1748 pixels. Landscape was 1748×804. The full reference submitted an extra 491,176–587,753 triangles in portrait and 320,071–557,550 in landscape relative to the second packed render. Both redraws reused the shadow. This test isolates the detail index. The previous game already omitted some hidden faces.

**Compare actual trips.** The earlier production bundle was `7d270a06`. The trial layered the four renderer files in `6d82c0de` onto `998fee5c`. The comparison ran sequentially in Chrome WebGL2 on the same Mac. Both trips reached the platform on the same 294.4 m path from the Covered Road. The two Cloth Way legs each used 205 frames out and 207 back with matching resident counts.

| Measure | Earlier | Trial |
|---|---:|---:|
| Approach, mean triangles | 724,998 | 591,588 |
| Approach, p95 triangles | 1,386,409 | 1,114,974 |
| Approach, p95 calls | 285 | 281 |
| At or above the phone geometry limits | 321 / 1,503 | 239 / 1,504 |
| Intervals over 50 ms | 32 | 31 |
| Draw CPU p95 | 6.5 ms | 7.1 ms |
| Interval p95 / p99 | 35.3 / 60.4 ms | 39.4 / 60.1 ms |
| Cloth Way out, mean calls / triangles | 141 / 396,870 | 134 / 362,602 |
| Cloth Way back, mean calls / triangles | 219 / 775,472 | 209 / 642,285 |

Looking back towards the fish stair now takes 17% fewer triangles. Neither Cloth Way pass recorded a gap over 50 ms. The approach still fails both limits. Some CPU cost moved into deciding what to draw, and normal quest navigation repeatedly held the game tick. Keep the CPU and frame results beside the geometry counts.

```sh
node tools/bench/detail.mjs http://127.0.0.1:47840/ /tmp/check-portrait
node tools/bench/detail.mjs http://127.0.0.1:47840/ /tmp/check-wide --landscape
node tools/bench/run.mjs http://127.0.0.1:47840/ --stack --gl --passes --legs 4 --out /tmp/approach.json
node tools/bench/cloth.mjs http://127.0.0.1:47840/ /tmp/cloth-return.json --phone
```

## The route below the platform

The repeated stall on the approach turned out to be the guide to Gauge Yard. On an unlocked save the objective is on a floor 60 m below the Square. When the player turned away from a marker, the guide sometimes searched the same levels four times in a second. The search remains exact. After the first route to a particular destination, the guide remembers the cost and direction of its last steps and can rejoin it from a new path. It discards that information when you change destinations. Enemy and pilot searches retain their original limits.

We ran the same four-leg command twice on port-local production builds with the revised phone renderer. Only the navigation logic changed. The timed candidate preceded the final scratch-array reuse and bounded-search compatibility adjustment in `b0af1535`. Both covered 294.4 metres in 1,504 frames and left 239 over the phone geometry limits.

| 402×874 at DPR 2, Chrome WebGL2 | Earlier | Reused route |
|---|---:|---:|
| Game route searches | 36 | 39 |
| Total search time | 855.9 ms | 336.5 ms |
| Searches over 24 ms | 32 | 1 |
| p99 interval | 60.1 ms | 42.8 ms |
| Intervals over 50 ms | 31 | 2 |
| Time for the pilot’s four routes | 3.6 ms | 4.4 ms |

A separate replay used the same 36 starts and targets. The route costs agreed with fresh searches to within 0.000000000001. Equal-cost paths sometimes produced different turns. The four limited pilot paths matched byte for byte. The cache allocates about 1.93 MiB of typed arrays on the first guide search, plus a list of explored floors. A new target still has a cold search cost. The [navigation checks](NAVIGATION.md) cover map pins, drops, gates and route changes.

## Another half hour in the city

Two 30-minute runs on the same Mac used Chrome 157, WebGL2 at 402×874, sound on, and the same choices for Han, Hawk and Open Gates. The second build includes the phone street detail and guidance changes. [The movement report](PHYSICS.md#a-second-open-gates-run) covers resets and the camera. The two playthroughs took different paths in combat. The first had one defeat and the second had four. The after-story walk was 923 m on the first run and 735 m on the second.

| Frame measure | `7d270a06` | `b0af1535` |
|---|---:|---:|
| At least 250 calls or one million triangles | 7,398 / 54,369 (13.6%) | 718 / 54,496 (1.3%) |
| Same limits in the first 800 s | 1,690 / 24,168 | 637 / 24,189 |
| Same limits during West Market visits | 5,721 / 12,117 | 66 / 11,715 |
| Same limits after the ending | 5,331 / 6,372 | 0 / 5,168 |
| Mean calls / triangles | 151 / 540,660 | 139 / 434,058 |
| West Market, mean calls / triangles | 176 / 810,998 | 164 / 621,840 |
| p95 calls / triangles | 219 / 1,039,979 | 208 / 840,378 |
| p99 frame interval | 39.2 ms | 40.0 ms |
| Intervals above 50 ms | 2 | 2 |

West Market is the biggest improvement. The Square and Station accounted for 630 of the remaining 718 misses. Both builds averaged 30 fps at this setting. The reduced geometry left frame pacing largely unchanged. These results cover desktop Chrome running the phone layout. The hardware phone test remains open.

Both pilots encountered a gap on the same few centimetres of pavement on the way to Seven, near (−87.22, 250.02, −43.95). The first gap was 165.9 ms and the second was 171.8 ms. Another browser was starting near the second gap. The other two gaps were at different points in the story, 274.6 ms in the Ward and 56.1 ms in Dragon Vein.

## Passing the monorail

From the street each carriage can draw its fixed body and four sliding doors in two calls. When the camera moves inside, the nearby walls, straps and doors become separate again so the lens can see the Courier. The train still uses its ordinary collision bodies. The touch controls test boarded, travelled, exited, waited for the returning train and got off again at the starting station in 85 seconds.

The two 294 m portrait WebGL2 approaches used the route cache. The second included the new Gauge Yard dial and the carriage change. The sampled view of all three carriages went from 24 calls to six for the body, sides, roof and doors. The separate inspection hatch was unchanged.

| Measure | Earlier | With grouped carriages |
|---|---:|---:|
| Calls at p95 | 281 | 263 |
| Calls at peak | 302 | 284 |
| At either limit | 239 / 1,504 | 221 / 1,506 |
| At or over one million triangles | 204 | 204 |
| Main thread draw time at p95 | 6.8 ms | 6.6 ms |
| Frame intervals above 50 ms | 2 | 5 |

The new approach built no shader pipelines during play. The remaining peaks include the façades in the main and reflected street views.

## Faces seen in the puddles

The phone now tests the view from below the water as well as the view from the street. Opaque street fixtures keep the faces needed by either view, in the original order. Each view can skip a different stretch at either end. The sun sees the whole building even when the camera turns away. The two views share one set of vertices. The intact index for shadows increased the browser’s index buffer counter by about 2 MB.

At six points on the walk from the Covered Road, both orientations showed three groups of reflected scenery in the test. We drew each frame again with the complete original geometry, then once more with the packed indices. No pixels changed in the twelve comparisons or their repeats. The full geometry submitted an extra 652,636–866,581 triangles in portrait and 433,371–821,146 in landscape.

| Same 294 m walk, 1,506 phone frames each | Grouped train | With reflected geometry packed |
|---|---:|---:|
| Mean triangles | 592,533 | 527,438 |
| p95 triangles | 1,116,597 | 994,504 |
| Frames at or over one million | 204 | 70 |
| Frames at or over 250 draws | 216 | 216 |
| Frames over either limit | 221 | 218 |
| Main thread draw time at p95 | 6.6 ms | 7.6 ms |
| p99 interval | 43.7 ms | 42.3 ms |
| Intervals above 50 ms | 5 | 2 |

These runs used the grouped train trial on `4713be6f` and the renderer trial on `ff84b584`. An intermediate trial on the earlier scene with both views packed gave the same 70 geometry misses and 218 combined misses, with 7.6 ms at p95 for drawing. The CPU spends more time deciding which geometry to send. The remaining problem on this walk is how often the renderer has to issue separate draws.

## Seven’s corner

At the second mission the power drops as the Courier takes the turn to the tea hatch. Two earlier uninterrupted phone simulations with audio both stalled here, for 165.9 and 171.8 ms. In a third run on `b0af1535`, the frame interval hit 165.8 ms at (−87.17, 250.02, −43.88). Chrome reported a 141 ms task. Of the 338 samples during it, 313 were in the light bake and 297 in daylight.

The circuit now keeps 309,120 bytes of daylight for the affected street. Switching the 165 lamps restores the same light and adds the lamps again. Moving the field, changing the sun or rebuilding the walls invalidates it. No extra pass runs each frame.

| Feed 08 | Recompute daylight | Reuse daylight | Different light, direction or sky entries |
|---|---:|---:|---:|
| Off | 117.4 ms | 14.9 ms | 0 |
| Stalls only | 98.7 ms | 4.8 ms | 0 |
| Flats only | 106.5 ms | 5.4 ms | 0 |
| Restored | 104.5 ms | 5.4 ms | 0 |

The table times a synchronous A/B on the production 109 × 74 × 96 field. The first switch changed 14,239 light values and restoring power returned all of them to their starting values. The separate continuous replay from the opening through the kitchen and rooftop ambush had a **51.0 ms** interval at the same turn (−87.19, 250.02, −43.91), with no long task reported after the profiler started. This remains above a single 30 fps interval. The profiler itself paused both runs at the roof before the turn. These are 402 × 874 Chrome WebGL2 runs on the Mac with the phone settings. The second run includes the reflection work above.

## Above the Switch House

At the busiest corner of Covered Road the phone could submit every handle, grille, shutter and cable in the basement, through the street. The Switch House now projects each moving piece onto the actual floor slabs between the eye and the machine. It stays in view unless **one whole slab** covers every corner. Gaps, grates and stairs remain open. The physics, moving parts and sound still run.

On the roofs the opposite problem was the number of variations. There were one to six examples of many kinds of flat. On the phone those few flats now join the existing street detail. Hundreds of distant flats still share instances. A two-sided wall test checks the window transforms, colours, seed values, triangle count and the openings the generator leaves for stairs.

| 294 m from Covered Road to the train, Chrome WebGL2, phone tier | Before | Flats together | Flats and deck check |
|---|---:|---:|---:|
| Frames | 1,504 | 1,504 | 1,506 |
| Draw calls p95 | 263 | 255 | 247 |
| Triangles p95 | 993,303 | 992,257 | 990,686 |
| Frames at or over 250 calls | 214 | 152 | 39 |
| Frames at or over 1M triangles | 70 | 69 | 68 |
| Either threshold | 216 | 167 | 92 |
| Draw CPU p95 | 7.6 ms | 7.6 ms | 7.2 ms |
| Intervals over 50 ms | 1 | 1 | 2 |

The first column is the lighting trial that became `e9535412`, the second includes `40b239ef`, the last adds the deck test. In all three runs the instrumented browser counted each object at 800 ms intervals. The p95 count fits both limits in the third run. Individual frames still reached 268 calls and 1.10M triangles. Chrome on a Mac cannot settle performance on an actual handset.

The [image check](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/bench/detail.mjs) submitted 2–9 covered parts again along with the complete street indices. At each of six positions, both portrait and landscape at DPR 2 matched the reference and repeat exactly. These 12 comparisons exercise the floor check and index selection. The rooftop packing uses the same path in both submissions.

## Desktop with sound

The [continuous desktop route](PHYSICS.md#1440--900-desktop-with-sound) at `d6fba8e6` used 1440 × 900 WebGPU in Chrome 157 on a Mac. The entry was `index-CofGmCAl.js`. All 1,002 audio samples were running, with 484 samples of speech. After launch it took 8.07 s to hand control to the driver. Some local tests and builds ran concurrently.

| Frames sampled | Count | p95 interval | p99 interval | p95 draws | p95 triangles |
|---|---:|---:|---:|---:|---:|
| Whole run | 108,859 | 21.8 ms | 23.8 ms | 321 | 2,859,525 |
| Street | 38,067 | 21.8 ms | 23.8 ms | 325 | 2,927,731 |
| Fight | 21,226 | 22.4 ms | 24.2 ms | 314 | 2,076,884 |
| Film | 35,415 | 21.8 ms | 23.7 ms | 306 | 2,299,227 |
| Ride | 4,384 | 20.2 ms | 22.1 ms | 315 | 2,374,503 |

The median interval was 16.6 ms. The longest was 44.8 ms at 256.98 s in Dragon Gate Square. No sampled interval exceeded 50 ms. Peak workload was 391 draws and 3,347,463 triangles. Geometry count rose from 1,174 to 1,451 during the visit to six districts. Browser heap rose from 1,065 MB to 1,112 MB and peaked at 1,133 MB. These are browser callback intervals and renderer counts. Display presentation, isolated GPU time and console performance remain unmeasured.

## Pursuit with sound in portrait

The [Pursue Ma run](PHYSICS.md#pursue-ma-in-portrait) on `d127cc40` used WebGL2 on desktop Chrome 157 with a 402 × 874 phone viewport, 30 Hz cap and sound. It drew 54,434 frames in 1,814.38 s. The audio context was running in all 1,004 polls, including 481 with speech. The browser took 6.68 s to reach the pilot. This leaves power, thermal behaviour, memory pressure and actual touch play on a physical phone untested.

| View | Frames | p95 interval | p99 interval | p95 draws | p95 triangles | Outside either target |
|---|---:|---:|---:|---:|---:|---:|
| Overall | 54,434 | 37.3 ms | 39.2 ms | 194 | 759,719 | 353 |
| Street | 18,177 | 37.4 ms | 39.4 ms | 194 | 772,008 | 30 |
| Fight | 11,519 | 37.4 ms | 39.1 ms | 204 | 663,906 | 169 |
| Film | 17,711 | 37.3 ms | 39.1 ms | 188 | 599,460 | 153 |
| Talk | 4,714 | 36.9 ms | 38.7 ms | 136 | 363,467 | 0 |
| Ride | 2,286 | 37.4 ms | 39.5 ms | 220 | 680,515 | 1 |
| Pause | 27 | 36.6 ms | 38.7 ms | 182 | 719,473 | 0 |

The median interval was 33.3 ms. Two frames exceeded 50 ms. The longest was 54.1 ms when approaching Seven’s stall. A total of 333 frames reached 250 draws, 241 reached one million triangles, and 353 reached one or both limits (0.65%). Dragon Gate Square accounts for 188, Through-Tower Station for 163 and Eighteen Steps for two. The station had both peaks, 284 draws on the yard stair and 1,219,102 triangles on the loading roof. These hotspots remain open. The other phone runs took a different route with different encounter timing.
