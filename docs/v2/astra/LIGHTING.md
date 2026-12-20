# Daylight and the counter in Covered Road

20 December 2026 · [Graphics Maxx](GRAPHICS-MAXX.md) · [Review sheet](REVIEW-MATRIX.md)

### G3 · Turning from a roof to a shop

The first meter could turn a lamp into a broad white patch. It also scaled opacity with exposure, which interacted with the output pass when exposure fell below one. The current path meters RGB, keeps the output opaque and eases bright and dim moves at different rates. It estimates the range of light in view as well as the average. Large changes get a faster first response. Two small passes on the GPU retain the previous correction. No frame goes back to the CPU for metering.

![First meter on the left, current meter on the right. Market steamer, Ward laundry, Square machinery.](photos/daylight.jpg)

Top to bottom, compare the steam by the Market sign, the edge of the Ward uniforms and the doors beside the Square lift. The camera is held. Residents and steam can move between takes.

| Chrome, daylight | Views in range, A → F | Level directions only | Tighter reference | Mean grey, F | Near black, F |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 WebGPU | 347 → 563 / 600 | 240 → 377 / 400 | 166 → 374 / 600 | 37.44% | 9.40% |
| 402 × 874 WebGL2 phone tier | 331 → 520 / 600 | 240 → 351 / 400 | 162 → 331 / 600 | 37.29% | 9.48% |

[Grey](../../../v2/tools/grey.mjs) checks both mean grey of 31–42% and 3–15% of pixels below 15% grey. The tighter count uses 32–39% and 5–12%. Of the 80 portrait misses, 43 have too much shadow and 37 too little. All 600 portrait means fell within range. Play on a physical phone still needs a separate check. A picture of a wall can pass this test.

**Reproduce.** Freeze the same game around `ae4f3e95`. Swap only `v2/src/look/{meter,post}.ts` between the first meter (`b04a0f48`) and this version. In each tier use one reference file for both passes. Record 16 sites per district and four on the train. At each site inspect four bearings, up and down. For portrait add `--tier=phone --gl=1` to all captures and change the settle count to 28. The local evidence folder `04-light` holds the originals, the two reference lists, intermediate meters and complete JSON reports.

```sh
node v2/tools/turns.mjs --url="$GAME" --out=/tmp/ref --seed=94236
node v2/tools/turns.mjs --url="$FIRST" --out=/tmp/a --seed=94236 --replay=/tmp/ref/results-0.jsonl --settle=36
node v2/tools/turns.mjs --url="$CURRENT" --out=/tmp/f --seed=94236 --replay=/tmp/ref/results-0.jsonl --settle=36
node v2/tools/compare-turns.mjs /tmp/a/results-0.jsonl /tmp/f/results-0.jsonl
```

A fresh survey exercises the camera, while replay fixes the lens. Zero camera points classified inside a solid on the paired test. Manual inspection found obstructed Market and Archive views. The awnings and stair landing have separate fixes (`8d8c3463`, `f2735d33`). Do a fresh walk after changing collision or moving a building.

#### Rapid turns on a shorter frame budget

Chrome updates the render clock on every display refresh. At half rate the phone can skip an update between two presented frames. The old iris used just the last tick. In 96 samples the mean interval between frames was 33.33 ms and the mean tick was 17.86 ms. The new iris counts elapsed time between readings, retaining the 100 ms cap when returning to the game.

| Live phone camera, 402 × 874 WebGL2 | Last tick | Elapsed |
|---|---:|---:|
| Both targets met | 383 / 600 | 491 / 600 |
| Both targets on level bearings | 288 / 400 | 336 / 400 |
| Tighter reference | 191 / 600 | 281 / 600 |
| Mean alone in range | 515 / 600 | 594 / 600 |
| Too much / too little shadow | 131 / 37 | 74 / 32 |

Build `f7dec192` twice, changing only [meter.ts](../../../v2/src/look/meter.ts). Run `node v2/tools/turns.mjs --url="$GAME" --out="$FRESH_DIR" --seed=94236 --tier=phone --gl=1` against each. These turns use a moving camera spring. The two runs share the same sites and requested directions, and the lens can settle differently. 121 views came into range and 13 fell out. Neither run detected an embedded camera. Keep this measure separate from the fixed-lens table above. See the local `09-performance/turns-iris-*` images, raw readings and frame traces.

### G6 · A readable exchange

![Attack footprint, timed parry, jade trails and reply at the stairs](photos/parry.jpg)

A staged cleaver attack on the actual street. The floor shape marks reach and direction, the moving stroke gives timing and the crossed trails acknowledge a precise parry. A normal block must remain visually distinct. The original portrait camera hid the opponent behind an orange cloth sign. The six shop aprons now leave the near camera path clear. The local `05-fx` sequence retains the failed frame and both timings. Run the [warning](../../../v2/tests/combat/warning.test.ts) and [impact](../../../v2/tests/render/parry.test.ts) tests together. A moving fight in a crowd and a player's unaided ability to read the cue remain playtest questions.

### Eighteen Steps and the station roof

At Fei’s bench the old shelf could fill the entire view. The opening now frames the street over the two lasts. The handwheel and the barber’s moving pole give the two trades different silhouettes. In a matched daytime set of ten views per tier, the number inside both exposure limits increased from 18 to 20 out of 20. The camera transforms matched across the two builds. The landing on the phone tier went from 251 draws and 1,011,028 triangles to 251 and 1,011,655. Both exceed the phone budget. Five of ten views still fell outside the dark-pixel limit with the tutorial showing.

The station gained a reverse Train Street sign under the arched roof. A phone survey covered sixteen locations at six headings each. The Courier remained visible in 95 of the 96 views. Looking up beside dispatch still hid him in one. The number inside the light limits dropped from 81 to 79. Inspect the area in motion and retain the new direction cue while tuning the dark turns.

[See the shoe bench and barber in the field notes](https://nine-dragon-field-notes.raynos.chatgpt.site/#shoemaker). These are screen captures from Chrome running on a Mac.
