# Phone startup and opening memory

Baseline `b9a0cfb7` and the phone streaming build at `6dcf8827` were measured as production builds on the same Mac with Chrome 157. The portrait viewport was 402 × 874 at DPR 3, with the phone renderer drawing at 804 × 1748. The throttled landscape viewport was 874 × 402 at DPR 3, with 4× CPU slowdown and an 80 ms, 10 Mb/s download, 3 Mb/s upload link. The localhost server served uncompressed files. These browser profiles do not reproduce an iPhone or Android memory limit.

Each cold run opened a new page in a fresh browser, tapped New game, played Arrival through all nine shots, and moved at least 0.7 m using the touch stick. The harness saved, reloaded the same tab, tapped Continue, and measured movement again. The initial menu is timed as soon as the game is ready, before automation taps. Cold first movement includes the roughly 30-second film.

## Local portrait

| Chrome WebGPU | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 5.54 s | 3.54 s |
| Cold first touch movement | 36.65 s | 34.68 s |
| Cold resource transfers before menu, main page | 12.11 MiB | 9.99 MiB |
| Cold peak JavaScript heap used | 727 MiB | 328 MiB |
| Cold peak JavaScript backing storage | 436 MiB | 266 MiB |
| Cold peak renderer RSS | 2,226 MiB | 1,449 MiB |
| Cold peak GPU-process RSS | 671 MiB | 476 MiB |
| CPU scene geometry at first movement | 279 MiB | 119 MiB |
| Three GPU allocation estimate at first movement | 684 MiB | 309 MiB |
| Longest frame gap during the film | 41 ms | 47 ms |

The streaming build's WebGPU refresh reached the menu in 3.40 s and first movement in 4.45 s. Renderer RSS briefly reached 1,874 MiB. This sample did not include a baseline WebGPU refresh.

| Chrome WebGL2 | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 6.26 s | 3.86 s |
| Refresh menu ready | 5.78 s | 3.59 s |
| Cold first touch movement | 37.31 s | 35.24 s |
| Refresh first touch movement | 6.80 s | 4.59 s |
| Cold peak renderer RSS | 2,323 MiB | 1,581 MiB |
| Refresh peak renderer RSS | 3,644 MiB | 1,746 MiB |
| Cold peak GPU-process RSS | 665 MiB | 372 MiB |
| Refresh peak GPU-process RSS | 677 MiB | 380 MiB |

The local WebGL2 streaming run confirmed that the audio engine played all four lines. A separate saved Station start delayed the matching combat model for 1.8 seconds and verified that the awake foe drew its fallback throughout the delay, then used its rig. Station, Eighteen Steps and Ward acquired their detailed scenery on approach. An unlocked Dragon Vein save booted with its detailed scenery already present.

## Throttled landscape

| Chrome WebGL2 | Baseline | Phone streaming |
|---|---:|---:|
| Cold menu ready | 30.47 s | 19.04 s |
| Refresh menu ready | 17.55 s | 11.88 s |
| Cold first touch movement | 63.64 s | 51.95 s |
| Refresh first touch movement | 20.33 s | 15.50 s |
| Cold resource transfers before menu, main page | 12.58 MiB | 9.99 MiB |
| Cold peak renderer RSS | 2,145 MiB | 1,396 MiB |
| Refresh peak renderer RSS | 3,439 MiB | 1,701 MiB |
| Cold peak GPU-process RSS | 653 MiB | 378 MiB |
| Refresh peak GPU-process RSS | 670 MiB | 383 MiB |
| Longest frame gap during the film | 137 ms | 165 ms |

The throttled build played all four voice lines and completed both movement checks. The longer worst frame gap remains a regression in this sample. Playwright WebKit timed out at browser launch before loading a page with either the newly installed 27.2 build or the cached executable.

## Follow-up measurements

The build at `b7a3cd4e` uses the same landscape throttle and benchmarks the same opening and saved refresh. It prepares the people in the first street, reads the smaller Courier and Square head packs, and reduces temporary geometry and lighting work.

| Throttled Chrome WebGL2 | Baseline | Follow-up |
|---|---:|---:|
| Cold menu ready | 30.47 s | 17.52 s |
| Refresh menu ready | 17.55 s | 9.70 s |
| Cold first touch movement | 63.64 s | 50.35 s |
| Refresh first touch movement | 20.33 s | 12.91 s |
| Cold peak renderer RSS | 2,145 MiB | 1,245 MiB |
| Refresh peak renderer RSS | 3,439 MiB | 1,550 MiB |
| Cold peak GPU-process RSS | 653 MiB | 373 MiB |
| Refresh peak GPU-process RSS | 670 MiB | 374 MiB |
| CPU scene geometry at first movement | 276 MiB | 99 MiB |
| Estimated GPU allocations at first movement | 681 MiB | 287 MiB |

The follow-up's cold JavaScript heap peaked at 191 MiB and its backing storage at 212 MiB. Refresh peaked at 318 MiB and 261 MiB respectively. For the first 0.8 s after refresh the browser still reported 212 MiB of backing storage, then it briefly rose to 261 MiB before dropping to 208 MiB by the movement check. The four largest static kit meshes occupied 35.4 MiB in total. Three attributed 85 MiB to geometry, 199 MiB to textures, and 3 MiB to programs and uniform buffers. The end-of-run resource timing includes the main page and active workers. Exited workers and their requests can be absent from those totals.

The build at `e211b9e8` also releases finished crowd jobs and removes 24 MiB of depth attachments from the fixed phone Stack shadow and height passes. Readbacks of the three colour maps and the cloth map matched the previous depth-backed versions byte for byte on both backends. A single local WebGPU portrait run reached the menu in 2.70 s, played all four lines across nine shots, accepted touch movement, and ended at a 277 MiB Three allocation estimate. The renderer and GPU-process peaks in that run were 1,360 MiB and 472 MiB. Chrome already held 268 MiB of renderer RSS before navigation in the throttled landscape run.

The first scene used to order eight fighters on its opening frame. The build at `2881f511` ordered one visible fighter. The worker pulled the 127 KiB Cleaver head file during the film instead of the 949 KiB remainder of the cast. Both portrait runs below completed all nine shots and confirmed playback of all four authored lines. The S24-size and iPhone-13-size profiles vary the simulated viewport only. The desktop browser handles the rendering and process memory in both profiles.

| Portrait CSS viewport, DPR 3 | 360 × 780, throttled WebGL2 | 390 × 844, local WebGPU |
|---|---:|---:|
| Cold menu ready | 16.78 s | 2.56 s |
| Refresh menu ready | 9.53 s | 2.17 s |
| Cold first touch movement | 49.78 s | 33.81 s |
| Refresh first touch movement | 12.50 s | 3.10 s |
| Cold peak renderer RSS | 1,219 MiB | 1,265 MiB |
| Refresh peak renderer RSS | 1,612 MiB | 1,716 MiB |
| Cold peak GPU-process RSS | 371 MiB | 458 MiB |
| Refresh peak GPU-process RSS | 373 MiB | 469 MiB |

The 360 × 780 profile includes the departed-page release at `05a770bb`. In the same viewport before that change, refresh peaked at 379 MiB of JavaScript backing storage and 1,749 MiB renderer RSS. With the release, the observed peaks were 202 MiB and 1,612 MiB. Instrumented actual reloads confirmed that the departing page freed 92 MiB of scene arrays in WebGL2 and 109 MiB in WebGPU. A simulated persisted pagehide kept the arrays in place. WebGPU refresh RSS still varied substantially across runs.

The WebGPU build at `1279e354` fixes the interpretation of packed static normals, colours and face coordinates. Three widened the half-float wrapper’s Uint16 backing to Uint32 on upload, then read it as half floats. A reference render with controlled colour, normal and UV values reproduced the wrong colours. The native Float16Array path matched the Float32 readback pixel for pixel when given the same half-precision inputs. Browsers without Float16Array use the original Float32 values. Three real Arrival shots resembled the same-build Float32 fallback and corrected visibly magenta walls and bridge surfaces. At the menu the native path used 17.7 MiB less tracked GPU storage than the old WebGPU path.

In the full 402 × 874 local WebGPU profile, this build reached the menu in 2.48 s cold and 2.28 s after refresh. Cold renderer RSS peaked at 1,218 MiB and GPU-process RSS at 465 MiB, down from 2,226 MiB and 671 MiB in the original baseline. Refresh peaked at 1,569 MiB renderer RSS and 489 MiB GPU-process RSS. All nine shots, four audio playback checks, and both touch movement checks passed. A fresh-browser control with an empty Three canvas at the same viewport and drawing ratio measured 321 MiB renderer RSS and 111 MiB GPU-process RSS in WebGPU, and 324 MiB and 111 MiB in WebGL2.

## Remaining startup costs

The local WebGL2 profile before the WebGPU fix took about 3.9 s to the menu while sampling CPU and allocations. About 818 ms were attributed to WebGL shader-link completion and 520 ms to building shader code. `PlaceLook.create` accounted for 791 ms inclusive and `Play.create` for 360 ms inclusive. Inclusive timings can overlap. Temporary geometry lists dominate allocation traffic. The profile attributed 628 MiB of cumulative allocation to array appends, 157 MiB to vertex construction and 108 MiB to geometry merges. These readings include objects the browser collected during startup.

A separate retained-memory census at the menu after a forced collection found 50 MiB of JavaScript heap and 169 MiB of JavaScript backing storage in WebGL2. Identifiable backing stores included 92 MiB of scene geometry, 32 MiB of detached town bodies and pose arrays, 9 MiB of lamp fields, 6 MiB of triangle-range copies and masks, 12 MiB of gameplay data and 6 MiB of renderer objects. The WebGPU run before correcting half attributes held about 18 MiB more scene geometry. Browser-native memory and worker heaps are separate.

The static combiner at `50a0de44` writes each finished piece directly into typed vertex buffers. A same-build WebGL2 landscape comparison with the 4×CPU and network throttle measured less setup work during both cold start and refresh.

| Throttled WebGL2 | Previous combiner | Typed combiner |
|---|---:|---:|
| Cold menu ready | 17.52 s | 17.23 s |
| Refresh menu ready | 9.91 s | 9.14 s |
| Cold static dressing | 1,251 ms | 1,104 ms |
| Refresh static dressing | 953 ms | 818 ms |
| Cold peak JavaScript heap used | 268 MiB | 154 MiB |
| Refresh peak JavaScript heap used | 435 MiB | 235 MiB |
| Cold peak renderer RSS | 1,193 MiB | 1,198 MiB |
| Refresh peak renderer RSS | 1,607 MiB | 1,412 MiB |

Opening geometry attributes and lighting fields matched byte for byte against the previous correctly packed build on both backends. A full local WebGPU portrait run reached the menu in 2.48 s cold and 2.31 s after refresh, with 135 MiB and 293 MiB peak JavaScript heap usage. It passed all scene, voice and movement checks. The renderer process still peaked at 1,252 MiB cold and 1,575 MiB after refresh.

The phone Stack’s final draw composites an offscreen scene onto the canvas. At `569d3864` the canvas no longer allocates its own depth attachment. WebGPU descriptors showed that one full-size single-sample depth buffer disappeared, saving about 5.4 MiB at 804 × 1748 assuming four bytes per depth sample. The main pass kept its four depth samples and its depth resolve. Arrival shots and the WebGL2 walk/proof boot rendered successfully. The walk/proof canvas still requested depth.

An unlocked saved-game probe visited Station, Eighteen Steps, Ward and Dragon Vein before returning to Square. GPU geometry tracked by Three rose from about 79 MiB to 163 MiB, then settled near 150 MiB on return on both backends. Draw instrumentation found about 1 MiB of far geometry that had stopped being submitted and could be released safely. A whole-district distance check covered recently submitted meshes, including reflection and shadow draws. Geometry eviction needs a verified occlusion or distant-detail scheme before it can reclaim the bulk of those allocations.

## Where memory went

- Peak JavaScript memory rose during scenery construction and again while preparing actors and the first draw. Native browser allocations and worker isolates are outside the JavaScript heap reading.
- The old startup drew hidden scenery and distant characters to compile shaders. At first movement Three counted about 285 MiB of geometry and 394 MiB of texture storage. The phone now rehearses representative actor materials and nearby street views, and keeps ordinary visibility when drawing them.
- The captured WebGPU texture descriptors put the largest individual allocations at about 64 MiB for four-sample colour and depth, 32 MiB for roof height and its depth, 21 MiB for the mipmapped sign atlas, 12 MiB for the two lamp-field textures, and 11 MiB for resolved HDR colour. The GPU-process peak and texture estimates are separate readings. They can overlap on unified memory.
- The static city keeps 32-bit vertex positions and indices. Its phone variant packs surface attributes into half floats and releases the source lists after upload-ready geometry is built. The Stack begins with detailed geometry around the start or save. Distant districts have low-detail outlines and acquire full geometry when the Courier approaches their floors.
- A reload could overlap the old and new graphics working sets even with cached assets. The renderer now releases its resources when leaving without a back-forward cache entry.

This sample did not meet the 10× faster or one-tenth peak-memory targets. The process peaks are sampled RSS, which includes browser overhead. They cannot establish that the game stays below 1 GiB or a physical phone's browser eviction threshold.

## Reproduce

From the repository root, build each revision into its own absolute directory. Serve its output with the same response encoding and cache headers as the comparison build.

```sh
pnpm exec vite build --config vite.config.ts --bypass-lock --base ./ --outDir /tmp/nd-phone-preview
python3 -m http.server 47725 --bind 127.0.0.1 --directory /tmp/nd-phone-preview
```

Run each profile sequentially with a Playwright installation available through `PLAYWRIGHT_MODULE` or the current Node module resolution.

```sh
node tools/bench/phone.mjs http://127.0.0.1:47725/ /tmp/phone-gl.json
node tools/bench/phone.mjs http://127.0.0.1:47725/ /tmp/phone-gpu.json --gpu --graphics
node tools/bench/phone.mjs http://127.0.0.1:47725/ /tmp/phone-landscape.json --landscape --throttle
node tools/bench/phone.mjs http://127.0.0.1:47725/ /tmp/phone-small.json --viewport=360x780 --throttle
node tools/bench/phone.mjs http://127.0.0.1:47725/ /tmp/phone-webkit.json --webkit
```

The JSON contains absolute phase times, drawn-frame times, opening shots and audio playback, resource timing from the main page and active workers, Chrome heap and process samples, and Three's end-of-run memory counters. `--graphics` records WebGPU texture descriptors, and `--profile` records Chrome's sampled CPU and allocation profiles from navigation to the menu. WebKit runs the same story checks, with keyboard movement for the final probe because the Chrome touch-injection protocol is unavailable. Use repeated fresh-browser runs to establish a stable time and memory range.

## Fresh iPhone Simulator, including the first shader cache

Safari on an isolated iPhone 17 Pro simulator (iOS 27.2) chose WebGL2 on its own. The page was 402 × 874 CSS pixels including browser chrome. The canvas drew at 804 × 1428. Each first visit used a newly created device and a gzip production build on loopback. A reload reused Safari's caches. These are individual diagnostic runs. Simulator shader compilation, memory and CPU scheduling can differ substantially from a real device.

| First visit | Menu | Longest gap between animation callbacks | Time spent inside WebGL program queries |
| --- | ---: | ---: | ---: |
| Before, `b2a313fe` | 50.33 s | 22.28 s | 41.09 s |
| Batch four, wait for the slowest | 46.10 s | 3.97 s | 10.16 s |
| Refill four slots as links complete, including reflections | 38.71 s | 2.39 s | 5.24 s |

Waiting for a program query used to stop the timer and block the cover. The city now queues missing links behind the cover, shows actual completions and leaves the animation loop available to update the timer. Time saved inside a query includes work moved off the main thread. The improvement in total load time is smaller. An experiment submitting all 83 links together stalled for 15 seconds and lost the context. Discarded that approach. The queue runs only on a phone Stack WebGL2 backend with parallel linking. The first sky probe, shadow maps and gameplay draws still run normally.

The last run played all nine opening shots, with all four voice keys live. A native drag moved the courier from x = −104 to −92.7 m. Native refresh reached Continue in 5.82 s. The sampler saw a peak of 1,692 MiB in the WebContent process and 664 MiB in the GPU process over 115 seconds. These are separate process RSS measurements on a Mac. They can share pages and do not measure the phone's kill threshold. The cold start and memory goals remain open.

To reproduce, build with `pnpm build`, pass the production output directory to [the Safari benchmark](../../../tools/bench/safari.mjs), then open the printed loopback URL in Simulator. Add `?drivers=1` to time calls. Use New Game, wait for control, move, refresh and choose Continue. Check the JSON lines for errors, long gaps, voice playback, control and the second menu. The test server adds the observer only to its local response. No player data leaves the machine.

## Resident memory after the shader queue

A separate Chrome WebGL2 capture before these changes measured about 173 MiB of texture storage, 64 MiB of multisample renderbuffers and 76 MiB of other GPU buffers at the menu. These figures come from native WebGL allocation calls. The opening took the same total from about 313 MiB to 319 MiB. They estimate storage requested through the API. They exclude driver and browser overhead.

- `5c7cd576` removes the depth attachment from the full-screen FXAA input pass, saving about 5.4 MiB at 804 × 1748 with four bytes per depth sample. The graded colour texture and the main scene's four-sample depth and resolve keep their formats and dimensions. Fresh FXAA passes with and without the attachment produced identical same-frame readbacks at the menu and during Arrival's close focus on WebGL2 and WebGPU.
- `8a5ea89f` stores one seed or tint for a WebGL2 phone scenery draw when every vertex uses the same value. A paired menu test used identical production files with only the attribute representation toggled. Retained JavaScript backing storage fell by 7.10 MiB after collection and Three's tracked GPU storage fell by 7.09 MiB. Both runs compiled 157 shader stages.
- `83152d5e` lets the phone Stack release its 2048 × 2048 sign canvas after uploading the texture. The drawing canvas accounts for up to 16 MiB of pixel storage at four bytes per pixel. A late font repaint recreates it at full size. Full base-level and mip-2 texture reads matched with the canvas retained, after release, and after repaint on both backends. All 94 sign rectangles matched across the repaint check.

A local Chrome WebGL2 run with all three changes and the Square art at `86021d5a` reached the menu in 2.82 s cold and 2.83 s after refresh. It played all nine Arrival shots and confirmed all four voice cues and both touch checks. Cold and refresh peaks were 198 and 308 MiB of JavaScript backing storage, 1,226 and 1,502 MiB of renderer RSS, and 384 and 388 MiB of GPU-process RSS. This is a full-run observation at 402 × 874 and DPR 3. The paired attribute test isolates a storage change. The full-run peaks include concurrent browser allocation and collection, and do not isolate the contribution of an individual change.

An experimental WebGL2 probe released 22.3 MiB of CPU copies of already uploaded static surface attributes. Positions and indices stayed live. It preserved a same-frame readback and completed Arrival. The engine must be able to upload those attributes again if it replaces their GPU buffers. The game keeps these CPU arrays until that ownership and recovery path can be checked.

## Covered Road after the first step

The [phone visibility pass](../../../src/look/covered-walls.ts) now uses the actual shop boxes, street walls and active paving panels. Only a block that fits completely behind one solid face can disappear. Open stairwells, doors, grates and the train bore stay open. The virtual camera below the wet paving retains its own visibility. The [corner tests](../../../tests/render/covered-walls.test.ts) cast rays against the original meshes’ boxes and repeat the test around a gap in the floor.

A stationary WebGL2 comparison at 844 × 390 toggled just this check, then restored it. All 23 camera triples matched exactly, including the view from the stair and the reverse route. The high count among these captures was 250 draws. The camera over the last row has little draw-call headroom. On the wide shot the CPU time in the visibility step rose from about 0.94 to 1.46 ms in one short desktop sample. The saving is GPU geometry work. These counts say nothing about the device memory ceiling or a sustained frame rate.

| Camera | Existing visibility | With walls and paving | Pixels changed |
| --- | ---: | ---: | ---: |
| Noodle counter, looking down the street | 999,483 | 833,186 | 0 |
| Low angle on the reflected signs | 722,938 | 639,398 | 0 |
| Tailor, facing the Square | 1,090,654 | 749,906 | 0 |
| Running east under the stairs | 1,271,621 | 881,084 | 0 |

[bench-detail](https://github.com/Raynos/nine-dragon-clean-room/blob/dead-drop/tools/bench/detail.mjs) now restores the hidden batches of repeated fixtures as well as all the compacted district triangles and the hidden Switch House machinery for its reference image. On a fresh local production build with rain, the six portrait captures peaked at 794,588 triangles and 234 draws. The six landscape captures peaked at 906,144 triangles and 243 draws. All twelve matched the reference and repeated control pixel for pixel. The full reference includes older optimizations switched off as well. Its counts cannot measure the gain from this patch alone.

```sh
node tools/bench/detail.mjs 'http://127.0.0.1:4173/?rain=1' /tmp/nd-portrait
node tools/bench/detail.mjs 'http://127.0.0.1:4173/?rain=1' /tmp/nd-landscape --landscape
```
