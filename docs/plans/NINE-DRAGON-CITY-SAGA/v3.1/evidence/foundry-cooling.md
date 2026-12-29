# Foundry · The cold yard in sight of the pour

[Foundry brief](../DISTRICTS.md#foundry) · [Review route](../PROOF.md) · [Graphics plan](../../2026-12-29-codex-v3.1-graphics-PLAN.md) · [Survey terms](../../v3/evidence/territory.md)

At dusk, come down the service side of the Foundry from Slag Heap. Follow the two worn strips towards the little window under the green roof. A fan turns in half a jacket. Another half hangs on the test bed. Stand on the rub in the brass. The inspection light narrows and goes out as the blue jacket slides home. The worker above lifts a hand and the nick in the ring matches the casting mark between the tracks. Walk away and watch the pieces separate.

| Before | Same eye, after |
| --- | --- |
| ![Two brown slabs floating over a mossy floor](foundry-cooling/before-d.jpg) | ![Blue shutter, working sill and a trolley stop in the brass](foundry-cooling/after-d.jpg) |
| [Portrait](foundry-cooling/before-p.jpg) · [Landscape](foundry-cooling/before-l.jpg) | [Portrait](foundry-cooling/after-p.jpg) · [Landscape](foundry-cooling/after-l.jpg) |

The tin fence at the far end stays shut. A spare brass half hangs on this side. Blue hangs on the other. Come back outside the 06–22 shift and the blind is down. There is no prompt, inventory item, toll or payment. There is no new route to Ying. The founder still takes old pans in the yard of the iron stair.

## The address

One pilot in [x05-y03-z23/1](../map.html#x05-y03-z23/12/0/3/0), at (−138, 64, 220). The reciprocal half-metre graph for city 878defec gave 1,151 samples, 287.75 m², all beyond mapped walking bounds. The stream belongs to Yard Stair. The nearby check in [x05-y03-z22/1](../map.html#x05-y03-z22/12/0/3/0) at (−141, 64, 200) has 860 such samples and the comparison at [x05-y08-z17/1](../map.html#x05-y08-z17/12/0/3/0) at (−138, 164, 103.5) has 251 inside the walk.

Start from sample IDs 165682098, 165677070 and 178264534 respectively. Follow reciprocal neighbours within 8 cm of the start height, keeping the same 20 m cell. Test each point against the union of card walks, falling back to the box when a walk is absent. Recalculating from `3147e5a22` and `9c773e2fd` matched all three sets of samples and walk classifications. The overall graph SHA-256 changed from `754cf06c40f701a9dc2ca80c10e0bd2dbd28386305262bfc6f866141a4d3c159` to `14189e7da51072127704b38e0b5e167c5f2fe9a65289f8d65131ac3450f1a70c`. The assigned fittings add no walkable area.

| Source in 878defec | Fitting and limit |
| --- | --- |
| House 19451 on 19450, group 2071, (−135.166, 202.140), −7° | The dark shutters awake-b245 and b375 end 102 mm above the floor. An 18 cm coping crosses both. The plate of b280 becomes a drying hood beside cage b306. Its new sill has 2.4 m clear below. Posts sit on bearing pads. A cable and descending weight run beside the blind. |
| Houses 19441 and 19443, groups 2066 and 2067 | Finish the plinth, water returns and roof edges. Trim the east grilles at 19441. Leave the existing south doors of 19443 and their lamps free. Carry the dry casting way to the solid tin fence. A narrow shaded strip of wet sand runs out at the iron grate. |
| Workshop backs 16926, 16973, 17020, 17053, groups 1717, 1719, 1721, 1723 | The four slabs in the old view were open workshop sides. Each 6.2 m shell keeps the first 2.7 m for its street opening. Fit the beds to the 65 m slabs in the remaining depth. Rolled ribs, folded shields, water gauge, replaced shoe, jackets and flues differ from one shop to the next. The shop roofs still vent to the sky. |
| [Local build](../../../../../src/districts/yard-stair/shapes.ts) and [work](../../../../../src/districts/yard-stair/shift.ts) | The existing camera test reads the shapes before the cold yard fittings. No added solid, moving ground, lamp, camera, route, quest or saved state. The moving pieces share one renderer batch. The worker uses the existing guest list when within 30 m. The iron flower and cooling return stop together. |

## Comparison and cost

Both productions used `/one/`, base `e10e43d71b4d7cf1a6e90bc65ab9020664e96e46`, and film `878defec-7f242b7d.city.gz`. To isolate the art, the second build took only [shapes](../../../../../src/districts/yard-stair/shapes.ts), [look](../../../../../src/districts/yard-stair/look.ts), [cooling](../../../../../src/districts/yard-stair/cooling.ts), [return](../../../../../src/districts/yard-stair/return.ts) and [shift](../../../../../src/districts/yard-stair/shift.ts) at `7adad4514eaa991aabfb1b33604d6c9ac9776dfb`. SHA-256 matched all five. The browser fell back from a local versioned film request (404) to the specified file (200). Chromium WebGPU, desktop 1440 × 900. Portrait and landscape emulate coarse pointers at DPR 2.

### Fixed eyes

Repeat the gap kit from [the proof notes](../PROOF.md) for `gaps/gap-foundry` with one worker, god mode off. Start at (−138, 64.05, 220), yaw 150°, pitch −8°, zoom 1.15, settle 1.6 seconds, 18.64 h, dry, HUD hidden. Desktop and landscape settled at (−138, 64.03, 220) with the eye at (−140.00722, 66.24512, 224.71662), vertical field 52°. Portrait used (−141.01749, 66.59817, 225.22645) at 74°. Near and far are 0.1 and 900 m. All three staged camera records matched. The kit took 60 samples at rest. Columns give median draws and triangles, then median / p95 milliseconds until the page returns and until the GPU queue completes.

| Layout | Source | Draws | Triangles | Page ms | Through GPU ms | Drawing buffer |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| Desktop | Before | 144 | 539,105 | 7.7 / 11.2 | 14.2 / 17.8 | 1440 × 900 |
| Desktop | After | 152 | 543,691 | 5.5 / 6.3 | 12.8 / 13.7 | 1440 × 900 |
| Portrait 402 × 874 | Before | 87 | 410,933 | 3.5 / 4.4 | 5.4 / 10.4 | 603 × 1311 |
| Portrait 402 × 874 | After | 94 | 422,537 | 3.9 / 4.8 | 7.0 / 11.2 | 603 × 1311 |
| Landscape 874 × 402 | Before | 85 | 365,210 | 3.3 / 3.9 | 5.0 / 5.5 | 1311 × 603 |
| Landscape 874 × 402 | After | 91 | 361,432 | 3.2 / 4.4 | 5.2 / 6.5 | 1311 × 603 |

### At the controls

[Replay](../../../../../tools/v3/foundry-cooling.mjs) takes a local `/one/` URL, fresh output directory, layout and route. `desktop approach` and `landscape approach` start at the Slag Heap find (−124.6, 64.05, 197). `portrait return` begins at (−144.5, 64.05, 229.5) by the closed fence. The public m7.lift street switch supplies the starting spot. After this the scripted player uses normal key, mouse or touch events. The runner reads the body, camera, earnings, time and costs, retaining traces on failure.

* Walk through from the old shutter. Compare [the original turn](foundry-cooling/before-yard.jpg), [the rails in use](foundry-cooling/yard.jpg), [the raised hand on portrait](foundry-cooling/palm.jpg) and [the ribs from underneath on landscape](foundry-cooling/under.jpg). Both emulated touch runs completed. The portrait player walked 65.97 m in 26.85 game seconds using 36 trusted touch presses. Landscape covered 96.16 m in 33.43 s using 32. No mouse or keyboard input. All 652 controller samples were grounded and HP, XP and coins stayed at 208, 0 and 25. Time inside the trigger circle was 3.63 s and 3.68 s.
* Desktop approach covered 96.02 m in 34.13 seconds, 23 key presses, 45 mouse moves and 535 grounded reads. The [jacket closed and the hand rose](foundry-cooling/fit.jpg) during 3.52 seconds on the mark. From this lower eye the raised fingertips line up with the front lip. There is room to see the full signal on the portrait return.
* `desktop service` starts in the same court. Walk into the vent, then turn along the four workshop openings and double back from the [fence](foundry-cooling/fence.jpg). Compare [the empty shell](foundry-cooling/before-gauge.jpg) with [the pressure gauge and rolled hood](foundry-cooling/gauge.jpg). This second desktop route covered 58.51 m in 20.70 seconds with 22 keys, 31 mouse moves and 338 grounded reads. Both desktop walks also preserved health and earnings.
* `desktop high` starts at the 164 m sample. The [actual high view](foundry-cooling/high.jpg) was blocked by the awning, street and railing. Four trusted mouse moves looked down without a step. This site cannot prove the low yard from a legal height.
* [After hours](foundry-cooling/dark.jpg) is a separate staged shot of the first fitting `cc0034e3`. Rain, hour 1.2 held, eye (−139, 66.3, 218), target (−134, 66.35, 206.4), field 56°, settle 2.6 s. The closed blind covers the sill and the worker has retired. For the [noon overhead](foundry-cooling/up.jpg) on the final fittings use dry weather, hour 12 held, eye (−129.6, 77, 225), target (−133, 66, 212), same field and settle. It recorded 99 draws and 395,566 triangles. Both use the lens kit with the hero hidden.

The next two tables use uninterrupted browser animation callbacks. Each row covers the same route as its paired row, including screenshot stalls. Peaks can fall in different frames. Heap is the browser’s estimate for JavaScript alone.

| Route | Draws median / p95 / peak | Triangles median / p95 / peak | Peak heap bytes |
| --- | ---: | ---: | ---: |
| Desktop approach before | 192 / 315 / 547 | 790,982 / 1,582,852 / 2,391,108 | 1,798,087,871 |
| Desktop approach after | 198 / 321 / 550 | 804,948 / 1,602,902 / 2,424,269 | 1,939,553,263 |
| Desktop service before | 125 / 279 / 401 | 481,075 / 1,347,543 / 2,109,270 | 1,625,756,245 |
| Desktop service after | 120 / 287 / 392 | 471,173 / 1,348,752 / 2,068,990 | 1,561,251,139 |
| Portrait return before | 96 / 134 / 173 | 417,337 / 721,226 / 862,011 | 768,421,935 |
| Portrait return after | 102 / 141 / 182 | 437,487 / 753,596 / 874,735 | 791,771,131 |
| Landscape approach before | 100 / 157 / 205 | 394,391 / 867,333 / 1,126,532 | 814,307,381 |
| Landscape approach after | 106 / 164 / 208 | 396,723 / 873,126 / 1,144,933 | 832,819,772 |

| Route | ms median / p95 / p99 / worst | Over 50 ms / all | Over 50 ms outside captures |
| --- | ---: | ---: | ---: |
| Desktop approach before | 33.3 / 50.0 / 50.1 / 166.7 | 23 / 1,007 | 20 / 964 |
| Desktop approach after | 33.3 / 50.0 / 50.1 / 200.0 | 29 / 996 | 26 / 956 |
| Desktop service before | 33.3 / 50.0 / 50.1 / 66.7 | 19 / 623 | 18 / 594 |
| Desktop service after | 33.3 / 50.0 / 50.1 / 50.1 | 15 / 609 | 15 / 581 |
| Portrait return before | 33.4 / 50.1 / 50.1 / 100.0 | 42 / 743 | 39 / 706 |
| Portrait return after | 33.4 / 50.0 / 50.1 / 66.6 | 24 / 743 | 22 / 709 |
| Landscape approach before | 33.4 / 50.0 / 50.1 / 83.3 | 37 / 922 | 34 / 878 |
| Landscape approach after | 33.4 / 50.0 / 50.1 / 66.8 | 29 / 930 | 25 / 884 |

The interactive traces clustered around 30 Hz. The 60 Hz goal stays open. Both desktop builds exceeded 395 draws. The landscape crossing exceeded the 1.075 M phone budget beneath the sill in both builds, reaching 18,401 more triangles on the new run. A paired walk includes small camera and timing differences. Exact-eye counts at rest do not establish the cause of a peak during movement. Both emulated touch runs also exceeded 700 MB in the browser’s peak heap estimate. Page allocations, renderer memory and process peaks still need separate measurements. No part of the route is released from the existing cost limits.

## A bad first frame

An early desktop arrival at the Slag Heap find shows a roof suspended in the sky where house 19451 should stand. The two shutters, posts and windows are absent. The original desktop archive also warned of a missing railing table. The file edges-files-BXhL7Hxi.js existed on disk. The HTTP/1.0 access log has no request for it. The next three loads of the untouched archive used HTTP/1.1, backlog 128, and got this file. The warning did not repeat.

The missing house did repeat. With the same archive and only the five Yard Stair production files from `cc0034e3`, on HTTP/1.1, the edge table came back with status 200. The city behind Yard Stair reported awake and asleep meshes visible with one child each, and the street reported visible and awake with five movers at the captures below. For these three captures the player stayed at (−124.6, 64.05, 197). There were no console warnings or page errors. This is evidence against attributing the gap to the railing request alone. These captures use a frozen pre-repair renderer.

| Desktop view | Time after first picture | Draws | Triangles | What the player saw |
| --- | ---: | ---: | ---: | --- |
| [Original arrival](foundry-cooling/original-gap.jpg) | 0.00 s | 93 | 481,825 | Missing house |
| Original turn | 0.83 s | 98 | 487,388 | Missing house |
| First fitting | 0.00 s | 100 | 490,186 | Roof and coping, no walls |
| [First fitting after turn](foundry-cooling/turn-gap.jpg) | 0.77 s | 108 | 517,199 | Still missing |
| [Same position on waiting](foundry-cooling/turn-filled.jpg) | 2.64 s | 92 | 426,825 | House present |
| [Final fittings on arrival](foundry-cooling/seen.jpg) | 0.00 s | 101 | 487,563 | Roof and fittings, no walls |
| Final fittings after turn | 0.67 s | 253 | 1,113,232 | Still missing |
| [Same position after settling](foundry-cooling/changed.jpg) | 2.58 s | 87 | 396,647 | House present |

On the walk back in the first fitting I could see the brass shutter come down over part of the worker’s raised hand. From below, a web under the sill shared a plane with the plate. The check by the water tank was hard to read in shadow. Those views led to a higher lift on the blind, a lower hand, actual separation between the plate and the web, and lighter rolled edges to the steel and gauge. Clearance below the sill remains 2.4 m.

The same live walk on the first fitting covered 96.25 m in 34.33 game seconds, 540 grounded reads, 26 key presses and 46 mouse moves. Three and a half seconds near the mark were ample for the response. Draws peaked at 547 on the return near (−124.99, 64.07, 198.22), triangles at 2,585,501 beneath the sill. The 1,003 animation intervals measured 33.3 / 50 / 50.1 / 166.7 ms at median, p95, p99 and worst. The worst was near arrival. Excluding captures left 20 of 964 above 50 ms. The JS heap estimate peaked at 1,831,880,566 bytes near the same initial house. Both the frame and page targets remain open.

The last desktop approach had no page error or warning. The building was visible on the same turn by +2.58 s and the edge table loaded over HTTP/1.1. On the landscape approach a fallback house was present from the first picture. Yard Stair had not reported its own look by +2.57 s and had done so by the turn at +6.00 s. This comparison isolates the local art at the earlier renderer revision. A later renderer still needs its own live arrival check.

## Remaining review

[Seven fitting checks](../../../../../tests/v3/foundry-cooling.test.ts), the iron flower and rail suites passed together, 15/15. They cover support, the shutter gap, clearance, a running crossing, release, rest, the registered guest and removing the extra twice. The scoped type check passed. The unedited pictures above come from the same observations as the cost rows. The retained runs are `before-d`, `before-p`, `before-l`, `first-d`, `polished-d` and `polished-p`, each with its own camera or input record.

This builder pass covers one address. It has no combat encounter or local outage. The door, blind and worker do not replace the nearby mission or change an engine. Physical phones, an independent walk, the wider flight corridor, combat approaches, weather in motion, actual release memory and first-frame streaming remain open.
