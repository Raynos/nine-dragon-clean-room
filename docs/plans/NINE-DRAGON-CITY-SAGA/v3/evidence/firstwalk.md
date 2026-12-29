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

Append `miss` after a layout to leave the straight line, jump the west railing, land on the market catch and take the iron stairs back to the gate. This path uses scripted input and known corners. It can test recovery and timing. It cannot tell us whether an unprompted person would find the route.

## V03 · What held the player up

City piece 2338, the third slab, is centred at (−8.8, 248.85, 78). That exact point appears in the [Night Market list of hidden solids](../../../../../src/zone/city/unseen/878defec/night-market.json). The city [marks it hollow](../../../../../src/zone/city/bodies.ts) and [does not build its collider](../../../../../src/core/physics.ts). The square painted the step and supplied only its rails. A test that built the square with a second solid under every painted tread hid the fault.

In `5e5326c6` all five treads have their own floor. The boarding mouth opens to 5.9 m and tapers to 4.9 m at the car. The handrails turn in along each tread, the marker lands on the penultimate step and the actual boarding offer is still at the car. A separate net at 231.55 m catches anyone jumping into the open middle of the square. It flexes on landing, with a canvas path to the opening in the iron stair. From the floor, each landing and the two galleries the tracker names the climb before the car.

### Physics

The [Gate regression](../../../../../tests/v3/firstwalk.test.ts) failed first without the city's old floor. It now checks six lines through the gate and back, then both sides and the nose on foot, dodging and jumping twice. In the [market regression](../../../../../tests/v3/firstwalk-market.test.ts) the first 25.45 m drop killed the player at (6.5, 226, 116.1). After the repair all eight sampled drops registered net contact and ended with 100 HP. Each body could walk up to the first gallery. The [return test](../../../../../tests/v3/firstwalk-way.test.ts) follows the moving target back to the square from the net and the floor, and checks the red stair's eight flights.

The wider Gate edge sweep on `72610018f` found 16 deaths. The same sweep after the change checked 1,162 edges, attempted 341 leaps and counted 197 net interceptions. All 11 longer drops outside the net let the player walk away. No deaths, resets, endless falls or trapped landings. This sweep counts a net by intersection. The separate eight drops above exercise the live collision response.

```sh
node tools/test.mjs tests/v3/firstwalk.test.ts tests/v3/firstwalk-market.test.ts tests/v3/firstwalk-way.test.ts
DROPS=1 ONLY=dragon-gate TRACE=1 node tools/test.mjs --minutes 5 tests/zone/rails-hold.test.ts -- -t 'leaps at every edge of a floor' --disableConsoleIntercept
```

### V03 · Through the car door

The original coach reaches z = 73.90. The new last step started at z = 73.35, inside its body. A test caught the overlap. In `7e13d2cd` the step starts at z = 74.02 and its lamp, handrail and cane case stay on the lookout. The edge sweep including this change and the open temple (`46124daa`) covers 1,167 edges, with 341 leaps, 197 net interceptions and 11 long drops that let the player walk away. Four attempts did not move the character. The sweep recorded no death, trap, reset or endless fall.

On 29 December the V03 route changes through `7e13d2cd` were built in isolation over the same `8a68d5ad6` page. **All six fresh starts boarded with 100 HP.** The run continued until the inspection conversation began in M1. The same older HUD is visible on both sides of the comparison. The coach interior and subsequent HUD changes have their own checks.

| Chrome layout | Before | Straight after | Settled with Get in | Feet at rest | Missed on purpose, net to gate | Elapsed to Get in after a miss |
| --- | --- | --- | ---: | --- | ---: | ---: |
| Desktop | [Under the tread](firstwalk-before-desktop.jpg) | [On the landing](firstwalk-after-desktop.jpg) | 7.57 s | −10.25, 249.23, 76.21 | 18.13 s | 23.12 s |
| Portrait | [Under the tread](firstwalk-before-portrait.jpg) | [On the landing](firstwalk-after-portrait.jpg) | 7.79 s | −10.25, 249.23, 75.89 | 20.33 s | 25.50 s |
| Landscape | [Under the tread](firstwalk-before-landscape.jpg) | [On the landing](firstwalk-after-landscape.jpg) | 7.79 s | −10.25, 249.23, 76.00 | 20.74 s | 25.91 s |

On a [deliberate miss](../../../../../tools/v3/firstwalk-miss.mjs), jump the west rail near z = 116.8. Feet first touch at y = 231.58. The tracker names the crossing and the stair. Cross to the amber stitching on the east side, follow it south to the gap in the rail and turn right. Climb beside the southern, western and northern walls. Turn left round the stalls and cross to the gate. The return clock stops at z = 86.5. No map, flight, rescue or reset was used.

These are repeatable input runs with scripted landmarks, including Chrome touch emulation. The independent unassisted starts and the physical phone check still need their own evidence.

## Repeats with the later square and HUD

Starting with the six runs in the table, the 29 December series through `ab2695b4` reached inspection on **10 of 10 straight approaches** and **11 of 12 direct attempts to miss on purpose**. Every recorded net landing left the player at 100 HP. These totals span successive builds. They exclude the earlier development runs before the step clearance repair, optional jobs, a longer gallery test and the two full parade visits.

| Layout | Straight to inspection | Time to settle with Get in | Net then direct stair to inspection | Net to gate on completed runs |
| --- | ---: | ---: | ---: | ---: |
| Desktop | 4 / 4 | 7.57–7.75 s | 4 / 5 | 18.13–18.95 s |
| Portrait | 3 / 3 | 7.70–7.79 s | 4 / 4 | 20.24–21.13 s |
| Landscape | 3 / 3 | 7.70–7.79 s | 3 / 3 | 20.53–20.74 s |

On the interrupted desktop attempt the script held west after reaching the 237 m landing. It walked down the open gallery and then kept pushing into the other side of the rail at x −7.99, z 106.11. The character stayed alive, grounded and free to walk. The tracker pointed back to the corner and said “Follow the gallery to the iron stair”. I changed the input script to lift off the key at the corner. A direct repeat reached the gate in 18.95 s. In a separate `gallery` run I deliberately took the wrong turn, checked those words, doubled back to the open corner and reached the gate in 21.71 s. Both entered the inspection conversation.

The [Gate visit](dragon-gate.md) adds an ordinary paid reason to go down the last flight. The seller, the market and both ways of keeping the head have separate evidence there.
