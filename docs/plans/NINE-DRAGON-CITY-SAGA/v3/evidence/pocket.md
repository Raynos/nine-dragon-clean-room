# At arm’s length in Dragon Gate

[Opening walk](firstwalk.md) · [Train checks](coach.md) · [Acceptance walks](../PLAY.md)

## Where the handle went

At 402 × 874 in portrait, walk forward on the first street until the arrow reads 24 m. The lens passes Auntie Seven. Her kettle used to cross the paving alone for part of the pass. The lens already clears anyone between the camera and Tao. The kettle and broom were in the scenery batch, which had no knowledge of the current body or the lens.

The crowd poses a carrier for the next picture. At that picture’s submission, the district uses the new pose once or sends the prop out of sight if nobody is holding it. This order matters. A trial that cleared both slots at the start of each frame passed a wrist check on the CPU and still showed an empty hand in the live view. The test now checks the same submission order as the page. The kettle's top grip sits on the left wrist. The sweeper’s stance and height set the length and angle of the tied broom. Neither needs another mesh or a new draw. The cheap figures in the distance keep their existing cost. The original opaque batch has no grain fade, so a prop is shown while at least half the body remains in both camera masks. That makes the prop switch off before an almost invisible hand can leave it floating in the foreground.

The [hands test](../../../../../tests/v3/pocket-hands.test.ts) measured 10.05 cm of error at the kettle handle before the change. During a turn it now requires under 1 cm at the wrist. Both sweeper grips stay within 4.5 cm of the shaft through forty frames. It checks the outgoing worker, the seated customer's cup pose on the same borrowed body, a second binding and complete release. The city now supplies the existing camera and player priority rule with the player's feet. It can promote a resident near Tao even if the lens is further away.

| Under the handle | Past the lens |
| --- | --- |
| ![At the 26 m arrow, the green kettle hangs from Auntie Seven’s wrist.](pocket/held.jpg) | ![At the 22 m arrow the lens has passed her. Nobody carries the kettle into an empty space.](pocket/clear.jpg) |

On a production build of 16df2095b with the changes from 6de2868f and 8a4bf214d and the city priority change, the portrait input trace recorded 51 pictures with Tao between z = 102 and 90 m. Forty-five included the carrier’s kettle. At z = 98.28 m the instance had full scale. Near z = 94.50 m the lens hid it with the carrier. Compare the [old loose kettle](../../v3.1/first/ownerless.jpg). These pictures are from the `--hands` run. Its extra stops for photographs disqualify it from the timing comparison.

## Who stands next to the tap

On desktop at 1280 × 720, the [One Tap route](../../../../../tools/v3/public-walk.mjs) starts from a staged event warning in The Well. It presses Play, opens the offer and starts the repair. This is a repeatable camera check. The event and starting position were supplied.

| Before the priority change | With the player's position |
| --- | --- |
| ![A plain orange body and cone hat at the foreground of the queue.](pocket/tap.jpg) | ![At the same tap the orange coat has folds, a separate collar and a head with hair.](pocket/served.jpg) |

Both launched views drew 11 residents. During the second visit six had the finer body, the existing maximum. On Continue it was six of ten. All four people sampled within three metres after Continue had a fine body. One at 2.82 m still used a cheaper body in the launch sample. The camera had turned a little between captures. The [priority checks](../../../../../tests/v3/hud-faces.test.ts) cover the swaps without depending on the photograph.

## Storage in an empty market

The renderer compiled the street materials with an empty triangle for each near mesh. The arrays behind those triangles still had the capacity of the entire market. At the opening, the stall cloth, metalwork and paper meshes held no active ranges at any of the thirteen sampled marks. Their backing arrays occupied 1,668,000, 5,870,000 and 592,000 bytes respectively.

The phone now compiles the same materials with three vertices and three indices each. When a real object arrives, its storage grows to fit. Each larger allocation keeps active coordinates, colours, index ranges and free slots. The old geometry is disposed. A separate error on the last removal left its previous index span in use, sometimes all 36,000 indices in the [geometry check](../../../../../tests/v3/pocket-geometry.test.ts). The drawing range now follows the newly returned slot. The test fills, punctures, refills and empties a thousand boxes. There is no change to sight distance, material tier or stall capacity.



## First street to first fight

Fresh profiles on the same Mac used Chrome with WebGPU and a coarse pointer at 402 × 874, DPR 2. The clock starts on entering play. The [input route](../../../../../tools/v3/fight.mjs) uses the current position and mission state to drive movement, dialogue and fighting over 60 s. Renderer memory means `info.memory.total`, in decimal MB. The following are median and maximum samples. They are observations from one run each. Loading, combat and camera timing vary. None measures physical phone RAM.

| Held production version | Samples | MB | Draws | Triangles, millions |
| --- | ---: | ---: | ---: | ---: |
| 16df2095b with street painters | 1,579 | 582.55 / 641.12 | 314 / 505 | 1.89 / 4.61 |
| Same with variable near buffers | 1,591 | 587.33 / 633.73 | 309 / 512 | 1.93 / 4.34 |

The deterministic saving on three empty buffers was 8,130,000 bytes down to 444. The full route still peaked at more than double the 300 MB renderer goal. Around the hatch the first build reported 343.92 MB of attributes, 67.03 MB of indices and 206.81 MB of textures. None of these checks warrants a lower detail tier.

The [meter](../../../../../tools/v3/pocket-meter.mjs) counts live arrays by identity. On the hand route 31,703,400 of 190,456,508 distinct CPU bytes were identical to an earlier buffer of the same type, attribute and length. It compared every byte before calling two arrays equal and skipped comparisons below 4,096 bytes. Equal arrays can have different owners and mutation lifetimes. Their equality alone never authorises sharing. The optional inventory uses the renderer’s allocation map and tracks a buffer once across the main pass, reflections and shadows.

On a local production build served at port 54102 run each command with a new output directory. Only one browser should be open at a time.

```sh
FIGHT_ADDRESS=http://127.0.0.1:54102/one/ POCKET_METER=1 node tools/v3/fight.mjs /tmp/first-minute portrait --minute
FIGHT_ADDRESS=http://127.0.0.1:54102/one/ node tools/v3/fight.mjs /tmp/first-hands portrait --hands
node tools/v3/public-walk.mjs http://127.0.0.1:54102/one/ /tmp/first-tap tap
```

### A second print wall and the Hum Street radio

The [street probe](../../../../../tools/v3/street.mjs) staged a 402 × 874 touch view at the head of the Station Road stairs, then used the stick to go down and return. At (129.68, 198.38, −38.38), the paper advert sat above the blue railing. At (131.81, 196.06, −40.76) the camera could see the smaller portraits. The original advert reappeared at (129.57, 198.46, −38.26). All three views used the same resident 2,048 × 1,536 sheet, with 788 print triangles, zero warnings and zero errors.

At (74.32, 215.05, −157.61) the Hum Street radio job produced three anonymous missing-part warnings on `db8c7d8bb`. A passive sample within 12 ms of the first warning found 116 shaders ready of 116 requested, no active hold and 98 outstanding entries. Some invisible costumes had last been requested 9.9 seconds earlier. The gate could retain stale parts indefinitely when the camera turned away and the admission clock stopped. The [cast checks](../../../../../tests/v3/pocket-cast.test.ts) cover expiration, a changed costume and the wait for a real missing part.

With only `884a0fa7` applied, the same 402 × 874 radio walk produced no warnings across 265 samples. Both visits started with 25 coins and finished the two-tap choice with 115 coins. Neither reported an error. These are local WebGPU controls on a Mac with a phone viewport and staged starts.

```sh
STREET_SESSION=nine-dragon-v3-firstwalk node tools/v3/street.mjs http://127.0.0.1:54102/one/ /tmp/second-papers papers portrait
STREET_SESSION=nine-dragon-v3-firstwalk node tools/v3/street.mjs http://127.0.0.1:54102/one/ /tmp/pocket-radio fan portrait
```

## The missing gallery in One More Cut

A touch pilot continued an earned Normal stair clear into `old-floors` on a local production build at 874 × 402 CSS pixels, DPR 2. This isolates the point where the pilot reaches `g-6`. A separate real render ran for each image. The pilot crosses slightly different amounts of the same landing between captures.

| Before, two metres from Down | After, three metres from Down |
| --- | --- |
| ![Feet over empty space, with the lit corridor and the entire landing missing](pocket/gallery-missing.jpg) | ![The floor reaches the lit corridor and its wooden ceiling, right wall and desk are present](pocket/gallery-landed.jpg) |

Both builds use the published `7db01d2dd` scene and the same Normal [old-floors checkpoint](../../../../../tests/v3/gallery/old-floors.json). The second includes only the change in `src/draw/shared.ts`. These are controlled browser probes on the Mac. Physical phone results and a second human crossing are outstanding.

| During the gallery | Frames observed | Camera and shadow together | Shadow encoded last | Shared tables with mismatched indices | Missing bindings |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original | 130 | 91 | 18 | 91 | 0 |
| Separate table | 133 | 94 | 13 | 0 | 0 |

In original frame 77 the camera put 46 entries into table 429 for the batch. They began `80 87 88 89 90 91`. Before submission, the light wrote 166 entries into 429 beginning `0 1 2 3 4 5`. The floor held his weight throughout. The camera lost its instance addresses. After the change frame 79 used camera table 450 for 43 entries and shadow table 470 for 166. The shadow still came last. The pilot continued to the theatre with both children. The new table costs 784 bytes in this gallery. The geometry, matrices, instance count, direction of the light and culling distance stay the same.

### Repeating the crossing

Serve the production build locally. Use a fresh output path. The optional observer reads the WebGPU instance bindings just before each draw. It leaves player and renderer state to the page. The audit requires a pair of draws and fails on a shared or unbound table. `passes.json` records the slot numbers for each frame. `walk.json` records the pilot, the shots and the counts.

```sh
GALLERY_AUDIT=1 GALLERY_SESSION=nine-dragon-v3-firstwalk node tools/v3/underpass.mjs http://127.0.0.1:54102/one/ tests/v3/gallery/old-floors.json /tmp/one-more-crossing landscape
node tools/test.mjs tests/v3/pocket-shadows.test.ts
```

## Sharing the picture decoder

Pictures choose a compressed format before the renderer opens. Masonry and paving ask the renderer again later. Both can use the same Basis worker if all the format flags match. The [decoder](../../../../../src/look/decoder.ts) groups the probes by the resulting flags, so plain and compressed choices can coexist and neither silently changes the other. Each phone group starts at most one worker. When its last job ends, it retains the existing 1.5 s idle timeout. New work cancels the timeout.

A bad picture leaves any jobs already in progress alone. A retry waits for the last reader, then creates a clean decoder. A worker that never replies is retired after a 45 s deadline. The [decoder tests](../../../../../tests/v3/pocket-decoder.test.ts) cover both simultaneous paths, an incompatible device, the idle deadline, a failure during an unrelated scan, an immediate retry and a silent worker.

The [production worker probe](../../../../../tools/v3/pocket-workers.mjs) enumerates browser targets approximately every 110 ms. It recognises a Basis worker from the contents of the loader’s own script URL. Different kinds of geometry workers also use local scripts. Reloading the page without HTTP caching gives a second start. The probe checks for errors and first-page workers surviving the reload. Short-lived workers can escape a sample.

The same held phone build on each side of `3852ffdd` was opened twice at 402 × 874 on the Mac with WebGPU. HTTP caching was disabled. Times below start at Play. Results are two observations per build.

| Decoder | First control | Control on reload | Peak workers | Peak simultaneous Basis workers | Unique Basis workers per load |
| --- | ---: | ---: | ---: | ---: | ---: |
| Independent | 9.405 s | 8.163 s | 6 | 2 | 3 |
| Shared | 8.203 s | 8.339 s | 5 | 1 | 2 |

The original emitted two multiple-loader warnings. The shared run emitted none. Both reached zero live Basis workers after seven idle seconds. Neither retained a worker from the preceding document. Reload took 176 ms longer in the shared sample. That is too little evidence to assign a speed benefit from sharing workers.

## Readable walls and faces on a moving phone view

Three local production builds kept the same scene. The base held `16df2095b` with the empty geometry, close-body priority and shared decoder changes. The next incorporated [stored joint and strand attributes](../../../../../tests/v3/pocket-skin.test.ts) from `049edcde`. The last also applied [poster preparation](../../../../../tests/v3/pocket-posters.test.ts) from `0fed853b`. The two input pilots continued [the earned M2 roof](../../../../../tests/v3/journey/kept/m2-king.json) and [the M19 test checkpoint](../../../../../tests/v3/coach/m19.json), walked on the moving train and struck the enemy. All six arrived with zero page errors or warnings. These runs used new Chrome profiles on the Mac with touch input and WebGPU at DPR 2.

| Roof and layout | Storage | Play to control | Median / peak renderer MB | Median / peak draws | Peak M triangles |
| --- | --- | ---: | ---: | ---: | ---: |
| M2 portrait | Base | 14.282 s | 355.51 / 355.51 | 158 / 275 | 1.75 |
| M2 portrait | Packed skin | 12.463 s | 352.31 / 352.31 | 159 / 279 | 1.74 |
| M2 portrait | Packed skin and deferred print upload | 11.832 s | 335.46 / 335.48 | 158 / 277 | 1.71 |
| M19 landscape | Base | 17.012 s | 502.59 / 529.38 | 271 / 301 | 1.97 |
| M19 landscape | Packed skin | 14.951 s | 464.64 / 491.41 | 273 / 303 | 2.04 |
| M19 landscape | Packed skin and deferred print upload | 18.342 s | 492.75 / 516.58 | 273 / 303 | 1.94 |

At M2 pursuit the attributed buffers dropped from 174.30 to 170.75 MB after skin packing. On M19 the corresponding samples at the fight were 277.12 and 253.46 MB. The number of other bodies resident during a crossing fluctuates. M19’s final run had 270.60 MB of buffers and a higher total than the preceding one. The final run on **each** roof removed the unused 16,773,022-byte print image, directly verified in the [resource breakdown](../../../../../tools/v3/pocket-meter.mjs). Both roofs remain above the 300 MB target.

The old three-vertex warm-up for an empty wall brought a complete atlas onto the graphics card. The same shader now starts against one transparent pixel. A successful wall reservation binds the decoded, shared, full-resolution image before the first real poster draw. Turning back cannot replace it. The original sheet, wear, tearing, light and distance transitions remain in use.

| Walking down Coffin Stair | Coming back up |
| --- | --- |
| ![Red paper adverts and a worn inscription behind the rail on the lower step.](pocket/papers-down.jpg) | ![At the upper landing, the pipe and the torn letters remain visible to the right of the traveller.](pocket/papers-return.jpg) |

The staged `soap` observation at Coffin Stair used the live touch stick and lens in landscape at 874 × 402. At y 226.52, 224.64 and 226.67 the WebGPU resource was the same 2048 × 1536 image, id 69, with 1,416 print triangles. This is a local street check. An attempted Station Road comparison spawned inside the boxing gym, 3.44 m from the requested aisle, and failed the arrival guard. Its capture is excluded.

```sh
node tools/v3/pocket-workers.mjs http://127.0.0.1:54102/one/ /tmp/first-decoder
STREET_SESSION=nine-dragon-v3-firstwalk node tools/v3/street.mjs http://127.0.0.1:54102/one/ /tmp/first-papers soap landscape
POCKET_METER=1 COACH_SAVE=tests/v3/journey/kept/m2-king.json node tools/v3/coach.mjs http://127.0.0.1:54102/one/ /tmp/first-train m2 portrait
POCKET_METER=1 node tools/v3/coach.mjs http://127.0.0.1:54102/one/ /tmp/last-train m19 landscape
```

### A fresh minute at Dragon Gate

The same base as the two coaches above ran against a fourth build adding the packed skin, delayed print upload and [linked railings](../../../../../src/zone/city/open.ts). Each used an empty browser profile, the [M1 hand](../../../../../tools/v3/fight.mjs) at 402 × 874, DPR 2, and one minute of WebGPU play. Both reached the ten opponents. Neither reported a warning or an error.

| Build | Samples | Median / peak renderer MB | Median / peak draws | Median / peak M triangles |
| --- | ---: | ---: | ---: | ---: |
| Held base | 1,598 | 585.09 / 628.37 | 315 / 512 | 1.91 / 4.38 |
| All three changes | 1,648 | 556.36 / 601.09 | 311 / 511 | 1.91 / 4.24 |

At the hatch, 9.9 and 10.0 seconds into play, the two samples used 627.1 and 597.6 MB. Textures accounted for 206.5 and 189.7 MB. The later build still devoted 139.99 MB to the first batches of scanned surfaces alone. Combat divergence grew after the gap. The baton arrived at 51.4 and 56.6 seconds. One pair supports a local storage improvement and still leaves the 300 MB renderer target open.

## The missing block at Yard Stair

Both local desktop photographs were taken looking across the Foundry from (−124.60, 64.05, 197.00), yaw 2.61961, 1440 × 900. No movement had been requested. The two copies below have the same reduction and framing. Follow the right edge of the yard down from the objective.

| Missing wall at 8.533 s | Same view with the handover at 9.107 s |
| --- | --- |
| ![The next block is missing and a dark strip of roof hangs over open paving. Windows from the opposite street are visible through the gap.](pocket/yard-before.jpg) | ![The lit windows and air conditioners of the near house fill the gap from roof to pavement. The tower across the yard is still visible at the left.](pocket/yard-after.jpg) |

The clock here is navigation time at the sample, including startup. Both are staged cold arrivals from `m7.lift` on local WebGPU. The [approach route](../../../../../tools/v3/foundry-cooling.mjs) used a private browser session and an extra observer of camera draws, pending materials and the original wall tile. The old build was held at `db8c7d8bb`. The paired build adds only the runtime part of `52261ade`. Both predate the separate work on the seam below the windows.

On the older desktop run, Yard Stair had already hidden the ordinary wall. Three house meshes were waiting at 7.963 s. Both samples at 7.963 and 8.533 s lacked the new walls. They were present at 10.392 s, **1.858 seconds after the first photograph** without walking. At the same place the revised run had both main house draws at 8.310 s, before the photograph. The second arrival sample was 0.347 s later in this pair. Streaming still continued. The light of these [houses](../../../../../src/look/towers/behind.ts) is baked into their paint, so waiting only for lit materials overlooked them.

The [handover](../../../../../src/look/towers/facades.ts) now asks for a colour draw on the actual camera. If a pipeline takes too long, the control wait has a three-second limit. A late room can open while its solid walls keep their cheaper drawing. [Regression cases](../../../../../tests/v3/pocket-facades.test.ts) include rejected and late draws, returning to the same district and preserving the doorway.

Every walk kept 17 views. The improved desktop run saw the windows again from (−131.51, 64.03, 209.15) at 14.571 s. The same house draws persisted during the return at 31.683 s and the finish at 42.919 s, 0.13 m from the start. Two portrait runs at 402 × 874 used 46 touches each and no keys or mouse. The cheaper house was still visible in **both** portrait opening shots. Each switched to the detailed walls by the close turn, at 15.605 s before and 17.005 s after. The new run retained them at 36.053 s and 47.181 s. All four runs had zero reported errors or warnings. This demonstrates a local repair of the desktop gap and continued phone coverage.

## Cold arrival and warm return on the two coaches

These are single local WebGPU pairs from the held fourth build above. [M2](../../../../../tests/v3/journey/kept/m2-king.json) came from the earned campaign. [M19](../../../../../tests/v3/coach/m19.json) used the existing downhill comparison save. Each pair began in a separate clean browser. The second visit reopened the previous page’s own exit save in that browser. Both used touch input at DPR 2. These visits measure arrival and contact, leaving both fights unfinished.

| Continue | Play to control | Play to first checked view | Renderer MB median / peak | Draws median / peak | Roof travel and hit |
| --- | ---: | ---: | ---: | ---: | ---: |
| M2 portrait, cold | 12.359 s | 13.243 s | 335.11 / 335.13 | 157 / 278 | 26.79 m, 88 HP |
| M2 portrait, warm | 10.215 s | 11.129 s | 335.64 / 335.64 | 158 / 277 | 25.79 m, 84 HP |
| M19 landscape, cold | 14.452 s | 15.614 s | 477.49 / 501.78 | 272 / 300 | 23.31 m, 157 HP |
| M19 landscape, warm | 13.487 s | 14.877 s | 450.32 / 477.09 | 273 / 300 | 23.56 m, 321 HP |

The rider stayed on the moving deck in 169, 170, 151 and 157 samples. No warnings or page errors were recorded. The warm visits reused **363 and 469 distinct hashed responses** from their respective cold visits. M2 reached control 2.144 seconds sooner and M19 0.965 seconds sooner on these tries. Both still ran over the phone memory budget.

The first two attempts to measure cold and warm failed the cold test. A disk hit could be another request for bytes the page had just transferred. A worker could also have fetched the same resource outside the page’s network log. Each successful cold run included four such worker reuses. The [observer](../../../../../tools/v3/pocket-meter.mjs) matched an exact response key, URL, successful status, nonzero byte length and request interval from the [local server](../../../../../tools/media/serve.mjs). Neither pair had an unexplained hit. Keep the receipt file local and use a new one and a fresh session per pair.

The [city opener](../../../../../src/zone/city/open.ts) now brings the railings with the city. The separate request had once disappeared on a local server with a short connection queue. A larger queue also prevented that failure in three independent tries. In this build the old 530,240-byte city plus 105,451-byte railings file became one 636,302-byte city, with 611 bytes added overall. Gzip at level six changed from 196,825 + 25,404 to 223,423 bytes. Title code grew by 63 bytes uncompressed. The cold visits requested the city 106 and 100 ms after Play. Both warm visits transferred zero bytes for it. The earlier build’s cold M2 and M19 reached control at 11.832 and 18.342 seconds. That mixed result does not establish a speed gain from linking files.

For M2, start a local server and keep it open while running the second command in another shell. Use the built site root in place of `dist-next`. For M19 use a fresh receipt and output directory, omit `COACH_SAVE` and change the two final arguments to `m19 landscape`.

```sh
node tools/media/serve.mjs --dir dist-next --port 54102 --receipts /tmp/coach-m2-receipts.jsonl
POCKET_METER=1 COACH_WARM=1 COACH_RECEIPTS=/tmp/coach-m2-receipts.jsonl COACH_SAVE=tests/v3/journey/kept/m2-king.json node tools/v3/coach.mjs http://127.0.0.1:54102/one/ /tmp/coach-m2-pair m2 portrait
```

## Wall storage through the first minute

The [fight replay](../../../../../tools/v3/fight.mjs) used `POCKET_METER=1` and `--minute` on local WebGPU. The baseline is the same `db8c7d8bb` copy as Yard Stair with the facade handover. Each row adds just one subsequent runtime change to that copy, in order. The portrait run used a 402 × 874 viewport, touch and DPR 2. Desktop used 1440 × 900 and DPR 1. Every run reached the ten fighters on normal with zero browser warnings or errors. These are individual observations. No claim about frame rate on a physical phone follows from them.

| Tier and addition | Frames sampled | Renderer MB median / peak | Draws median / peak | Triangles in millions median / peak |
| --- | ---: | ---: | ---: | ---: |
| Portrait before compression | 1,643 | 562.68 / 621.40 | 306 / 512 | 1.916 / 4.405 |
| Portrait after `7ce7d4a0` | 1,587 | 570.49 / 609.46 | 319 / 513 | 1.944 / 4.371 |
| Desktop with the same change | 1,619 | 1,270.37 / 1,401.43 | 425 / 941 | 3.499 / 10.341 |
| Desktop after `6345d765` | 1,630 | 1,220.45 / 1,399.01 | 446 / 950 | 3.756 / 10.202 |

On desktop, the ordered wall allocation now includes the arriving tile. A tile larger than the last reservation previously opened another batch. At 60 s, 5,631,214 used corners were present on both runs. Batches decreased from 58 to 43, spare corners from 483,530 to 431,894, and [wall inventory](../../../../../tools/v3/pocket-meter.mjs) from 366.36 to 364.95 MB. Loading order still matters. At the hatch the later run had 51 batches against 50 and 520.03 MB against 508.09 MB. Its median and peak draws also rose. The late reduction measures allocation. A general speedup remains unproven.

On portrait, the [first rain change](../../../../../src/look/scans/runs.ts) cut the pair of distances to the edges of a scanned wall from eight bytes to four per corner where both fit. At the hatch, 10.25 and 10.04 s into play, both runs had 39 batches. Rain bytes fell from 22.55 to 14.74 MB while the total renderer peak fell 11.93 MB. The median renderer reading **rose** 7.81 MB. At 60 s the same 31 batches had 1,214,262 corners in each run. Of these only 106,186 corners in three batches used the smaller pair. Rain storage fell from 9.71 to 9.29 MB there.

### Why twenty-eight batches stayed large

The [source scan](../../../../../tests/v3/pocket-stains.test.ts) checked every district shape module then present in both tiers, including the close fittings. It found no value outside 0…60 m. The [phone simplifier](../../../../../src/look/far/hand-over.ts) projects new corners onto the plane of an old triangle. A new corner can fall outside that triangle. Keeping its negative distance through interpolation matters. Clipping it to zero early moves the stain across the painted wall.

The [post-order check](../../../../../tests/v3/pocket-orders.test.ts) builds the actual tile lists and compares the source, the projected corners and the batch copies. It can be repeated with `POCKET_ORDERED=dragon-gate,west-market,engine-row,coil-steps node tools/test.mjs tests/v3/pocket-orders.test.ts -- --silent=false --reporter=verbose`. After `15b033e8`, a 5,535 mm offset gives both the original and ordered batches the same simple linear transform. The shader subtracts that offset after interpolation. Only a checked source with a returned 24 m coarse level qualifies for negative values. A larger magnitude, authored negative, missing distance, unknown buffer layout or nonfinite sample keeps the original floating point distances. Each checked packed value was within 0.5 mm. The [live swap tests](../../../../../tests/v3/pocket-stains.test.ts) exercise the endpoints, a signed line, an overshoot and the return of a tile.

| District | Min m after ordering | Negative components | Lots newly eligible | Packed / raw corners |
| --- | ---: | ---: | ---: | ---: |
| Dragon Gate | −3.2000 | 4,797 | 7 of 7 | 715,555 / 0 |
| West Market | −8.1000 | 4,696 | 5 of 7 | 226,567 / 192,898 |
| Engine Row | −3.2501 | 1,228 | 5 of 5 | 202,545 / 0 |
| Coil Steps | 0 | 0 | 0 of 1 | 18,179 / 0 |

### Returning to the paper wall

The [return walk](../../../../../tools/v3/pocket-weather.mjs) started at (−127.26, 226.4, −37.94) in Coffin Row with the M7 lift state staged. Each local landscape run loaded a cold page, descended under actual touch input to y 224.7, turned back to y 226.7 and repeated on a fresh page in the same browser. The 2048 × 1536 paper sheet stayed allocated and retained its identity within each page. Both paired runs found 170 disk cache hits with matching cold transfers. All four returns kept 1,416 paper triangles. The stairs and camera clipped the doorway differently during the near shot, with 1,146–1,386 paper triangles there. The vertical lettering, orange notices, stained bands and pipe are visible in the earlier and later cold near views. The player's hat and the touch controls overlap at the top of the stairs, and the black railing cuts across the left foreground on descent.

Cold near renderer readings changed from 270.3 to 265.9 MB. Both warm near readings were 294.4 MB. Only six wall batches were visible. This pair covered `7ce7d4a0` before the signed projection change. The paper numbers check that a surface survived the turn, without establishing identical framing.
