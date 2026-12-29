# From Play to the first car

[V3 remake](../../2026-12-29-codex-v3-remake-PLAN.md) · [Repair B02](../REVIEW.md#the-thirteen-repairs) · [Acceptance walks](../PLAY.md#repair-the-path-under-the-player)

## V02 · Before repairs

**Confirmed on 29 December 2026.** A fresh player can hold straight ahead from the opening square, pass through the middle of the gate and fall through the paving before the last step. On each run the player landed on a steel support underneath the lookout. The tracker read “80 m on foot” and “By way of Dragon Gate Square” while pointing down. No stair was named.

Tested on the production build of `8a68d5ad6`, city `878defec`, served locally. The [input probe](../../../../../tools/v3/firstwalk.mjs) used the ordinary entry page and a fresh browser for each run. It activated Play, held W or dragged the stick straight up, released at the stop line or on a fall, then waited for quiet feet. Normal drawing and game time. No change of pose, camera, save, combat or weather. Elapsed times begin with the first input sample and include settling. Ground coordinates are metres in x, y, z order.

| Chrome layout | Start | Settled after | Settled at | Result |
| --- | --- | ---: | --- | --- |
| Desktop 1440 × 900 | −10.30, 250.03, 120 | 7.69 s | −10.15, 246.24, 77.32 | Night Market under the car |
| Portrait 402 × 874, emulated touch | −10.30, 250.03, 120 | 7.71 s | −10.16, 246.39, 77.20 | Night Market under the car |
| Landscape 874 × 402, emulated touch | −10.30, 250.03, 120 | 7.76 s | −10.16, 246.37, 77.22 | Night Market under the car |

Each run failed before boarding. At x = −10.14, z = 78.18 on desktop the feet were already below the third slab, which is drawn from x = −10.6 to −7. The lower view framed the underside of the lookout and a riveted beam. On portrait the hero filled the lower right corner with the underside directly over his head. The inspection camera remains untested here. B03 also reproduced on desktop with the voice credit, frame counter, Fly and rough version note during ordinary play. Both touch runs displayed the credit, frame counter and Fly.

### Repeat

Use a local build of the page with the matching city in its films folder. Name a fresh output directory. The probe writes the start and stop frames, a trace and, when successful, the inspection frame. Failure leaves a nonzero exit status. Run the layouts separately.

```sh
out="$(mktemp -d)"
for layout in desktop portrait landscape
do
  node tools/v3/firstwalk.mjs http://127.0.0.1:54102/one/ "$out" "$layout"
done
```

This is a reproducible controller check. Human starts, intentional misses, real phone play and the full release checks remain separate.
