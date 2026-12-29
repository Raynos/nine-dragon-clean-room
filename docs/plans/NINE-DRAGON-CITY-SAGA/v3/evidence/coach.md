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

Two more cold desktop starts per mission and the portrait and landscape browser checks remain open. The open door was seen on the M2 approach. The downhill combat pictures do not establish an exterior door view.

### Repeat a cold read

Serve the production page with the corresponding city and caching disabled. Give [the probe](../../../../../tools/v3/coach.mjs) an unused directory. Each invocation opens and closes one session. It restores an ordinary Continue before Play, observes the requested GPU device and follows the visible coach matrices under the rider. It writes screenshots, the frame trace and a report. [The checks](../../../../../tools/v3/coach-check.ts) require nine bodies and roofs, a compiled steel shader within the device limit, travel, contact, pursuit and damage. Inspect the pictures as well. A matching matrix cannot establish that the sides, doors or roof look complete.

```sh
out="$(mktemp -d)"
node tools/v3/coach.mjs http://127.0.0.1:54106/one/ "$out/m2-desktop" m2 desktop
```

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
