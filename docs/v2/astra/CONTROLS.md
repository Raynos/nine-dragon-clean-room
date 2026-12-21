# Movement and camera controls

## Findings

In production desktop Chrome, releasing the mouse during a held keyboard attack also released the keyboard’s shot. Leaving pointer lock with a movement key down paused the game while its movement vector still showed full input. Physical controls now retain their own presses until they release. Pausing or losing the page clears buffered controls and look. The first right-click can engage sights while it takes pointer lock. A left focus click still takes lock without firing. Phone thumb state clears on cancellation, loss of capture, menu transitions and viewport resize. A thumb steering the camera can coexist with another holding jump or fire without competing camera deltas.

The game previously returned a roof rider to the station as soon as they fell 8 m below the train. On a real approach above Temple Court, this interrupted an open umbrella with a 42.5 m position change. The game now checks whether the player can land on open geometry in an unlocked district. The browser trace caught the moving roof at 13.02 m/s and then steered down 11.10 m to Temple Court. It recorded a maximum 1.50 m rendered position interval, including the independent renderer and input sampling cadence. The simulation regression verifies the same route without a rescue and a separate void drop that still returns the rider to a platform.

## Browser results

| Check | Desktop Chrome | Emulated touch |
|---|---|---|
| Run along the Station platform | 5.88 m in 1.00 s | 6.45 m in 1.37 s |
| Jump and hold to deploy the umbrella | 2.17 m ascent before release | 2.15 m ascent before release |
| Hook from the kitchen approach and land | 1.13 s, 1.16 m rise | 1.15 s, 1.16 m rise |
| Board at the Square, ride to West Market and exit | 21.73 s aboard | 21.68 s aboard |
| Board at West Market, ride back to the Square and exit | 61.96 s aboard via Eighteen Steps | 21.80 s aboard on the returning train |
| Jump and glide from the moving roof to Temple Court | 11.10 m drop in 5.75 s | 13.26 m drop in 6.90 s |
| Largest rendered position interval on roof descent | 1.50 m | 0.72 m |
| Third-person return heading after drawing the crossbow, engaging sights and holstering in a fight | 3.54° change | 3.93° change |

Rail times are simulation seconds from boarding to standing on the arrival platform. Both devices held sights after the first release and cleared them on the second press. The quiet platform tests returned to the original rendered heading. The phone also resumed movement and jump after an injected hardware touch cancellation and a portrait-to-landscape change. A redundant orientation callback had been re-clearing fresh gestures after the viewport had already changed. The touch layer now resets a second time only when the dimensions, safe area or handedness actually change.

The full-geometry simulation also double-jumps from the Station platform onto a passing roof, starting on ordinary ground. The focused suite passed 35 tests, including carriage combat and the ending.

## Putting the crossbow away

Watch the Cleaver Boy’s front foot when the crossbow drops. His overhead warning and the red angle on the platform should tell you where to step. On the rack, watch the green ring. A second tap just before the wrist recovers should carry you up with the laundry.

| Looking down the sights | Back in melee | Catching the laundry rack |
|---|---|---|
| ![The crossbow points at the approaching Cleaver Boy.](photos/active-threat-sights.jpg) | ![The camera returns behind the Courier as the attacker signals a running chop.](photos/active-threat-return.jpg) | ![The Courier lands under the green ring on the rising laundry rack.](photos/on-moving-laundry-rack.jpg) |

These images come from the [public build](https://raynos.github.io/nine-dragon-clean-room/play/) at 390 × 844 with touch emulation in Chrome. The test places a level-two Cleaver Boy nine metres away so each run starts at the same distance. It uses a separate save beside the laundry crank. During combat the heading changed by 5.29° with touch and 4.98° with mouse and keyboard. It stayed steady on the quiet platform with both controls. A tap 133 ms before recovery caught the rack as it rose at 6.65 m/s. Physical phone handling still needs a player check.

## Goods Yard rack

The first laundry route tells the player to use the green ring when the rack starts rising. A throw tapped at a marked ring during wrist recovery can now wait briefly for the wrist, while retaining the selected ring. The game still checks the ring’s distance, line of sight and availability before casting.

An emulated phone walked from the Goods Yard save point to the crank, raised the rack by touch, hooked it, cut the line and tapped the same marked ring again. The trusted second tap arrived 0.133 s before the end of recovery. The Courier caught the line without another tap and landed on the rack while it was moving at 7.05 m/s. The focused 26-test run covers four points on the rising rack, its ordinary route and ladder, the Switch House, and train-roof recovery.

## The last train

On approach to the rear platform mark, the objective leads to carriage three. The instruction to board depends on the actual door on that side of the platform. At the mark, a closed door gives a waiting instruction. The arrival estimate follows the train that the dispatcher calls, including after Continue. The counter clears as you board.

During a continuous phone-tier run the courier spent roughly twelve seconds at that mark with no direction input. Before the change the objective asked the player to board throughout the wait. The first test also caught a stale 96-second estimate when the train had already been called in and was twelve seconds out. The test now watches the live arrival, door opening, boarding and move to the transmitter. The same test file resumes a pending finale and boards again.

## Tower Yard

The approach to Pang exposed two separate problems. Walking within earshot of Pang let a question about the Night Porter take priority over showing him a ticket. The campaign could stall there. An active conversation now has priority as you approach. The Station test walks in from outside talking range and checks that the optional question returns. Both chapter routes reached the finale after this fix.

The camera could also turn a straight walking input away from the stairs when a roof pressed the lens forward. Walking the same stair up to the platform and straight back now returns within 3 cm of the starting lateral coordinate. The camera can still pivot at rest. While sorting, the three loading bays stay in the same order. The parcel now rides the weighing lift, with an unobstructed view of the loading lamps and the coach’s words.

A browser probe on `b751344e` placed the Courier at the desk, used ordinary movement and interaction to load all three parcels and checked the timed result. Each run earned the 17 coins and Cinnabar luggage cord. The last two rows used Chrome touch events on a Mac.

| Layout | Input | Record | Frames with two or more prompts | Overlaps |
|---|---|---:|---:|---:|
| 1320×780 | Keys | 14.22 s | 501 | 0 |
| 402×874 | Touch, portrait | 14.22 s | 494 | 0 |
| 844×390 | Touch, landscape | 14.23 s | 486 | 0 |

The overlap check counts intersections greater than one pixel on both axes between the bark, action, note, banner, hint and direction prompt. These times use the loading windows directly. A first-time player will need time to read the signs and find a bay. The [three-parcel exercise](https://nine-dragon-field-notes.raynos.chatgpt.site/#freight) uses the actual frames at the register.

The repeat run on `7d270a06` covered those same layouts in 14.22, 14.25 and 14.25 seconds. Portrait practice also delivered all three parcels. The coach acknowledged completion, no record appeared and the purse stayed empty. Across the four trips, 2,083 sampled frames displayed two or more prompts. None overlapped or ran off screen.

## Reproduce

Use the save exporter and frozen production build from the [save audit](STABILITY.md). Run the control probe against the completed open-gates save export with Playwright and local Chrome. Each fixture opens a fresh browser and uses the real Continue button.

```bash
export PLAYWRIGHT_MODULE=/path/to/playwright
node tools/bench/dispatch.mjs http://127.0.0.1:47858/ /tmp/dispatch-keys
node tools/bench/dispatch.mjs http://127.0.0.1:47858/ /tmp/dispatch-tall --portrait
node tools/bench/dispatch.mjs http://127.0.0.1:47858/ /tmp/dispatch-wide --landscape
node tools/bench/dispatch.mjs http://127.0.0.1:47858/ /tmp/dispatch-practice --portrait --practice
node tools/playtest/controls-browser.mjs http://127.0.0.1:47858/ /tmp/nd-qa-save.open-gates.json /tmp/controls-desktop.json
node tools/playtest/controls-browser.mjs http://127.0.0.1:47858/ /tmp/nd-qa-save.open-gates.json /tmp/controls-phone.json --phone
node tools/playtest/controls-browser.mjs http://127.0.0.1:47858/ /tmp/nd-qa-save.open-gates.json /tmp/controls-roof.json --roof-only
node tools/playtest/controls-browser.mjs http://127.0.0.1:47858/ /tmp/nd-qa-save.open-gates.json /tmp/controls-rack.json --phone --rack-only
pnpm test tests/input.test.ts tests/combat/touch.test.ts tests/combat/lens.test.ts tests/chapter/ride-exit.test.ts tests/chapter/carriage.test.ts tests/chapter/ending.test.ts tests/chapter/escape.test.ts tests/stack-rail-art.test.ts --maxWorkers=2
```

The dispatch commands each start a fresh chapter at the counter. They save an image for each order and each delivery, plus the requested tracks, rewards, errors and HUD measurements in `result.json`. The other commands use the exported save.

The control probe records the renderer, input state, heading, pose, carriage ownership, world position and simulation time. `CONTROLS_IMAGES=/tmp/controls-frames` saves the melee, aimed and returned views. `--train-only` isolates the platform circuit. `--skip-train` isolates running, camera, interruption, jump, umbrella and hook. `--aim-only --baseline` reproduces the historical mouse and pointer-lock failures against the pre-fix build.

The fight fixture places a real active opponent at a fixed starting distance. The platform circuit starts from an adjusted saved point and lets the regular timetable run. The roof fixture starts just above an already-moving car to isolate roof contact followed by a trusted jump and glide. These setups leave movement, cast, landing, firing and camera code running normally. Desktop evidence uses WebGPU. Phone evidence uses Chrome’s emulated touch and phone-tier WebGL2. These traces cannot establish how physical Safari handles OS interruptions or how comfortably a person reaches the controls. No animal mount was present to audit.
