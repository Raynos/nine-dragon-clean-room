# The 6:10 and the cable car

[Repair B01](../REVIEW.md#the-thirteen-repairs) · [Acceptance walks](../PLAY.md#repair-the-path-under-the-player)

## V02 · Steel on the 6:10

**Partial evidence, 29 December 2026.** A desktop player reached the Rail King in the production game at `eed349ae4`, city `878defec`. The approach began at the [M1 completion save](../../../../../tools/chain/kept/m1.json). The route used the hook on the wall, tea with Fong, the stairs, the bridge, the jump prompt, sixteen C strikes and the visible dialogue Skip. Two earlier wall approaches missed. No warp, rescue, altered progress or clock override entered the route.

The open door showed the ladder, runner, racks, bags and lit cabin. At the duel Tao stood on the panelled roof of car nine beside the girders, at (158.925, 282.100, −0.700) with 113 HP. The device supplied 16 interstage locations. The steel fragment shader took 15. The 14 attributes in the vertex entry point measure something else. The pipeline became ready and the device reported no error. The [saved game](../../../../../tests/v3/coach/m2.json) preserves the storage written by the game's own page exit at this point.

The [M19 save](../../../../../tests/v3/coach/m19.json) came from the same build. Starting at the [M18 completion save](../../../../../tools/chain/kept/m18.json), the player walked to the travel stop, chose Red Door on the map, spoke to Fei and pulled the band. The camera looked down a continuous wet roof between the low brass rails. Tao stood at (127.5625, 282.110, −0.700) with 917 HP. The shader used 15 of 16 locations and the pipeline completed without a device error.

A separate desktop M19 diagnostic at `8a68d5ad6` used a staged start. The Twin knives took damage. Staged entries count for diagnosis only.

### Desktop Continue

In an initial M2 trial at `0aba56575`, the Rail King closed from 6.38 to 1.65 m and lost 32 HP. The rider stayed grounded over 26.125 m in 164 samples. The camera showed the steel panels, vents, planks and lit windows on the near side of car nine. Five cache signals lacked individual request details. This trial is excluded from the cold count.

**One measured cold start per mission.** The two subsequent runs on that build used separate clean Chrome 159.0.8154.112 sessions at 1440 × 900 with WebGPU on Metal 3. Each transferred 15,787 bytes for the page and 3,248,534 for the city. The five reuse events in each trace were inline SVG images. Neither session used a cached HTTP response. Both steel shaders compiled with locations 0 through 14 on a device with 16. Both pipelines were ready throughout play. The renderer reported zero failed or missing shaders.

| Mission | Samples | Game time | Travel | Gap to roof | Foe distance range | Damage dealt |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M2 · Rail King | 158 | 6.18 s | 26.20 m | 29.67–30.07 mm | 1.61–6.35 m | 32 |
| M19 · Twin knives | 157 | 6.23 s | 24.76 m | 28.82–39.99 mm | 1.83–21.91 m | 321 |

Tao stayed grounded in both runs. The King stood on the numbered roof above the lit side panels. On the downhill run the fighter advanced between the low rails, across the planks and vents. Two visible hits of 157 and 164 matched the health loss. Both runs warned of multiple KTX2 loaders. M19 also warned of a draw with zero indices. Neither run had a validation error.

The open door was seen on the M2 approach. The first downhill combat pictures did not establish an exterior door view.

### V11 · Three new cold runs per train

The production build at `bf44bb6ba` ran from the local media server with HTTP caching disabled. Each row started in a clean browser profile in Chrome 159.0.8154.112, using WebGPU. M2 used a normal Rail King save earned in the third continuous walk. M19 used the earlier [downhill save](../../../../../tests/v3/coach/m19.json). These short replays measured the active train fight after Continue. They used ordinary mouse or emulated touch input.

Each start transferred 15,787 bytes for the document and 3,248,534 for the city. The five memory reuse events on each page were inline images. Two earlier attempts on a different local server reported HTTP connection resets, so neither counts. Each of the ten starts below showed nine matching bodies and roofs. The steel fragment shader used locations 0–14 on desktop and 0–12 on the emulated phones. The device limit was 16. The pipeline stayed ready throughout the samples. The rider stayed grounded in every frame. No shader, validation or cold-load error occurred.

| Fight and layout | Frames | Time (s) | Travel (m) | Foot gap (mm) | Foe range (m) | Damage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M2 desktop 1 | 161 | 6.30 | 26.87 | 29.78–31.27 | 1.70–6.33 | 103 |
| M2 desktop 2 | 162 | 6.18 | 25.88 | 29.70–39.99 | 1.67–6.39 | 104 |
| M2 desktop 3 | 155 | 6.08 | 25.38 | 29.78–39.99 | 1.70–6.38 | 99 |
| M2 portrait | 170 | 6.28 | 26.38 | 29.71–39.99 | 1.70–6.38 | 99 |
| M2 landscape | 172 | 6.30 | 26.46 | 29.66–39.99 | 1.61–6.38 | 32 |
| M19 desktop 1 | 155 | 6.25 | 24.90 | 29.84–39.99 | 1.75–21.91 | 572 |
| M19 desktop 2 | 155 | 6.17 | 24.70 | 29.84–39.99 | 1.82–21.91 | 321 |
| M19 desktop 3 | 158 | 6.23 | 24.61 | 29.78–39.99 | 1.82–21.91 | 321 |
| M19 portrait | 171 | 6.27 | 24.71 | 29.78–39.99 | 1.83–21.91 | 321 |
| M19 landscape | 164 | 5.92 | 23.66 | 29.82–39.99 | 1.84–21.91 | 157 |

All ten runs warned about multiple KTX2 loaders. The desktop M19 runs warned about a draw with zero indices. The first desktop M19 run included two extra vertical pans. Tilting up from the middle of the roof showed the rail beside the rider. The end doors remained out of sight.

### V11 · Same fights with all four street painters

A second pair of production builds ran the same two saved fights on the emulated phone. `bf44bb6ba` left out the fronts, signs, lift cars and street stalls. `16df2095b` kept them. The four missing-painter warnings disappeared. Each run used its own fresh profile and a fresh HTTP load. The KTX2 loader warning remained.

| Car and layout | Before MB | After MB | After draws | After triangles | Travel (m) | Damage |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| M2 portrait | 291.2 / 291.2 | 365.9 / 365.9 | 159 / 283 | 1,085,091 / 1,803,804 | 27.28 | 108 |
| M2 landscape | 289.5 / 289.5 | 366.4 / 366.4 | 172 / 283 | 1,304,525 / 2,067,928 | 26.71 | 103 |
| M19 portrait | 391.1 / 401.8 | 496.9 / 504.3 | 241 / 268 | 1,303,435 / 1,600,152 | 23.61 | 157 |
| M19 landscape | 461.1 / 485.0 | 479.6 / 503.9 | 273 / 301 | 1,848,831 / 2,053,537 | 23.71 | 321 |

Pairs show the median and peak sampled frame. MB here is the renderer's tracked total in millions of bytes. Draws, triangles, travel and damage are from the build with all four painters. The phones used the same desktop GPU with a coarse pointer and the production phone tier. These are short samples during a moving fight. The M19 variation alone is enough to rule out treating the deltas as a per-painter price. No sample lost ground contact.

| Rail King · portrait | Twin Knives · landscape |
| --- | --- |
| ![Roof of car nine from the lit window side](coach/car-nine.jpg) | ![Standing together on the wet plated roof during two contact hits](coach/twin-knives.jpg) |
| The nearer rail and the top seams hold their depth over the lamps in the windows. | Both hits register over the steel. The near edge leaves space to see where Tao's next step can land. |

These side and roof views leave the M19 exterior end door unverified. Earlier attempts to tilt back at the rail showed the glass side and roof. The controls covered the low part of the end face. They supplied no combat measurement.

### Repeat a cold read

Serve the production page with the corresponding city and caching disabled. Give [the probe](../../../../../tools/v3/coach.mjs) an unused directory. Each invocation opens and closes one session. It restores an ordinary Continue before Play, observes the requested GPU device and follows the visible coach matrices under the rider. It writes screenshots, the frame trace and a report. [The checks](../../../../../tools/v3/coach-check.ts) require nine bodies and roofs, a compiled steel shader within the device limit, travel, contact, pursuit and damage. Inspect the pictures as well. A matching matrix cannot establish that the sides, doors or roof look complete.

```sh
out="$(mktemp -d)"
node tools/v3/coach.mjs http://127.0.0.1:54106/one/ "$out/m2-desktop" m2 desktop
```

To use a later normal Rail King or downhill save, point `COACH_SAVE` at the unmodified Continue JSON. The probe checks that the preceding story is complete and the named duel is active. Set `COACH_SESSION` to give this job a private browser.

Use `m19` in place of `m2` for the downhill train. The two touch layouts use Chrome emulation at 402 × 874 and 874 × 402, each at device scale 2. Use `portrait` or `landscape` in place of `desktop` with a new directory each time.

## V03 · The first inspection

On the first frame of the cut to Ho, the bag and the two sole shadows had passed the renderer’s upload gate. The carrier’s new close mesh waited a frame. In the [boarding check](../../../../../tests/v3/coach-boarding.test.ts) the passenger now uses the same close mesh on the last approach and in the first frame inside. This is confined to the cable car.

On a fresh 1440 × 900 desktop start with `27b6f411` and the approach change in `d157c100`, the first picture of the conversation was number 273. The close body, one bag and two sole shadows all passed the renderer’s gate together on that picture and each of the next 39 samples. The inspection, 0.85 s and 3.82 s pictures all showed the bucket above the caption.

On the phone tier the passengers also lost their held objects when the night reflections switched off. [The luggage check](../../../../../tests/v3/coach-luggage.test.ts) follows the actual hand, one bag instance and two sole shadows for 16 frames. The handle stayed within 1 mm of the intended grip. The reflection stays off.

In a staged diagnostic the bucket grip was below the desktop frame 0.93 and 3.94 seconds into Ho’s first line. Ho now raises his left hand and holds the pail upright. A fresh desktop start using Play, W and E showed the open rim above the caption at the cut, a second later and after nearly four seconds. [The pose check](../../../../../tests/v3/coach-cabin.test.ts) projects the rim through the same lens at all three aspect ratios from half a second through six seconds. Its lowest projected y was −0.256 and its largest absolute x was 0.814 on a scale from −1 to 1. The camera is unchanged. These projections and the phone luggage check exercise geometry without a mobile browser.

## V03 · Moving support

At the M1 conversation on the cable-car roof, after a second to settle, Tao stood 29.810 mm above the deck. With no controls pressed he lost 16.750 mm in the next 90 seconds. His collider stayed grounded. The controller kept returning a downward correction of 0.0031 mm at the same float32 height (252.800003 m). His feet accumulated it in double precision even though his capsule could never move by that amount.

[The physics change](../../../../../src/core/physics.ts) ignores a grounded correction only when the requested vertical movement is zero and applying the correction leaves the capsule at the same float32 height. It applies wherever the controller runs. A real change of elevation still reaches the feet.

[The stationary check](../../../../../tests/v3/coach-support.test.ts) runs the city cable car, conversation marks, shield, fight and duel opponent for 216,000 consecutive physics ticks at 60 Hz. It uses no movement input, clock jump or recovery. The rider stayed grounded for one simulated hour. His position was unchanged and the measured gap held at 29.993 mm. His feet and Zhen’s differed in height by at most 0.830 mm. This checks simulation time. The browser runs remained short.

[The movement checks](../../../../../tests/v3/coach-movement.test.ts) run both ways over a slope through 256 m and jump from 255.95 m. The rider walks onto a cage lift at 249.14 m, reaches 269 m without losing contact, steps onto the landing and stays still. On the 6:10 he crosses each of eight couplings in both directions with and without the low rails. All 32 changes of supporting car happened in motion, with zero airborne ticks.

On the outbound cable car the capsule itself settled 1.099 mm. The maximum error between the feet and the capsule bottom, including horizontal displacement relative to the deck, stayed below 0.005 mm on both legs. The rider remained grounded and stopped settling at both stations.

```sh
node tools/test.mjs tests/v3/coach-boarding.test.ts tests/v3/coach-cabin.test.ts tests/v3/coach-luggage.test.ts
node tools/test.mjs tests/v3/coach-support.test.ts tests/v3/coach-movement.test.ts
```
